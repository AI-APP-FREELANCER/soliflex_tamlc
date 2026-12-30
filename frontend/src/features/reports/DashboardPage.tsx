import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Download, RefreshCw } from "lucide-react";
import { useWorkstreamStore } from "../../store/workstream.store";
import { fetchDashboard, fetchExpiringAssets, fetchMaintenanceAnalytics, fetchOverdueTickets } from "./api";
import { PROBLEM_TYPE_LABELS, DELAY_REASON_LABELS, MACHINE_STATUS_LABELS, QUALITY_RATING_LABELS } from "../../components/badges";
import { Spinner, EmptyState } from "../../components/Spinner";
import { statusLabel, StatusBadge, PriorityBadge } from "../../components/badges";
import { StatCard } from "../../components/StatCard";
import { StatTicketsModal, StatFilterKey } from "./StatTicketsModal";
import { DateRangeFilter, DateRangeValue } from "../../components/DateRangeFilter";
import { api } from "../../lib/api";
import { format, formatDistanceToNow } from "date-fns";
import { formatHoursAsClock } from "../../lib/format-duration";
import type { Priority, TicketStatus } from "../../lib/types";

const BREAKDOWN_COLORS = ["#F26522", "#A6392B", "#5D616B", "#DD5216"];

function PriorityBreakdown({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return <EmptyState title="No prioritized tickets yet" />;
  return (
    <div className="flex h-full flex-col justify-center gap-4 py-4">
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-soliflex-gray-100">
        {data.map((d, i) => (
          <div key={d.name} style={{ width: `${(d.value / total) * 100}%`, backgroundColor: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }} />
        ))}
      </div>
      <ul className="space-y-2">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }} />
              {d.name}
            </span>
            <span className="text-soliflex-gray-500">
              {d.value} · {Math.round((d.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const workstream = useWorkstreamStore((s) => s.workstream);
  const isMaintenance = workstream === "MAINTENANCE";
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRangeValue>({});
  // Reports are live: refetch every minute and whenever the tab regains focus, so breach/overdue
  // numbers never sit stale on screen (the global default disables focus refetching).
  const live = { staleTime: 0, refetchInterval: 60_000, refetchOnWindowFocus: true } as const;
  const { data: stats, isLoading, dataUpdatedAt, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", workstream, dateRange],
    queryFn: () => fetchDashboard(workstream, dateRange),
    // Keep showing the previous numbers while a new filter's query is in flight,
    // rather than flipping isLoading (which would unmount the whole page below,
    // including the date-range control itself, mid-pick).
    placeholderData: (prev) => prev,
    ...live,
  });
  const { data: expiring } = useQuery({ queryKey: ["expiring-assets"], queryFn: () => fetchExpiringAssets(60), ...live });
  const { data: overdueTickets, refetch: refetchOverdue } = useQuery({
    queryKey: ["overdue-tickets", workstream, dateRange],
    queryFn: () => fetchOverdueTickets(workstream, dateRange),
    enabled: !isMaintenance,
    ...live,
  });
  const { data: maintAnalytics } = useQuery({
    queryKey: ["maintenance-analytics", dateRange],
    queryFn: () => fetchMaintenanceAnalytics(dateRange),
    enabled: isMaintenance,
    ...live,
  });

  const [statModal, setStatModal] = useState<StatFilterKey | null>(null);

  async function handleExport() {
    const res = await api.get("/reports/export", { params: { workstream, ...dateRange }, responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = "soliflex-tickets-report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading || !stats) return <Spinner />;

  const statusData = stats.byStatus.map((s) => ({ name: statusLabel(s.status), count: s.count }));
  const priorityData = stats.byPriority
    .filter((p): p is { priority: Priority; count: number } => Boolean(p.priority))
    .map((p) => ({ name: p.priority, value: p.count }));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-soliflex-ink">{workstream === "MAINTENANCE" ? "Maintenance" : "IT"} Reports</h1>
          <p className="text-xs text-soliflex-gray-400">
            Date filter applies to ticket created date
            {workstream === "IT" && stats.sources.helpdesk
              ? ` · includes ${stats.sources.helpdesk.total} Helpdesk and ${stats.sources.tickets.total} maintenance/IT board ticket(s)`
              : ""}
            {dataUpdatedAt ? ` · updated ${format(new Date(dataUpdatedAt), "HH:mm:ss")}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              refetch();
              refetchOverdue();
            }}
            title="Refresh now"
            className="rounded-lg bg-soliflex-gray-100 p-2 text-soliflex-gray-600 hover:bg-soliflex-gray-200"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <button onClick={handleExport} className="flex items-center gap-1.5 rounded-lg bg-soliflex-gray-100 px-3 py-2 text-sm font-semibold hover:bg-soliflex-gray-200">
            <Download className="h-4 w-4" /> Export Excel
          </button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard label="Total tickets" value={stats.total} onClick={() => setStatModal("total")} />
        <StatCard label="Open" value={stats.open} onClick={() => setStatModal("open")} />
        <StatCard label="In progress" value={stats.inProgress} onClick={() => setStatModal("inProgress")} />
        <StatCard label="Closed" value={stats.closed} onClick={() => setStatModal("closed")} />
        {!isMaintenance && (
          <>
            <StatCard label="Deadline breached" value={stats.slaBreached} tone="danger" />
            <StatCard label="Overdue now" value={stats.overdue} tone="danger" />
          </>
        )}
        <StatCard label="Avg resolution" value={formatHoursAsClock(isMaintenance ? (maintAnalytics?.avgTotalResolutionHours ?? 0) : stats.avgResolutionHours)} />
        {isMaintenance && <StatCard label="Avg downtime" value={formatHoursAsClock(maintAnalytics?.avgDowntimeHours ?? 0)} tone="warn" />}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Tickets by status</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEEEF0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#F26522" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Tickets by priority</h2>
          <div style={{ height: 260 }}>
            <PriorityBreakdown data={priorityData} />
          </div>
        </div>
      </div>

      {isMaintenance && maintAnalytics && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
              <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Average hours by status phase</h2>
              {maintAnalytics.avgHoursByStatus.length === 0 ? (
                <EmptyState title="No data yet" />
              ) : (
                <ul className="space-y-2 text-sm">
                  {maintAnalytics.avgHoursByStatus.map((s) => (
                    <li key={s.status} className="flex items-center justify-between">
                      <span className="text-soliflex-gray-600">{statusLabel(s.status)}</span>
                      <span className="font-medium text-soliflex-ink">
                        {formatHoursAsClock(s.avgHours)} <span className="text-xs text-soliflex-gray-400">({s.count})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
              <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Post-maintenance 5S checklist compliance</h2>
              <ul className="space-y-2 text-sm">
                {maintAnalytics.checklistCompliance.map((c) => (
                  <li key={c.field}>
                    <p className="mb-1 text-soliflex-gray-600">{c.field}</p>
                    <div className="flex h-2 overflow-hidden rounded-full bg-soliflex-gray-100">
                      {c.yes + c.no + c.na > 0 && (
                        <>
                          <div className="bg-green-500" style={{ width: `${(c.yes / (c.yes + c.no + c.na)) * 100}%` }} />
                          <div className="bg-red-500" style={{ width: `${(c.no / (c.yes + c.no + c.na)) * 100}%` }} />
                          <div className="bg-soliflex-gray-300" style={{ width: `${(c.na / (c.yes + c.no + c.na)) * 100}%` }} />
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-soliflex-gray-400">
                      {c.yes} yes · {c.no} no · {c.na} n/a
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "By problem type", rows: maintAnalytics.byProblemType.map((r) => ({ label: PROBLEM_TYPE_LABELS[r.problemType as keyof typeof PROBLEM_TYPE_LABELS] ?? r.problemType, count: r.count })) },
              { title: "By plant", rows: maintAnalytics.byPlant.map((r) => ({ label: r.plant, count: r.count })) },
              { title: "By department", rows: maintAnalytics.byDepartment.map((r) => ({ label: r.department, count: r.count })) },
              { title: "By machine status", rows: maintAnalytics.byMachineStatus.map((r) => ({ label: MACHINE_STATUS_LABELS[r.machineStatus as keyof typeof MACHINE_STATUS_LABELS] ?? r.machineStatus, count: r.count })) },
            ].map((block) => (
              <div key={block.title} className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-soliflex-gray-500">{block.title}</h3>
                {block.rows.length === 0 ? (
                  <p className="text-xs text-soliflex-gray-400">No data</p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {block.rows.map((r) => (
                      <li key={r.label} className="flex items-center justify-between">
                        <span className="text-soliflex-gray-600">{r.label}</span>
                        <span className="font-medium text-soliflex-ink">{r.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-soliflex-gray-500">Reasons for delay (optional field)</h3>
              {maintAnalytics.byDelayReason.length === 0 ? (
                <p className="text-xs text-soliflex-gray-400">No delays recorded</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {maintAnalytics.byDelayReason.map((r) => (
                    <li key={r.delayReason} className="flex items-center justify-between">
                      <span className="text-soliflex-gray-600">{DELAY_REASON_LABELS[r.delayReason as keyof typeof DELAY_REASON_LABELS] ?? r.delayReason}</span>
                      <span className="font-medium text-soliflex-ink">{r.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-soliflex-gray-500">Production quality feedback</h3>
              <p className="mb-2 text-xs text-soliflex-gray-400">{maintAnalytics.rejectedCount} fix(es) rejected and reworked</p>
              {maintAnalytics.qualityRatings.length === 0 ? (
                <p className="text-xs text-soliflex-gray-400">No ratings yet</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {maintAnalytics.qualityRatings.map((r) => (
                    <li key={r.rating} className="flex items-center justify-between">
                      <span className="text-soliflex-gray-600">{QUALITY_RATING_LABELS[r.rating as keyof typeof QUALITY_RATING_LABELS] ?? r.rating}</span>
                      <span className="font-medium text-soliflex-ink">{r.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="MTTR — machine stopped" value={formatHoursAsClock(maintAnalytics.mttrStoppedHours)} tone="warn" />
            <StatCard label="MTTR — machine not stopped" value={formatHoursAsClock(maintAnalytics.mttrNotStoppedHours)} />
          </div>

          <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Monthly trend</h2>
            {maintAnalytics.monthlyTrend.length === 0 ? (
              <EmptyState title="No data yet" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={maintAnalytics.monthlyTrend.map((p) => ({ name: p.month, Tickets: p.ticketCount, "Downtime (hrs)": p.downtimeHours }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEEEF0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Tickets" fill="#F26522" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Downtime (hrs)" fill="#A6392B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Unit-wise asset availability</h2>
            {maintAnalytics.unitAvailability.length === 0 ? (
              <EmptyState title="No data yet" />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {maintAnalytics.unitAvailability.map((u) => (
                  <div key={u.plant} className="rounded-lg border border-soliflex-gray-100 p-3 text-center">
                    <p className="text-xs text-soliflex-gray-400">{u.plant}</p>
                    <p className={`mt-1 text-xl font-bold ${u.availabilityPct < 90 ? "text-red-600" : "text-soliflex-ink"}`}>{u.availabilityPct}%</p>
                    <p className="text-xs text-soliflex-gray-400">{u.machineCount} machine(s)</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-soliflex-gray-100 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-soliflex-ink">By machine — MTBF &amp; downtime</h2>
            {maintAnalytics.byMachine.length === 0 ? (
              <EmptyState title="No data yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs font-semibold uppercase text-soliflex-gray-500">
                    <tr>
                      <th className="py-2 pr-3">Machine</th>
                      <th className="py-2 pr-3">Plant</th>
                      <th className="py-2 pr-3">Schedule</th>
                      <th className="py-2 pr-3">Tickets</th>
                      <th className="py-2 pr-3">Avg downtime</th>
                      <th className="py-2 pr-3">Uptime (window)</th>
                      <th className="py-2">MTBF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintAnalytics.byMachine
                      .filter((m) => m.ticketCount > 0)
                      .map((m) => (
                        <tr key={m.machineId} className="border-t border-soliflex-gray-50">
                          <td className="py-2 pr-3 font-medium text-soliflex-ink">
                            {m.name} <span className="text-xs text-soliflex-gray-400">({m.itemCode})</span>
                          </td>
                          <td className="py-2 pr-3 text-soliflex-gray-600">{m.plantLocation ?? "—"}</td>
                          <td className="py-2 pr-3 text-soliflex-gray-600">{m.scheduleLabel}</td>
                          <td className="py-2 pr-3 text-soliflex-gray-600">{m.ticketCount}</td>
                          <td className="py-2 pr-3 text-soliflex-gray-600">{formatHoursAsClock(m.avgDowntimeHours)}</td>
                          <td className="py-2 pr-3 text-soliflex-gray-600">{formatHoursAsClock(m.uptimeHours)}</td>
                          <td className="py-2 text-soliflex-gray-600">{m.mtbfHours !== null ? formatHoursAsClock(m.mtbfHours) : "No occurrence"}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                <p className="mt-2 text-xs text-soliflex-gray-400">
                  {maintAnalytics.byMachine.filter((m) => m.ticketCount === 0).length} machine(s) had no tickets in this window (no occurrence).
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {!isMaintenance && (
      <div className="mt-4 rounded-xl border border-soliflex-gray-100 bg-white p-4">
        <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Tickets past their target completion date</h2>
        {overdueTickets && overdueTickets.length > 0 ? (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <tbody>
              {overdueTickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => navigate(t.source === "HELPDESK" ? `/helpdesk/${t.id}` : `/tickets/${t.id}`)}
                  className="cursor-pointer border-t border-soliflex-gray-50 hover:bg-soliflex-gray-50"
                >
                  <td className="py-2 pr-3 font-medium text-soliflex-orange-600">{t.ticketNumber}</td>
                  <td className="max-w-[220px] truncate py-2 pr-3">{t.title}</td>
                  <td className="py-2 pr-3">
                    {t.source === "HELPDESK" ? (
                      <span className="inline-flex items-center rounded-full bg-soliflex-gray-100 px-2.5 py-1 text-xs font-semibold text-soliflex-gray-700">
                        {statusLabel(t.status)} · Helpdesk
                      </span>
                    ) : (
                      <StatusBadge status={t.status as TicketStatus} />
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="py-2 pr-3 text-soliflex-gray-500">{t.assignedTo?.name ?? "Unassigned"}</td>
                  <td className="py-2 text-red-600">
                    {formatDistanceToNow(new Date(t.targetCompletionDate), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        ) : (
          <p className="text-sm text-soliflex-gray-400">Nothing overdue right now.</p>
        )}
      </div>
      )}

      {/* Maintenance doesn't track warranty/license expiry on its reports tab - this card is IT only. */}
      {!isMaintenance && (
      <div className="mt-4 rounded-xl border border-soliflex-gray-100 bg-white p-4">
        <h2 className="mb-3 text-sm font-bold text-soliflex-ink">Warranty / license expiring within 60 days</h2>
        {expiring && expiring.it.length > 0 ? (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <tbody>
              {expiring.it.map((a) => (
                <tr key={a.id} className="border-t border-soliflex-gray-50">
                  <td className="py-2 font-medium">{a.itemCode}</td>
                  <td className="py-2">{a.name}</td>
                  <td className="py-2 text-soliflex-gray-400">
                    {(a.warrantyEndDate || a.licenseExpiryDate) && format(new Date(a.warrantyEndDate ?? a.licenseExpiryDate!), "dd MMM yyyy")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        ) : (
          <p className="text-sm text-soliflex-gray-400">Nothing expiring soon.</p>
        )}
      </div>
      )}

      {statModal && (
        <StatTicketsModal filterKey={statModal} workstream={workstream} dateRange={dateRange} onClose={() => setStatModal(null)} onDownload={handleExport} />
      )}
    </div>
  );
}
