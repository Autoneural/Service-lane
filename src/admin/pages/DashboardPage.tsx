import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CircleAlert, CheckSquare } from 'lucide-react';
import { adminApi, formatINR, formatDateTime, timeAgo } from '../../services/api';
import type { DashboardResponse } from '../adminTypes';
import { BOOKING_STATUS_STYLES, LEAD_STAGE_STYLES, PAYMENT_STATUS_LABELS, LEAD_TYPE_LABELS } from '../adminTypes';
import { Badge, BarChart, ErrorState, Panel, PanelHeader, PageHeader, PageLoader, StatCard } from '../components/ui';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  const load = useCallback(() => {
    setError('');
    adminApi
      .get<DashboardResponse>('/admin/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load dashboard'));
  }, []);

  useEffect(load, [load, reload]);

  if (error) return <ErrorState message={error} onRetry={() => setReload((n) => n + 1)} />;
  if (!data) return <PageLoader label="Loading dashboard…" />;

  const { kpis } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Orders, revenue and pipeline across the marketplace."
        actions={
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#153F2D] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#245B40]"
          >
            View orders
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Orders today" value={String(kpis.ordersToday)} hint={`${kpis.orders7d} in last 7 days`} />
        <StatCard label="Revenue (30d)" value={formatINR(kpis.revenue30dPaise)} hint={`${formatINR(kpis.revenueAllTimePaise)} all time`} accent />
        <StatCard label="New leads" value={String(kpis.leadsNew)} hint={`${formatINR(kpis.pipelineValuePaise)} pipeline`} />
        <StatCard label="Unpaid bookings" value={String(kpis.unpaidBookings)} hint={`${kpis.pendingPayments} payment attempts pending`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Revenue — last 14 days" />
          <BarChart
            points={data.revenueSeries.map((p) => ({ label: p.label, value: p.revenuePaise }))}
            format={formatINR}
          />
        </Panel>

        <Panel>
          <PanelHeader title="Orders by status" />
          <div className="p-5 space-y-3">
            {data.ordersByStatus.map((row) => {
              const max = Math.max(...data.ordersByStatus.map((r) => r.count), 1);
              return (
                <div key={row.status}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#526258] font-medium">{row.label}</span>
                    <span className="font-bold text-[#17231C] tabular-nums">{row.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F0F2EC] overflow-hidden">
                    <div className="h-full rounded-full bg-[#153F2D]" style={{ width: `${(row.count / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
            {data.ordersByStatus.every((r) => r.count === 0) && (
              <p className="text-xs text-[#7A8A80]">No orders yet.</p>
            )}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Recent orders"
            action={
              <Link to="/admin/orders" className="text-xs font-semibold text-[#153F2D] hover:underline">
                View all
              </Link>
            }
          />
          <div className="divide-y divide-[#E5EAE3]">
            {data.recentOrders.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">No orders yet.</p>}
            {data.recentOrders.map((order) => (
              <Link
                key={order.id}
                to={`/admin/orders/${order.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F7F8F4] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#17231C] truncate">{order.customerName}</p>
                  <p className="text-[11px] text-[#7A8A80] font-mono">{order.referenceNumber}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold tabular-nums text-[#17231C]">{formatINR(order.totalPaise)}</span>
                  <Badge className={BOOKING_STATUS_STYLES[order.statusLabel] ?? 'bg-gray-50 text-gray-600 border-gray-200'}>
                    {order.statusLabel}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Pipeline" />
          <div className="p-5 space-y-2.5">
            {data.leadsByStage.map((row) => (
              <div key={row.stage} className="flex items-center justify-between text-xs">
                <Badge className={LEAD_STAGE_STYLES[row.stage] ?? 'bg-gray-50 text-gray-600 border-gray-200'}>
                  {row.stage}
                </Badge>
                <span className="tabular-nums text-[#526258]">
                  {row.count} · {formatINR(row.valuePaise)}
                </span>
              </div>
            ))}
            {data.leadsByStage.length === 0 && <p className="text-xs text-[#7A8A80]">No leads yet.</p>}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel>
          <PanelHeader title="Open tasks" />
          <div className="divide-y divide-[#E5EAE3]">
            {data.tasks.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">All clear — no open tasks.</p>}
            {data.tasks.slice(0, 6).map((task) => (
              <div key={task.id} className="px-5 py-3.5 flex items-start gap-2.5">
                <CheckSquare className="w-4 h-4 text-[#7A8A80] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm text-[#17231C] font-medium leading-snug">{task.title}</p>
                  <p className="text-[11px] text-[#7A8A80] mt-0.5">
                    {task.assigneeName ?? 'Unassigned'}
                    {task.dueDate ? ` · due ${formatDateTime(task.dueDate)}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Recent leads" />
          <div className="divide-y divide-[#E5EAE3]">
            {data.recentLeads.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">No leads yet.</p>}
            {data.recentLeads.slice(0, 6).map((lead) => (
              <Link key={lead.id} to="/admin/leads" className="block px-5 py-3.5 hover:bg-[#F7F8F4] transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#17231C] truncate">{lead.name}</p>
                  <Badge className={LEAD_STAGE_STYLES[lead.stage] ?? ''}>{lead.stage}</Badge>
                </div>
                <p className="text-[11px] text-[#7A8A80] mt-0.5">
                  {LEAD_TYPE_LABELS[lead.type] ?? lead.type} · {lead.mobile}
                </p>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Activity" />
          <div className="divide-y divide-[#E5EAE3]">
            {data.activity.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">No activity yet.</p>}
            {data.activity.map((entry) => (
              <div key={entry.id} className="px-5 py-3 flex items-start gap-2.5">
                <CircleAlert className="w-3.5 h-3.5 text-[#153F2D] shrink-0 mt-1" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#17231C] leading-snug">
                    <span className="font-semibold">{entry.actorName}</span> · {entry.action.replace(/_/g, ' ')}
                  </p>
                  <p className="text-[10px] text-[#9AA79F] mt-0.5">{timeAgo(entry.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <p className="text-[11px] text-[#9AA79F]">
        {kpis.simulatedPayments > 0 ? `${kpis.simulatedPayments} simulated payments · ` : ''}
        Refunds to date {formatINR(kpis.refundedPaise)} · {PAYMENT_STATUS_LABELS.paid} bookings {kpis.orders30d} (30d)
      </p>
    </div>
  );
};