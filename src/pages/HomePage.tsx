import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';
import { FAQSection } from '../components/FAQSection';
import { HeroCarousel } from '../components/HeroCarousel';
import { HomeScopePlanner } from '../components/HomeScopePlanner';
import { EASE_OUT_EXPO, Reveal, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { ServiceVisual } from '../components/SafeImage';
import { SearchBar } from '../components/SearchBar';
import { ServiceCard } from '../components/ServiceCard';
import { TestimonialSection } from '../components/TestimonialSection';
import { POPULAR_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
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

export const HomePage: React.FC = () => {
  return (
    <div className="space-y-24 pb-24">
      <div>
        <HeroCarousel />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: EASE_OUT_EXPO }}
          className="max-w-[1400px] mx-auto px-4 sm:px-6 -mt-6 relative z-20"
        >
          <div className="rounded-2xl bg-white border border-[#17231C]/10 p-3 sm:p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex-1">
                <SearchBar placeholder="Search AC repair, bathroom cleaning, sofa shampooing, electrician, kitchen renovation..." />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/custom-cleaning"
                  className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs sm:text-sm font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap"
                >
                  Custom Cleaning Quote
                </Link>
                <Link
                  to="/services/construction-renovation"
                  className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl bg-[#F7F8F4] border border-[#17231C]/10 text-[#17231C] text-xs sm:text-sm font-semibold hover:border-[#153F2D]/40 transition-colors whitespace-nowrap"
                >
                  Renovation Quote
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#17231C]/6 text-xs">
              <span className="text-[#526258] font-medium mr-1">Popular right now:</span>
              {[
                { label: 'Foam-jet AC · ₹599', to: '/service/appliance-repair-air-conditioner-foam-jet-ac-servicing' },
                { label: '1 BHK Deep Clean · ₹2,899', to: '/service/cleaning-pest-full-home-cleaning-1-bhk-cleaning' },
                { label: 'Sofa Shampooing · ₹599', to: '/service/cleaning-pest-sofa-seating-fabric-sofa-shampooing' },
                { label: 'Instant Help · ₹149', to: '/service/instant-help-daily-household-sweeping' },
                { label: 'Switch Repair · ₹99', to: '/service/electrician-switches-sockets-switch-installation-and-replacement' },
                { label: 'Tap Repair · ₹129', to: '/service/plumber-taps-mixers-showers-tap-repair' },
              ].map((quick) => (
                <Link
                  key={quick.to}
                  to={quick.to}
                  className="px-3 py-1 rounded-full bg-[#F7F8F4] hover:bg-[#EAF2E9] text-[#17231C] hover:text-[#153F2D] font-medium transition-colors tabular-nums"
                >
                  {quick.label}
                </Link>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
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
        </Reveal>

        <div className="sm:hidden flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 snap-x snap-mandatory">
          {SERVICE_CATEGORIES.map((category) => (
            <div key={category.slug} className="w-[78vw] max-w-[300px] shrink-0 snap-start">
              <CategoryCard category={category} compact />
            </div>
          ))}
        </div>

        <StaggerGrid className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICE_CATEGORIES.map((category) => (
            <StaggerItem key={category.slug}>
              <CategoryCard category={category} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
              Popular Home Services
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2">
              Quick entry points into our most booked home care, maintenance, and upgrade categories.
            </p>
          </div>
          <Link
            to="/services"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#153F2D] hover:text-[#245B40] whitespace-nowrap"
          >
            <span>View All Services</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {POPULAR_SERVICES.map((service) => (
            <StaggerItem key={service.id}>
              <ServiceCard service={service} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <HomeScopePlanner />

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="group rounded-3xl bg-[#153F2D] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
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
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] transition-colors"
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
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
            />
          </div>
        </div>
      </Reveal>

      <Reveal className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="group rounded-3xl bg-white border border-[#E5EAE3] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
          <div className="lg:col-span-6 min-h-[280px] lg:min-h-full order-2 lg:order-1 overflow-hidden">
            <ServiceVisual
              visual="photo-construction"
              alt="Modern residential kitchen renovation with stone swatches and blueprints"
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
              <span>Kitchen & Bathroom Renovation</span>
              <span aria-hidden="true">·</span>
              <span>Structural Repairs</span>
              <span aria-hidden="true">·</span>
              <span>Waterproofing & Interior Fit-outs</span>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/services/construction-renovation"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm sm:text-base hover:bg-[#245B40] transition-colors"
              >
                <span>Discuss Your Project</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services/construction-renovation#assessment-form"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#E5EAE3] text-[#17231C] font-semibold text-sm hover:bg-[#F7F8F4] transition-colors"
              >
                <span>Request Free Assessment</span>
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      <section id="how-it-works" className="bg-[#F0F3EC] border-y border-[#17231C]/8 py-16 sm:py-20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
                How ServiceLane Works
              </h2>
              <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
                Straightforward scheduling for everyday services, and a photo-backed quotation workflow for custom properties.
              </p>
            </div>
          </Reveal>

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
        <div className="rounded-3xl bg-[#153F2D] px-8 py-14 sm:px-14 sm:py-16 text-center space-y-6">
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
              className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] active:scale-[0.98] transition-all"
            >
              <span>Explore Services</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/request-quote"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 border border-white/30 text-white font-semibold text-sm sm:text-base hover:bg-white/25 active:scale-[0.98] transition-all"
            >
              <span>Request Custom Quote</span>
            </Link>
          </div>
        </div>
      </Reveal>
    </div>
  );
};
