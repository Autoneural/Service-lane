import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Info, Paintbrush, Sparkles } from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';
import { FAQSection } from '../components/FAQSection';
import { ServiceVisual } from '../components/SafeImage';
import {
  SeoHead,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildHowToSchema,
  buildLocalBusinessSchema,
} from '../components/SeoHead';
import { ServiceGrid } from '../components/ServiceGrid';
import { getCategoryBySlug, SERVICE_CATEGORIES } from '../data/catalog';
import { PAINT_BRANDS, SERVICEABLE_CITIES } from '../data/storefrontData';
import { BookingModel } from '../types';

interface CategoryPageProps {
  forcedSlug?: string;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({ forcedSlug }) => {
  const params = useParams();
  const slug = forcedSlug ?? params.categorySlug ?? '';
  const category = getCategoryBySlug(slug);

  const [activeSubcategory, setActiveSubcategory] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<BookingModel | 'all'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');

  React.useEffect(() => {
    setActiveSubcategory('all');
    setModelFilter('all');
    setSearchFilter('');
    setSortBy('default');
  }, [slug]);

  const filteredSubcategories = useMemo(() => {
    if (!category) return [];
    const q = searchFilter.trim().toLowerCase();
    return category.subcategories
      .filter((sub) => activeSubcategory === 'all' || sub.id === activeSubcategory)
      .map((sub) => {
        const list = sub.services.filter((svc) => {
          const matchesModel = modelFilter === 'all' || svc.bookingModel === modelFilter;
          const matchesText =
            !q ||
            svc.name.toLowerCase().includes(q) ||
            svc.shortDescription.toLowerCase().includes(q) ||
            sub.name.toLowerCase().includes(q);
          return matchesModel && matchesText;
        });
        const sorted =
          sortBy === 'default'
            ? list
            : [...list].sort((a, b) => {
                const pa = a.demoPrice ?? Number.MAX_SAFE_INTEGER;
                const pb = b.demoPrice ?? Number.MAX_SAFE_INTEGER;
                return sortBy === 'price_asc' ? pa - pb : pb - pa;
              });
        return { ...sub, services: sorted };
      })
      .filter((sub) => sub.services.length > 0);
  }, [category, activeSubcategory, modelFilter, searchFilter, sortBy]);

  if (!category) {
    return <Navigate to="/services" replace />;
  }

  const totalCount = category.subcategories.reduce((acc, s) => acc + s.services.length, 0);
  const relatedCategories = SERVICE_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 4);
  const featuredOffers = category.subcategories
    .flatMap((sub) => sub.services)
    .slice(0, 12)
    .map((svc) => ({
      '@type': 'Offer',
      name: svc.name,
      url: `https://servicelane.in/service/${svc.slug}`,
      priceCurrency: 'INR',
      ...(typeof svc.demoPrice === 'number' ? { price: String(svc.demoPrice) } : {}),
    }));

