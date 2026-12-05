import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Smartphone, Wallet, Info, ArrowRight, Loader2, XCircle } from 'lucide-react';
import { BookingSummary } from '../components/BookingSummary';
import { useApp } from '../context/AppContext';
import { BookingRecord, PaymentMethod } from '../types';
import { storefront } from '../services/api';
import { openRazorpayCheckout } from '../services/razorpay';
import { calculateCartTotals, formatINR, validateCheckoutForm } from '../utils/marketplace';

export const CheckoutPage: React.FC = () => {
  const { cart, location, user, submitBooking, addToast, config } = useApp();

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [mobile, setMobile] = useState(user?.mobile ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [address, setAddress] = useState(
    location.addressLine ? `${location.addressLine}, ${location.locality}` : location.locality,
  );
  const [city, setCity] = useState(location.city);
  const [pinCode, setPinCode] = useState(location.pinCode);
  const [bookingNotes, setBookingNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_after_service');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [paymentFailure, setPaymentFailure] = useState<string | null>(null);

  const totals = calculateCartTotals(cart);
  const taxPercent = config?.taxPercent ?? 0;
  const taxAmount = Math.round((totals.demoSubtotal * taxPercent) / 100);
  const payableTotal = totals.demoSubtotal + taxAmount;
  const payableNow = paymentMethod !== 'cash_after_service' && payableTotal > 0 && totals.unpricedItemsCount === 0;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validation = validateCheckoutForm({
      customerName,
      mobile,
      email,
      address,
      city,
      pinCode,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const result = await storefront.createBooking({
        customer: {
          name: customerName.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          city: city.trim(),
          locality: location.locality,
          pinCode: pinCode.trim(),
          addressLine: address.trim(),
        },
        items: cart.map((item) => ({
          serviceSlug: item.serviceSlug,
          quantity: item.quantity,
          preferredDate: item.preferredDate,
          preferredSlot: item.preferredSlot,
          packageVariant: item.packageVariant,
          issueType: item.issueType,
          issueDescription: item.issueDescription,
          durationHours: item.durationHours,
          visitsCount: item.visitsCount,
          scheduleFrequency: item.scheduleFrequency,
          paintBrand: item.paintBrand,
          notes: item.notes,
        })),
        paymentMethod,
        notes: bookingNotes.trim() || undefined,
        location: { ...location, addressLine: address.trim(), pinCode: pinCode.trim(), city: city.trim() },
      });

      let paidReference: string | null = null;

      if (result.requiresPayment && result.order) {
        const description = `${result.booking.referenceNumber} — ${cart.length} service${cart.length > 1 ? 's' : ''}`;

        if (result.paymentMode === 'live' && result.keyId) {
          const outcome = await openRazorpayCheckout({
            keyId: result.keyId,
            orderId: result.order.id,
            amountPaise: result.order.amountPaise,
            currency: result.order.currency,
            description,
            prefill: {
              name: customerName.trim(),
              email: email.trim(),
              contact: mobile.trim(),
            },
          });

          if (outcome.ok) {
            await storefront.verifyPayment({
              bookingId: result.booking.id,
              ...outcome.response,
            });
            paidReference = result.booking.referenceNumber;
          } else {
            const reason = outcome.description ?? 'Payment not completed';
            await storefront
              .reportPaymentFailure({ razorpay_order_id: result.order.id, reason })
              .catch(() => undefined);
            setPaymentFailure(reason);
            const cancelled: BookingRecord = { ...result.booking, status: 'Cancelled', paymentStatus: 'failed' };
            submitBooking(cancelled, {
              title: 'Booking cancelled',
              description: `Payment not completed · Reference: ${cancelled.referenceNumber}`,
              variant: 'error',
            });
            setConfirmedBooking(cancelled);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setSubmitting(false);
            return;
          }
        } else if (import.meta.env.DEV) {
          await new Promise((resolve) => window.setTimeout(resolve, 900));
          await storefront.verifyPayment({
            bookingId: result.booking.id,
            razorpay_order_id: result.order.id,
            razorpay_payment_id: `pay_test_${Date.now().toString(36)}`,
            razorpay_signature: 'test-mode-signature',
          });
          paidReference = result.booking.referenceNumber;
        } else {
          throw new Error('Online payment gateway is temporarily unavailable. Please choose Cash After Service or try again shortly.');
        }
      }

      submitBooking(result.booking);
      setPaymentReference(paidReference);
      setConfirmedBooking(result.booking);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not place your booking. Please try again.');
      addToast('Booking failed', error instanceof Error ? error.message : undefined, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div
          className="rounded-3xl bg-white border border-[#153F2D]/25 p-6 sm:p-10 space-y-8 shadow-sm"
          data-testid="checkout-confirmation"
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                paymentFailure ? 'bg-red-50 text-red-700' : 'bg-[#EAF2E9] text-[#153F2D]'
              }`}
            >
              {paymentFailure ? <XCircle className="w-7 h-7" /> : <CheckCircle2 className="w-7 h-7" />}
            </div>
            <div>
              <p className="text-xs font-mono font-semibold text-[#245B40]">
                Booking Reference: {confirmedBooking.referenceNumber}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] mt-1">
                {paymentFailure
                  ? 'Payment Not Completed — Booking Cancelled'
                  : paymentReference
                    ? 'Payment Received, Booking Confirmed'
                    : confirmedBooking.hasUnpricedItems
                      ? 'Request Received — Quotation Being Prepared'
                      : 'Booking Request Received'}
              </h1>
              <p className="text-sm text-[#526258] mt-2 leading-relaxed">
                {paymentFailure
                  ? `${paymentFailure}. Since the payment was not completed, this booking has been cancelled and no slot has been reserved. Place the booking again whenever you are ready to pay.`
                  : paymentReference
                    ? 'Your payment has been captured and your booking is confirmed. Our team will reach out shortly to confirm the technician slot.'
                    : confirmedBooking.hasUnpricedItems
                      ? 'Some services in this booking are quoted after inspection. Our team will contact you with a quotation before any work begins.'
                      : confirmedBooking.paymentMethod === 'cash_after_service'
                        ? 'Your booking is with our scheduling team. We will call you to confirm the slot — payment is collected after the service.'
                        : 'Your booking is saved. Complete the payment from My Bookings to confirm the slot.'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F8F4] border border-[#E5EAE3] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#526258] block">Customer</span>
              <span className="font-semibold text-[#17231C]">{confirmedBooking.customerName}</span>
              <span className="text-xs text-[#526258] block tabular-nums">{confirmedBooking.mobile}</span>
            </div>
            <div>
              <span className="text-xs text-[#526258] block">Service Address</span>
              <span className="font-semibold text-[#17231C]">{confirmedBooking.address}</span>
              <span className="text-xs text-[#526258] block tabular-nums">
                {confirmedBooking.city} — {confirmedBooking.pinCode}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526258] block">Payment Method</span>
              <span className="font-semibold text-[#17231C]">
                {confirmedBooking.paymentMethod === 'upi' && 'UPI via Razorpay'}
                {confirmedBooking.paymentMethod === 'card' && 'Credit / Debit Card via Razorpay'}
                {confirmedBooking.paymentMethod === 'cash_after_service' && 'Cash After Service'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526258] block">
                {paymentReference ? 'Amount Paid' : 'Estimated Total'}
              </span>
              <span className="font-semibold text-[#17231C] tabular-nums">
                {confirmedBooking.totalPaise !== undefined
                  ? formatINR(confirmedBooking.totalPaise / 100)
                  : confirmedBooking.demoSubtotal > 0
                    ? formatINR(confirmedBooking.demoSubtotal)
                    : 'To be confirmed'}
              </span>
            </div>
          </div>

          <BookingSummary items={confirmedBooking.items} />

          <div className="flex flex-wrap gap-3">
            <Link
              to="/my-bookings"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
            >
              <span>View My Bookings</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="px-5 py-3 rounded-xl border border-[#E5EAE3] text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4]"
            >
              Explore More Services
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#17231C]">No items ready for checkout</h1>
        <p className="text-sm text-[#526258]">Add one or more services to your cart before proceeding to checkout.</p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
        >
          <span>Browse Services</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div>
        <p className="text-xs font-semibold text-[#245B40]">Secure Checkout</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
          Complete Your Booking
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleConfirm} noValidate className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#17231C]">Customer & Address Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Customer Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrors((p) => ({ ...p, customerName: '' }));
                  }}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.customerName && <p className="text-xs text-red-700 mt-1">{errors.customerName}</p>}
              </div>

              <div>
                <label htmlFor="co-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="co-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    setErrors((p) => ({ ...p, mobile: '' }));
                  }}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                />
                {errors.mobile && <p className="text-xs text-red-700 mt-1">{errors.mobile}</p>}
              </div>

              <div>
                <label htmlFor="co-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-address" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Complete Service Address *
                </label>
                <textarea
                  id="co-address"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setErrors((p) => ({ ...p, address: '' }));
                  }}
                  placeholder="Flat/House number, building, street, locality"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.address && <p className="text-xs text-red-700 mt-1">{errors.address}</p>}
              </div>

              <div>
                <label htmlFor="co-city" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  City *
                </label>
                <input
                  id="co-city"
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setErrors((p) => ({ ...p, city: '' }));
                  }}
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.city && <p className="text-xs text-red-700 mt-1">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="co-pin" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  PIN Code *
                </label>
                <input
                  id="co-pin"
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value.replace(/\D/g, ''));
                    setErrors((p) => ({ ...p, pinCode: '' }));
                  }}
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                />
                {errors.pinCode && <p className="text-xs text-red-700 mt-1">{errors.pinCode}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-notes" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Booking Notes (Optional)
                </label>
                <input
                  id="co-notes"
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Entry gate instructions, preferred contact time, pet notes..."
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17231C]">Payment Method</h2>
                <p className="text-xs text-[#526258] mt-0.5">
                  Online payments are processed securely through Razorpay.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'upi' as const, label: 'UPI', desc: 'GPay, PhonePe, BHIM', icon: Smartphone },
                { id: 'card' as const, label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard },
                { id: 'cash_after_service' as const, label: 'Cash After Service', desc: 'Pay upon completion', icon: Wallet },
              ].map(({ id, label, desc, icon: Icon }) => {
                const selected = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    aria-pressed={selected}
                    className={`text-left rounded-xl border p-4 space-y-1.5 transition-colors ${
                      selected
                        ? 'border-[#153F2D] bg-[#EAF2E9]'
                        : 'border-[#E5EAE3] bg-white hover:border-[#245B40]/50'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
                    <p className="text-sm font-bold text-[#17231C]">{label}</p>
                    <p className="text-xs text-[#526258]">{desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-3.5 flex items-start gap-2.5 text-xs text-[#526258]">
              <Info className="w-4 h-4 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {payableNow
                  ? `You will be redirected to Razorpay to pay ${formatINR(payableTotal)} (including GST).`
                  : 'No payment is collected now — our team will confirm the scope and price before work begins.'}
              </span>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-xl bg-[#F5C542] text-[#17231C] font-bold text-sm sm:text-base hover:bg-[#E5B32E] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {submitting
              ? 'Placing your booking…'
              : payableNow
                ? `Pay ${formatINR(payableTotal)} & Confirm Booking`
                : 'Confirm Booking'}
          </button>
        </form>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <BookingSummary items={cart} />
        </div>
      </div>
    </div>
  );
};
