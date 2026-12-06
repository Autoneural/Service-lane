import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Smartphone,
  Wallet,
  Info,
  ArrowRight,
  Loader2,
  XCircle,
  Lock,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { BookingSummary } from '../components/BookingSummary';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { BookingRecord, PaymentMethod } from '../types';
import { customerApi, storefront } from '../services/api';
import { openRazorpayCheckout } from '../services/razorpay';
import { calculateCartTotals, formatINR, formatPaiseINR, validateCheckoutForm } from '../utils/marketplace';

export const CheckoutPage: React.FC = () => {
  const { cart, location, user, savedAddresses, submitBooking, applyCustomerSession, addToast, config } = useApp();

  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [mobile, setMobile] = useState(user?.mobile ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [address, setAddress] = useState(defaultAddr?.addressLine ?? location.addressLine ?? '');
  const [locality, setLocality] = useState(defaultAddr?.locality ?? location.locality ?? '');
  const [landmark, setLandmark] = useState(location.landmark ?? '');
  const [city, setCity] = useState(defaultAddr?.city ?? location.city ?? 'Kolkata');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode ?? location.pinCode ?? '');
  const [saveAddress, setSaveAddress] = useState(true);
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [bookingNotes, setBookingNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [paymentFailure, setPaymentFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name);
    setMobile((prev) => prev || user.mobile);
    setEmail((prev) => prev || user.email);
  }, [user]);

  useEffect(() => {
    if (savedAddresses.length === 0) return;
    const preferred = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
    setAddress((prev) => prev || preferred.addressLine || '');
    setLocality((prev) => prev || preferred.locality || '');
    setCity((prev) => prev || preferred.city || 'Kolkata');
    setPinCode((prev) => prev || preferred.pinCode || '');
  }, [savedAddresses]);

  const totals = calculateCartTotals(cart);
  const taxPercent = config?.taxPercent ?? 0;
  const subtotalPaise = Math.round(totals.demoSubtotal * 100);
  const taxPaise = Math.round((subtotalPaise * taxPercent) / 100);
  const payableTotalPaise = subtotalPaise + taxPaise;
  const payableNow = paymentMethod !== 'cash_after_service' && payableTotalPaise > 0 && totals.unpricedItemsCount === 0;

  const refreshCustomerSession = () => {
    customerApi.me().then((bundle) => applyCustomerSession(bundle, null)).catch(() => undefined);
  };

  const runRazorpayModal = async (params: {
    booking: BookingRecord;
    order: { id: string; amountPaise: number; currency: string };
    keyId: string;
    paymentMode: 'live' | 'simulated';
    serviceCount: number;
    contact: { name: string; email: string; mobile: string };
  }): Promise<{ paidRef: string | null; failureMessage: string | null }> => {
    const description = `${params.booking.referenceNumber} — ${params.serviceCount} service${params.serviceCount > 1 ? 's' : ''}`;

    if (params.paymentMode === 'live' && params.keyId) {
      const outcome = await openRazorpayCheckout({
        keyId: params.keyId,
        orderId: params.order.id,
        amountPaise: params.order.amountPaise,
        currency: params.order.currency,
        description,
        prefill: {
          name: params.contact.name,
          email: params.contact.email,
          contact: params.contact.mobile,
        },
      });

      if (outcome.ok) {
        await storefront.verifyPayment({
          bookingId: params.booking.id,
          ...outcome.response,
        });
        return { paidRef: params.booking.referenceNumber, failureMessage: null };
      }

      if (outcome.reason === 'unavailable') {
        return {
          paidRef: null,
          failureMessage:
            'Razorpay checkout could not load. Please check your network or disable any ad-blocker, then retry payment below or switch to Cash After Service.',
        };
      }

      return {
        paidRef: null,
        failureMessage:
          outcome.description ??
          'Payment was not completed yet. Complete your payment below to confirm the booking, or switch to Cash After Service.',
      };
    }

    if (import.meta.env.DEV) {
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      await storefront.verifyPayment({
        bookingId: params.booking.id,
        razorpay_order_id: params.order.id,
        razorpay_payment_id: `pay_test_${Date.now().toString(36)}`,
        razorpay_signature: 'test-mode-signature',
      });
      return { paidRef: params.booking.referenceNumber, failureMessage: null };
    }

    throw new Error('Online payment gateway is temporarily unavailable. Please choose Cash After Service or try again shortly.');
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !user) return;

    const validation = validateCheckoutForm({
      customerName,
      mobile,
      email,
      address,
      locality,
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
          locality: locality.trim(),
          pinCode: pinCode.trim(),
          addressLine: address.trim(),
          landmark: landmark.trim() || undefined,
        },
        saveAddress,
        addressLabel,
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
        location: {
          ...location,
          locality: locality.trim(),
          addressLine: address.trim(),
          landmark: landmark.trim() || undefined,
          pinCode: pinCode.trim(),
          city: city.trim(),
          label: addressLabel,
        },
      });

      if (result.requiresPayment && result.order) {
        const { paidRef, failureMessage } = await runRazorpayModal({
          booking: result.booking,
          order: result.order,
          keyId: result.keyId ?? '',
          paymentMode: result.paymentMode,
          serviceCount: cart.length,
          contact: { name: customerName.trim(), email: email.trim(), mobile: mobile.trim() },
        });

        if (paidRef) {
          const confirmed: BookingRecord = { ...result.booking, status: 'Confirmed', paymentStatus: 'paid' };
          submitBooking(confirmed, {
            title: 'Payment received & booking confirmed',
            description: `Reference: ${confirmed.referenceNumber}`,
            variant: 'success',
          });
          setPaymentReference(paidRef);
          setPaymentFailure(null);
          setConfirmedBooking(confirmed);
        } else {
          const pending: BookingRecord = { ...result.booking, paymentStatus: 'pending' };
          submitBooking(pending, {
            title: 'Booking saved — awaiting payment',
            description: `Reference: ${pending.referenceNumber}`,
            variant: 'info',
          });
          setPaymentReference(null);
          setPaymentFailure(failureMessage ?? 'Payment not completed yet.');
          setConfirmedBooking(pending);
        }
      } else {
        submitBooking(result.booking);
        setPaymentReference(null);
        setPaymentFailure(null);
        setConfirmedBooking(result.booking);
      }

      refreshCustomerSession();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not place your booking. Please try again.');
      addToast('Booking failed', error instanceof Error ? error.message : undefined, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryPayment = async (methodOverride?: 'upi' | 'card' | 'cash_after_service') => {
    if (!confirmedBooking || retryingPayment) return;
    setRetryingPayment(true);
    try {
      const result = await storefront.retryBookingPayment(confirmedBooking.referenceNumber, methodOverride);
      if (!result.requiresPayment || !result.order) {
        setConfirmedBooking(result.booking);
        setPaymentFailure(null);
        setPaymentReference(null);
        refreshCustomerSession();
        addToast('Payment method updated', 'Confirmed for Cash After Service.', 'success');
        return;
      }

      const { paidRef, failureMessage } = await runRazorpayModal({
        booking: result.booking,
        order: result.order,
        keyId: result.keyId ?? '',
        paymentMode: result.paymentMode,
        serviceCount: result.booking.items.length || 1,
        contact: {
          name: result.booking.customerName,
          email: result.booking.email ?? email,
          mobile: result.booking.mobile,
        },
      });

      if (paidRef) {
        const confirmed: BookingRecord = { ...result.booking, status: 'Confirmed', paymentStatus: 'paid' };
        setConfirmedBooking(confirmed);
        setPaymentReference(paidRef);
        setPaymentFailure(null);
        refreshCustomerSession();
        addToast('Payment received', `Booking ${confirmed.referenceNumber} confirmed!`, 'success');
      } else {
        setConfirmedBooking({ ...result.booking, paymentStatus: 'pending' });
        setPaymentFailure(failureMessage ?? 'Payment not completed yet.');
      }
    } catch (err) {
      addToast('Payment retry failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setRetryingPayment(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <SeoHead title="Booking Confirmed" description="ServiceLane booking summary and confirmation details." canonicalPath="/checkout" noIndex />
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
                  ? 'Payment Pending — Complete to Confirm'
                  : paymentReference
                    ? 'Payment Received, Booking Confirmed'
                    : confirmedBooking.hasUnpricedItems
                      ? 'Request Received — Quotation Being Prepared'
                      : 'Booking Request Received'}
              </h1>
              <p className="text-sm text-[#526258] mt-2 leading-relaxed">
                {paymentFailure
                  ? `${paymentFailure} Your booking (${confirmedBooking.referenceNumber}) has been saved. Complete your online payment below or switch to Cash After Service.`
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
                  ? formatPaiseINR(confirmedBooking.totalPaise)
                  : confirmedBooking.demoSubtotal > 0
                    ? formatINR(confirmedBooking.demoSubtotal)
                    : 'To be confirmed'}
              </span>
            </div>
          </div>

          <BookingSummary items={confirmedBooking.items} />

          <div className="flex flex-wrap gap-3">
            {paymentFailure && (
              <>
                <button
                  type="button"
                  disabled={retryingPayment}
                  onClick={() => handleRetryPayment()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5C542] text-[#17231C] text-sm font-bold hover:bg-[#E5B32E] disabled:opacity-60"
                >
                  {retryingPayment ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>
                    Retry Razorpay Payment ({confirmedBooking.totalPaise ? formatPaiseINR(confirmedBooking.totalPaise) : ''})
                  </span>
                </button>
                <button
                  type="button"
                  disabled={retryingPayment}
                  onClick={() => handleRetryPayment('cash_after_service')}
                  className="px-5 py-3 rounded-xl border border-[#153F2D]/30 text-sm font-semibold text-[#153F2D] hover:bg-[#EAF2E9] disabled:opacity-60"
                >
                  Switch to Cash After Service
                </button>
              </>
            )}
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
        <SeoHead title="Secure Checkout" description="ServiceLane checkout and Razorpay payment." canonicalPath="/checkout" noIndex />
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

  if (!user) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <SeoHead title="Sign In for Checkout" description="Sign in or create your ServiceLane account to place an order." canonicalPath="/checkout" noIndex />
        <div>
          <p className="text-xs font-semibold text-[#245B40]">Account Required</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
            Sign in to Complete Your Booking
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-8 space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#17231C]">
                Please log in or create an account before ordering
              </h2>
              <p className="text-sm text-[#526258] leading-relaxed">
                A verified ServiceLane customer account keeps your cart items safe, stores your detailed service address,
                delivers booking status updates by email, and unlocks instant tracking and payment retries in My Bookings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/login?redirect=/checkout"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
              >
                <span>Sign In to Continue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/signup?redirect=/checkout"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5C542] text-[#17231C] text-sm font-bold hover:bg-[#E5B32E]"
              >
                <span>Create Free Account</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <BookingSummary items={cart} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <SeoHead title="Secure Checkout" description="Schedule and pay securely for your ServiceLane booking." canonicalPath="/checkout" noIndex />
      <div>
        <p className="text-xs font-semibold text-[#245B40]">Secure Checkout</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
          Complete Your Booking
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleConfirm} noValidate className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#17231C]">Customer & Detailed Service Address</h2>
              <span className="text-xs text-[#245B40] font-medium">Signed in as {user.email || user.name}</span>
            </div>

            {savedAddresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#526258]">Saved Addresses</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedAddresses.map((saved) => {
                    const selected =
                      address.trim() === saved.addressLine.trim() && pinCode.trim() === saved.pinCode.trim();
                    return (
                      <button
                        key={saved.id}
                        type="button"
                        onClick={() => {
                          setAddress(saved.addressLine);
                          setLocality(saved.locality);
                          setCity(saved.city || 'Kolkata');
                          setPinCode(saved.pinCode);
                          setErrors((p) => ({ ...p, address: '', locality: '', city: '', pinCode: '' }));
                        }}
                        className={`text-left rounded-xl border p-3 text-xs transition-colors ${
                          selected
                            ? 'border-[#153F2D] bg-[#EAF2E9]/70'
                            : 'border-[#E5EAE3] hover:border-[#245B40]/50'
                        }`}
                      >
                        <p className="font-bold text-[#17231C] inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#153F2D]" />
                          <span>{saved.label}</span>
                        </p>
                        <p className="text-[#526258] line-clamp-2 mt-1">
                          {saved.addressLine}, {saved.locality}, {saved.city} ({saved.pinCode})
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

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
                  Flat / House No., Building & Street Address *
                </label>
                <textarea
                  id="co-address"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setErrors((p) => ({ ...p, address: '' }));
                  }}
                  placeholder="Flat 402, Tower B, Urbana Residency, Street Name"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.address && <p className="text-xs text-red-700 mt-1">{errors.address}</p>}
              </div>

              <div>
                <label htmlFor="co-locality" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Locality / Sector / Area *
                </label>
                <input
                  id="co-locality"
                  type="text"
                  value={locality}
                  onChange={(e) => {
                    setLocality(e.target.value);
                    setErrors((p) => ({ ...p, locality: '' }));
                  }}
                  placeholder="e.g. Salt Lake Sector V, Indiranagar"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                {errors.locality && <p className="text-xs text-red-700 mt-1">{errors.locality}</p>}
              </div>

              <div>
                <label htmlFor="co-landmark" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                  Nearby Landmark (Optional)
                </label>
                <input
                  id="co-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Opposite gate, temple, metro station"
                  className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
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

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#17231C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="rounded border-[#E5EAE3] text-[#153F2D]"
                  />
                  <span>Save this detailed address to my account</span>
                </label>
                {saveAddress && (
                  <div className="inline-flex items-center gap-1.5">
                    {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setAddressLabel(lbl)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          addressLabel === lbl
                            ? 'bg-[#153F2D] text-white'
                            : 'bg-[#F7F8F4] text-[#526258] hover:bg-[#EAF2E9]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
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
                { id: 'upi' as const, label: 'UPI', desc: 'GPay, PhonePe, BHIM', icon: Smartphone, enabled: config?.onlinePaymentsEnabled !== false },
                { id: 'card' as const, label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard, enabled: config?.onlinePaymentsEnabled !== false },
                { id: 'cash_after_service' as const, label: 'Cash After Service', desc: 'Pay upon completion', icon: Wallet, enabled: config?.codEnabled !== false },
              ]
                .filter((opt) => opt.enabled)
                .map(({ id, label, desc, icon: Icon }) => {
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
                  ? `You will be redirected to Razorpay to pay ${formatPaiseINR(payableTotalPaise)} (including GST).`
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
                ? `Pay ${formatPaiseINR(payableTotalPaise)} & Confirm Booking`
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
