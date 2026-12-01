import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { parse as parseCsv } from "csv-parse/sync";
import { prisma } from "../../lib/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { csvUpload } from "../../middleware/upload";
import { sanitizeUser } from "../auth/auth.service";
import { Role, Workstream } from "@prisma/client";
import { recordAudit } from "../audit/audit.service";
import { buildCsv } from "../../lib/csv";
import { ApiError } from "../../middleware/errors";
import { generateCompliantTempPassword } from "../../lib/password-policy";
import { requireNormalizedPhone } from "../../lib/phone";

import { ADMIN_ONLY_ROLES } from "../../lib/roles";
import { revokeAllSessions } from "../auth/auth.service";

/** Roles powerful enough that only an Admin (not a Manager) may grant them. */
function assertRoleCreatable(actorRole: Role, targetRole: Role) {
  if (ADMIN_ONLY_ROLES.has(targetRole) && actorRole !== Role.ADMIN) {
    throw new ApiError(403, "Only an Admin can create or promote users to this role");
  }
}

/** A Manager must not be able to touch (reset/deactivate/edit) an account that only an Admin may grant. */
function assertCanManageTarget(actorRole: Role, targetRole: Role) {
  if (ADMIN_ONLY_ROLES.has(targetRole) && actorRole !== Role.ADMIN) {
    throw new ApiError(403, "Only an Admin can manage this account");
  }
}

/** Technicians/production staff only work in one workstream; default it so they can actually be assigned tickets. */
const FIXED_WORKSTREAM: Partial<Record<Role, Workstream>> = {
  [Role.MECHANIC]: Workstream.MAINTENANCE,
  [Role.PRODUCTION]: Workstream.MAINTENANCE,
  [Role.IT_TEAM]: Workstream.IT,
};

function resolveWorkstream(role: Role, workstream: Workstream | null | undefined): Workstream | null | undefined {
  const fixed = FIXED_WORKSTREAM[role];
  if (!fixed) return workstream;
  if (workstream && workstream !== fixed) {
    throw new ApiError(400, `${role.replace("_", " ")} users belong to the ${fixed === Workstream.IT ? "IT" : "Maintenance"} workstream`);
  }
  return fixed;
}

const router = Router();
router.use(requireAuth);

// The full user list (names, emails, phones) is only for people who manage or assign work.
// IT Team can now also assign/reassign IT tickets (see tickets.routes.ts), so they need this too.
router.get("/", requireRole(Role.MANAGER, Role.ADMIN, Role.IT_TEAM_LEAD, Role.IT_TEAM), async (req, res) => {
  const workstream = req.query.workstream as Workstream | undefined;
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    where: {
      // Self-registered employees always scope to Maintenance but have no
      // `workstream` column value set (see workstreamScope), so they need an
      // explicit OR branch rather than a plain workstream equality check.
      // Admin has no fixed workstream column either but is a superuser who can
      // be assigned IT tickets directly, so the IT branch includes Admin the
      // same way the Maintenance branch includes self-registered Employees -
      // EXCEPT an Admin someone has deliberately scoped to Maintenance (by
      // setting their workstream to MAINTENANCE under Users): that Admin is
      // "the Maintenance module's admin" and must stay out of the IT picker.
      ...(workstream
        ? {
            OR: [
              { workstream },
              ...(workstream === Workstream.MAINTENANCE
                ? [
                    { role: Role.EMPLOYEE },
                    // Mirrors the IT branch below: an unscoped Admin (superuser)
                    // is still eligible for Maintenance, but one someone has
                    // deliberately scoped to IT is not.
                    { role: Role.ADMIN, OR: [{ workstream: Workstream.MAINTENANCE }, { workstream: null }] },
                  ]
                : []),
              // Spelled out as workstream IT or unset (rather than `not: MAINTENANCE`)
              // so a null workstream unambiguously still counts as eligible.
              ...(workstream === Workstream.IT ? [{ role: Role.ADMIN, OR: [{ workstream: Workstream.IT }, { workstream: null }] }] : []),
            ],
          }
        : {}),
      // A Team Lead only needs the people tickets can be assigned to.
      ...(req.user!.role === Role.IT_TEAM_LEAD ? { role: { in: [Role.IT_SUPPORT_ENGINEER, Role.IT_TEAM_LEAD, Role.ADMIN] } } : {}),
      // Likewise, an IT Team technician (the legacy IT ticket board role) only
      // needs IT Team peers and Admin - not the whole company directory.
      ...(req.user!.role === Role.IT_TEAM ? { role: { in: [Role.IT_TEAM, Role.ADMIN] } } : {}),
    },
  });
  res.json(users.map(sanitizeUser));
});

