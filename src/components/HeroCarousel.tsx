import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { HERO_SLIDES, MEDIA_PHOTOS } from '../data/media';
import { SearchBar } from './SearchBar';
import { ServiceVisual } from './SafeImage';

const QUICK_BOOK_LINKS = [
  { label: 'Foam-jet AC · ₹599', to: '/service/appliance-repair-air-conditioner-foam-jet-ac-servicing' },
  { label: 'Monthly Housekeeping · ₹3,499', to: '/service/instant-help-subscription-plans-monthly-housekeeping' },
  { label: '1 BHK Deep Clean · ₹2,899', to: '/service/cleaning-pest-full-home-cleaning-1-bhk-cleaning' },
  { label: 'Sofa Shampooing · ₹599', to: '/service/cleaning-pest-sofa-seating-fabric-sofa-shampooing' },
];

export const HeroCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = HERO_SLIDES.length;
  const currentSlide = HERO_SLIDES[activeIndex];
  const nextSlide = HERO_SLIDES[(activeIndex + 1) % slideCount];

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(goToNext, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused, goToNext]);

  // Preload only the upcoming adjacent slide after initial paint instead of all 9 photos.
  useEffect(() => {
    const nextPhoto = MEDIA_PHOTOS[nextSlide.visual as keyof typeof MEDIA_PHOTOS];
    if (!nextPhoto) return;
    const img = new Image();
    img.src = nextPhoto.src;
  }, [nextSlide.visual]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured ServiceLane home services"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10 lg:pt-12"
      data-testid="hero-carousel"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Editorial Value Prop + Embedded Search + Direct Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div key={currentSlide.id} className="animate-sl-fade-up space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF2E9] px-3.5 py-1 text-xs font-semibold text-[#153F2D]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#245B40]" aria-hidden="true" />
              <span>{currentSlide.themeLabel}</span>
            </span>

            <h1
              className="font-display font-bold text-[#17231C] leading-[1.03] tracking-[-0.035em]"
              style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.65rem)' }}
            >
              {currentSlide.headline}
            </h1>

            <p className="text-base sm:text-lg text-[#526258] max-w-xl leading-relaxed">
              {currentSlide.description}
            </p>
          </div>

          {/* Embedded Instant Search Dock */}
          <div className="rounded-2xl bg-white p-2.5 ring-1 ring-[#17231C]/10 shadow-[0_12px_36px_-18px_rgba(21,63,45,0.22)]">
            <SearchBar placeholder="Search AC repair, deep cleaning, electrician, sofa shampooing..." />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {QUICK_BOOK_LINKS.map((quick) => (
              <Link
                key={quick.to}
                to={quick.to}
                className="px-3 py-1.5 rounded-full bg-white ring-1 ring-[#17231C]/8 hover:ring-[#153F2D]/30 hover:bg-[#EAF2E9]/70 text-xs font-medium text-[#17231C] hover:text-[#153F2D] transition-all tabular-nums whitespace-nowrap"
              >
                {quick.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={currentSlide.primaryCtaTo}
              className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#153F2D] text-white font-semibold text-sm sm:text-[15px] hover:bg-[#245B40] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <span>{currentSlide.primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link
              to={currentSlide.secondaryCtaTo}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white ring-1 ring-[#17231C]/15 text-[#17231C] font-semibold text-sm sm:text-[15px] hover:ring-[#153F2D]/40 hover:bg-[#EAF2E9]/50 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <span>{currentSlide.secondaryCtaLabel}</span>
            </Link>
          </div>
        </div>

        {/* Right: Framed Architectural Photo Stage (only mounts active image for fast LCP) */}
        <div className="lg:col-span-6">
          <div className="relative rounded-[28px] overflow-hidden bg-[#153F2D] aspect-[4/3] lg:aspect-[16/12] shadow-[0_24px_60px_-20px_rgba(21,63,45,0.28)] ring-1 ring-[#17231C]/10">
            <ServiceVisual
              key={currentSlide.id}
              visual={currentSlide.visual}
              alt={currentSlide.themeLabel}
              loading="eager"
              fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
              className="w-full h-full object-cover animate-sl-fade-up"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0D1E16]/75 via-[#0D1E16]/25 to-transparent" />

            {/* Minimal Floating Selector Strip */}
            <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4 flex items-center justify-between gap-2 rounded-2xl bg-[#0D1E16]/72 backdrop-blur-md border border-white/15 px-3 py-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}: ${slide.themeLabel}`}
                      aria-current={isActive ? 'true' : undefined}
                      className={`relative px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors shrink-0 overflow-hidden ${
                        isActive
                          ? 'bg-white/18 text-white font-semibold'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <span className="whitespace-nowrap">{slide.shortLabel}</span>
                      {isActive && !isPaused && (
                        <span
                          key={`${slide.id}-progress`}
                          className="animate-sl-progress absolute inset-x-1 bottom-0.5 h-[2px] rounded-full bg-[#F5C542]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={goToPrev}
                  aria-label="Previous hero slide"
                  className="w-8 h-8 rounded-full bg-white/12 border border-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="Next hero slide"
                  className="w-8 h-8 rounded-full bg-white/12 border border-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
