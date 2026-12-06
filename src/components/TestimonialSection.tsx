import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SERVICE_PILLARS } from '../data/storefrontData';

export const TestimonialSection: React.FC = () => {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      <div className="lg:col-span-5 space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight leading-tight">
          Built for Dependable Home Care Across Seven Cities
        </h2>
        <p className="text-sm sm:text-base text-[#526258] leading-relaxed">
          Every booking and custom quotation follows structured inspection, clear GST invoicing, and dedicated coordination before any work starts.
        </p>
        <div className="pt-2">
          <Link
            to="/about"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#153F2D] hover:text-[#245B40]"
          >
            <span>Read our service standards</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      <div className="lg:col-span-7 divide-y divide-[#17231C]/8 border-y border-[#17231C]/8">
        {SERVICE_PILLARS.map((item) => (
          <div key={item.id} className="py-6 first:pt-5 last:pb-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start">
            <div className="sm:col-span-5">
              <p className="text-xs font-medium text-[#245B40]">{item.tag}</p>
              <h3 className="font-display text-base font-bold text-[#17231C] mt-1">{item.title}</h3>
            </div>
            <p className="sm:col-span-7 text-sm text-[#526258] leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
