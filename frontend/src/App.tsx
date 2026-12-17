import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppShell } from "./components/AppShell";
import LoginPage from "./features/auth/LoginPage";
import RegisterPage from "./features/auth/RegisterPage";
import PrivacyPolicyPage from "./features/legal/PrivacyPolicyPage";
import ChangePasswordPage from "./features/auth/ChangePasswordPage";
import TicketsBoardPage from "./features/tickets/TicketsBoardPage";
import TicketsListPage from "./features/tickets/TicketsListPage";
import TicketDetailPage from "./features/tickets/TicketDetailPage";
import AssetsPage from "./features/assets/AssetsPage";
import AssetDetailPage from "./features/assets/AssetDetailPage";
import UsersPage from "./features/users/UsersPage";
import PlantsPage from "./features/plants/PlantsPage";
import DepartmentsPage from "./features/departments/DepartmentsPage";
import UserDepartmentsPage from "./features/user-departments/UserDepartmentsPage";
import DesignationsPage from "./features/designations/DesignationsPage";
import DashboardPage from "./features/reports/DashboardPage";
import AuditLogPage from "./features/audit/AuditLogPage";
import HelpdeskListPage from "./features/helpdesk/HelpdeskListPage";
import HelpdeskDetailPage from "./features/helpdesk/HelpdeskDetailPage";
import HelpdeskDashboardPage from "./features/helpdesk/HelpdeskDashboardPage";
import { useAuthStore } from "./store/auth.store";
import type { Role } from "./lib/types";

const HELPDESK_ROLES = new Set(["EMPLOYEE", "IT_SUPPORT_ENGINEER", "IT_TEAM_LEAD"]);
const BOARD_ROLES: Role[] = ["MANAGER", "MECHANIC", "IT_TEAM", "PRODUCTION", "ADMIN"];
// Self-registered users (EMPLOYEE) may view and pick up Maintenance tickets, but
// not Assets or Reports - a narrower slice of BOARD_ROLES, ticket routes only.
const TICKET_ACCESS_ROLES: Role[] = [...BOARD_ROLES, "EMPLOYEE"];

function HomeRedirect() {
  const user = useAuthStore((s) => s.user);
  if (user && HELPDESK_ROLES.has(user.role)) {
    return <Navigate to="/helpdesk" replace />;
  }
  return <TicketsBoardPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route element={<ProtectedRoute roles={TICKET_ACCESS_ROLES} />}>
            <Route path="/tickets" element={<TicketsListPage />} />
            <Route path="/tickets/:id" element={<TicketDetailPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={BOARD_ROLES} />}>
            <Route path="/assets" element={<AssetsPage />} />
            <Route path="/assets/:type/:id" element={<AssetDetailPage />} />
            <Route path="/reports" element={<DashboardPage />} />
          </Route>
          <Route path="/helpdesk" element={<HelpdeskListPage />} />
          <Route path="/helpdesk/:id" element={<HelpdeskDetailPage />} />
          <Route element={<ProtectedRoute roles={["IT_TEAM_LEAD", "ADMIN"]} />}>
            <Route path="/helpdesk-dashboard" element={<HelpdeskDashboardPage />} />
          </Route>
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route element={<ProtectedRoute roles={["MANAGER", "ADMIN"]} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route path="/plants" element={<PlantsPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/user-departments" element={<UserDepartmentsPage />} />
            <Route path="/designations" element={<DesignationsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={["MANAGER", "ADMIN"]} />}>
            <Route path="/audit" element={<AuditLogPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