  return (
    <div className="pb-20 space-y-14">
      <SeoHead
        title={`${category.name} (${totalCount} Services)`}
        description={`${category.description} Explore ${totalCount} specialised services in ${category.name} across Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, Chennai, and Kolkata.`}
        canonicalPath={`/services/${category.slug}`}
        keywords={`${category.name}, ${category.shortName}, ${category.subcategories.map((s) => s.name).join(', ')}, ServiceLane`}
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
            { name: category.name, path: `/services/${category.slug}` },
          ]),
          {
            '@type': 'Service',
            name: category.name,
            serviceType: category.name,
            description: category.description,
            url: `https://servicelane.in/services/${category.slug}`,
            provider: buildLocalBusinessSchema(),
            areaServed: SERVICEABLE_CITIES.map((c) => ({ '@type': 'City', name: c.city })),
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: `${category.name} Catalogue`,
              itemListElement: featuredOffers,
            },
          },
          buildFaqSchema(category.faqs),
          buildHowToSchema(
            `How ${category.shortName} Works on ServiceLane`,
            category.processSteps.map((s) => ({ name: s.title, text: s.detail })),
          ),
        ]}
      />
      <section className="relative bg-[#153F2D] text-white overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <nav aria-label="Breadcrumb" className="text-xs text-[#EAF2E9]/75 flex items-center gap-2">
              <Link to="/" className="hover:text-[#F5C542]">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/services" className="hover:text-[#F5C542]">All Services</Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#F5C542]">{category.name}</span>
            </nav>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              {category.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#EAF2E9]/90 max-w-2xl leading-relaxed">
              {category.heroSubtitle}
            </p>
            <p className="text-xs text-[#EAF2E9]/80 tabular-nums pt-1">
              {category.subcategories.length} subcategories · {totalCount} listed services
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#service-inventory"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors"
              >
                <span>Browse Services</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              {category.slug === 'cleaning-pest' && (
                <Link
                  to="/custom-cleaning"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#F5C542]" />
                  <span>Custom Large-Property Cleaning Quote</span>
                </Link>
              )}
              {category.slug === 'painting-walls' && (
                <Link
                  to="/request-quote"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition-colors"
                >
                  <span>Request Painting Site Survey</span>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 shadow-xl">
              <ServiceVisual
                visual={category.visual}
                alt={category.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-12">
        {category.consultationNote && (
          <div className="rounded-2xl bg-[#EAF2E9] border border-[#245B40]/20 p-5 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[#153F2D] leading-relaxed">{category.consultationNote}</p>
          </div>
        )}

        {category.slug === 'cleaning-pest' && (
          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold text-[#245B40]">Independent House, Bungalow, Villa or Post-Construction?</p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#17231C]">
                Need a Personalised Cleaning Plan for a Large Property?
              </h2>
              <p className="text-sm text-[#526258]">
                Upload property photos and room details through our 6-step Custom Cleaning wizard so our team can prepare a suitable quotation.
              </p>
            </div>
            <Link
              to="/custom-cleaning"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm hover:bg-[#E5B32E] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get My Custom Cleaning Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {category.slug === 'painting-walls' && (
          <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Paintbrush className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#17231C]">
                Supported Paint Brand Selections & Site Survey
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PAINT_BRANDS.map((brand) => (
                <div key={brand.name} className="rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] p-4">
                  <p className="font-display text-sm font-bold text-[#17231C]">{brand.name}</p>
                  <p className="text-xs text-[#526258] mt-1">{brand.finishes}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <section id="service-inventory" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSubcategory('all')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeSubcategory === 'all'
                    ? 'bg-[#153F2D] text-white'
                    : 'bg-white border border-[#E5EAE3] text-[#17231C] hover:border-[#153F2D]'
                }`}
              >
                All Subcategories ({totalCount})
              </button>
              {category.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setActiveSubcategory(sub.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    activeSubcategory === sub.id
                      ? 'bg-[#153F2D] text-white'
                      : 'bg-white border border-[#E5EAE3] text-[#17231C] hover:border-[#153F2D]'
                  }`}
                >
                  {sub.name} ({sub.services.length})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                type="search"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={`Filter ${category.shortName}...`}
                aria-label={`Filter services in ${category.name}`}
                className="rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2 text-sm text-[#17231C] w-full sm:w-52"
              />
              <select
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value as BookingModel | 'all')}
                aria-label="Filter by booking model"
                className="rounded-xl border border-[#17231C]/12 bg-white px-3 py-2 text-sm text-[#17231C]"
              >
                <option value="all">All Booking Types</option>
                <option value="fixed">Instant Booking</option>
                <option value="diagnostic">Diagnostic Visit</option>
                <option value="subscription">Flexible Plans</option>
                <option value="quote">Custom Quote</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc')}
                aria-label="Sort category services"
                className="rounded-xl border border-[#17231C]/12 bg-white px-3 py-2 text-sm text-[#17231C]"
              >
                <option value="default">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {filteredSubcategories.length === 0 ? (
            <ServiceGrid
              services={[]}
              onResetFilters={() => {
                setActiveSubcategory('all');
                setModelFilter('all');
                setSearchFilter('');
              }}
            />
          ) : (
            <div className="space-y-12">
              {filteredSubcategories.map((sub) => (
                <div key={sub.id} className="space-y-4">
                  <div className="border-b border-[#E5EAE3] pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-[#17231C]">
                        {sub.name}
                      </h2>
                      <p className="text-sm text-[#526258] mt-1">{sub.description}</p>
                    </div>
                    <span className="text-xs font-mono text-[#526258] tabular-nums">
                      {sub.services.length} services
                    </span>
                  </div>
                  <ServiceGrid services={sub.services} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-6 pt-4">
          <h2 className="font-display text-2xl font-bold text-[#17231C]">How {category.shortName} Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {category.processSteps.map((step, idx) => (
              <div key={step.title} className="rounded-2xl bg-white border border-[#E5EAE3] p-5 space-y-2">
                <span className="font-mono text-xs font-semibold text-[#153F2D] bg-[#EAF2E9] px-2 py-1 rounded-md inline-block">
                  0{idx + 1}
                </span>
                <h3 className="font-display text-base font-bold text-[#17231C]">{step.title}</h3>
                <p className="text-sm text-[#526258] leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <FAQSection
          title={`${category.shortName} FAQs`}
          subtitle="Common questions regarding scope, estimates, and scheduling."
          faqs={category.faqs}
        />

        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-[#17231C]">Explore Other Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedCategories.map((cat) => (
              <CategoryCard key={cat.slug} category={cat} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