// Staff without a company email can be created with just a mobile number —
// at least one of email / phone is required and either can be used to sign in.
const createUserSchema = z
  .object({
    employeeId: z.string().min(1),
    name: z.string().min(1),
    email: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
    role: z.nativeEnum(Role),
    workstream: z.nativeEnum(Workstream).optional().nullable(),
    department: z.string().optional(),
    productCategory: z.string().optional(),
    designation: z.string().optional(),
    phone: z.string().trim().optional(),
  })
  .refine((v) => !!v.email || !!v.phone, { message: "Provide an email address or a mobile number", path: ["email"] });

function generateTempPassword(): string {
  return generateCompliantTempPassword();
}

async function createUserRecord(data: z.infer<typeof createUserSchema>, createdById: string) {
  const email = data.email ? data.email.toLowerCase() : null;
  const phone = data.phone ? requireNormalizedPhone(data.phone) : null;
  const existing = await prisma.user.findFirst({
    where: { OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : []), { employeeId: data.employeeId }] },
  });
  if (existing) {
    throw new ApiError(409, "A user with this email, mobile number or employee ID already exists");
  }
  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const user = await prisma.user.create({
    data: {
      ...data,
      workstream: resolveWorkstream(data.role, data.workstream) ?? null,
      email,
      phone,
      passwordHash,
      createdById,
      mustResetPassword: true,
    },
  });
  await recordAudit(prisma, {
    entityType: "User",
    entityId: user.id,
    action: "CREATE",
    changedById: createdById,
    newValue: `${user.name} (${user.role})`,
  });
  return { user, tempPassword };
}

router.post("/", requireRole(Role.MANAGER, Role.ADMIN), async (req, res) => {
  const data = createUserSchema.parse(req.body);
  assertRoleCreatable(req.user!.role, data.role);
  const { user, tempPassword } = await createUserRecord(data, req.user!.sub);
  res.status(201).json({ user: sanitizeUser(user), tempPassword });
});

const BULK_IMPORT_HEADERS = ["employeeId", "name", "email", "role", "workstream", "department", "designation", "phone"];

router.get("/template", requireRole(Role.MANAGER, Role.ADMIN), (_req, res) => {
  const csv = buildCsv(BULK_IMPORT_HEADERS, [
    ["EMP-501", "Jane Doe", "jane.doe@soliflexpackaging.com", "MECHANIC", "MAINTENANCE", "Maintenance", "Engineer", "9876543210"],
  ]);
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=users-template.csv");
  res.send(csv);
});

