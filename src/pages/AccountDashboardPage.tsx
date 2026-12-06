import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  MapPin,
  CalendarCheck,
  Sparkles,
  HardHat,
  Bookmark,
  HelpCircle,
  LogOut,
  Plus,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { ServiceCard } from '../components/ServiceCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { storefront, customerApi, formatDate } from '../services/api';
import { openRazorpayCheckout } from '../services/razorpay';
import { ALL_SERVICES } from '../data/catalog';
import { BookingRecord, BookingStatus } from '../types';
import { formatINR, formatPaiseINR, isValidPinCode } from '../utils/marketplace';

type DashboardTab =
  | 'profile'
  | 'addresses'
  | 'bookings'
  | 'quotes'
  | 'construction'
  | 'saved'
  | 'support';

interface AccountDashboardPageProps {
  defaultTab?: DashboardTab;
}

const STATUS_STYLE: Record<BookingStatus, string> = {
  'Request Submitted': 'text-[#153F2D] bg-[#EAF2E9]',
  'Pending Review': 'text-amber-900 bg-[#F5C542]/35',
  'Quote Ready': 'text-[#153F2D] bg-[#F5C542]/50',
  Confirmed: 'text-[#153F2D] bg-[#EAF2E9]',
  'In Progress': 'text-[#153F2D] bg-[#EAF2E9]',
  Completed: 'text-[#245B40] bg-[#EAF2E9]',
  Cancelled: 'text-red-800 bg-red-50',
};

