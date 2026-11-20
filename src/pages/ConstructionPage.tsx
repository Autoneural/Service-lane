import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, HardHat } from 'lucide-react';
import { FAQSection } from '../components/FAQSection';
import { QuoteRequestForm } from '../components/QuoteRequestForm';
import { ServiceVisual } from '../components/SafeImage';
import { getCategoryBySlug } from '../data/catalog';
import { CONSTRUCTION_DEMO_PROJECTS } from '../data/demoData';

export const ConstructionPage: React.FC = () => {
  const category = getCategoryBySlug('construction-renovation');
  const [selectedProjectType, setSelectedProjectType] = useState('Complete Home Renovation');
  const [beforeAfterView, setBeforeAfterView] = useState<Record<string, 'before' | 'after'>>({});

  if (!category) return null;

  const allConstructionServices = category.subcategories.flatMap((s) => s.services);

  const handleSelectProjectCard = (serviceName: string) => {
    setSelectedProjectType(serviceName);
    const formEl = document.getElementById('assessment-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="pb-20 space-y-16">
      {/* Hero Banner */}
      <section className="relative bg-[#153F2D] text-white overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-[#F5C542]">
              ServiceLane Construction & Renovation · Project Quotation Marketplace
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
              From Civil Repairs to Complete Home Renovations.
            </h1>
            <p className="text-sm sm:text-base text-[#EAF2E9]/90 leading-relaxed max-w-xl">
              Construction and renovation require engineering review, material clarity, and site inspection — not generic online price tags. Share your scope and schedule a structured project assessment.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#assessment-form"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors"
              >
                <span>Request Project Quotation</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#assessment-form"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition-colors"
              >
                <span>Request Site Visit</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
              <ServiceVisual
                visual="photo-construction"
                alt="Modern residential renovation in progress with stone swatches and blueprints"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-16">
        {/* All 14 Construction Service Sections */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#245B40]">14 Dedicated Project Scopes</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
              Construction & Renovation Services
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2">
              Select any scope below to pre-fill your Free Project Assessment request. No fixed construction prices are invented online.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {allConstructionServices.map((svc, idx) => (
              <div
                key={svc.id}
                className="rounded-2xl bg-white border border-[#E5EAE3] p-5 flex flex-col justify-between gap-4 hover:border-[#153F2D]/45 transition-colors"
              >
                <div>
                  <p className="font-mono text-xs text-[#245B40] tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {svc.subcategoryName}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#17231C] mt-1.5">
                    {svc.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#526258] mt-2 leading-relaxed">
                    {svc.shortDescription}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E5EAE3] flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#526258]">Quote after site visit</span>
                  <button
                    type="button"
                    onClick={() => handleSelectProjectCard(svc.name)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:text-[#245B40]"
                  >
                    <span>Select Scope</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Before-and-After Demonstration Project Gallery */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#245B40]">
              Clearly Identified Demonstration Projects
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
              Project Gallery & Before-and-After Presentation
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
              The examples below are illustrative demonstration projects showing how residential renovation scopes are structured from initial condition to completed handover.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {CONSTRUCTION_DEMO_PROJECTS.map((proj) => {
              const mode = beforeAfterView[proj.id] ?? 'after';
              return (
                <article
                  key={proj.id}
                  className="rounded-2xl bg-white border border-[#E5EAE3] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#EAF2E9]">
                      <ServiceVisual
                        visual={proj.visual}
                        alt={proj.title}
                        className={`w-full h-full object-cover transition-all duration-300 ${
                          mode === 'before' ? 'grayscale contrast-90 brightness-90' : ''
                        }`}
                      />
                      <div className="absolute bottom-3 left-3 flex items-center gap-1 p-1 rounded-lg bg-black/75 backdrop-blur-sm">
                        <button
                          type="button"
                          onClick={() => setBeforeAfterView((prev) => ({ ...prev, [proj.id]: 'before' }))}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                            mode === 'before' ? 'bg-[#F5C542] text-[#17231C]' : 'text-white hover:text-[#F5C542]'
                          }`}
                        >
                          Before Scope
                        </button>
                        <button
                          type="button"
                          onClick={() => setBeforeAfterView((prev) => ({ ...prev, [proj.id]: 'after' }))}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                            mode === 'after' ? 'bg-[#F5C542] text-[#17231C]' : 'text-white hover:text-[#F5C542]'
                          }`}
                        >
                          Target Finish
                        </button>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <p className="text-xs font-semibold text-[#245B40]">{proj.label}</p>
                      <h3 className="font-display text-lg font-bold text-[#17231C]">{proj.title}</h3>
                      <p className="text-xs text-[#526258] leading-relaxed">{proj.scope}</p>

                      <div className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-3.5 text-xs text-[#17231C] leading-relaxed">
                        <span className="font-semibold text-[#153F2D] block mb-1">
                          {mode === 'before' ? 'Initial Site Condition (Demo):' : 'Post-Renovation Outcome (Demo):'}
                        </span>
                        {mode === 'before' ? proj.beforeSummary : proj.afterSummary}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Our Project Process & Why Choose ServiceLane */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2.5">
              <HardHat className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#17231C]">Our Project Process</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {category.processSteps.map((step, idx) => (
                <div key={step.title} className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-4 space-y-1.5">
                  <span className="font-mono text-xs font-semibold text-[#153F2D]">0{idx + 1}.</span>
                  <h3 className="font-display text-base font-bold text-[#17231C]">{step.title}</h3>
                  <p className="text-xs text-[#526258] leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#EAF2E9] border border-[#245B40]/20 p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#17231C]">Why Plan With ServiceLane</h2>
            </div>
            <ul className="space-y-3 text-sm text-[#17231C]">
              {[
                'Structured intake capturing site condition, area, and drawings upfront',
                'No misleading flat-rate pricing for structural or civil works',
                'Single platform covering civil renovation plus post-project cleaning and painting',
                'Clear customer review and approval before project execution begins',
                'Centralized tracking of every submitted project assessment in your account',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Construction Quotation Form */}
        <section id="assessment-form" className="scroll-mt-24">
          <QuoteRequestForm key={selectedProjectType} defaultProjectType={selectedProjectType} />
        </section>

        {/* FAQs */}
        <FAQSection
          title="Construction & Renovation FAQs"
          subtitle="Understand how assessments, site visits, and custom quotations work."
          faqs={category.faqs}
        />
      </div>
    </div>
  );
};
