import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, HardHat, Paintbrush } from 'lucide-react';
import { QuoteRequestForm } from '../components/QuoteRequestForm';
import { SeoHead, buildBreadcrumbSchema } from '../components/SeoHead';

export const RequestQuotePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'construction' | 'painting'>('construction');

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <SeoHead
        title="Request a Custom Project Quote — Cleaning, Painting & Renovation"
        description="Choose a tailored assessment flow for villa & multi-floor deep cleaning, full home painting & waterproofing, or residential construction & renovation."
        canonicalPath="/request-quote"
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Request Quote', path: '/request-quote' },
          ]),
        ]}
      />
      <div className="rounded-3xl bg-[#153F2D] text-white p-8 sm:p-12 space-y-4">
        <p className="text-xs font-semibold text-[#F5C542]">Tailored Project Quotations</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          Request a Custom Quote
        </h1>
        <p className="text-sm sm:text-base text-[#EAF2E9]/90 max-w-2xl leading-relaxed">
          Choose the project flow that fits your home. Large-property cleaning, home painting, and residential construction all receive tailored assessments instead of flat online guesses.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/custom-cleaning"
          className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4 hover:border-[#153F2D] hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#17231C]">
              Custom Large-Property Cleaning
            </h2>
            <p className="text-sm text-[#526258] leading-relaxed">
              6-step wizard for bungalows, villas, independent houses, multi-floor buildings, and post-construction cleanups with multi-photo upload.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#153F2D]">
            <span>Open Custom Cleaning Wizard</span>
            <ArrowRight className="w-4 h-4" />
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setActiveTab('construction')}
          className={`text-left rounded-2xl border p-6 space-y-4 transition-all flex flex-col justify-between ${
            activeTab === 'construction'
              ? 'bg-[#EAF2E9] border-[#153F2D]'
              : 'bg-white border-[#E5EAE3] hover:border-[#153F2D]'
          }`}
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-white text-[#153F2D] flex items-center justify-center border border-[#E5EAE3]">
              <HardHat className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#17231C]">
              Construction & Renovation
            </h2>
            <p className="text-sm text-[#526258] leading-relaxed">
              New home builds, kitchen/bathroom renovations, civil repairs, flooring, and waterproofing assessed with a site visit.
            </p>
          </div>
          <span className="text-sm font-semibold text-[#153F2D]">
            {activeTab === 'construction' ? 'Selected below' : 'Select Construction Form'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('painting')}
          className={`text-left rounded-2xl border p-6 space-y-4 transition-all flex flex-col justify-between ${
            activeTab === 'painting'
              ? 'bg-[#EAF2E9] border-[#153F2D]'
              : 'bg-white border-[#E5EAE3] hover:border-[#153F2D]'
          }`}
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-white text-[#153F2D] flex items-center justify-center border border-[#E5EAE3]">
              <Paintbrush className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#17231C]">
              Full Home Painting & Waterproofing
            </h2>
            <p className="text-sm text-[#526258] leading-relaxed">
              Site measurement and wall condition inspection with Asian Paints, Berger, or Dulux options and damp-proofing quotes.
            </p>
          </div>
          <span className="text-sm font-semibold text-[#153F2D]">
            {activeTab === 'painting' ? 'Selected below' : 'Select Painting Survey Form'}
          </span>
        </button>
      </div>

      <QuoteRequestForm
        key={activeTab}
        defaultProjectType={
          activeTab === 'painting' ? 'Painting and Finishing' : 'Complete Home Renovation'
        }
      />
    </div>
  );
};
