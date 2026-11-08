import React from 'react';
import { SAMPLE_TESTIMONIALS } from '../data/demoData';

export const TestimonialSection: React.FC = () => {
  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#245B40]">
            Demonstration Preview · Sample Customer Feedback
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
            Customer Experience Examples
          </h2>
          <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
            The cards below are clearly labelled sample testimonials illustrating how verified customer feedback will appear once live bookings launch.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SAMPLE_TESTIMONIALS.map((item) => (
          <figure
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E5EAE3] bg-white p-6"
          >
            <blockquote className="text-sm sm:text-[15px] text-[#17231C] leading-relaxed">
              “{item.quote}”
            </blockquote>
            <figcaption className="mt-6 pt-4 border-t border-[#E5EAE3]">
              <p className="font-display text-sm font-bold text-[#17231C]">{item.name}</p>
              <p className="text-xs text-[#526258] mt-0.5">{item.context}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
};
