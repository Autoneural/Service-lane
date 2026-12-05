import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';
import { FAQSection } from '../components/FAQSection';
import { HeroCarousel } from '../components/HeroCarousel';
import { EASE_OUT_EXPO, Reveal, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { ServiceVisual } from '../components/SafeImage';
import { SearchBar } from '../components/SearchBar';
import { ServiceCard } from '../components/ServiceCard';
import { TestimonialSection } from '../components/TestimonialSection';
import { POPULAR_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
import { HOME_FAQS } from '../data/storefrontData';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose a Service',
    description:
      'Browse across 8 home-care categories — from everyday AC servicing and deep cleaning to full renovations.',
  },
  {
    step: '02',
    title: 'Share Your Requirements',
    description:
      'Pick standard packages, describe an appliance fault, or upload photos for large-property custom cleaning and construction.',
  },
  {
    step: '03',
    title: 'Select a Schedule or Request a Quote',
    description:
      'Book an instant arrival slot for standard tasks or request a tailored site visit and quotation for major projects.',
  },
  {
    step: '04',
    title: 'Get Your Service Done',
    description:
      'Track your submitted requests, bookings, and quotation updates from one organized Customer Dashboard.',
  },
];

const WHY_SERVICELANE = [
  {
    title: 'Easy Service Discovery',
    detail: 'Structured categories, instant search, and transparent service scopes help you find the exact task in seconds.',
  },
  {
    title: 'Convenient Booking Models',
    detail: 'Instant fixed-scope bookings, diagnostic repair visits, and recurring domestic-help plans in one flow.',
  },
  {
    title: 'Multiple Home-Service Categories',
    detail: 'Every everyday maintenance need plus civil renovation and construction under a single roof.',
  },
  {
    title: 'Custom Quotations for Larger Projects',
    detail: 'Bungalows, villas, post-construction cleanups, and renovations receive photo-backed custom assessments instead of guesswork pricing.',
  },
  {
    title: 'Transparent Service Requirements',
    detail: 'Clear notes on when diagnostic inspections, site surveys, or brand material choices apply before work starts.',
  },
  {
    title: 'Convenient Customer Support',
    detail: 'Manage bookings, saved addresses, and quotation requests effortlessly from your dashboard or support page.',
  },
];

const CUSTOM_PROJECT_PIPELINE = [
  'Share Requirements',
  'Upload Photos',
  'Team Review',
  'Site Visit (if required)',
  'Quotation',
  'Customer Approval',
  'Project Execution',
];

export const HomePage: React.FC = () => {
  return (
    <div className="space-y-20 pb-20">
      <div>
        <HeroCarousel />
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT_EXPO }}
          className="max-w-[1400px] mx-auto px-4 sm:px-6 -mt-6 relative z-20"
        >
          <div className="rounded-2xl bg-white border border-[#E5EAE3] shadow-lg shadow-[#153F2D]/6 p-3 sm:p-4 flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1">
              <SearchBar placeholder="Search AC repair, bathroom cleaning, sofa shampooing, electrician, kitchen renovation..." />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/custom-cleaning"
                className="px-4 py-3 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs sm:text-sm font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap"
              >
                Custom Cleaning Quote
              </Link>
              <Link
                to="/services/construction-renovation"
                className="px-4 py-3 rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] text-[#17231C] text-xs sm:text-sm font-semibold hover:border-[#153F2D] transition-colors whitespace-nowrap"
              >
                Renovation Quote
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#245B40]">ServiceLane Categories</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#17231C] tracking-tight mt-1">
              What Service Do You Need Today?
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
              From everyday home maintenance to complete home transformation, ServiceLane is here to help.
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
            <p className="text-xs font-semibold text-[#245B40]">Most Requested</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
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

      <section id="how-it-works" className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold text-[#245B40]">Simple Process</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
            How ServiceLane Works
          </h2>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <StaggerItem
              key={item.step}
              className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-3 hover:-translate-y-0.5 hover:shadow-md hover:border-[#245B40]/35 transition-all duration-300"
            >
              <span className="font-mono text-sm font-semibold text-[#153F2D] bg-[#EAF2E9] inline-block px-2.5 py-1 rounded-lg tabular-nums">
                {item.step}
              </span>
              <h3 className="font-display text-lg font-bold text-[#17231C]">{item.title}</h3>
              <p className="text-sm text-[#526258] leading-relaxed">{item.description}</p>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <section className="bg-[#EAF2E9]/70 border-y border-[#E5EAE3] py-16">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-10">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold text-[#245B40]">Your Home. Our Responsibility.</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
              Why Choose ServiceLane?
            </h2>
            <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
              Built around straightforward discovery, honest scope transparency, and flexible booking paths for homes of every size.
            </p>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_SERVICELANE.map((benefit, idx) => (
              <StaggerItem
                key={benefit.title}
                className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2 hover:-translate-y-0.5 hover:shadow-sm hover:border-[#245B40]/35 transition-all duration-300"
              >
                <p className="text-xs font-mono text-[#245B40] tabular-nums">
                  0{idx + 1}.
                </p>
                <h3 className="font-display text-base font-bold text-[#17231C]">{benefit.title}</h3>
                <p className="text-sm text-[#526258] leading-relaxed">{benefit.detail}</p>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold text-[#245B40]">Large Cleaning & Renovation Workflow</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
            How We Handle Custom Projects
          </h2>
          <p className="text-sm sm:text-base text-[#526258] mt-2">
            Every custom cleaning, painting, or civil project follows a disciplined seven-stage workflow before execution begins.
          </p>
        </Reveal>

        <StaggerGrid stagger={0.035} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {CUSTOM_PROJECT_PIPELINE.map((stage, idx) => (
            <StaggerItem
              key={stage}
              className="rounded-2xl bg-white border border-[#E5EAE3] p-4 flex flex-col justify-between gap-3 hover:-translate-y-0.5 hover:border-[#245B40]/40 hover:shadow-sm transition-all duration-200"
            >
              <span className="font-mono text-xs font-semibold text-[#245B40] tabular-nums">
                Step {idx + 1}
              </span>
              <p className="font-display text-sm font-bold text-[#17231C] leading-snug">{stage}</p>
            </StaggerItem>
          ))}
        </StaggerGrid>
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
