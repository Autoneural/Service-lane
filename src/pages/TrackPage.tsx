import React, { useState } from 'react';
import { Search, MapPin, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead, buildBreadcrumbSchema } from '../components/SeoHead';
import { storefront, formatDate, formatINR, type TrackedPayment } from '../services/api';
import type { BookingRecord } from '../types';

const STATUS_STEPS = ['Request Submitted', 'Confirmed', 'In Progress', 'Completed'];

const PAYMENT_LABEL: Record<string, string> = {
  paid: 'Paid',
  pending: 'Payment initiated',
  unpaid: 'Payable on completion',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
  failed: 'Payment attempt failed',
};

const STATUS_STYLE: Record<string, string> = {
  'Request Submitted': 'text-[#153F2D] bg-[#EAF2E9]',
  'Pending Review': 'text-amber-900 bg-[#F5C542]/35',
  'Quote Ready': 'text-[#153F2D] bg-[#F5C542]/50',
  Confirmed: 'text-[#153F2D] bg-[#EAF2E9]',
  'In Progress': 'text-[#153F2D] bg-[#EAF2E9]',
  Completed: 'text-[#245B40] bg-[#EAF2E9]',
  Cancelled: 'text-red-800 bg-red-50',
};

export const TrackPage: React.FC = () => {
  const { addToast } = useApp();
  const [reference, setReference] = useState('');
  const [mobile, setMobile] = useState('');
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [payments, setPayments] = useState<TrackedPayment[]>([]);
  const [error, setError] = useState('');
  const [looking, setLooking] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || mobile.trim().length !== 10) {
      setError('Enter your booking reference and the 10-digit mobile number used to book.');
      return;
    }
    setError('');
    setLooking(true);
    try {
      const result = await storefront.trackBooking(reference.trim(), mobile.trim());
      setBooking(result.booking);
      setPayments(result.payments ?? []);
    } catch (err) {
      setBooking(null);
      setError(err instanceof Error ? err.message : 'No booking found for those details.');
    } finally {
      setLooking(false);
    }
  };

  const cancel = async () => {
    if (!booking) return;
    setCancelling(true);
    try {
      const result = await storefront.cancelBooking(booking.referenceNumber, mobile.trim());
      setBooking(result.booking);
      addToast('Booking cancelled', `${booking.referenceNumber} has been cancelled.`, 'info');
    } catch (err) {
      addToast('Could not cancel booking', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const stepIndex = booking ? STATUS_STEPS.indexOf(booking.status) : -1;
  const cancellable =
    booking && booking.status !== 'Cancelled' && booking.status !== 'Completed' && booking.paymentStatus !== 'paid';

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <SeoHead
        title="Track Your ServiceLane Booking"
        description="Check live visit status, schedule updates, and payment confirmation for your ServiceLane booking using your reference number and registered mobile number."
        canonicalPath="/track"
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Track Booking', path: '/track' },
          ]),
        ]}
      />
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-semibold text-[#245B40]">Order Tracking</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C]">
          Track Your Booking
        </h1>
        <p className="text-sm sm:text-base text-[#526258] leading-relaxed">
          Enter the reference number from your confirmation message along with the mobile number you booked with.
        </p>
      </div>

      <form onSubmit={lookup} className="max-w-2xl rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-[#17231C]">Booking Reference</span>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              placeholder="SL-BK-2612-4590"
              className="w-full px-4 py-3 rounded-xl border border-[#E5EAE3] bg-[#FAFBF9] text-sm font-mono focus:outline-none focus:border-[#245B40]"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-[#17231C]">Mobile Number</span>
            <input
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputMode="numeric"
              placeholder="10-digit mobile number"
              className="w-full px-4 py-3 rounded-xl border border-[#E5EAE3] bg-[#FAFBF9] text-sm focus:outline-none focus:border-[#245B40]"
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={looking}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors disabled:opacity-60"
        >
          <Search className="w-4 h-4" />
          {looking ? 'Searching…' : 'Track Booking'}
        </button>
      </form>

      {booking && (
        <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5EAE3]">
            <div>
              <p className="font-mono text-sm font-semibold text-[#245B40]">{booking.referenceNumber}</p>
              <p className="text-xs text-[#526258] mt-1">
                Booked {formatDate(booking.createdAt)} · {booking.customerName}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLE[booking.status] ?? 'text-[#17231C] bg-[#F1F4EF]'}`}>
              {booking.status}
            </span>
          </div>

          {booking.status !== 'Cancelled' && stepIndex >= 0 && (
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STATUS_STEPS.map((step, i) => (
                <li key={step} className="space-y-2">
                  <div className={`h-1.5 rounded-full ${i <= stepIndex ? 'bg-[#153F2D]' : 'bg-[#E5EAE3]'}`} />
                  <p className={`text-xs font-semibold ${i <= stepIndex ? 'text-[#17231C]' : 'text-[#7A8A80]'}`}>{step}</p>
                </li>
              ))}
            </ol>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#7A8A80] uppercase tracking-wide">Service Address</p>
              <p className="flex items-start gap-2 text-[#17231C]">
                <MapPin className="w-4 h-4 mt-0.5 text-[#245B40] shrink-0" />
                <span>{booking.address}</span>
              </p>
              <p className="text-xs font-semibold text-[#7A8A80] uppercase tracking-wide pt-2">Services</p>
              <ul className="space-y-1.5">
                {booking.items.map((item, idx) => (
                  <li key={`${item.cartItemId ?? item.serviceSlug}-${idx}`} className="flex justify-between gap-3 text-[#526258]">
                    <span>
                      {item.serviceName}
                      {item.quantity > 1 ? ` × ${item.quantity}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#7A8A80] uppercase tracking-wide">Payment</p>
              <p className="text-[#17231C]">
                {payments.length > 0
                  ? formatINR(payments[0].amountPaise)
                  : formatINR(booking.totalPaise ?? Math.round(booking.demoSubtotal * 100))}
                <span className="text-xs text-[#526258] ml-2">
                  {PAYMENT_LABEL[booking.paymentStatus ?? 'unpaid']}
                </span>
              </p>
              {payments.map((p) => {
                const detail = [p.method, p.razorpayPaymentId].filter((part) => part && part !== 'unknown');
                return (
                  <p key={p.id} className="text-xs text-[#526258]">
                    {detail.length > 0 ? `${detail.join(' · ')} — ` : ''}
                    {p.status === 'failed' ? 'attempt on ' : 'paid on '}
                    {formatDate(p.createdAt)}
                  </p>
                );
              })}
              {cancellable && (
                <button
                  onClick={cancel}
                  disabled={cancelling}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4" />
                  {cancelling ? 'Cancelling…' : 'Cancel Booking'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
