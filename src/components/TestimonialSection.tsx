import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { SERVICE_PILLARS } from '../data/storefrontData';

export const TestimonialSection: React.FC = () => {
  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#245B40]">
            The ServiceLane Standard
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17231C] tracking-tight mt-1">
            Built for Dependable Home Care
          </h2>
          <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
            Every booking and custom quotation follows structured inspection, pricing, and completion standards across all seven cities.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SERVICE_PILLARS.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E5EAE3] bg-white p-6 space-y-4"
          >
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245B40]">
                <ShieldCheck className="w-4 h-4 text-[#153F2D]" aria-hidden="true" />
                {item.tag}
              </span>
              <h3 className="font-display text-lg font-bold text-[#17231C]">{item.title}</h3>
              <p className="text-sm text-[#526258] leading-relaxed">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
