// Mirrors frontend/src/lib/types.ts — kept in sync by hand (no shared
// package between web and mobile, matching the existing backend/frontend
// split-repo convention).

export type Role =
  | "MANAGER"
  | "MECHANIC"
  | "IT_TEAM"
  | "PRODUCTION"
  | "ADMIN"
  | "EMPLOYEE"
  | "IT_SUPPORT_ENGINEER"
  | "IT_TEAM_LEAD";

export type Workstream = "MAINTENANCE" | "IT";

export type FixType = "SPARE_PART_REPLACEMENT" | "MINOR_ADJUSTMENT";

export interface User {
  id: string;
  employeeId: string;
  name: string;
  /** Email and mobile number are both sign-in identifiers; at least one is set. */
  email: string | null;
  role: Role;
  workstream: Workstream | null;
  department: string | null;
  productCategory: string | null;
  designation: string | null;
  phone: string | null;
  active: boolean;
  mustResetPassword: boolean;
  createdAt: string;
}

// --- Helpdesk module (mirrors frontend/src/lib/types.ts) ---

export type HelpdeskStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "REOPENED";

export type HelpdeskCategory =
  | "LAPTOP_DESKTOP"
  | "PRINTER"
  | "NETWORK"
  | "SOFTWARE"
  | "ACCESS_REQUEST"
  | "EMAIL"
  | "OTHER";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface NamedRef {
  id: string;
  name: string;
}

export interface HelpdeskComment {
  id: string;
  ticketId: string;
  authorId: string;
  author?: NamedRef;
  body: string;
  createdAt: string;
}

export interface HelpdeskStatusHistoryEntry {
  id: string;
  ticketId: string;
  fromStatus: HelpdeskStatus | null;
  toStatus: HelpdeskStatus;
  changedById: string;
  changedBy?: NamedRef;
  comment: string | null;
  createdAt: string;
}

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: HelpdeskCategory;
  status: HelpdeskStatus;
  priority: Priority | null;
  raisedById: string;
  raisedBy?: NamedRef & { role?: Role };
  assignedToId: string | null;
  assignedTo?: (NamedRef & { role?: Role }) | null;
  teamLeadId: string | null;
  teamLead?: NamedRef | null;
  resolvedById: string | null;
  resolvedBy?: NamedRef | null;
  resolvedAt: string | null;
  closedById: string | null;
  closedBy?: NamedRef | null;
  closedAt: string | null;
  deadline: string | null;
  deadlineSetAt: string | null;
  deadlineBreached: boolean;
  onHold: boolean;
  onHoldReason: string | null;
  onHoldSince: string | null;
  itAssetId: string | null;
  comments?: HelpdeskComment[];
  statusHistory?: HelpdeskStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type DateRangePreset = "today" | "this_week" | "mtd" | "last_7_days" | "last_30_days" | "custom";

export interface DateRangeValue {
  range?: DateRangePreset;
  from?: string;
  to?: string;
}

export interface HelpdeskFilter extends DateRangeValue {
  status?: HelpdeskStatus;
  category?: HelpdeskCategory;
  priority?: Priority;
  assignedToId?: string;
  search?: string;
  missingDeadline?: boolean;
}

export interface HelpdeskDashboardStats {
  byStatus: { status: HelpdeskStatus; count: number }[];
  total: number;
  overdueCount: number;
  missingDeadlineCount: number;
  perEngineerWorkload: { engineerId: string; name: string; open: number; inProgress: number; overdue: number }[];
}

// --- Legacy tickets module (maintenance/IT) — mirrors frontend/src/lib/types.ts ---

export type TicketStatus =
  | "OPEN"
  | "ASSIGNED" // IT only
  | "IN_PROGRESS"
  | "FIRST_LINE_REVIEW" // legacy maintenance workflow - historical tickets only
  | "JOB_COMPLETED" // legacy maintenance workflow - historical tickets only
  | "FINAL_REVIEW" // legacy maintenance workflow - historical tickets only
  | "ACKNOWLEDGED" // maintenance only
  | "ON_HOLD" // maintenance only
  | "VERIFICATION_NEEDED" // maintenance only
  | "VERIFIED" // maintenance only
  | "REJECTED" // maintenance only
  | "CLOSED";

