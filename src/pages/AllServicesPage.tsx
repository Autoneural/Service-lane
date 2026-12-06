import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';
import { SeoHead, buildBreadcrumbSchema } from '../components/SeoHead';
import { ServiceGrid } from '../components/ServiceGrid';
import { ALL_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
import { BookingModel, CategorySlug } from '../types';
import { searchCatalog } from '../utils/marketplace';

export const AllServicesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [selectedModel, setSelectedModel] = useState<BookingModel | 'all'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    setQuery(paramQ);
  }, [searchParams]);

  const handleQueryChange = (nextQ: string) => {
    setQuery(nextQ);
    if (nextQ.trim()) {
      setSearchParams({ q: nextQ.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const results = useMemo(() => {
    const base = searchCatalog(query, {
      categorySlug: selectedCategory,
      bookingModel: selectedModel,
    });
    if (sortBy === 'default') return base;
    const sorted = [...base.services].sort((a, b) => {
      const pa = a.demoPrice ?? Number.MAX_SAFE_INTEGER;
      const pb = b.demoPrice ?? Number.MAX_SAFE_INTEGER;
      return sortBy === 'price_asc' ? pa - pb : pb - pa;
    });
    return { ...base, services: sorted };
  }, [query, selectedCategory, selectedModel, sortBy]);

  const resetAll = () => {
    handleQueryChange('');
    setSelectedCategory('all');
    setSelectedModel('all');
    setSortBy('default');
  };

  const hasFilters = Boolean(query.trim()) || selectedCategory !== 'all' || selectedModel !== 'all';

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <SeoHead
        title={`Explore All ${ALL_SERVICES.length} Home Services — Directory & Transparent Rates`}
        description={`Browse and filter ${ALL_SERVICES.length} verified ServiceLane home services across 8 categories: AC repair, deep cleaning, pest control, domestic help, electrical, plumbing, carpentry, painting, and renovation.`}
        canonicalPath="/services"
        keywords="all home services, AC service cost, home cleaning price list, electrician rate card, plumbing services India"
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'All Services', path: '/services' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'ServiceLane Full Home Services Directory',
            url: 'https://servicelane.in/services',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: SERVICE_CATEGORIES.length,
              itemListElement: SERVICE_CATEGORIES.map((cat, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: cat.name,
                url: `https://servicelane.in/services/${cat.slug}`,
              })),
            },
          },
        ]}
      />
      <div className="rounded-3xl bg-[#153F2D] text-white p-7 sm:p-10 space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold text-[#F5C542]">Complete ServiceLane Directory</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Explore All Home Services
          </h1>
          <p className="text-sm sm:text-base text-[#EAF2E9]/90 leading-relaxed">
            Search across all 8 categories — covering appliance repair, deep cleaning, pest control, domestic help, electrical, plumbing, carpentry, painting, and construction & renovation.
          </p>
        </div>

        <div className="max-w-2xl">
          <SearchBar
            initialQuery={query}
            onQueryChange={handleQueryChange}
            placeholder="Try 'AC repair', 'Bathroom cleaning', 'Sofa cleaning', 'Washing machine', 'Plumber'..."
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#153F2D] text-white'
                : 'bg-white border border-[#E5EAE3] text-[#17231C] hover:border-[#153F2D]'
            }`}
          >
            All Categories
          </button>
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === cat.slug
                  ? 'bg-[#153F2D] text-white'
                  : 'bg-white border border-[#E5EAE3] text-[#17231C] hover:border-[#153F2D]'
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#E5EAE3]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#526258] mr-1">Booking Model:</span>
            {[
              { id: 'all', label: 'All Types' },
              { id: 'fixed', label: 'Instant Booking' },
              { id: 'diagnostic', label: 'Diagnostic Visit' },
              { id: 'subscription', label: 'Plans & Domestic Help' },
              { id: 'quote', label: 'Custom Quotation' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedModel(item.id as BookingModel | 'all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedModel === item.id
                    ? 'bg-[#EAF2E9] text-[#153F2D] font-semibold'
                    : 'text-[#526258] hover:text-[#17231C] hover:bg-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#526258] tabular-nums">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc')}
              aria-label="Sort services"
              className="rounded-xl border border-[#17231C]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#17231C]"
            >
              <option value="default">Sort: Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <span>
              Showing <strong className="text-[#17231C]">{results.services.length}</strong> services
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Search & Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {!query.trim() && selectedCategory === 'all' && selectedModel === 'all' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {SERVICE_CATEGORIES.map((cat) => {
            const count = cat.subcategories.reduce((acc, s) => acc + s.services.length, 0);
            return (
              <Link
                key={cat.slug}
                to={`/services/${cat.slug}`}
                className="rounded-xl bg-white border border-[#E5EAE3] p-4 hover:border-[#153F2D] transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17231C] truncate">{cat.shortName}</p>
                  <p className="text-xs text-[#526258] tabular-nums">{count} services</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#153F2D] shrink-0" />
              </Link>
            );
          })}
        </div>
      )}

      <ServiceGrid
        services={results.services}
        emptyTitle={`No services found${query.trim() ? ` for "${query.trim()}"` : ''}`}
        emptyDescription="Try another keyword such as AC repair, bathroom cleaning, sofa cleaning, electrician, plumber, or bungalow deep cleaning."
        onResetFilters={resetAll}
      />
    </div>
  );
};
