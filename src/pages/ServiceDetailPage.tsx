import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Bookmark, CheckCircle2, ArrowLeft } from 'lucide-react';
import { BookingForm } from '../components/BookingForm';
import { FAQSection } from '../components/FAQSection';
import { ServiceVisual } from '../components/SafeImage';
import {
  SeoHead,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildLocalBusinessSchema,
} from '../components/SeoHead';
import { ServiceCard } from '../components/ServiceCard';
import { useApp } from '../context/AppContext';
import { getCategoryBySlug, getServiceBySlug } from '../data/catalog';
import { SERVICEABLE_CITIES } from '../data/storefrontData';

export const ServiceDetailPage: React.FC = () => {
  const { serviceSlug } = useParams();
  const service = serviceSlug ? getServiceBySlug(serviceSlug) : undefined;
  const { savedServiceIds, toggleSavedService } = useApp();

  if (!service) {
    return <Navigate to="/services" replace />;
  }

  const category = getCategoryBySlug(service.categorySlug);
  const subcategory = category?.subcategories.find((s) => s.id === service.subcategoryId);
  const relatedServices = (subcategory?.services ?? [])
    .filter((s) => s.id !== service.id)
    .slice(0, 3);
  const isSaved = savedServiceIds.includes(service.id);

  const modelSummary: Record<typeof service.bookingModel, string> = {
    fixed: 'Upfront package booking with instant slot selection',
    diagnostic: 'On-site technician inspection followed by transparent repair quote',
    subscription: 'Flexible multi-visit household plan billed by visit duration',
    quote: 'Site inspection and custom written quotation',
  };

  const aeoFaqs = [
    {
      question: `What does ${service.name} include and what does it cost?`,
      answer: `${service.shortDescription} Price: ${service.priceLabel}. Included work: ${service.inclusions.join('; ')}.`,
    },
    ...(category?.faqs ?? []),
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
      <SeoHead
        title={`${service.name} — ${service.priceLabel}`}
        description={`${service.shortDescription} Book ${service.name} (${service.priceLabel}) on ServiceLane across ${SERVICEABLE_CITIES.map((c) => c.city).join(', ')}.`}
        canonicalPath={`/service/${service.slug}`}
        keywords={`${service.name}, ${service.subcategoryName}, ${category?.name ?? 'Home Services'}, ServiceLane`}
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
            ...(category ? [{ name: category.name, path: `/services/${category.slug}` }] : []),
            { name: service.name, path: `/service/${service.slug}` },
          ]),
          {
            '@type': 'Service',
            name: service.name,
            description: service.shortDescription,
            serviceType: service.subcategoryName,
            url: `https://servicelane.in/service/${service.slug}`,
            provider: buildLocalBusinessSchema(),
            areaServed: SERVICEABLE_CITIES.map((c) => ({ '@type': 'City', name: c.city })),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              ...(typeof service.demoPrice === 'number' ? { price: String(service.demoPrice) } : {}),
              availability: 'https://schema.org/InStock',
              url: `https://servicelane.in/service/${service.slug}`,
            },
          },
          buildFaqSchema(aeoFaqs),
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="text-xs text-[#526258] flex flex-wrap items-center gap-2">
          <Link to="/" className="hover:text-[#153F2D]">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/services" className="hover:text-[#153F2D]">Services</Link>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/services/${category.slug}`} className="hover:text-[#153F2D]">
                {category.name}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-[#17231C] font-medium">{service.name}</span>
        </nav>

        {category && (
          <Link
            to={`/services/${category.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#153F2D] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {category.shortName}</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-[#E5EAE3] bg-[#EAF2E9]">
            <ServiceVisual
              visual={service.visual}
              alt={service.name}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#245B40]">
                  {category?.name} · {service.subcategoryName}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#17231C] tracking-tight mt-1">
                  {service.name}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => toggleSavedService(service.id, service.name)}
                aria-pressed={isSaved}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors shrink-0 ${
                  isSaved
                    ? 'bg-[#EAF2E9] border-[#153F2D] text-[#153F2D]'
                    : 'bg-white border-[#E5EAE3] text-[#17231C] hover:border-[#153F2D]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <p className="text-base text-[#526258] leading-relaxed">{service.shortDescription}</p>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-white border border-[#E5EAE3] p-4">
              <div>
                <dt className="text-[11px] font-medium text-[#526258]">Standard Rate</dt>
                <dd className="text-sm font-bold text-[#17231C] tabular-nums mt-0.5">{service.priceLabel}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#526258]">Typical Time</dt>
                <dd className="text-sm font-semibold text-[#17231C] mt-0.5">
                  {service.durationEstimate ?? 'Confirmed on scope'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#526258]">Booking Model</dt>
                <dd className="text-xs font-semibold text-[#245B40] mt-0.5">{modelSummary[service.bookingModel]}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#526258]">Service Cities</dt>
                <dd className="text-xs font-medium text-[#17231C] mt-0.5">7 Indian Metro Cities</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#17231C]">What This Service Covers</h2>
            <ul className="space-y-3 text-sm text-[#17231C]">
              {service.inclusions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {category && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#17231C]">Service Process</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {category.processSteps.map((step, idx) => (
                  <div key={step.title} className="rounded-xl bg-white border border-[#E5EAE3] p-4 space-y-1.5">
                    <span className="font-mono text-xs font-semibold text-[#245B40]">Step 0{idx + 1}</span>
                    <h3 className="font-display text-sm font-bold text-[#17231C]">{step.title}</h3>
                    <p className="text-xs text-[#526258] leading-relaxed">{step.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <BookingForm key={service.slug} service={service} />
        </div>
      </div>

      {relatedServices.length > 0 && (
        <section className="space-y-5 pt-4 border-t border-[#E5EAE3]">
          <h2 className="font-display text-2xl font-bold text-[#17231C]">
            Related Services in {service.subcategoryName}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedServices.map((rel) => (
              <ServiceCard key={rel.id} service={rel} />
            ))}
          </div>
        </section>
      )}

      {category && <FAQSection title="Service Questions & Policies" faqs={category.faqs} />}
    </div>
  );
};
