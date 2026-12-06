import React, { useEffect, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchCatalog } from '../utils/marketplace';

interface SearchBarProps {
  initialQuery?: string;
  onQueryChange?: (q: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onSelectResult?: () => void;
  compact?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  initialQuery = '',
  onQueryChange,
  placeholder = 'Search AC repair, bathroom cleaning, electrician, renovation...',
  autoFocus = false,
  onSelectResult,
  compact = false,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const results = searchCatalog(query);

  const handleChange = (val: string) => {
    setQuery(val);
    setIsOpen(true);
    onQueryChange?.(val);
  };

  const handleClear = () => {
    setQuery('');
    onQueryChange?.('');
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsOpen(false);
    if (!onQueryChange) {
      navigate(`/services${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
      onSelectResult?.();
    }
  };

  const handlePickSuggestion = (suggestion: string) => {
    setQuery(suggestion);
    onQueryChange?.(suggestion);
    if (!onQueryChange) {
      navigate(`/services?q=${encodeURIComponent(suggestion)}`);
      setIsOpen(false);
      onSelectResult?.();
    } else {
      setIsOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        role="search"
        toolname="search_services"
        tooldescription="Search ServiceLane home-care, repair, deep cleaning, housekeeping, painting, and renovation services."
        className="relative flex items-center"
      >
        <Search
          className="w-4 h-4 text-[#526258] absolute left-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Search home services"
          className={`w-full rounded-xl border border-[#E5EAE3] bg-white pl-10 pr-20 text-sm text-[#17231C] placeholder:text-[#526258]/70 focus:border-[#153F2D] focus:outline-none ${
            compact ? 'py-2' : 'py-3'
          }`}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="p-1.5 rounded-lg text-[#526258] hover:text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40] transition-colors whitespace-nowrap"
          >
            Search
          </button>
        </div>
      </form>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-40 rounded-2xl border border-[#E5EAE3] bg-white shadow-xl overflow-hidden">
          {!query.trim() ? (
            <div className="p-4">
              <p className="text-xs font-semibold text-[#526258] mb-2.5">Popular Searches</p>
              <div className="flex flex-wrap gap-2">
                {results.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => handlePickSuggestion(suggestion)}
                    className="px-3 py-1.5 rounded-lg bg-[#F7F8F4] border border-[#E5EAE3] text-xs font-medium text-[#17231C] hover:border-[#153F2D] hover:bg-[#EAF2E9] transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : results.services.length === 0 ? (
            <div className="p-5 text-center">
              <p className="text-sm font-semibold text-[#17231C]">
                No matching services found for "{query}"
              </p>
              <p className="text-xs text-[#526258] mt-1">
                Try searching for AC repair, bathroom cleaning, electrician, or request a custom quotation.
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-3 py-1.5 rounded-lg border border-[#E5EAE3] text-xs font-medium text-[#17231C] hover:bg-[#F7F8F4]"
                >
                  Clear Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/request-quote');
                    onSelectResult?.();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F5C542] text-[#17231C] text-xs font-semibold hover:bg-[#E5B32E]"
                >
                  Request Custom Quote
                </button>
              </div>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-[#E5EAE3]">
              {results.categories.slice(0, 2).map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate(`/services/${cat.slug}`);
                    onSelectResult?.();
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-[#EAF2E9]/60 flex items-center justify-between gap-3 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#153F2D]">{cat.name}</p>
                    <p className="text-xs text-[#526258]">Category · {cat.subcategories.length} subcategories</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#153F2D] shrink-0" />
                </button>
              ))}
              {results.services.slice(0, 6).map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate(`/service/${service.slug}`);
                    onSelectResult?.();
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-[#F7F8F4] flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17231C] truncate">{service.name}</p>
                    <p className="text-xs text-[#526258] truncate">
                      {service.subcategoryName} · {service.priceLabel}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#526258] shrink-0" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(`/services?q=${encodeURIComponent(query.trim())}`);
                  onSelectResult?.();
                }}
                className="w-full px-4 py-2.5 bg-[#F7F8F4] text-xs font-semibold text-[#153F2D] hover:bg-[#EAF2E9] text-center transition-colors"
              >
                View all {results.services.length} matching services
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
