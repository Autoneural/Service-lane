import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { EASE_OUT_EXPO } from './MotionPrimitives';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQSectionProps {
  title?: string;
  subtitle?: string;
  faqs: FAQItem[];
  id?: string;
}

export const FAQSection: React.FC<FAQSectionProps> = ({
  title = 'Frequently Asked Questions',
  subtitle = 'Clear answers about bookings, custom cleaning quotes, construction assessments and payments.',
  faqs,
  id,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id={id} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <div className="lg:col-span-4 lg:sticky lg:top-24">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
          {title}
        </h2>
        <p className="text-sm sm:text-base text-[#526258] mt-2.5 leading-relaxed">{subtitle}</p>
      </div>

      <div className="lg:col-span-8 divide-y divide-[#17231C]/8 border-y border-[#17231C]/8">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.question}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full py-5 text-left flex items-center justify-between gap-4 hover:text-[#153F2D] transition-colors"
              >
                <span className="font-display text-[15.5px] sm:text-base font-semibold text-[#17231C]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#153F2D] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                    className="overflow-hidden"
                  >
                    <div className="pb-5 pr-8 text-sm text-[#526258] leading-relaxed">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
};
