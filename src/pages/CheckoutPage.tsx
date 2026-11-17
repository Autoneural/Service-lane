import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Smartphone, Wallet, Info, ArrowRight } from 'lucide-react';
import { BookingSummary } from '../components/BookingSummary';
import { useApp } from '../context/AppContext';
import { BookingRecord, PaymentMethod } from '../types';
import { calculateCartTotals, formatINR, generateReferenceId, validateCheckoutForm } from '../utils/marketplace';

export const CheckoutPage: React.FC = () => {
  const { cart, location, user, submitBooking } = useApp();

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
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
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

    const totals = calculateCartTotals(cart);
    const record: BookingRecord = {
      id: `bk-${Date.now()}`,
      referenceNumber: generateReferenceId('BK'),
      createdAt: new Date().toISOString(),
      status: 'Request Submitted',
      customerName: customerName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      address: address.trim(),
      pinCode: pinCode.trim(),
      city: city.trim(),
      bookingNotes: bookingNotes.trim() || undefined,
      paymentMethod,
      items: cart,
      demoSubtotal: totals.demoSubtotal,
      hasUnpricedItems: totals.unpricedItemsCount > 0,
    };

    submitBooking(record);
    setConfirmedBooking(record);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (confirmedBooking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div
          className="rounded-3xl bg-white border border-[#153F2D]/25 p-6 sm:p-10 space-y-8 shadow-sm"
          data-testid="checkout-confirmation"
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-mono font-semibold text-[#245B40]">
                Demo Booking Reference: {confirmedBooking.referenceNumber}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] mt-1">
                Booking Request Recorded (Demo Mode)
              </h1>
              <p className="text-sm text-[#526258] mt-2 leading-relaxed">
                This frontend prototype has saved your booking locally in your browser so you can review it under My Bookings. No real payment was collected and no live technician has been dispatched.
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
              <span className="text-xs text-[#526258] block">Demo Payment Selection</span>
              <span className="font-semibold text-[#17231C]">
                {confirmedBooking.paymentMethod === 'upi' && 'UPI (Demo UI)'}
                {confirmedBooking.paymentMethod === 'card' && 'Credit / Debit Card (Demo UI)'}
                {confirmedBooking.paymentMethod === 'cash_after_service' && 'Cash After Service (Demo UI)'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526258] block">Demo Estimate Total</span>
              <span className="font-semibold text-[#17231C] tabular-nums">
                {confirmedBooking.demoSubtotal > 0 ? formatINR(confirmedBooking.demoSubtotal) : 'To be confirmed'}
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
        <p className="text-xs font-semibold text-[#245B40]">Frontend Demonstration Checkout</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
          Complete Your Booking
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleConfirm} noValidate className="lg:col-span-7 space-y-6">
          {/* Customer Details */}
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

          {/* Demo Payment Selection UI */}
          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17231C]">
                  Payment Method (Demonstration UI)
                </h2>
                <p className="text-xs text-[#526258] mt-0.5">
                  Demonstration functionality only — no real payment is processed until a live payment gateway is connected.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'upi' as const, label: 'UPI (Demo)', desc: 'GPay, PhonePe, BHIM', icon: Smartphone },
                { id: 'card' as const, label: 'Card (Demo)', desc: 'Credit or Debit card', icon: CreditCard },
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
                Demo checkout does not collect real card numbers or bank credentials. Clicking confirm stores your booking locally for demonstration.
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 px-6 rounded-xl bg-[#F5C542] text-[#17231C] font-bold text-sm sm:text-base hover:bg-[#E5B32E] transition-colors"
          >
            Confirm Demo Booking
          </button>
        </form>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <BookingSummary items={cart} />
        </div>
      </div>
    </div>
  );
};
