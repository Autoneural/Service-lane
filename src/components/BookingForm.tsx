import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Minus, Plus, Info, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PAINT_BRANDS, TIME_SLOTS } from '../data/storefrontData';
import { ServiceItem } from '../types';
import { formatINR } from '../utils/marketplace';
import {
  FIXED_PACKAGE_OPTIONS,
  SUBSCRIPTION_DURATION_OPTIONS,
  resolveConfiguredUnitPrice,
} from '../utils/pricing';

interface BookingFormProps {
  service: ServiceItem;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const BookingForm: React.FC<BookingFormProps> = ({ service }) => {
  const { addToCart, openCart, location } = useApp();
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(1);
  const [packageVariant, setPackageVariant] = useState('Standard Scope');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIso());
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[1]);
  const [locality, setLocality] = useState(location.locality);
  const [city, setCity] = useState(location.city);
  const [pinCode, setPinCode] = useState(location.pinCode);

  useEffect(() => {
    setLocality(location.locality);
    setCity(location.city);
    setPinCode(location.pinCode);
  }, [location.locality, location.city, location.pinCode]);

  const [issueType, setIssueType] = useState('Not working / No power');
  const [issueDescription, setIssueDescription] = useState('');

  const [durationHours, setDurationHours] = useState<string>(SUBSCRIPTION_DURATION_OPTIONS[0].value);
  const [visitsCount, setVisitsCount] = useState(4);
  const [scheduleFrequency, setScheduleFrequency] = useState('Weekly recurring');

  const [paintBrand, setPaintBrand] = useState(PAINT_BRANDS[0].name);

  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  if (service.bookingModel === 'quote') {
    const targetRoute =
      service.categorySlug === 'construction-renovation'
        ? '/services/construction-renovation#assessment-form'
        : service.categorySlug === 'cleaning-pest'
          ? '/custom-cleaning'
          : '/request-quote';

    return (
      <div className="rounded-2xl border border-[#E5EAE3] bg-white p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#245B40]">Project-Based Quotation</p>
          <h2 className="font-display text-xl font-bold text-[#17231C] mt-1">
            Personalised Quotation Required
          </h2>
          <p className="text-sm text-[#526258] mt-2 leading-relaxed">
            {service.name} depends on property area, surface condition, and exact site scope. ServiceLane does not assign arbitrary fixed prices to custom projects.
          </p>
        </div>

        {service.supportsBrandSelection && (
          <div className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-4 space-y-2">
            <label htmlFor="quote-paint-brand" className="block text-xs font-semibold text-[#17231C]">
              Preferred Paint Brand Selection
            </label>
            <select
              id="quote-paint-brand"
              value={paintBrand}
              onChange={(e) => setPaintBrand(e.target.value)}
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
            >
              {PAINT_BRANDS.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name} — {b.finishes}
                </option>
              ))}
            </select>
          </div>
        )}

        <ul className="space-y-2 text-sm text-[#17231C]">
          {service.inclusions.map((inc, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{inc}</span>
            </li>
          ))}
        </ul>

        <Link
          to={targetRoute}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors"
        >
          <span>Request Custom Quotation</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const configuredUnitPrice = resolveConfiguredUnitPrice(
    service.demoPrice,
    service.bookingModel,
    packageVariant,
    durationHours,
  );
  const visitsMultiplier = service.bookingModel === 'subscription' ? visitsCount : 1;
  const calculatedDemoTotal =
    typeof configuredUnitPrice === 'number' ? configuredUnitPrice * quantity * visitsMultiplier : undefined;

  const handleSubmit = (e: React.FormEvent, goDirectlyToCheckout = false) => {
    e.preventDefault();
    if (!locality.trim() || !city.trim() || !/^\d{6}$/.test(pinCode.trim())) {
      setError('Please enter a valid city, locality, and 6-digit PIN code.');
      return;
    }
    if (!preferredDate) {
      setError('Please select a preferred date.');
      return;
    }
    if (service.bookingModel === 'diagnostic' && issueDescription.trim().length < 5) {
      setError('Please briefly describe the appliance or fault issue (at least 5 characters).');
      return;
    }

    setError('');

    addToCart({
      cartItemId: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      serviceId: service.id,
      serviceSlug: service.slug,
      serviceName: service.name,
      categorySlug: service.categorySlug,
      subcategoryName: service.subcategoryName,
      bookingModel: service.bookingModel,
      quantity,
      demoPrice: configuredUnitPrice,
      priceLabel:
        typeof configuredUnitPrice === 'number' && configuredUnitPrice !== service.demoPrice
          ? `${formatINR(configuredUnitPrice)} (${service.bookingModel === 'fixed' ? packageVariant : durationHours})`
          : service.priceLabel,
      preferredDate,
      preferredSlot,
      location: {
        city: city.trim(),
        locality: locality.trim(),
        pinCode: pinCode.trim(),
      },
      packageVariant: service.bookingModel === 'fixed' ? packageVariant : undefined,
      issueType: service.bookingModel === 'diagnostic' ? issueType : undefined,
      issueDescription: service.bookingModel === 'diagnostic' ? issueDescription.trim() : undefined,
      durationHours: service.bookingModel === 'subscription' ? durationHours : undefined,
      visitsCount: service.bookingModel === 'subscription' ? visitsCount : undefined,
      scheduleFrequency: service.bookingModel === 'subscription' ? scheduleFrequency : undefined,
      paintBrand: service.supportsBrandSelection ? paintBrand : undefined,
      notes: notes.trim() || undefined,
    });

    if (goDirectlyToCheckout) {
      navigate('/checkout');
    } else {
      openCart();
    }
  };

  return (
    <form
      onSubmit={(e) => handleSubmit(e, false)}
      className="rounded-2xl border border-[#17231C]/10 bg-white p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#17231C]/8">
        <p className="text-xs font-semibold text-[#245B40]">
          {service.bookingModel === 'fixed' && 'Fixed-price instant booking'}
          {service.bookingModel === 'diagnostic' && 'On-Site Inspection & Rate-Card Repair'}
          {service.bookingModel === 'subscription' && 'Flexible Single & Recurring Plans'}
        </p>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#17231C] tabular-nums">
            {calculatedDemoTotal ? formatINR(calculatedDemoTotal) : 'Price to be confirmed'}
          </h2>
          <span className="text-xs text-[#526258]">{service.durationEstimate}</span>
        </div>
        <p className="text-xs text-[#526258] mt-1">{service.priceLabel}</p>
      </div>

      {service.bookingModel === 'diagnostic' && (
        <div className="rounded-xl bg-[#EAF2E9] p-3.5 text-xs text-[#153F2D] flex items-start gap-2.5 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Repair costs and replacement parts are confirmed only after on-site technician inspection and your approval.
          </span>
        </div>
      )}

      {service.bookingModel === 'fixed' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="pkg-variant" className="block text-xs font-semibold text-[#17231C]">
              Package / Scope
            </label>
            <select
              id="pkg-variant"
              value={packageVariant}
              onChange={(e) => setPackageVariant(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#17231C]/12 bg-white px-3.5 py-2.5 text-sm font-medium text-[#17231C]"
            >
              {FIXED_PACKAGE_OPTIONS.map((opt) => {
                const pkgPrice = resolveConfiguredUnitPrice(service.demoPrice, 'fixed', opt.value);
                return (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                    {typeof pkgPrice === 'number' ? ` — ${formatINR(pkgPrice)}` : ''}
                  </option>
                );
              })}
            </select>
            <p className="text-[11.5px] text-[#526258]">
              {FIXED_PACKAGE_OPTIONS.find((p) => p.value === packageVariant)?.note}
            </p>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#17231C]/10 px-3.5 py-2">
            <span className="text-xs font-semibold text-[#17231C]">Quantity / Units</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#17231C] hover:bg-[#F7F8F4]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold tabular-nums min-w-[20px] text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                aria-label="Increase quantity"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#17231C] hover:bg-[#F7F8F4]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {service.bookingModel === 'diagnostic' && (
        <div className="space-y-4">
          <div>
            <label htmlFor="diag-issue" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Primary Issue
            </label>
            <select
              id="diag-issue"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
            >
              <option value="Not working / No power">Not working / No power</option>
              <option value="Low performance / Cooling or heating issue">Low performance / Cooling or heating issue</option>
              <option value="Water leakage / Drainage fault">Water leakage / Drainage fault</option>
              <option value="Unusual noise or vibration">Unusual noise or vibration</option>
              <option value="Error code / PCB / Control panel fault">Error code / PCB / Control panel fault</option>
              <option value="General check-up or consultation">General check-up or consultation</option>
            </select>
          </div>
          <div>
            <label htmlFor="diag-desc" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Describe the Problem *
            </label>
            <textarea
              id="diag-desc"
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Share appliance brand/model, error signs, or when the issue started..."
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C] focus:border-[#153F2D] focus:outline-none"
            />
          </div>
        </div>
      )}

      {service.bookingModel === 'subscription' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sub-duration" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Slot Duration
              </label>
              <select
                id="sub-duration"
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
              >
                {SUBSCRIPTION_DURATION_OPTIONS.map((opt) => {
                  const slotPrice = resolveConfiguredUnitPrice(service.demoPrice, 'subscription', undefined, opt.value);
                  return (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                      {typeof slotPrice === 'number' ? ` — ${formatINR(slotPrice)} / visit` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label htmlFor="sub-visits" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Number of Visits
              </label>
              <select
                id="sub-visits"
                value={visitsCount}
                onChange={(e) => setVisitsCount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C] tabular-nums"
              >
                <option value={1}>1 visit (One-time)</option>
                <option value={4}>4 visits (Monthly Weekly)</option>
                <option value={8}>8 visits (Bi-weekly)</option>
                <option value={12}>12 visits (Quarterly pack)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sub-frequency" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Schedule Type
            </label>
            <select
              id="sub-frequency"
              value={scheduleFrequency}
              onChange={(e) => setScheduleFrequency(e.target.value)}
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
            >
              <option value="One-time booking">One-time booking</option>
              <option value="Weekly recurring">Weekly recurring</option>
              <option value="Twice a week recurring">Twice a week recurring</option>
              <option value="Weekdays (Mon–Fri)">Weekdays (Mon–Fri)</option>
            </select>
          </div>
        </div>
      )}

      {service.supportsBrandSelection && (
        <div>
          <label htmlFor="paint-brand-select" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Preferred Paint Brand
          </label>
          <select
            id="paint-brand-select"
            value={paintBrand}
            onChange={(e) => setPaintBrand(e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
          >
            {PAINT_BRANDS.map((brand) => (
              <option key={brand.name} value={brand.name}>
                {brand.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-3 pt-1">
        <p className="text-xs font-semibold text-[#17231C] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#153F2D]" aria-hidden="true" />
          <span>Service Location</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            aria-label="Service city"
            className="rounded-xl border border-[#E5EAE3] px-3 py-2 text-sm text-[#17231C]"
          />
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Area / Locality"
            aria-label="Service locality"
            className="rounded-xl border border-[#E5EAE3] px-3 py-2 text-sm text-[#17231C]"
          />
          <input
            type="text"
            maxLength={6}
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
            placeholder="PIN Code"
            aria-label="Service PIN code"
            className="rounded-xl border border-[#E5EAE3] px-3 py-2 text-sm text-[#17231C] tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="booking-date" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#153F2D]" aria-hidden="true" />
              Preferred Date
            </span>
          </label>
          <input
            id="booking-date"
            type="date"
            value={preferredDate}
            min={new Date().toISOString().split('T')[0]}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
          />
        </div>
        <div>
          <label htmlFor="booking-slot" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#153F2D]" aria-hidden="true" />
              Preferred Time Slot
            </span>
          </label>
          <select
            id="booking-slot"
            value={preferredSlot}
            onChange={(e) => setPreferredSlot(e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#17231C]"
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="booking-notes" className="block text-xs font-semibold text-[#17231C] mb-1.5">
          Additional Instructions (Optional)
        </label>
        <input
          id="booking-notes"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gate access notes, parking, or preferred tools..."
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}

      <div className="space-y-2.5 pt-1">
        <button
          type="submit"
          className="w-full py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors"
        >
          {service.bookingModel === 'diagnostic' ? 'Request Technician Visit (Add to Cart)' : 'Add to Cart'}
        </button>
        <button
          type="button"
          onClick={(e) => handleSubmit(e, true)}
          className="w-full py-3 px-5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors"
        >
          Continue to Checkout
        </button>
      </div>
    </form>
  );
};