export type ProblemType = "ELECTRICAL" | "MECHANICAL" | "PNEUMATIC" | "HYDRAULIC" | "OTHERS";
export type MachineStatus = "RUNNING" | "STOPPED";
export type DelayReason = "TECHNICIAN_NOT_AVAILABLE" | "WAITING_FOR_SPARES" | "WAITING_FOR_EXTERNAL_SERVICE" | "NEED_TECHNICAL_SUPPORT" | "OTHERS";
export type ChecklistAnswer = "YES" | "NO" | "NA";
export type QualityRating = "EXCELLENT" | "GOOD" | "FAIR" | "POOR";

export interface Plant {
  id: string;
  name: string;
  active: boolean;
}

export interface Department {
  id: string;
  name: string;
  active: boolean;
}

export interface UserDepartment {
  id: string;
  name: string;
  active: boolean;
}

export interface Designation {
  id: string;
  name: string;
  active: boolean;
}

export type TicketCategory =
  | "PRODUCTION_MACHINE"
  | "FACTORY_FACILITY"
  | "OTHER_MACHINE"
  | "WORKSTATION"
  | "LAPTOP"
  | "NETWORK_GEAR"
  | "SERVER"
  | "SOFTWARE";

export type OnHoldReason = "VENDOR" | "MATERIAL" | "APPROVAL";
export type AttachmentType = "PRE_FIX_PHOTO" | "POST_FIX_PHOTO" | "INVOICE" | "OTHER";

export interface TicketComment {
  id: string;
  ticketId: string;
  authorId: string;
  author?: NamedRef;
  body: string;
  createdAt: string;
}

export interface TicketAttachment {
  id: string;
  ticketId: string;
  type: AttachmentType;
  fileUrl: string;
  uploadedById: string;
  uploadedBy?: NamedRef;
  createdAt: string;
}

export interface TicketCostEntry {
  id: string;
  ticketId: string;
  description: string;
  amount: number;
  sparePartUsed: boolean;
  createdAt: string;
}

export interface TicketStatusHistoryEntry {
  id: string;
  ticketId: string;
  fromStatus: TicketStatus | null;
  toStatus: TicketStatus;
  changedById: string;
  changedBy?: NamedRef;
  comment: string | null;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  workstream: Workstream;
  category: TicketCategory;
  /** Removed from the maintenance ticket form (Oct 2026) - null for every new maintenance ticket. IT still collects it. */
  title: string | null;
  /** Computed server-side fallback (title, or a composed label) - always safe to render. */
  displayTitle: string;
  description: string;
  plantLocation: string | null;
  maintenanceAssetId: string | null;
  /** The machine (maintenance asset) linked via maintenanceAssetId, joined server-side for display. */
  machine?: MachineSummary | null;
  itAssetId: string | null;
  status: TicketStatus;
  priority: Priority | null;
  onHold: boolean;
  onHoldReason: OnHoldReason | null;
  onHoldDetail: string | null;
  onHoldSince: string | null;
  reportedById: string;
  reportedBy?: NamedRef;
  assignedToId: string | null;
  assignedTo?: NamedRef | null;
  managerId: string | null;
  manager?: NamedRef | null;
  diagnosis: string | null;
  recommendedFix: string | null;
  fixType: FixType | null;
  estimatedCost: number | null;
  approvalRequired: boolean;
  approvedById: string | null;
  approvedBy?: NamedRef | null;
  approvedAt: string | null;
  effortEstimateHours: number | null;
  /** IT only - maintenance no longer tracks a target date or overdue/SLA breach. */
  targetCompletionDate: string | null;
  slaBreached: boolean;
  actualCost: number | null;
  closedById: string | null;
  closedBy?: NamedRef | null;
  closedAt: string | null;

