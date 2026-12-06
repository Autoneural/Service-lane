import React, { useCallback, useEffect, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { adminApi, formatINR, formatDateTime } from '../../services/api';
import type { PaymentDTO, PaymentsResponse } from '../adminTypes';
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_STYLES } from '../adminTypes';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  PageLoader,
  Pagination,
  Panel,
  StatCard,
  inputClass,
} from '../components/ui';

const STATUS_FILTERS = ['all', 'captured', 'created', 'failed', 'refunded', 'partially_refunded'];

export const AdminPaymentsPage: React.FC = () => {
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [refundFor, setRefundFor] = useState<PaymentDTO | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (query) params.set('q', query);
    if (status !== 'all') params.set('status', status);
    adminApi
      .get<PaymentsResponse>(`/admin/payments?${params}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load payments'));
  }, [page, query, status]);

  useEffect(load, [load]);

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundFor) return;
    setRefundError('');
    setSaving(true);
    try {
      await adminApi.post(`/admin/payments/${refundFor.id}/refund`, {
        amountPaise: Math.round(Number(refundAmount) * 100),
        reason: refundReason.trim() || undefined,
      });
      setRefundFor(null);
      setRefundAmount('');
      setRefundReason('');
      load();
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        subtitle={
          data
            ? `${data.mode === 'simulated' ? 'Test mode — no live money moves' : 'Live Razorpay mode'} · ${data.pagination.total} transactions`
            : 'Razorpay transactions, captures and refunds.'
        }
      />

      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Captured" value={formatINR(data.totals.capturedPaise)} accent />
          <StatCard label="Refunded" value={formatINR(data.totals.refundedPaise)} />
          <StatCard label="Net" value={formatINR(data.totals.capturedPaise - data.totals.refundedPaise)} />
          <StatCard label="Mode" value={data.mode === 'simulated' ? 'Test' : 'Live'} hint={data.mode === 'simulated' ? 'Add keys to go live' : 'Razorpay connected'} />
        </div>
      )}

      <Panel>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
          className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#E5EAE3]"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA79F]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search payment id, order id, reference or customer"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${inputClass} w-auto`}
          >
            {STATUS_FILTERS.map((value) => (
              <option key={value} value={value}>
                {value === 'all' ? 'All statuses' : PAYMENT_STATUS_LABELS[value] ?? value}
              </option>
            ))}
          </select>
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
        {data && data.payments.length === 0 && <EmptyState title="No payments found" />}

        {data && data.payments.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-[#7A8A80] border-b border-[#E5EAE3]">
                    <th className="px-5 py-3 font-semibold">Payment</th>
                    <th className="px-5 py-3 font-semibold">Booking</th>
                    <th className="px-5 py-3 font-semibold">Method</th>
                    <th className="px-5 py-3 font-semibold text-right">Amount</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Created</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE3]">
                  {data.payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-[#F7F8F4] transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold text-[#153F2D]">
                          {payment.razorpayPaymentId ?? payment.id}
                        </p>
                        <p className="text-[11px] text-[#7A8A80] font-mono">{payment.razorpayOrderId ?? '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-mono font-semibold">{payment.bookingReference}</p>
                        <p className="text-[11px] text-[#7A8A80]">{payment.customerName}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#526258]">
                        {payment.method}
                        {payment.simulated && <span className="text-[#9AA79F]"> · test</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold tabular-nums">
                        {payment.amountFormatted}
                        {payment.refundAmountPaise > 0 && (
                          <span className="block text-[11px] font-normal text-orange-600">
                            −{formatINR(payment.refundAmountPaise)} refunded
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge className={PAYMENT_STATUS_STYLES[payment.status] ?? ''}>
                          {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                        </Badge>
                        {payment.failureReason && (
                          <span className="block text-[11px] text-red-600 mt-1 max-w-[180px]">{payment.failureReason}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-[11px] text-[#7A8A80] tabular-nums">
                        {formatDateTime(payment.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {(payment.status === 'captured' || payment.status === 'partially_refunded') && (
                          <Button
                            variant="secondary"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => {
                              setRefundFor(payment);
                              setRefundAmount('');
                              setRefundReason('');
                            }}
                          >
                            <RotateCcw className="w-3 h-3" />
                            Refund
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
          </>
        )}
      </Panel>

      {refundFor && (() => {
        const remainingRupees = Math.max(1, (refundFor.amountPaise - refundFor.refundAmountPaise) / 100);
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#17231C]/45" onClick={() => { setRefundError(''); setRefundFor(null); }} aria-hidden="true" />
          <form
            onSubmit={submitRefund}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pay-refund-title"
            className="relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div>
              <h2 id="pay-refund-title" className="text-sm font-bold text-[#17231C]">Refund payment</h2>
              <p className="text-[11px] text-[#7A8A80] mt-0.5">
                {refundFor.amountFormatted} captured · {refundFor.bookingReference}
              </p>
            </div>
            {refundError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {refundError}
              </p>
            )}
            <Field label="Refund amount (₹)" htmlFor="pay-refund-amount">
              <input
                id="pay-refund-amount"
                type="number"
                min="1"
                max={remainingRupees}
                step="1"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder={String(remainingRupees)}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Reason" htmlFor="pay-refund-reason">
              <input
                id="pay-refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. service not delivered"
                className={inputClass}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => { setRefundError(''); setRefundFor(null); }}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={saving}>
                {saving ? 'Processing…' : 'Issue refund'}
              </Button>
            </div>
          </form>
        </div>
        );
      })()}
    </div>
  );
};