router.post("/bulk-import", requireRole(Role.MANAGER, Role.ADMIN), csvUpload.single("file"), async (req, res) => {
  if (!req.file) throw new ApiError(400, "No CSV file uploaded");

  let records: Record<string, string>[];
  try {
    records = parseCsv(req.file.buffer, { columns: true, skip_empty_lines: true, trim: true });
  } catch (e) {
    throw new ApiError(400, `Could not parse CSV: ${(e as Error).message}`);
  }
  if (records.length === 0) {
    throw new ApiError(400, "CSV has no data rows");
  }
  if (records.length > 500) {
    throw new ApiError(400, "CSV has too many rows (max 500 per upload)");
  }

  const errors: { row: number; message: string }[] = [];
  const created: { name: string; email: string | null; phone: string | null; tempPassword: string }[] = [];

  for (let i = 0; i < records.length; i++) {
    const rowNumber = i + 2;
    const parsed = createUserSchema.safeParse({
      ...records[i],
      workstream: records[i].workstream || undefined,
      department: records[i].department || undefined,
      designation: records[i].designation || undefined,
      phone: records[i].phone || undefined,
    });
    if (!parsed.success) {
      errors.push({ row: rowNumber, message: parsed.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`).join("; ") });
      continue;
    }
    try {
      assertRoleCreatable(req.user!.role, parsed.data.role);
      const { user, tempPassword } = await createUserRecord(parsed.data, req.user!.sub);
      created.push({ name: user.name, email: user.email, phone: user.phone, tempPassword });
    } catch (e) {
      errors.push({ row: rowNumber, message: e instanceof ApiError ? e.message : (e as Error).message });
    }
  }

  res.json({ imported: created.length, failed: errors.length, created, errors });
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.nativeEnum(Role).optional(),
  workstream: z.nativeEnum(Workstream).optional().nullable(),
  department: z.string().optional(),
  productCategory: z.string().optional(),
  designation: z.string().optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().nullable().optional(),
  active: z.boolean().optional(),
});

router.patch("/:id", requireRole(Role.MANAGER, Role.ADMIN), async (req, res) => {
  const data = updateUserSchema.parse(req.body);
  const before = await prisma.user.findUniqueOrThrow({ where: { id: req.params.id } });
  assertCanManageTarget(req.user!.role, before.role);
  if (data.role) {
    assertRoleCreatable(req.user!.role, data.role);
  }
  if (before.id === req.user!.sub && ((data.active === false) || (data.role && data.role !== before.role))) {
    throw new ApiError(400, "You cannot deactivate your own account or change your own role");
  }
  const effectiveRole = data.role ?? before.role;
  const workstream = resolveWorkstream(effectiveRole, data.workstream === undefined ? before.workstream : data.workstream);

  // Contact details: normalise, keep at least one sign-in identifier, stay unique.
  const email = data.email === undefined ? undefined : data.email.toLowerCase();
  const phone = data.phone === undefined ? undefined : data.phone === null || data.phone === "" ? null : requireNormalizedPhone(data.phone);
  const finalEmail = email === undefined ? before.email : email;
  const finalPhone = phone === undefined ? before.phone : phone;
  if (!finalEmail && !finalPhone) {
    throw new ApiError(400, "A user needs an email address or a mobile number to sign in");
  }
  if (email && email !== before.email && (await prisma.user.findFirst({ where: { email, NOT: { id: before.id } } }))) {
    throw new ApiError(409, "That email address is already used by another account");
  }
  if (phone && phone !== before.phone && (await prisma.user.findFirst({ where: { phone, NOT: { id: before.id } } }))) {
    throw new ApiError(409, "That mobile number is already used by another account");
  }

  const user = await prisma.user.update({ where: { id: req.params.id }, data: { ...data, email, phone, workstream } });
  if (before.role !== user.role) {
    await recordAudit(prisma, { entityType: "User", entityId: user.id, field: "role", oldValue: before.role, newValue: user.role, action: "UPDATE", changedById: req.user!.sub });
  }
  // Deactivation or a role change takes effect now: end their sessions.
  if ((before.active && !user.active) || before.role !== user.role) {
    await revokeAllSessions(user.id);
  }
  if (before.active !== user.active) {
    await recordAudit(prisma, {
      entityType: "User",
      entityId: user.id,
      field: "active",
      oldValue: String(before.active),
      newValue: String(user.active),
      action: "UPDATE",
      changedById: req.user!.sub,
    });
  }
  res.json(sanitizeUser(user));
});

router.post("/:id/reset-password", requireRole(Role.MANAGER, Role.ADMIN), async (req, res) => {
  const target = await prisma.user.findUniqueOrThrow({ where: { id: req.params.id } });
  assertCanManageTarget(req.user!.role, target.role);
  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { passwordHash, mustResetPassword: true },
  });
  await revokeAllSessions(user.id);
  await recordAudit(prisma, {
    entityType: "User",
    entityId: user.id,
    action: "PASSWORD_RESET",
    changedById: req.user!.sub,
  });
  res.json({ ok: true, tempPassword });
});

export default router;