export const AccountDashboardPage: React.FC<AccountDashboardPageProps> = ({
  defaultTab = 'bookings',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as DashboardTab | null;
  const activeTab: DashboardTab = tabParam ?? defaultTab;

  const {
    user,
    applyCustomerSession,
    updateUserProfile,
    logoutCustomer,
    savedAddresses,
    addSavedAddress,
    removeSavedAddress,
    setLocation,
    bookings,
    updateBookingStatus,
    customCleaningRequests,
    constructionRequests,
    savedServiceIds,
    addToast,
  } = useApp();

  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profileEmail, setProfileEmail] = useState(user?.email ?? '');
  const [profileMobile, setProfileMobile] = useState(user?.mobile ?? '');

  useEffect(() => {
    setProfileName(user?.name ?? '');
    setProfileEmail(user?.email ?? '');
    setProfileMobile(user?.mobile ?? '');
  }, [user]);

  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrLocality, setNewAddrLocality] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Kolkata');
  const [newAddrPin, setNewAddrPin] = useState('');
  const [addrError, setAddrError] = useState('');

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);

  const handleCompleteBookingPayment = async (bk: BookingRecord) => {
    if (payingBookingId) return;
    setPayingBookingId(bk.id);
    try {
      const result = await storefront.retryBookingPayment(bk.referenceNumber);
      if (result.requiresPayment && result.order) {
        if (result.paymentMode === 'live' && result.keyId) {
          const outcome = await openRazorpayCheckout({
            keyId: result.keyId,
            orderId: result.order.id,
            amountPaise: result.order.amountPaise,
            currency: result.order.currency,
            description: `${bk.referenceNumber} — ${bk.items.length} service${bk.items.length > 1 ? 's' : ''}`,
            prefill: {
              name: user?.name ?? bk.customerName,
              email: user?.email ?? bk.email,
              contact: user?.mobile ?? bk.mobile,
            },
          });
          if (!outcome.ok) {
            addToast('Payment not completed', outcome.description ?? 'Please try again when ready.', 'info');
            return;
          }
          await storefront.verifyPayment({ bookingId: bk.id, ...outcome.response });
        } else if (import.meta.env.DEV) {
          await storefront.verifyPayment({
            bookingId: bk.id,
            razorpay_order_id: result.order.id,
            razorpay_payment_id: `pay_test_${Date.now().toString(36)}`,
            razorpay_signature: 'test-mode-signature',
          });
        }
      }
      const bundle = await customerApi.me();
      applyCustomerSession(bundle, null);
      addToast('Payment received', `Booking ${bk.referenceNumber} is now confirmed.`, 'success');
    } catch (err) {
      addToast('Payment failed', err instanceof Error ? err.message : undefined, 'error');
    } finally {
      setPayingBookingId(null);
    }
  };

  const setTab = (next: DashboardTab) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  const savedServices = ALL_SERVICES.filter((s) => savedServiceIds.includes(s.id));

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrLabel.trim() || !newAddrLine.trim() || !newAddrLocality.trim() || !isValidPinCode(newAddrPin)) {
      setAddrError('Fill label, address, locality, and a valid 6-digit PIN code.');
      return;
    }
    setAddrError('');
    addSavedAddress({
      label: newAddrLabel.trim(),
      addressLine: newAddrLine.trim(),
      locality: newAddrLocality.trim(),
      city: newAddrCity.trim(),
      pinCode: newAddrPin.trim(),
    });
    setNewAddrLabel('');
    setNewAddrLine('');
    setNewAddrLocality('');
    setNewAddrPin('');
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || supportMessage.trim().length < 10) {
      addToast('Please complete support details', 'Enter a subject and at least 10 characters.', 'error');
      return;
    }
    try {
      const result = await storefront.submitContact({
        name: user?.name ?? 'Customer',
        mobile: user?.mobile ?? profileMobile,
        email: user?.email || undefined,
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
      });
      setSupportSubject('');
      setSupportMessage('');
      addToast('Support request received', `Reference ${result.lead.referenceNumber} — our team will call you back.`, 'success');
    } catch (err) {
      addToast('Could not send request', err instanceof Error ? err.message : undefined, 'error');
    }
  };

  const NAV_TABS: { id: DashboardTab; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'bookings', label: 'My Bookings', count: bookings.length, icon: CalendarCheck },
    { id: 'quotes', label: 'Custom Quote Requests', count: customCleaningRequests.length, icon: Sparkles },
    { id: 'construction', label: 'Construction Projects', count: constructionRequests.length, icon: HardHat },
    { id: 'saved', label: 'Saved Services', count: savedServices.length, icon: Bookmark },
    { id: 'addresses', label: 'My Addresses', count: savedAddresses.length, icon: MapPin },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'support', label: 'Support', icon: HelpCircle },
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <SeoHead
        title={activeTab === 'bookings' ? 'My Bookings' : 'My Account'}
        description="Manage your ServiceLane bookings, custom quotes, saved addresses, and account profile."
        canonicalPath={activeTab === 'bookings' ? '/my-bookings' : '/account'}
        noIndex
      />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5EAE3] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#245B40]">Customer Dashboard</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
            {user ? `Hello, ${user.name}` : 'My ServiceLane Account'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5EAE3] bg-white text-xs font-semibold text-[#17231C] hover:bg-[#F7F8F4]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2.5 rounded-xl bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40]"
            >
              Login / Sign Up
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3">
          <nav aria-label="Account sections" className="rounded-2xl bg-white border border-[#E5EAE3] p-2 space-y-1">
            {NAV_TABS.map(({ id, label, count, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#153F2D] text-white font-semibold'
                      : 'text-[#17231C] hover:bg-[#F7F8F4]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof count === 'number' && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-[#F5C542]' : 'text-[#526258]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'bookings' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#17231C]">My Bookings</h2>
                <Link to="/services" className="text-xs font-semibold text-[#153F2D] hover:underline">
                  + Book New Service
                </Link>
              </div>

              {bookings.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5EAE3] p-8 text-center">
                  <p className="text-sm text-[#526258]">No bookings submitted yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((bk) => (
                    <article
                      key={bk.id}
                      className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5EAE3]">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#245B40]">
                            {bk.referenceNumber}
                          </p>
                          <p className="text-xs text-[#526258] mt-0.5">
                            Submitted {formatDate(bk.createdAt)} · {bk.address}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLE[bk.status]}`}
                        >
                          {bk.status}
                        </span>
                      </div>

                      <ul className="space-y-2">
                        {bk.items.map((item) => {
                          const mult = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
                          return (
                          <li
                            key={item.cartItemId}
                            className="flex flex-wrap items-center justify-between gap-2 text-sm"
                          >
                            <div>
                              <span className="font-semibold text-[#17231C]">{item.serviceName}</span>
                              <span className="text-xs text-[#526258] block">
                                {item.preferredDate} · {item.preferredSlot} · Qty {item.quantity}
                                {mult > 1 ? ` · ${mult} visits` : ''}
                              </span>
                            </div>
                            <span className="font-semibold text-[#17231C] tabular-nums">
                              {item.demoPrice ? formatINR(item.demoPrice * item.quantity * mult) : 'TBD'}
                            </span>
                          </li>
                          );
                        })}
                      </ul>

                      <div className="pt-3 border-t border-[#E5EAE3] flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-bold text-[#17231C] tabular-nums">
                          Total:{' '}
                          {bk.totalPaise
                            ? formatPaiseINR(bk.totalPaise)
                            : bk.demoSubtotal > 0
                              ? formatINR(bk.demoSubtotal)
                              : 'To be confirmed'}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {bk.paymentMethod !== 'cash_after_service' &&
                            (bk.paymentStatus === 'pending' || bk.paymentStatus === 'failed' || bk.paymentStatus === 'unpaid') &&
                            !bk.hasUnpricedItems &&
                            bk.status !== 'Completed' && (
                              <button
                                type="button"
                                disabled={payingBookingId === bk.id}
                                onClick={() => handleCompleteBookingPayment(bk)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#F5C542] text-xs font-bold text-[#17231C] hover:bg-[#E5B32E] disabled:opacity-60"
                              >
                                {payingBookingId === bk.id
                                  ? 'Opening payment…'
                                  : `Complete Payment (${bk.totalPaise ? formatPaiseINR(bk.totalPaise) : ''})`}
                              </button>
                            )}
                          {bk.status !== 'Cancelled' && bk.status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => updateBookingStatus(bk.id, 'Cancelled')}
                              className="px-3.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Cancel Booking
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'quotes' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#17231C]">
                  Custom Cleaning Quote Requests
                </h2>
                <Link
                  to="/custom-cleaning"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:underline"
                >
                  <span>+ New Custom Cleaning Quote</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {customCleaningRequests.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5EAE3] p-8 text-center space-y-3">
                  <p className="text-sm text-[#526258]">No custom cleaning quote requests yet.</p>
                  <Link
                    to="/custom-cleaning"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold"
                  >
                    <span>Request Custom Quote</span>
                  </Link>
                </div>
              ) : (
              <div className="space-y-4">
                {customCleaningRequests.map((req) => (
                  <article
                    key={req.id}
                    className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E5EAE3]">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#245B40]">
                          {req.referenceNumber}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#17231C] mt-0.5">
                          {req.data.propertyType} · {req.data.approxAreaSqFt} sq. ft.
                        </h3>
                        <p className="text-xs text-[#526258]">
                          {req.data.locality}, {req.data.city} ({req.data.pinCode}) · Preferred {req.data.preferredDate} ({req.data.urgency})
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLE[req.status]}`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <p className="text-sm text-[#17231C]">
                      <span className="text-xs font-semibold text-[#526258] block mb-1">
                        Requested Cleaning Areas ({req.data.cleaningRequirements.length})
                      </span>
                      {req.data.cleaningRequirements.join(' · ')}
                    </p>

                    {req.data.customDescription && (
                      <p className="text-xs text-[#526258] bg-[#F7F8F4] rounded-xl p-3">
                        {req.data.customDescription}
                      </p>
                    )}

                    <p className="text-xs text-[#526258] tabular-nums">
                      Attached media: {req.data.photoCount} file(s) · Quotation prepared after review & site check if required.
                    </p>
                  </article>
                ))}
              </div>
              )}
            </section>
          )}

          {activeTab === 'construction' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#17231C]">
                  Construction & Renovation Projects
                </h2>
                <Link
                  to="/services/construction-renovation#assessment-form"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:underline"
                >
                  <span>+ Request Project Assessment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {constructionRequests.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5EAE3] p-8 text-center space-y-3">
                  <p className="text-sm text-[#526258]">No construction or renovation assessments submitted yet.</p>
                  <Link
                    to="/services/construction-renovation#assessment-form"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold"
                  >
                    <span>Book Free Site Assessment</span>
                  </Link>
                </div>
              ) : (
              <div className="space-y-4">
                {constructionRequests.map((proj) => (
                  <article
                    key={proj.id}
                    className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E5EAE3]">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#245B40]">
                          {proj.referenceNumber}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#17231C] mt-0.5">
                          {proj.data.projectType}
                        </h3>
                        <p className="text-xs text-[#526258]">
                          {proj.data.propertyType} · {proj.data.projectLocation} · {proj.data.approxAreaSqFt} sq. ft.
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLE[proj.status]}`}
                      >
                        {proj.status}
                      </span>
                    </div>
                    <p className="text-sm text-[#17231C] leading-relaxed">{proj.data.workDescription}</p>
                    <p className="text-xs text-[#526258]">
                      Estimated Budget: {proj.data.budgetRange} · Target Start: {proj.data.expectedStartDate} ({proj.data.expectedTimeline})
                    </p>
                  </article>
                ))}
              </div>
              )}
            </section>
          )}

          {activeTab === 'saved' && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#17231C]">Saved Services</h2>
              {savedServices.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5EAE3] p-8 text-center space-y-3">
                  <p className="text-sm text-[#526258]">You haven't bookmarked any services yet.</p>
                  <Link
                    to="/services"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold"
                  >
                    <span>Explore Catalogue</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedServices.map((svc) => (
                    <ServiceCard key={svc.id} service={svc} />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'addresses' && (
            <section className="space-y-6">
              <h2 className="font-display text-2xl font-bold text-[#17231C]">My Saved Addresses</h2>
              {savedAddresses.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 text-sm text-[#526258]">
                  No saved addresses yet. Add your home or site address below for faster checkout.
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-2xl bg-white border border-[#E5EAE3] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="font-display text-base font-bold text-[#17231C]">{addr.label}</p>
                      <p className="text-sm text-[#526258] mt-1">
                        {addr.addressLine}, {addr.locality}, {addr.city} — {addr.pinCode}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#E5EAE3]">
                      <button
                        type="button"
                        onClick={() =>
                          setLocation({
                            city: addr.city,
                            locality: addr.locality,
                            pinCode: addr.pinCode,
                            addressLine: addr.addressLine,
                            label: addr.label,
                          })
                        }
                        className="text-xs font-semibold text-[#153F2D] hover:underline"
                      >
                        Set as Active Location
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedAddress(addr.id)}
                        aria-label={`Remove address ${addr.label}`}
                        className="p-1.5 text-[#526258] hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              )}

              <form
                onSubmit={handleAddAddress}
                className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#17231C] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#153F2D]" />
                  <span>Add a New Address</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder="Label (e.g. Weekend Villa)"
                    className="rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    value={newAddrCity}
                    onChange={(e) => setNewAddrCity(e.target.value)}
                    placeholder="City"
                    className="rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    value={newAddrLocality}
                    onChange={(e) => setNewAddrLocality(e.target.value)}
                    placeholder="Locality / Area"
                    className="rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={newAddrPin}
                    onChange={(e) => setNewAddrPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit PIN code"
                    className="rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    value={newAddrLine}
                    onChange={(e) => setNewAddrLine(e.target.value)}
                    placeholder="Flat / House No., Street, Landmark"
                    className="sm:col-span-2 rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                {addrError && <p className="text-xs text-red-700">{addrError}</p>}
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
                >
                  Save Address
                </button>
              </form>
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-5">
              <h2 className="font-display text-2xl font-bold text-[#17231C]">My Profile</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateUserProfile({
                    name: profileName.trim(),
                    email: profileEmail.trim(),
                    mobile: profileMobile.trim(),
                  });
                }}
                className="space-y-4 max-w-lg"
              >
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    id="prof-mobile"
                    type="tel"
                    value={profileMobile}
                    onChange={(e) => setProfileMobile(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    disabled={Boolean(user?.emailVerified)}
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm disabled:bg-[#F7F8F4] disabled:text-[#526258]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
                >
                  Save Profile Changes
                </button>
              </form>

              {user && (
                <div className="pt-6 border-t border-[#E5EAE3] space-y-4 max-w-lg">
                  <h3 className="font-display text-lg font-bold text-[#17231C]">
                    {user.hasPassword ? 'Change Password' : 'Set Account Password'}
                  </h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (newPw.length < 8) {
                        addToast('Password too short', 'Minimum 8 characters required.', 'error');
                        return;
                      }
                      setPwSaving(true);
                      try {
                        await customerApi.changePassword(curPw, newPw);
                        setCurPw('');
                        setNewPw('');
                        addToast('Password updated', 'Use your new password on your next sign-in.', 'success');
                      } catch (err) {
                        addToast('Could not update password', err instanceof Error ? err.message : undefined, 'error');
                      } finally {
                        setPwSaving(false);
                      }
                    }}
                    className="space-y-3"
                  >
                    {user.hasPassword && (
                      <div>
                        <label htmlFor="cust-cur-pw" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Current Password
                        </label>
                        <input
                          id="cust-cur-pw"
                          type="password"
                          value={curPw}
                          onChange={(e) => setCurPw(e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                          required
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="cust-new-pw" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                        New Password (minimum 8 characters)
                      </label>
                      <input
                        id="cust-new-pw"
                        type="password"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                        minLength={8}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="px-5 py-2.5 rounded-xl border border-[#153F2D] text-[#153F2D] text-sm font-semibold hover:bg-[#EAF2E9] disabled:opacity-60"
                    >
                      {pwSaving ? 'Saving…' : user.hasPassword ? 'Update Password' : 'Set Password'}
                    </button>
                  </form>
                </div>
              )}
            </section>
          )}

          {activeTab === 'support' && (
            <section className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#17231C]">Customer Support</h2>
                <p className="text-sm text-[#526258] mt-1">
                  Need help with a booking slot, custom cleaning quotation, or renovation assessment? Send us a message below.
                </p>
              </div>
              <form onSubmit={handleSupportSubmit} className="space-y-4 max-w-xl">
                <div>
                  <label htmlFor="sup-subj" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    Subject / Booking Reference
                  </label>
                  <input
                    id="sup-subj"
                    type="text"
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="e.g. Reschedule SL-BK-2611-4021"
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sup-msg" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                    How can we help?
                  </label>
                  <textarea
                    id="sup-msg"
                    rows={4}
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="Share your request details..."
                    className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
                >
                  Submit Support Note
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
