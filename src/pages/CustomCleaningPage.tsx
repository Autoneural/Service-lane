import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Check } from 'lucide-react';
import { ImageUploader } from '../components/ImageUploader';
import { ServiceVisual } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { storefront } from '../services/api';
import {
  CUSTOM_CLEANING_OPTIONS,
  CUSTOM_CLEANING_SHOWCASE,
  PROPERTY_TYPES,
  TIME_SLOTS,
} from '../data/demoData';
import { CustomCleaningFormData, CustomCleaningRequest } from '../types';
import { generateReferenceId, validateCustomCleaningStep } from '../utils/marketplace';

const WIZARD_STEPS = [
  { step: 1, label: 'Customer Info' },
  { step: 2, label: 'Property Details' },
  { step: 3, label: 'Cleaning Needs' },
  { step: 4, label: 'Property Photos' },
  { step: 5, label: 'Schedule' },
  { step: 6, label: 'Review & Submit' },
];

export const CustomCleaningPage: React.FC = () => {
  const { user, location, submitCustomCleaningRequest } = useApp();

  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRequest, setSubmittedRequest] = useState<CustomCleaningRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [beforeAfter, setBeforeAfter] = useState<Record<string, 'before' | 'after'>>({});

  const [formData, setFormData] = useState<CustomCleaningFormData>({
    fullName: user?.name ?? '',
    mobile: user?.mobile ?? '',
    email: user?.email ?? '',
    city: location.city,
    locality: location.locality,
    pinCode: location.pinCode,
    propertyAddress: location.addressLine ?? '',
    propertyType: 'Independent house',
    approxAreaSqFt: '',
    floors: '2',
    bedrooms: '4',
    bathrooms: '4',
    balconies: '2',
    furnishingStatus: 'Furnished',
    occupancyStatus: 'Occupied',
    cleaningRequirements: ['Complete deep cleaning'],
    customDescription: '',
    mediaFiles: [],
    preferredDate: '',
    preferredTime: TIME_SLOTS[1],
    urgency: 'Within 7 days',
  });

  const updateField = <K extends keyof CustomCleaningFormData>(
    key: K,
    value: CustomCleaningFormData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleRequirement = (option: string) => {
    setFormData((prev) => {
      const exists = prev.cleaningRequirements.includes(option);
      const next = exists
        ? prev.cleaningRequirements.filter((item) => item !== option)
        : [...prev.cleaningRequirements, option];
      return { ...prev, cleaningRequirements: next };
    });
    if (errors.cleaningRequirements) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.cleaningRequirements;
        return next;
      });
    }
  };

  const handleNextStep = (e?: React.MouseEvent) => {
    e?.preventDefault();
    const stepErrors = validateCustomCleaningStep(currentStep, formData);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setCurrentStep((s) => Math.min(6, s + 1));
  };

  const handlePrevStep = () => {
    setErrors({});
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep !== 6) {
      handleNextStep();
      return;
    }
    // Validate all required steps prior to submission
    for (const stepNum of [1, 2, 3, 5]) {
      const stepErrors = validateCustomCleaningStep(stepNum, formData);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setCurrentStep(stepNum);
        return;
      }
    }

    const data: CustomCleaningRequest['data'] = {
      fullName: formData.fullName.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email.trim(),
      city: formData.city.trim(),
      locality: formData.locality.trim(),
      pinCode: formData.pinCode.trim(),
      propertyAddress: formData.propertyAddress.trim(),
      propertyType: formData.propertyType,
      approxAreaSqFt: formData.approxAreaSqFt.trim(),
      floors: formData.floors,
      bedrooms: formData.bedrooms,
      bathrooms: formData.bathrooms,
      balconies: formData.balconies,
      furnishingStatus: formData.furnishingStatus,
      occupancyStatus: formData.occupancyStatus,
      cleaningRequirements: formData.cleaningRequirements,
      customDescription: formData.customDescription.trim(),
      preferredDate: formData.preferredDate,
      preferredTime: formData.preferredTime,
      urgency: formData.urgency,
      photoCount: formData.mediaFiles.length,
      mediaNames: formData.mediaFiles.map((f) => f.name),
      previewThumbnails: formData.mediaFiles
        .filter((f) => !f.isVideo)
        .slice(0, 6)
        .map((f) => f.previewUrl),
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await storefront.submitCustomCleaning(data);
      const req: CustomCleaningRequest = {
        id: `cc-${Date.now()}`,
        referenceNumber: result.lead.referenceNumber,
        createdAt: new Date().toISOString(),
        status: 'Request Submitted',
        data,
      };
      submitCustomCleaningRequest(req);
      setSubmittedRequest(req);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20 space-y-16">
      {/* Landing Hero */}
      <section className="bg-[#153F2D] text-white">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-[#F5C542]">
              Custom Cleaning — Get Your Personalized Quote
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
              Have a Big Home? Let Us Handle the Cleaning.
            </h1>
            <p className="text-sm sm:text-base text-[#EAF2E9]/90 leading-relaxed max-w-xl">
              Every property is different. Share your property pictures and requirements. Our team will review your needs and prepare a personalised cleaning quotation.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#EAF2E9]/85">
              <span>Independent Houses</span>
              <span aria-hidden="true">·</span>
              <span>Bungalows & Villas</span>
              <span aria-hidden="true">·</span>
              <span>Multi-Floor Buildings</span>
              <span aria-hidden="true">·</span>
              <span>Post-Construction Cleaning</span>
            </div>
            <div className="pt-2">
              <a
                href="#custom-cleaning-wizard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] transition-colors"
              >
                <span>Get My Custom Cleaning Quote</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
              <ServiceVisual
                visual="photo-villa"
                alt="Spacious freshly deep-cleaned villa living room and marble floors"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-16">
        {/* Multi-Step Custom Cleaning Quotation Form OR Success Screen */}
        <section id="custom-cleaning-wizard" className="scroll-mt-24">
          {submittedRequest ? (
            <div
              className="max-w-4xl mx-auto rounded-3xl bg-white border border-[#153F2D]/25 p-6 sm:p-10 space-y-8 shadow-sm"
              data-testid="custom-cleaning-success"
            >
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-mono font-semibold text-[#245B40]">
                    Reference Number: {submittedRequest.referenceNumber}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C]">
                    Your Custom Cleaning Request Has Been Submitted.
                  </h2>
                  <p className="text-sm sm:text-base text-[#526258] leading-relaxed">
                    We will review your property details and photographs to prepare a suitable quotation. No fixed cleaning price is automatically assigned to custom projects.
                  </p>
                </div>
              </div>

              {/* Submitted Summary */}
              <div className="rounded-2xl bg-[#F7F8F4] border border-[#E5EAE3] p-6 space-y-5">
                <h3 className="font-display text-base font-bold text-[#17231C]">
                  Submitted Request Summary
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-[#526258] block">Customer</span>
                    <span className="font-semibold text-[#17231C]">{submittedRequest.data.fullName}</span>
                    <span className="text-xs text-[#526258] block tabular-nums">{submittedRequest.data.mobile}</span>
                  </div>
                  <div>
                    <span className="text-xs text-[#526258] block">Location</span>
                    <span className="font-semibold text-[#17231C]">
                      {submittedRequest.data.locality}, {submittedRequest.data.city}
                    </span>
                    <span className="text-xs text-[#526258] block tabular-nums">PIN {submittedRequest.data.pinCode}</span>
                  </div>
                  <div>
                    <span className="text-xs text-[#526258] block">Property</span>
                    <span className="font-semibold text-[#17231C]">{submittedRequest.data.propertyType}</span>
                    <span className="text-xs text-[#526258] block tabular-nums">
                      {submittedRequest.data.approxAreaSqFt} sq. ft. · {submittedRequest.data.floors} floor(s)
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#526258] block">Configuration</span>
                    <span className="font-semibold text-[#17231C] tabular-nums">
                      {submittedRequest.data.bedrooms} Bed · {submittedRequest.data.bathrooms} Bath · {submittedRequest.data.balconies} Balcony
                    </span>
                    <span className="text-xs text-[#526258] block">
                      {submittedRequest.data.furnishingStatus} · {submittedRequest.data.occupancyStatus}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#526258] block">Schedule & Urgency</span>
                    <span className="font-semibold text-[#17231C]">{submittedRequest.data.preferredDate}</span>
                    <span className="text-xs text-[#526258] block">
                      {submittedRequest.data.preferredTime} · {submittedRequest.data.urgency}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#526258] block">Attached Media</span>
                    <span className="font-semibold text-[#17231C] tabular-nums">
                      {submittedRequest.data.photoCount} file(s)
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs text-[#526258] block mb-1">Selected Cleaning Requirements</span>
                  <p className="text-sm font-medium text-[#17231C]">
                    {submittedRequest.data.cleaningRequirements.join(' · ')}
                  </p>
                </div>

                {submittedRequest.data.customDescription && (
                  <div>
                    <span className="text-xs text-[#526258] block mb-1">Custom Notes</span>
                    <p className="text-sm text-[#17231C]">{submittedRequest.data.customDescription}</p>
                  </div>
                )}

                {submittedRequest.data.previewThumbnails.length > 0 && (
                  <div>
                    <span className="text-xs text-[#526258] block mb-2">Uploaded Property Photo Previews</span>
                    <div className="flex flex-wrap gap-2.5">
                      {submittedRequest.data.previewThumbnails.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt={`Submitted property photo ${i + 1}`}
                          className="w-20 h-16 rounded-lg object-cover border border-[#E5EAE3]"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/account?tab=quotes"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors"
                >
                  <span>View in Custom Quote Requests</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRequest(null);
                    setCurrentStep(1);
                  }}
                  className="px-5 py-3 rounded-xl border border-[#E5EAE3] text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4]"
                >
                  Submit Another Property
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto rounded-3xl bg-white border border-[#E5EAE3] overflow-hidden shadow-sm">
              {/* Step Indicator Bar */}
              <div className="bg-[#F7F8F4] border-b border-[#E5EAE3] px-6 py-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#245B40] tabular-nums">
                      Step {currentStep} of 6
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#17231C]">
                      {WIZARD_STEPS[currentStep - 1].label}
                    </h2>
                  </div>
                  <span className="text-xs text-[#526258] hidden sm:inline">
                    No fixed price assigned — tailored quote after review
                  </span>
                </div>

                <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {WIZARD_STEPS.map(({ step, label }) => {
                    const isCompleted = step < currentStep;
                    const isCurrent = step === currentStep;
                    return (
                      <li key={step}>
                        <button
                          type="button"
                          onClick={() => {
                            if (step < currentStep) setCurrentStep(step);
                          }}
                          disabled={step > currentStep}
                          className={`w-full text-left rounded-xl px-2.5 py-2 text-xs font-medium transition-colors border ${
                            isCurrent
                              ? 'bg-[#153F2D] text-white border-[#153F2D]'
                              : isCompleted
                                ? 'bg-[#EAF2E9] text-[#153F2D] border-[#245B40]/25 hover:bg-[#EAF2E9]'
                                : 'bg-white text-[#526258] border-[#E5EAE3] cursor-not-allowed'
                          }`}
                        >
                          <span className="flex items-center gap-1 font-mono text-[11px] tabular-nums">
                            {isCompleted ? <Check className="w-3 h-3" /> : `0${step}`}
                          </span>
                          <span className="block truncate mt-0.5">{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-6">
                {/* STEP 1 — Customer Information */}
                {currentStep === 1 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="cc-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Full Name *
                        </label>
                        <input
                          id="cc-name"
                          type="text"
                          value={formData.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          placeholder="e.g. Priya Sharma"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                        />
                        {errors.fullName && <p className="text-xs text-red-700 mt-1">{errors.fullName}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Mobile Number *
                        </label>
                        <input
                          id="cc-mobile"
                          type="tel"
                          value={formData.mobile}
                          onChange={(e) => updateField('mobile', e.target.value)}
                          placeholder="10-digit mobile"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.mobile && <p className="text-xs text-red-700 mt-1">{errors.mobile}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Email Address *
                        </label>
                        <input
                          id="cc-email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                        />
                        {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="cc-city" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          City *
                        </label>
                        <input
                          id="cc-city"
                          type="text"
                          value={formData.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          placeholder="City"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                        />
                        {errors.city && <p className="text-xs text-red-700 mt-1">{errors.city}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-locality" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Locality / Area *
                        </label>
                        <input
                          id="cc-locality"
                          type="text"
                          value={formData.locality}
                          onChange={(e) => updateField('locality', e.target.value)}
                          placeholder="Area or neighbourhood"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                        />
                        {errors.locality && <p className="text-xs text-red-700 mt-1">{errors.locality}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-pin" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          PIN Code *
                        </label>
                        <input
                          id="cc-pin"
                          type="text"
                          maxLength={6}
                          value={formData.pinCode}
                          onChange={(e) => updateField('pinCode', e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit PIN"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.pinCode && <p className="text-xs text-red-700 mt-1">{errors.pinCode}</p>}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cc-address" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                        Property Address *
                      </label>
                      <textarea
                        id="cc-address"
                        rows={2}
                        value={formData.propertyAddress}
                        onChange={(e) => updateField('propertyAddress', e.target.value)}
                        placeholder="House/Villa number, street, apartment or landmark"
                        className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                      />
                      {errors.propertyAddress && <p className="text-xs text-red-700 mt-1">{errors.propertyAddress}</p>}
                    </div>
                  </div>
                )}

                {/* STEP 2 — Property Details */}
                {currentStep === 2 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cc-prop-type" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Property Type *
                        </label>
                        <select
                          id="cc-prop-type"
                          value={formData.propertyType}
                          onChange={(e) => updateField('propertyType', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
                        >
                          {PROPERTY_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                        {errors.propertyType && <p className="text-xs text-red-700 mt-1">{errors.propertyType}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-area" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Approximate Property Area (sq. ft.) *
                        </label>
                        <input
                          id="cc-area"
                          type="number"
                          min={100}
                          value={formData.approxAreaSqFt}
                          onChange={(e) => updateField('approxAreaSqFt', e.target.value)}
                          placeholder="e.g. 3200"
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.approxAreaSqFt && <p className="text-xs text-red-700 mt-1">{errors.approxAreaSqFt}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <label htmlFor="cc-floors" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Number of Floors *
                        </label>
                        <input
                          id="cc-floors"
                          type="number"
                          min={1}
                          value={formData.floors}
                          onChange={(e) => updateField('floors', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.floors && <p className="text-xs text-red-700 mt-1">{errors.floors}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-beds" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Bedrooms *
                        </label>
                        <input
                          id="cc-beds"
                          type="number"
                          min={0}
                          value={formData.bedrooms}
                          onChange={(e) => updateField('bedrooms', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.bedrooms && <p className="text-xs text-red-700 mt-1">{errors.bedrooms}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-baths" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Bathrooms *
                        </label>
                        <input
                          id="cc-baths"
                          type="number"
                          min={1}
                          value={formData.bathrooms}
                          onChange={(e) => updateField('bathrooms', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                        {errors.bathrooms && <p className="text-xs text-red-700 mt-1">{errors.bathrooms}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-balconies" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Balconies
                        </label>
                        <input
                          id="cc-balconies"
                          type="number"
                          min={0}
                          value={formData.balconies}
                          onChange={(e) => updateField('balconies', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xs font-semibold text-[#17231C] mb-2">
                          Furnishing Status
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {(['Furnished', 'Unfurnished', 'Semi-Furnished'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => updateField('furnishingStatus', status)}
                              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                                formData.furnishingStatus === status
                                  ? 'bg-[#153F2D] text-white border-[#153F2D]'
                                  : 'bg-white text-[#17231C] border-[#E5EAE3] hover:border-[#153F2D]'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-[#17231C] mb-2">
                          Occupancy Status
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {(['Occupied', 'Vacant'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => updateField('occupancyStatus', status)}
                              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                                formData.occupancyStatus === status
                                  ? 'bg-[#153F2D] text-white border-[#153F2D]'
                                  : 'bg-white text-[#17231C] border-[#E5EAE3] hover:border-[#153F2D]'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3 — Cleaning Requirements */}
                {currentStep === 3 && (
                  <div className="space-y-5">
                    <div>
                      <p className="text-sm font-semibold text-[#17231C] mb-1">
                        Select All Cleaning Requirements *
                      </p>
                      <p className="text-xs text-[#526258] mb-4">
                        Choose every area or specialised cleaning task needed for your property.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {CUSTOM_CLEANING_OPTIONS.map((option) => {
                          const checked = formData.cleaningRequirements.includes(option);
                          return (
                            <label
                              key={option}
                              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm cursor-pointer transition-colors ${
                                checked
                                  ? 'border-[#153F2D] bg-[#EAF2E9] text-[#153F2D] font-semibold'
                                  : 'border-[#E5EAE3] bg-white text-[#17231C] hover:border-[#245B40]/50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRequirement(option)}
                                className="accent-[#153F2D] w-4 h-4 rounded"
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </div>
                      {errors.cleaningRequirements && (
                        <p className="text-xs text-red-700 mt-2">{errors.cleaningRequirements}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="cc-desc" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                        Describe exactly what you need.
                      </label>
                      <textarea
                        id="cc-desc"
                        rows={4}
                        value={formData.customDescription}
                        onChange={(e) => updateField('customDescription', e.target.value)}
                        placeholder="Mention heavy grease areas, high ceiling glass, terrace moss, post-paint dust, or how long the home has been closed..."
                        className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 4 — UPLOAD PROPERTY PHOTOGRAPHS */}
                {currentStep === 4 && (
                  <ImageUploader
                    files={formData.mediaFiles}
                    onChange={(files) => updateField('mediaFiles', files)}
                    heading="Show Us Your Property"
                    description="Upload photos of your home so our team can better understand the cleaning requirements."
                    helperMessage="Clear photographs help us prepare a more accurate quotation."
                    allowVideo
                  />
                )}

                {/* STEP 5 — Schedule */}
                {currentStep === 5 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cc-date" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Preferred Service Date *
                        </label>
                        <input
                          id="cc-date"
                          type="date"
                          value={formData.preferredDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => updateField('preferredDate', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                        />
                        {errors.preferredDate && <p className="text-xs text-red-700 mt-1">{errors.preferredDate}</p>}
                      </div>

                      <div>
                        <label htmlFor="cc-time" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                          Preferred Time *
                        </label>
                        <select
                          id="cc-time"
                          value={formData.preferredTime}
                          onChange={(e) => updateField('preferredTime', e.target.value)}
                          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
                        >
                          {TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        {errors.preferredTime && <p className="text-xs text-red-700 mt-1">{errors.preferredTime}</p>}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#17231C] mb-2">Urgency</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(['Flexible', 'Within 7 days', 'Urgent'] as const).map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() => updateField('urgency', level)}
                            className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-colors ${
                              formData.urgency === level
                                ? 'bg-[#153F2D] text-white border-[#153F2D]'
                                : 'bg-white text-[#17231C] border-[#E5EAE3] hover:border-[#153F2D]'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 6 — Review & Submit */}
                {currentStep === 6 && (
                  <div className="space-y-6">
                    <div className="rounded-2xl bg-[#F7F8F4] border border-[#E5EAE3] p-5 space-y-4 text-sm">
                      <h3 className="font-display text-base font-bold text-[#17231C]">
                        Review Your Custom Cleaning Request
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <span className="text-xs text-[#526258] block">Customer & Contact</span>
                          <span className="font-semibold text-[#17231C]">
                            {formData.fullName} · {formData.mobile}
                          </span>
                          <span className="text-xs text-[#526258] block">{formData.email}</span>
                        </div>
                        <div>
                          <span className="text-xs text-[#526258] block">Property Address</span>
                          <span className="font-semibold text-[#17231C]">{formData.propertyAddress}</span>
                          <span className="text-xs text-[#526258] block">
                            {formData.locality}, {formData.city} — {formData.pinCode}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-[#526258] block">Property Specifications</span>
                          <span className="font-semibold text-[#17231C]">
                            {formData.propertyType} · {formData.approxAreaSqFt} sq. ft.
                          </span>
                          <span className="text-xs text-[#526258] block tabular-nums">
                            {formData.floors} floor(s), {formData.bedrooms} bed, {formData.bathrooms} bath, {formData.balconies} balcony ({formData.furnishingStatus}, {formData.occupancyStatus})
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-[#526258] block">Preferred Schedule</span>
                          <span className="font-semibold text-[#17231C]">
                            {formData.preferredDate} · {formData.preferredTime}
                          </span>
                          <span className="text-xs text-[#526258] block">Urgency: {formData.urgency}</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-xs text-[#526258] block mb-1">Cleaning Scope ({formData.cleaningRequirements.length})</span>
                        <p className="text-[#17231C] font-medium">
                          {formData.cleaningRequirements.join(' · ')}
                        </p>
                      </div>

                      <div>
                        <span className="text-xs text-[#526258] block mb-1.5">
                          Uploaded Property Photos ({formData.mediaFiles.length})
                        </span>
                        {formData.mediaFiles.length === 0 ? (
                          <p className="text-xs text-[#526258]">
                            No photos uploaded yet. You can still submit, or go back to Step 4 to attach images.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {formData.mediaFiles.map((file) =>
                              file.isVideo ? (
                                <span
                                  key={file.id}
                                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E5EAE3] text-xs"
                                >
                                  Video: {file.name}
                                </span>
                              ) : (
                                <img
                                  key={file.id}
                                  src={file.previewUrl}
                                  alt={file.name}
                                  className="w-16 h-14 rounded-lg object-cover border border-[#E5EAE3]"
                                />
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#526258]">
                      Your request goes straight to our sales team with the photos attached. Expect a call on {formData.mobile} within one working day.
                    </p>
                  </div>
                )}

                {submitError && (
                  <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">
                    {submitError}
                  </p>
                )}

                {/* Wizard Navigation Controls */}
                <div className="pt-4 border-t border-[#E5EAE3] flex items-center justify-between gap-3">
                  {currentStep > 1 ? (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E5EAE3] text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {currentStep < 6 ? (
                    <button
                      key="wizard-next-btn"
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors"
                    >
                      <span>Continue to {WIZARD_STEPS[currentStep].label}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      key="wizard-submit-btn"
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] text-sm font-bold hover:bg-[#E5B32E] transition-colors disabled:opacity-60"
                    >
                      <span>{submitting ? 'SUBMITTING…' : 'SUBMIT MY QUOTATION REQUEST'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </section>

        {/* Large Property & Before/After Visual Showcase */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#245B40]">Designed for Large & Complex Spaces</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
              Large Property Cleaning Scenarios
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2">
              Toggle between typical pre-cleaning site conditions and the finished outcome.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CUSTOM_CLEANING_SHOWCASE.map((item) => {
              const mode = beforeAfter[item.id] ?? 'after';
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#E5EAE3] overflow-hidden"
                >
                  <div className="relative aspect-[16/10] bg-[#EAF2E9]">
                    <ServiceVisual
                      visual={item.visual}
                      alt={item.title}
                      className={`w-full h-full object-cover transition-all duration-300 ${
                        mode === 'before' ? 'grayscale brightness-90' : ''
                      }`}
                    />
                    <div className="absolute bottom-3 left-3 flex items-center gap-1 p-1 rounded-lg bg-black/75">
                      <button
                        type="button"
                        onClick={() => setBeforeAfter((p) => ({ ...p, [item.id]: 'before' }))}
                        className={`px-3 py-1 rounded text-xs font-semibold ${
                          mode === 'before' ? 'bg-[#F5C542] text-[#17231C]' : 'text-white'
                        }`}
                      >
                        Before Condition
                      </button>
                      <button
                        type="button"
                        onClick={() => setBeforeAfter((p) => ({ ...p, [item.id]: 'after' }))}
                        className={`px-3 py-1 rounded text-xs font-semibold ${
                          mode === 'after' ? 'bg-[#F5C542] text-[#17231C]' : 'text-white'
                        }`}
                      >
                        After Cleaning
                      </button>
                    </div>
                  </div>
                  <div className="p-6 space-y-2">
                    <p className="text-xs font-semibold text-[#245B40]">{item.subtitle}</p>
                    <h3 className="font-display text-xl font-bold text-[#17231C]">{item.title}</h3>
                    <p className="text-sm text-[#526258] leading-relaxed">
                      {mode === 'before' ? item.beforeNote : item.afterNote}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
