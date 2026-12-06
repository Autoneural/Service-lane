import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { adminApi, formatINR, formatDateTime, formatDate } from '../../services/api';
import type { NoteDTO, OrderDetailResponse, PaymentDTO, TeamMember } from '../adminTypes';
import {
  BOOKING_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  LEAD_TYPE_LABELS,
} from '../adminTypes';
import { Badge, Button, ErrorState, Field, PageHeader, PageLoader, Panel, PanelHeader, inputClass } from '../components/ui';

const STATUS_FLOW = ['request_submitted', 'pending_review', 'quote_ready', 'confirmed', 'in_progress', 'completed', 'cancelled'];
const STATUS_LABELS: Record<string, string> = {
  request_submitted: 'Request Submitted',
  pending_review: 'Pending Review',
  quote_ready: 'Quote Ready',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const AdminOrderDetailPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [refundFor, setRefundFor] = useState<PaymentDTO | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');
  const [reload, setReload] = useState(0);

  const load = useCallback(() => {
    if (!orderId) return;
    setError('');
    adminApi
      .get<OrderDetailResponse>(`/admin/orders/${orderId}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load order'));
  }, [orderId]);

  useEffect(load, [load, reload]);
  useEffect(() => {
    adminApi
      .get<{ team: TeamMember[] }>('/admin/auth/team')
      .then((r) => setTeam(r.team))
      .catch(() => undefined);
  }, []);

  const patch = async (body: Record<string, unknown>) => {
    setSaving(true);
    try {
      await adminApi.patch(`/admin/orders/${orderId}`, body);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() || saving) return;
    setSaving(true);
    try {
      await adminApi.post(`/admin/orders/${orderId}/notes`, { body: note.trim() });
      setNote('');
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add note');
    } finally {
      setSaving(false);
    }
  };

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
      setReload((n) => n + 1);
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setSaving(false);
    }
  };

  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <PageLoader label="Loading order…" />;

  const { booking, customer, payments, notes, lead } = data;

  return (
    <div className="space-y-5">
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526258] hover:text-[#17231C]">
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to orders
      </Link>

      <PageHeader
        title={booking.referenceNumber}
        subtitle={`${booking.customerName} · ${booking.mobile} · placed ${formatDateTime(booking.createdAt)}`}
        actions={
          <Badge className={BOOKING_STATUS_STYLES[booking.statusLabel] ?? ''}>{booking.statusLabel}</Badge>
        }
      />

      {error && <ErrorState message={error} onRetry={() => setReload((n) => n + 1)} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Panel>
            <PanelHeader title="Booking items" />
            <div className="divide-y divide-[#E5EAE3]">
              {booking.items.map((item, index) => (
                <div key={`${item.serviceSlug}-${index}`} className="px-5 py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17231C]">{item.serviceName ?? item.serviceSlug}</p>
                    <p className="text-[11px] text-[#7A8A80] mt-0.5">
                      Qty {item.quantity}
                      {item.packageVariant ? ` · ${item.packageVariant}` : ''}
                      {item.preferredDate ? ` · ${formatDate(item.preferredDate)}` : ''}
                      {item.preferredSlot ? ` · ${item.preferredSlot}` : ''}
                    </p>
                    {item.issueDescription && (
                      <p className="text-xs text-[#526258] mt-1.5 bg-[#F7F8F4] rounded-lg p-2.5">{item.issueDescription}</p>
                    )}
                  </div>
                  <span className="text-sm font-bold tabular-nums shrink-0">
                    {typeof item.demoPrice === 'number' && item.demoPrice > 0
                      ? formatINR(
                          item.demoPrice *
                            item.quantity *
                            (item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1) *
                            100,
                        )
                      : 'To be quoted'}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-5 py-4 border-t border-[#E5EAE3] space-y-1.5 text-sm">
              <div className="flex justify-between text-[#526258]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(booking.subtotalPaise)}</span>
              </div>
              <div className="flex justify-between text-[#526258]">
                <span>Tax</span>
                <span className="tabular-nums">{formatINR(booking.taxPaise)}</span>
              </div>
              {booking.discountPaise > 0 && (
                <div className="flex justify-between text-[#526258]">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatINR(booking.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-[#17231C] pt-1.5 border-t border-[#E5EAE3]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(booking.totalPaise)}</span>
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Payments" />
            <div className="divide-y divide-[#E5EAE3]">
              {payments.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">No payment attempts yet.</p>}
              {payments.map((payment) => (
                <div key={payment.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17231C] tabular-nums">
                      {payment.razorpayPaymentId ?? payment.razorpayOrderId ?? payment.id}
                    </p>
                    <p className="text-[11px] text-[#7A8A80]">
                      {payment.method} · {formatDateTime(payment.createdAt)}
                      {payment.simulated ? ' · test mode' : ''}
                    </p>
                    {payment.failureReason && <p className="text-[11px] text-red-600 mt-0.5">{payment.failureReason}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold tabular-nums">{payment.amountFormatted}</span>
                    <Badge className={PAYMENT_STATUS_STYLES[payment.status] ?? ''}>
                      {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                    </Badge>
                    {(payment.status === 'captured' || payment.status === 'partially_refunded') && (
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setRefundFor(payment)}>
                        Refund
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={`Notes (${notes.length})`} />
            <div className="divide-y divide-[#E5EAE3]">
              {notes.length === 0 && <p className="px-5 py-6 text-xs text-[#7A8A80]">No internal notes yet.</p>}
              {notes.map((entry: NoteDTO) => (
                <div key={entry.id} className="px-5 py-3.5">
                  <p className="text-sm text-[#17231C] leading-relaxed">{entry.body}</p>
                  <p className="text-[11px] text-[#9AA79F] mt-1">
                    {entry.authorName} · {formatDateTime(entry.createdAt)}
                  </p>
                </div>
              ))}
            </div>
            <form onSubmit={addNote} className="px-5 py-4 border-t border-[#E5EAE3] flex gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add an internal note…"
                className={inputClass}
              />
              <Button type="submit" disabled={saving || !note.trim()}>
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Update status" />
            <div className="p-5 space-y-4">
              <Field label="Booking status" htmlFor="order-status">
                <select
                  id="order-status"
                  value={booking.status}
                  onChange={(e) => patch({ status: e.target.value })}
                  disabled={saving}
                  className={inputClass}
                >
                  {STATUS_FLOW.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Assigned to" htmlFor="order-assignee">
                <select
                  id="order-assignee"
                  value={booking.assignedTo ?? ''}
                  onChange={(e) => patch({ assignedTo: e.target.value })}
                  disabled={saving}
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {team.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="text-[11px] text-[#7A8A80]">
                Payment: {PAYMENT_STATUS_LABELS[booking.paymentStatus] ?? booking.paymentStatus} · last updated{' '}
                {formatDateTime(booking.updatedAt)}
              </p>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Customer" />
            <div className="p-5 space-y-3 text-sm">
              <div>
                <p className="text-[11px] text-[#7A8A80]">Name</p>
                <p className="font-semibold text-[#17231C]">{customer?.name ?? booking.customerName}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#7A8A80]">Mobile</p>
                <p className="tabular-nums text-[#17231C]">{customer?.mobile ?? booking.mobile}</p>
              </div>
              {customer?.email && (
                <div>
                  <p className="text-[11px] text-[#7A8A80]">Email</p>
                  <p className="text-[#17231C]">{customer.email}</p>
                </div>
              )}
              <div>
                <p className="text-[11px] text-[#7A8A80]">Address</p>
                <p className="text-[#17231C] leading-snug">
                  {booking.address}
                  <br />
                  {booking.city} — {booking.pinCode}
                </p>
              </div>
              {booking.bookingNotes && (
                <div>
                  <p className="text-[11px] text-[#7A8A80]">Customer note</p>
                  <p className="text-[#526258] bg-[#F7F8F4] rounded-lg p-2.5 text-xs">{booking.bookingNotes}</p>
                </div>
              )}
              <p className="text-[11px] text-[#9AA79F] pt-1 border-t border-[#E5EAE3]">
                Customer since {formatDate(customer?.createdAt ?? booking.createdAt)} ·{' '}
                {customer?.bookingsCount ?? 1} bookings
              </p>
            </div>
          </Panel>

          {lead && (
            <Panel>
              <PanelHeader title="Linked lead" />
              <div className="p-5 space-y-2 text-sm">
                <p className="font-semibold text-[#17231C]">{lead.referenceNumber}</p>
                <p className="text-xs text-[#526258]">
                  {LEAD_TYPE_LABELS[lead.type] ?? lead.type} · stage {lead.stage}
                </p>
                <p className="text-xs text-[#526258]">{lead.summary}</p>
                <Link to={`/admin/leads?q=${encodeURIComponent(lead.referenceNumber)}`} className="inline-block text-xs font-semibold text-[#153F2D] hover:underline">
                  Open in CRM →
                </Link>
              </div>
            </Panel>
          )}
        </div>
      </div>

      {refundFor && (() => {
        const remainingRupees = Math.max(1, (refundFor.amountPaise - refundFor.refundAmountPaise) / 100);
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#17231C]/45" onClick={() => { setRefundError(''); setRefundFor(null); }} aria-hidden="true" />
          <form
            onSubmit={submitRefund}
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-refund-title"
            className="relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div>
              <h2 id="order-refund-title" className="text-sm font-bold text-[#17231C]">Refund payment</h2>
              <p className="text-[11px] text-[#7A8A80] mt-0.5">
                {refundFor.amountFormatted} captured · {refundFor.razorpayPaymentId ?? refundFor.id}
              </p>
            </div>
            {refundError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {refundError}
              </p>
            )}
            <Field label="Refund amount (₹)" htmlFor="refund-amount">
              <input
                id="refund-amount"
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
            <Field label="Reason" htmlFor="refund-reason">
              <input
                id="refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. partial goodwill refund"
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