import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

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
  subtitle = 'Clear answers about bookings, custom cleaning quotes, construction assessments, and payment demonstrations.',
  faqs,
  id,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id={id} className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight">
          {title}
        </h2>
        <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">{subtitle}</p>
      </div>

      <div className="divide-y divide-[#E5EAE3] rounded-2xl border border-[#E5EAE3] bg-white overflow-hidden">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.question}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#F7F8F4]/70 transition-colors"
              >
                <span className="font-display text-base font-semibold text-[#17231C]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#153F2D] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 text-sm text-[#526258] leading-relaxed">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
