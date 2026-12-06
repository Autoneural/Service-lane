import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';
import { FAQSection } from '../components/FAQSection';
import { HeroCarousel } from '../components/HeroCarousel';
import { HomeScopePlanner } from '../components/HomeScopePlanner';
import { Reveal } from '../components/Reveal';
import {
  SeoHead,
  buildFaqSchema,
  buildHowToSchema,
  buildLocalBusinessSchema,
} from '../components/SeoHead';
import { ServiceVisual } from '../components/SafeImage';
import { ServiceCard } from '../components/ServiceCard';
import { TestimonialSection } from '../components/TestimonialSection';
import { ALL_SERVICES, POPULAR_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
import { HOME_FAQS } from '../data/storefrontData';

const HOW_IT_WORKS = [
  {
    title: 'Choose a service',
    description:
      'Browse across 8 home-care categories — from everyday AC servicing and deep cleaning to full renovations.',
  },
  {
    title: 'Share requirements',
    description:
      'Select transparent upfront packages, describe an appliance fault, or upload photos for large-property cleaning and civil work.',
  },
  {
    title: 'Schedule or get quoted',
    description:
      'Pick a convenient arrival window for standard jobs or arrange a tailored site visit and written quotation.',
  },
  {
    title: 'Track to completion',
    description:
      'Follow every visit, digital invoice, and coordinator update from your customer account and My Bookings.',
  },
];

const CUSTOM_PROJECT_PIPELINE = [
  'Share Requirements',
  'Upload Photos',
  'Team Review',
  'Site Visit',
  'Written Quotation',
  'Your Approval',
  'Execution',
];

const POPULAR_FILTER_TABS = [
  { key: 'all', label: 'All Popular', match: () => true },
  {
    key: 'cooling',
    label: 'AC & Appliances',
    match: (cat: string) => cat === 'appliance-repair',
  },
  {
    key: 'cleaning',
    label: 'Cleaning',
    match: (cat: string) => cat === 'cleaning-pest',
  },
  {
    key: 'repairs',
    label: 'Electrical & Plumbing',
    match: (cat: string) => cat === 'electrician' || cat === 'plumber',
  },
  {
    key: 'painting',
    label: 'Painting',
    match: (cat: string) => cat === 'painting-walls',
  },
  {
    key: 'housekeeping',
    label: 'Housekeeping',
    match: (cat: string) => cat === 'instant-help',
  },
];

export const HomePage: React.FC = () => {
  const [popularFilter, setPopularFilter] = useState('all');

  const visiblePopularServices = useMemo(() => {
    const activeTab = POPULAR_FILTER_TABS.find((t) => t.key === popularFilter) ?? POPULAR_FILTER_TABS[0];
    return POPULAR_SERVICES.filter((svc) => activeTab.match(svc.categorySlug));
  }, [popularFilter]);

  return (
    <div className="space-y-20 sm:space-y-24 pb-24">
      <SeoHead
        title="ServiceLane — Home Deep Cleaning, AC Repair, Repairs & Renovation in India"
        description="Book trusted home services in India with transparent pricing: AC servicing & appliance repair, deep cleaning, pest control, domestic help, electrical, plumbing, carpentry, wall painting, and turnkey residential renovation."
        canonicalPath="/"
        keywords="home services India, AC servicing, home deep cleaning, sofa shampooing, electrician, plumber, carpenter, house painting, renovation, Kolkata, Bengaluru, Mumbai, Delhi NCR, ServiceLane"
        schemaGraph={[
          buildLocalBusinessSchema(),
          buildFaqSchema(HOME_FAQS),
          buildHowToSchema(
            'How to Book Home Services or Request a Renovation Quote on ServiceLane',
            HOW_IT_WORKS.map((item) => ({ name: item.title, text: item.description })),
          ),
        ]}
      />
      <HeroCarousel />

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#17231C] tracking-tight">
              What Service Do You Need Today?
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
              Every everyday home maintenance task and multi-room transformation, structured by scope.
            </p>
          </div>
          <Link
            to="/services"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#153F2D] hover:text-[#245B40] whitespace-nowrap"
          >
            <span>Browse Full Catalogue</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="sm:hidden flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 snap-x snap-mandatory">
          {SERVICE_CATEGORIES.map((category) => (
            <div key={category.slug} className="w-[78vw] max-w-[300px] shrink-0 snap-start">
              <CategoryCard category={category} compact />
            </div>
          ))}
        </div>

        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICE_CATEGORIES.map((category, idx) => (
            <Reveal key={category.slug} delayMs={(idx % 4) * 55}>
              <CategoryCard category={category} />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
              Popular Home Services
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2">
              Quick entry points into our most booked home care, maintenance, and upgrade scopes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {POPULAR_FILTER_TABS.map((tab) => {
              const active = popularFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPopularFilter(tab.key)}
                  aria-pressed={active}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#153F2D] text-white'
                      : 'bg-white text-[#526258] ring-1 ring-[#17231C]/10 hover:text-[#17231C] hover:ring-[#153F2D]/30'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <Link
              to="/services"
              className="group inline-flex items-center gap-1.5 pl-2 text-xs font-semibold text-[#153F2D] hover:text-[#245B40] whitespace-nowrap"
            >
              <span>All {ALL_SERVICES.length}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div key={popularFilter} className="animate-sl-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visiblePopularServices.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      <Reveal>
        <HomeScopePlanner />
      </Reveal>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="group rounded-[28px] bg-[#153F2D] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_24px_60px_-24px_rgba(21,63,45,0.4)]">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold text-[#F5C542]">
              Custom Cleaning · Independent Houses, Bungalows, Villas & Post-Construction
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight tracking-tight">
              Your Property Is Unique. Your Cleaning Plan Should Be Too.
            </h2>
            <p className="text-sm sm:text-base text-[#EAF2E9]/90 leading-relaxed">
              Multi-floor homes, bungalows, vacant residences, and post-renovation sites need more than a fixed apartment package. Share room details and upload property photos to receive a personalised cleaning quotation.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-[#EAF2E9]">
              {[
                'Multi-photo drag-and-drop upload',
                'Bungalow, villa & multi-floor scopes',
                'Post-construction & move-in checklists',
                'No arbitrary fixed online pricing',
              ].map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#F5C542] shrink-0" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                to="/custom-cleaning"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] transition-colors"
              >
                <span>Request a Custom Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] lg:min-h-full relative overflow-hidden">
            <ServiceVisual
              visual="photo-villa"
              alt="Clean modern Indian villa living room with polished marble floors"
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
            />
          </div>
        </div>
      </Reveal>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="group rounded-[28px] bg-white ring-1 ring-[#17231C]/8 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 min-h-[280px] lg:min-h-full order-2 lg:order-1 overflow-hidden">
            <ServiceVisual
              visual="photo-construction"
              alt="Modern residential kitchen renovation with stone swatches and blueprints"
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
            />
          </div>

          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5 order-1 lg:order-2">
            <p className="text-xs font-semibold text-[#245B40]">
              Project-Based Quotation Marketplace · 14 Specialised Scopes
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#17231C] leading-tight tracking-tight">
              Building, Renovating or Improving Your Home?
            </h2>
            <p className="text-sm sm:text-base text-[#526258] leading-relaxed">
              Get professional support for your residential construction and renovation requirements — from kitchen and bathroom remodels to civil repairs, flooring, waterproofing, and new home builds.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#153F2D]">
              <span>New Home Construction</span>
              <span aria-hidden="true">·</span>
              <span>Kitchen &amp; Bathroom Renovation</span>
              <span aria-hidden="true">·</span>
              <span>Structural Repairs</span>
              <span aria-hidden="true">·</span>
              <span>Waterproofing &amp; Interior Fit-outs</span>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/services/construction-renovation"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#153F2D] text-white font-semibold text-sm sm:text-base hover:bg-[#245B40] transition-colors"
              >
                <span>Discuss Your Project</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services/construction-renovation#assessment-form"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full ring-1 ring-[#17231C]/15 text-[#17231C] font-semibold text-sm hover:bg-[#F7F8F4] transition-colors"
              >
                <span>Request Free Assessment</span>
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      <section id="how-it-works" className="bg-[#F0F3EC] border-y border-[#17231C]/8 py-16 sm:py-20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
              How ServiceLane Works
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
              Straightforward scheduling for everyday services, and a photo-backed quotation workflow for custom properties.
            </p>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {HOW_IT_WORKS.map((item, idx) => (
              <li
                key={item.title}
                className="space-y-2.5 lg:border-l lg:first:border-l-0 lg:border-[#17231C]/10 lg:first:pl-0 lg:pl-8"
              >
                <span className="text-xs font-semibold text-[#245B40] tabular-nums">
                  {idx + 1}.
                </span>
                <h3 className="font-display text-lg font-bold text-[#17231C]">{item.title}</h3>
                <p className="text-sm text-[#526258] leading-relaxed">{item.description}</p>
              </li>
            ))}
          </ol>

          <div className="pt-8 border-t border-[#17231C]/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <p className="text-xs font-semibold text-[#153F2D] shrink-0">Custom Cleaning &amp; Renovation Workflow</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#526258]">
              {CUSTOM_PROJECT_PIPELINE.map((stage, idx) => (
                <React.Fragment key={stage}>
                  <span className="font-medium text-[#17231C]">{stage}</span>
                  {idx < CUSTOM_PROJECT_PIPELINE.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-[#245B40]/60 shrink-0" aria-hidden="true" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <TestimonialSection />
      </Reveal>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <FAQSection id="faqs" faqs={HOME_FAQS} />
      </Reveal>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="rounded-[28px] bg-[#153F2D] px-8 py-14 sm:px-14 sm:py-16 text-center space-y-6 shadow-[0_24px_60px_-24px_rgba(21,63,45,0.4)]">
          <p className="text-xs font-semibold text-[#F5C542]">
            Every Home Service, One Trusted Lane.
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white max-w-2xl mx-auto leading-tight">
            Your Home Needs Attention. ServiceLane Is Here.
          </h2>
          <p className="text-sm sm:text-base text-[#EAF2E9]/90 max-w-xl mx-auto">
            Book everyday maintenance in minutes or share your property photos for a personalised cleaning or renovation quotation.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/services"
              className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] active:scale-[0.98] transition-all"
            >
              <span>Explore Services</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/request-quote"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/15 border border-white/30 text-white font-semibold text-sm sm:text-base hover:bg-white/25 active:scale-[0.98] transition-all"
            >
              <span>Request Custom Quote</span>
            </Link>
          </div>
        </div>
      </Reveal>
    </div>
  );
};
