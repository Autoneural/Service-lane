import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { HERO_SLIDES } from '../data/media';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import { ServiceVisual } from './SafeImage';

export const HeroCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = HERO_SLIDES.length;

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(goToNext, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, goToNext]);

  const currentSlide = HERO_SLIDES[activeIndex];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured ServiceLane home services"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full h-[520px] sm:h-[580px] lg:h-[620px] overflow-hidden bg-[#153F2D]"
      data-testid="hero-carousel"
    >
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <motion.div
            key={slide.id}
            aria-hidden={!isActive}
            initial={false}
            animate={{
              opacity: isActive ? 1 : 0,
              scale: isActive ? 1.04 : 1,
            }}
            transition={{
              opacity: { duration: 0.75, ease: 'easeOut' },
              scale: { duration: 5.2, ease: 'easeOut' },
            }}
            className={`absolute inset-0 ${isActive ? 'z-0' : 'z-0 pointer-events-none'}`}
          >
            <ServiceVisual
              visual={slide.visual}
              alt={slide.themeLabel}
              loading={idx === 0 ? 'eager' : 'lazy'}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F2A1E]/92 via-[#153F2D]/68 to-[#153F2D]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1E]/80 via-transparent to-black/25" />
          </motion.div>
        );
      })}

      <div className="relative z-10 max-w-[1400px] mx-auto h-full px-4 sm:px-6 flex flex-col justify-between py-10 sm:py-14">
        <div className="flex-1 flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
              className="max-w-2xl space-y-5"
            >
              <p className="text-xs sm:text-sm font-medium text-[#F5C542] tracking-wide">
                ServiceLane · {currentSlide.themeLabel}
              </p>
              <h1
                className="font-display font-bold text-white leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.65rem)' }}
              >
                {currentSlide.headline}
              </h1>
              <p className="text-base sm:text-lg text-[#EAF2E9]/95 max-w-xl leading-relaxed">
                {currentSlide.description}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to={currentSlide.primaryCtaTo}
                  className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5C542] text-[#17231C] font-semibold text-sm sm:text-base hover:bg-[#E5B32E] active:scale-[0.98] transition-all whitespace-nowrap shadow-sm"
                >
                  <span>{currentSlide.primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  to={currentSlide.secondaryCtaTo}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/35 text-white font-semibold text-sm sm:text-base hover:bg-white/25 active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <span>{currentSlide.secondaryCtaLabel}</span>
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-4 pt-6 border-t border-white/15">
          <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${slide.themeLabel}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`group flex items-center gap-2 py-1.5 transition-opacity shrink-0 ${
                    isActive ? 'opacity-100' : 'opacity-65 hover:opacity-95'
                  }`}
                >
                  <span
                    className={`relative block h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                      isActive ? 'w-10 bg-white/30' : 'w-4 bg-white/55 group-hover:bg-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        key={`${slide.id}-${isPaused ? 'paused' : 'play'}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: isPaused ? 0.35 : 1 }}
                        transition={{ duration: isPaused ? 0.2 : 4.5, ease: 'linear' }}
                        className="absolute inset-0 origin-left bg-[#F5C542] rounded-full"
                      />
                    )}
                  </span>
                  <span className="hidden lg:inline text-xs font-medium text-white whitespace-nowrap">
                    {slide.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono tabular-nums text-[#EAF2E9]/85 mr-1 hidden sm:inline">
              {String(activeIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous hero slide"
              className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next hero slide"
              className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
