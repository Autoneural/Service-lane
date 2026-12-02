import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, ArrowRight, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { storefront } from '../services/api';
import {
  CONSTRUCTION_BUDGET_RANGES,
  CONSTRUCTION_PROJECT_TYPES,
  PROPERTY_TYPES,
} from '../data/demoData';
import { ConstructionQuoteFormData, ConstructionQuoteRequest } from '../types';
import { validateConstructionForm } from '../utils/marketplace';
import { ImageUploader } from './ImageUploader';

interface QuoteRequestFormProps {
  defaultProjectType?: string;
}

export const QuoteRequestForm: React.FC<QuoteRequestFormProps> = ({
  defaultProjectType = 'Complete Home Renovation',
}) => {
  const { user, location, submitConstructionRequest } = useApp();

  const [formData, setFormData] = useState<ConstructionQuoteFormData>({
    fullName: user?.name ?? '',
    mobile: user?.mobile ?? '',
    email: user?.email ?? '',
    projectLocation: `${location.locality}, ${location.city}`,
    propertyType: 'Independent house',
    projectType: defaultProjectType,
    approxAreaSqFt: '',
    currentCondition: 'Existing property — occupied',
    workDescription: '',
    budgetRange: CONSTRUCTION_BUDGET_RANGES[2],
    expectedStartDate: '',
    expectedTimeline: '1–3 Months',
    projectPhotos: [],
    designDocNames: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRecord, setSubmittedRecord] = useState<ConstructionQuoteRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const updateField = <K extends keyof ConstructionQuoteFormData>(
    key: K,
    value: ConstructionQuoteFormData[K],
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

  const handleDesignDocs = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    const names = Array.from(fileList).map((f) => f.name);
    updateField('designDocNames', [...formData.designDocNames, ...names]);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateConstructionForm(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const data: ConstructionQuoteRequest['data'] = {
        fullName: formData.fullName.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        projectLocation: formData.projectLocation.trim(),
        propertyType: formData.propertyType,
        projectType: formData.projectType,
        approxAreaSqFt: formData.approxAreaSqFt.trim(),
        currentCondition: formData.currentCondition,
        workDescription: formData.workDescription.trim(),
        budgetRange: formData.budgetRange,
        expectedStartDate: formData.expectedStartDate,
        expectedTimeline: formData.expectedTimeline,
        designDocNames: formData.designDocNames,
        photoCount: formData.projectPhotos.length,
        photoNames: formData.projectPhotos.map((p) => p.name),
        previewThumbnails: formData.projectPhotos
          .filter((p) => !p.isVideo)
          .slice(0, 4)
          .map((p) => p.previewUrl),
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await storefront.submitConstruction(data);
      const record: ConstructionQuoteRequest = {
        id: `cr-${Date.now()}`,
        referenceNumber: result.lead.referenceNumber,
        createdAt: new Date().toISOString(),
        status: 'Request Submitted',
        data,
      };
      submitConstructionRequest(record);
      setSubmittedRecord(record);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div
        className="rounded-2xl border border-[#153F2D]/25 bg-white p-6 sm:p-8 space-y-6"
        data-testid="construction-quote-success"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-mono font-semibold text-[#245B40]">
              Reference: {submittedRecord.referenceNumber}
            </p>
            <h3 className="font-display text-2xl font-bold text-[#17231C] mt-1">
              Your Project Assessment Request Has Been Submitted.
            </h3>
            <p className="text-sm text-[#526258] mt-2 leading-relaxed">
              Construction and renovation work requires technical review and often an on-site visit before a final itemised quotation can be issued. Our team will call you on the number provided to schedule the assessment.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-[#526258] block">Project Type</span>
            <span className="font-semibold text-[#17231C]">{submittedRecord.data.projectType}</span>
          </div>
          <div>
            <span className="text-xs text-[#526258] block">Location & Property</span>
            <span className="font-semibold text-[#17231C]">
              {submittedRecord.data.propertyType} · {submittedRecord.data.projectLocation}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#526258] block">Approximate Area</span>
            <span className="font-semibold text-[#17231C] tabular-nums">
              {submittedRecord.data.approxAreaSqFt} sq. ft.
            </span>
          </div>
          <div>
            <span className="text-xs text-[#526258] block">Estimated Budget & Timeline</span>
            <span className="font-semibold text-[#17231C]">
              {submittedRecord.data.budgetRange} ({submittedRecord.data.expectedTimeline})
            </span>
          </div>
          <div className="sm:col-span-2">
            <span className="text-xs text-[#526258] block">Work Summary</span>
            <p className="text-[#17231C] mt-0.5">{submittedRecord.data.workDescription}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/account?tab=construction"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors"
          >
            <span>View in Customer Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setSubmittedRecord(null)}
            className="px-5 py-3 rounded-xl border border-[#E5EAE3] text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
          >
            Submit Another Project Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#E5EAE3] bg-white p-6 sm:p-8 space-y-6"
    >
      <div>
        <p className="text-xs font-semibold text-[#245B40]">No Flat Online Pricing · Site Assessment First</p>
        <h3 className="font-display text-2xl font-bold text-[#17231C] mt-1">
          Request a Free Project Assessment
        </h3>
        <p className="text-sm text-[#526258] mt-1.5">
          Share your construction, structural repair, or renovation scope. Our team reviews your requirements and coordinates a site visit before issuing a quotation.
        </p>
      </div>

      {/* Contact Info */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="cr-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Full Name *
          </label>
          <input
            id="cr-name"
            type="text"
            value={formData.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
          />
          {errors.fullName && <p className="text-xs text-red-700 mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="cr-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Mobile Number *
          </label>
          <input
            id="cr-mobile"
            type="tel"
            value={formData.mobile}
            onChange={(e) => updateField('mobile', e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
          />
          {errors.mobile && <p className="text-xs text-red-700 mt-1">{errors.mobile}</p>}
        </div>

        <div>
          <label htmlFor="cr-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Email Address *
          </label>
          <input
            id="cr-email"
            type="email"
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
          />
          {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
        </div>
      </div>

      {/* Project Basics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="cr-location" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Project Location *
          </label>
          <input
            id="cr-location"
            type="text"
            value={formData.projectLocation}
            onChange={(e) => updateField('projectLocation', e.target.value)}
            placeholder="Area, City, PIN"
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
          />
          {errors.projectLocation && <p className="text-xs text-red-700 mt-1">{errors.projectLocation}</p>}
        </div>

        <div>
          <label htmlFor="cr-prop-type" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Property Type *
          </label>
          <select
            id="cr-prop-type"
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
          <label htmlFor="cr-proj-type" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Project Type *
          </label>
          <select
            id="cr-proj-type"
            value={formData.projectType}
            onChange={(e) => updateField('projectType', e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
          >
            {CONSTRUCTION_PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errors.projectType && <p className="text-xs text-red-700 mt-1">{errors.projectType}</p>}
        </div>

        <div>
          <label htmlFor="cr-area" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Approximate Property Area (sq. ft.) *
          </label>
          <input
            id="cr-area"
            type="number"
            min={50}
            value={formData.approxAreaSqFt}
            onChange={(e) => updateField('approxAreaSqFt', e.target.value)}
            placeholder="e.g. 1800"
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
          />
          {errors.approxAreaSqFt && <p className="text-xs text-red-700 mt-1">{errors.approxAreaSqFt}</p>}
        </div>

        <div>
          <label htmlFor="cr-condition" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Current Property Condition *
          </label>
          <select
            id="cr-condition"
            value={formData.currentCondition}
            onChange={(e) => updateField('currentCondition', e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
          >
            <option value="Open plot / Empty land">Open plot / Empty land</option>
            <option value="Bare shell / Under construction">Bare shell / Under construction</option>
            <option value="Existing property — vacant">Existing property — vacant</option>
            <option value="Existing property — occupied">Existing property — occupied</option>
            <option value="Older structure needing structural repair">Older structure needing structural repair</option>
          </select>
          {errors.currentCondition && <p className="text-xs text-red-700 mt-1">{errors.currentCondition}</p>}
        </div>

        <div>
          <label htmlFor="cr-budget" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Estimated Budget Range *
          </label>
          <select
            id="cr-budget"
            value={formData.budgetRange}
            onChange={(e) => updateField('budgetRange', e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
          >
            {CONSTRUCTION_BUDGET_RANGES.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
          {errors.budgetRange && <p className="text-xs text-red-700 mt-1">{errors.budgetRange}</p>}
        </div>

        <div>
          <label htmlFor="cr-start" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Expected Starting Date *
          </label>
          <input
            id="cr-start"
            type="date"
            value={formData.expectedStartDate}
            onChange={(e) => updateField('expectedStartDate', e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
          />
          {errors.expectedStartDate && <p className="text-xs text-red-700 mt-1">{errors.expectedStartDate}</p>}
        </div>

        <div className="sm:col-span-1 lg:col-span-2">
          <label htmlFor="cr-timeline" className="block text-xs font-semibold text-[#17231C] mb-1.5">
            Expected Completion Timeline *
          </label>
          <select
            id="cr-timeline"
            value={formData.expectedTimeline}
            onChange={(e) => updateField('expectedTimeline', e.target.value)}
            className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C]"
          >
            <option value="Under 1 Month">Under 1 Month</option>
            <option value="1–3 Months">1–3 Months</option>
            <option value="3–6 Months">3–6 Months</option>
            <option value="6–12 Months">6–12 Months</option>
            <option value="12+ Months (Full Residential Build)">12+ Months (Full Residential Build)</option>
            <option value="Flexible — advise after assessment">Flexible — advise after assessment</option>
          </select>
          {errors.expectedTimeline && <p className="text-xs text-red-700 mt-1">{errors.expectedTimeline}</p>}
        </div>
      </div>

      {/* Required Work Description */}
      <div>
        <label htmlFor="cr-desc" className="block text-xs font-semibold text-[#17231C] mb-1.5">
          Required Work Description *
        </label>
        <textarea
          id="cr-desc"
          rows={4}
          value={formData.workDescription}
          onChange={(e) => updateField('workDescription', e.target.value)}
          placeholder="Describe structural changes, rooms to renovate, flooring/tiling preferences, waterproofing needs, or civil repair areas..."
          className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
        />
        {errors.workDescription && <p className="text-xs text-red-700 mt-1">{errors.workDescription}</p>}
      </div>

      {/* Project Photographs */}
      <ImageUploader
        files={formData.projectPhotos}
        onChange={(files) => updateField('projectPhotos', files)}
        heading="Project Photographs"
        description="Upload current site, room, kitchen, bathroom, terrace, or structural photos."
        helperMessage="Clear site photographs help our engineers prepare for your project assessment."
      />

      {/* Optional Floor Plan or Design Documents */}
      <div className="rounded-xl border border-[#E5EAE3] bg-[#F7F8F4] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#17231C]">Floor Plan or Design Documents (Optional)</p>
            <p className="text-xs text-[#526258] mt-0.5">Attach PDF drawings, sketches, or reference blueprints if available.</p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E5EAE3] text-xs font-semibold text-[#153F2D] hover:border-[#153F2D] cursor-pointer transition-colors whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Attach Documents</span>
            <input
              type="file"
              multiple
              accept=".pdf,.dwg,.png,.jpg,.jpeg"
              onChange={handleDesignDocs}
              className="sr-only"
            />
          </label>
        </div>

        {formData.designDocNames.length > 0 && (
          <ul className="flex flex-wrap gap-2 pt-1">
            {formData.designDocNames.map((name, idx) => (
              <li
                key={`${name}-${idx}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5EAE3] text-xs text-[#17231C]"
              >
                <FileText className="w-3.5 h-3.5 text-[#153F2D]" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {submitError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">
          {submitError}
        </p>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E5EAE3]">
        <p className="text-xs text-[#526258] max-w-md">
          Final construction quotations are issued only after review and a site assessment. There is no charge for the assessment.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors whitespace-nowrap disabled:opacity-60"
        >
          <span>{submitting ? 'Submitting…' : 'Request a Free Project Assessment'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};