  // --- Maintenance-only fields (Oct 2026 redesign) ---
  plantId: string | null;
  plant?: NamedRef | null;
  departmentId: string | null;
  department?: NamedRef | null;
  designationId: string | null;
  designation?: NamedRef | null;
  problemType: ProblemType | null;
  machineStatus: MachineStatus | null;
  delayReason: DelayReason | null;
  delayNotes: string | null;
  checklistToolsReclaimed: ChecklistAnswer | null;
  checklistMachineCleaned: ChecklistAnswer | null;
  checklistCableRouting: ChecklistAnswer | null;
  qualityRating: QualityRating | null;
  qualityFeedback: string | null;
  productionCertified: boolean;
  productionCertifiedAt: string | null;
  productionCertifiedBy?: NamedRef | null;

  comments?: TicketComment[];
  attachments?: TicketAttachment[];
  costEntries?: TicketCostEntry[];
  statusHistory?: TicketStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketFilter extends DateRangeValue {
  workstream?: Workstream;
  status?: TicketStatus;
  assignedToId?: string;
  reportedById?: string;
  priority?: Priority;
  onHold?: boolean;
  search?: string;
}

// --- Assets module (maintenance + IT inventory) ---

export type AssetStatus = "ACTIVE" | "DOWN" | "RETIRED";
export type AssetType = "maintenance" | "it";

export interface AssetPhoto {
  id: string;
  assetId: string;
  fileUrl: string;
  caption: string | null;
  uploadedAt: string;
}

export interface AssetInvoice {
  id: string;
  assetId: string;
  fileUrl: string;
  invoiceNumber: string | null;
  amount: number | null;
  uploadedAt: string;
}

/** Lightweight machine shape used by the ticket Machine Name picker and the ticket's own `machine` field. */
export interface MachineSummary {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  model: string | null;
  manufacturer: string | null;
  plantLocation: string | null;
  powerCapacity: string | null;
  status: AssetStatus;
}

export interface MaintenanceAsset {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  model: string | null;
  manufacturer: string | null;
  plantLocation: string | null;
  powerCapacity: string | null;
  specifications: string | null;
  purchaseDate: string | null;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
  status: AssetStatus;
  statusSince: string | null;
  qrCodeUrl: string | null;
  photos?: AssetPhoto[];
  invoices?: AssetInvoice[];
  createdAt: string;
  updatedAt: string;
  operationalSchedule: "ALWAYS" | "CUSTOM";
  operationalDays: number[];
  operationalStartTime: string | null;
  operationalEndTime: string | null;
}

export interface ITAsset {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  serialNumber: string | null;
  specifications: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  vendor: string | null;
  purchaseDate: string | null;
  warrantyEndDate: string | null;
  licenseExpiryDate: string | null;
  costCenter: string | null;
  assignedToUserId: string | null;
  status: AssetStatus;
  statusSince: string | null;
  qrCodeUrl: string | null;
  invoices?: AssetInvoice[];
  createdAt: string;
  updatedAt: string;
}

export interface AssetFilter {
  category?: string;
  status?: AssetStatus;
  search?: string;
}

// --- Audit module ---

export interface AuditEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  changedById: string;
  changedBy?: NamedRef & { role?: Role };
  changedAt: string;
}

export interface AuditFilter extends DateRangeValue {
  entityType?: string;
  cursor?: string;
  limit?: number;
}

// --- Reports module ---

export interface SourceStats {
  total: number;
  open: number;
  closed: number;
  onHold: number;
  inProgress: number;
  slaBreached: number;
  overdue: number;
}

export interface DashboardStats extends SourceStats {
  avgResolutionHours: number;
  totalCost: number;
  /** Mixed legacy + Helpdesk statuses on the IT workstream, so this is a plain string. */
  byStatus: { status: string; count: number }[];
  byPriority: { priority: Priority | null; count: number }[];
  sources: { tickets: SourceStats; helpdesk: SourceStats | null };
}

export interface OverdueTicket {
  id: string;
  /** TICKET = legacy maintenance/IT ticket, HELPDESK = IT Helpdesk ticket. */
  source: "TICKET" | "HELPDESK";
  ticketNumber: string;
  title: string;
  status: string;
  priority: Priority | null;
  targetCompletionDate: string;
  assignedTo: { name: string } | null;
}

export interface ExpiringAssets {
  maintenance: MaintenanceAsset[];
  it: ITAsset[];
}

// --- Notifications (cross-cutting) ---

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}
