import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowUpRight } from 'lucide-react';
import { adminApi, formatINR, formatDate } from '../../services/api';
import type { BookingDTO, OrdersResponse } from '../adminTypes';
import { BOOKING_STATUS_STYLES, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_STYLES } from '../adminTypes';
import { Badge, EmptyState, ErrorState, PageHeader, PageLoader, Pagination, Panel, inputClass } from '../components/ui';

const STATUS_OPTIONS = [
  'all',
  'request_submitted',
  'pending_review',
  'quote_ready',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
];

const STATUS_LABELS: Record<string, string> = {
  all: 'All statuses',
  request_submitted: 'Request Submitted',
  pending_review: 'Pending Review',
  quote_ready: 'Quote Ready',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const AdminOrdersPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<OrdersResponse | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('q') ?? '');

  const status = params.get('status') ?? 'all';
  const page = Number(params.get('page') ?? 1) || 1;

  const load = useCallback(() => {
    setError('');
    const query = new URLSearchParams({ page: String(page), limit: '25' });
    if (status !== 'all') query.set('status', status);
    const q = params.get('q');
    if (q) query.set('q', q);

    adminApi
      .get<OrdersResponse>(`/admin/orders?${query}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load orders'));
  }, [page, status, params]);

  useEffect(load, [load]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === '' || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', search.trim());
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        subtitle={data ? `${data.pagination.total} bookings · ${formatINR(data.totals.totalPaise)} total value` : 'All marketplace bookings.'}
      />

      <Panel>
        <form onSubmit={submitSearch} className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#E5EAE3]">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA79F]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, name, mobile or email"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={status}
            onChange={(e) => updateParam('status', e.target.value)}
            className={`${inputClass} w-auto`}
          >
            {STATUS_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-[#153F2D] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#245B40]"
          >
            Search
          </button>
        </form>

        {error && (
          <div className="p-5">
            <ErrorState message={error} onRetry={load} />
          </div>
        )}
        {!data && !error && <PageLoader />}
        {data && data.bookings.length === 0 && (
          <EmptyState title="No bookings found" description="Try a different search or clear the status filter." />
        )}

        {data && data.bookings.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-[#7A8A80] border-b border-[#E5EAE3]">
                    <th className="px-5 py-3 font-semibold">Reference</th>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold text-right">Total</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Payment</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE3]">
                  {data.bookings.map((order: BookingDTO) => (
                    <tr key={order.id} className="hover:bg-[#F7F8F4] transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#153F2D]">{order.referenceNumber}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#17231C]">{order.customerName}</p>
                        <p className="text-[11px] text-[#7A8A80] tabular-nums">{order.mobile}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#526258] tabular-nums">{formatDate(order.createdAt)}</td>
                      <td className="px-5 py-3.5 text-right font-bold tabular-nums">{formatINR(order.totalPaise)}</td>
                      <td className="px-5 py-3.5">
                        <Badge className={BOOKING_STATUS_STYLES[order.statusLabel] ?? ''}>{order.statusLabel}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge className={PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ''}>
                          {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:underline"
                        >
                          Open
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.pagination.page}
              pages={data.pagination.pages}
              total={data.pagination.total}
              onChange={(next) => updateParam('page', String(next))}
            />
          </>
        )}
      </Panel>
    </div>
  );
};