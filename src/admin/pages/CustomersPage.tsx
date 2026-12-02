import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminApi, formatINR, formatDate } from '../../services/api';
import type { CustomerDetailResponse, CustomerDTO, CustomersResponse } from '../adminTypes';
import { BOOKING_STATUS_STYLES, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_STYLES } from '../adminTypes';
import { Badge, EmptyState, ErrorState, PageHeader, PageLoader, Pagination, Panel, inputClass } from '../components/ui';

export const AdminCustomersPage: React.FC = () => {
  const [data, setData] = useState<CustomersResponse | null>(null);
  const [detail, setDetail] = useState<CustomerDetailResponse | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (query) params.set('q', query);
    adminApi
      .get<CustomersResponse>(`/admin/customers?${params}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load customers'));
  }, [page, query]);

  useEffect(load, [load]);

  const openCustomer = (id: string) => {
    setDetail(null);
    adminApi
      .get<CustomerDetailResponse>(`/admin/customers/${id}`)
      .then(setDetail)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load customer'));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        subtitle={data ? `${data.pagination.total} customers on the platform` : 'Everyone who has booked or enquired.'}
      />

      <Panel>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
          className="flex items-center gap-3 px-5 py-4 border-b border-[#E5EAE3]"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA79F]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, email or city"
              className={`${inputClass} pl-9`}
            />
          </div>
          <button type="submit" className="rounded-xl bg-[#153F2D] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#245B40]">
            Search
          </button>
        </form>

        {error && (
          <div className="p-5">
            <ErrorState message={error} onRetry={load} />
          </div>
        )}
        {!data && !error && <PageLoader />}
        {data && data.customers.length === 0 && <EmptyState title="No customers found" />}

        {data && data.customers.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-[#7A8A80] border-b border-[#E5EAE3]">
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">City</th>
                    <th className="px-5 py-3 font-semibold text-right">Bookings</th>
                    <th className="px-5 py-3 font-semibold text-right">Lifetime value</th>
                    <th className="px-5 py-3 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE3]">
                  {data.customers.map((customer: CustomerDTO) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-[#F7F8F4] transition-colors cursor-pointer"
                      onClick={() => openCustomer(customer.id)}
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#17231C]">{customer.name}</p>
                        <p className="text-[11px] text-[#7A8A80] tabular-nums">
                          {customer.mobile}
                          {customer.email ? ` · ${customer.email}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#526258]">{customer.city || '—'}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums">{customer.bookingsCount}</td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                        {formatINR(customer.lifetimeValuePaise)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#7A8A80]">{formatDate(customer.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
          </>
        )}
      </Panel>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#17231C]/45" onClick={() => setDetail(null)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={detail.customer.name}
            className="relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#E5EAE3]">
              <div>
                <p className="text-sm font-bold text-[#17231C]">{detail.customer.name}</p>
                <p className="text-[11px] text-[#7A8A80] tabular-nums">
                  {detail.customer.mobile}
                  {detail.customer.email ? ` · ${detail.customer.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close"
                className="text-xs font-semibold text-[#526258] hover:text-[#17231C]"
              >
                Close
              </button>
            </div>

            <div className="px-5 py-4 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F7F8F4] p-3">
                  <p className="text-[11px] text-[#7A8A80]">Bookings</p>
                  <p className="font-bold text-lg tabular-nums">{detail.customer.bookingsCount}</p>
                </div>
                <div className="rounded-xl bg-[#F7F8F4] p-3">
                  <p className="text-[11px] text-[#7A8A80]">Lifetime value</p>
                  <p className="font-bold text-lg tabular-nums">{formatINR(detail.customer.lifetimeValuePaise)}</p>
                </div>
                <div className="rounded-xl bg-[#F7F8F4] p-3">
                  <p className="text-[11px] text-[#7A8A80]">Joined</p>
                  <p className="font-bold text-lg">{formatDate(detail.customer.createdAt)}</p>
                </div>
              </div>

              {detail.customer.addressLine && (
                <p className="text-xs text-[#526258]">
                  {detail.customer.addressLine}
                  {detail.customer.locality ? `, ${detail.customer.locality}` : ''} · {detail.customer.city}{' '}
                  {detail.customer.pinCode}
                </p>
              )}

              <div>
                <p className="text-xs font-bold text-[#17231C] mb-2">Bookings</p>
                <div className="divide-y divide-[#E5EAE3] border border-[#E5EAE3] rounded-xl">
                  {detail.bookings.length === 0 && <p className="px-4 py-3 text-xs text-[#7A8A80]">No bookings yet.</p>}
                  {detail.bookings.map((booking) => (
                    <div key={booking.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#153F2D]">{booking.referenceNumber}</p>
                        <p className="text-[11px] text-[#7A8A80]">{formatDate(booking.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tabular-nums">{formatINR(booking.totalPaise)}</span>
                        <Badge className={BOOKING_STATUS_STYLES[booking.statusLabel] ?? ''}>{booking.statusLabel}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#17231C] mb-2">Payments</p>
                <div className="divide-y divide-[#E5EAE3] border border-[#E5EAE3] rounded-xl">
                  {detail.payments.length === 0 && <p className="px-4 py-3 text-xs text-[#7A8A80]">No payments yet.</p>}
                  {detail.payments.map((payment) => (
                    <div key={payment.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <p className="text-xs text-[#526258] font-mono">
                        {payment.razorpayPaymentId ?? payment.id}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tabular-nums">{payment.amountFormatted}</span>
                        <Badge className={PAYMENT_STATUS_STYLES[payment.status] ?? ''}>
                          {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {detail.leads.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#17231C] mb-2">Leads</p>
                  <div className="divide-y divide-[#E5EAE3] border border-[#E5EAE3] rounded-xl">
                    {detail.leads.map((lead) => (
                      <div key={lead.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-mono font-semibold">{lead.referenceNumber}</p>
                          <p className="text-[11px] text-[#7A8A80]">{lead.summary}</p>
                        </div>
                        <Badge className="bg-sky-50 text-sky-700 border-sky-200">{lead.stage}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};