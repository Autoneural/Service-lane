import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ServiceVisual } from '../components/SafeImage';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold text-[#245B40]">About ServiceLane</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#17231C] tracking-tight leading-tight">
            Your Home. Our Responsibility.
          </h1>
          <p className="text-base text-[#526258] leading-relaxed">
            ServiceLane is designed as a single, organized marketplace for Indian households — bringing together everyday repairs, deep cleaning, domestic help, painting, and project-based residential construction and renovation.
          </p>
          <p className="text-sm text-[#526258] leading-relaxed">
            Rather than forcing every home requirement into a rigid one-size-fits-all price box, ServiceLane separates instant standard services, diagnostic appliance visits, flexible housekeeping plans, and custom photo-backed quotations for large properties and civil renovations.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
            >
              <span>Explore All Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="px-5 py-3 rounded-xl border border-[#E5EAE3] bg-white text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4]"
            >
              Contact Us
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[16/10] rounded-3xl overflow-hidden border border-[#E5EAE3]">
            <ServiceVisual
              visual="photo-cleaning"
              alt="ServiceLane professionals caring for a modern Indian apartment"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Editable Business Policies Placeholder Section */}
      <section id="policies" className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div id="privacy" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Privacy Policy (Editable Template)</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            In this frontend demonstration, form submissions, uploaded previews, and bookings are stored solely in your local browser storage and are not transmitted to an external server. Replace this text with your official privacy policy before production launch.
          </p>
        </div>

        <div id="terms" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Terms & Conditions (Editable Template)</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Displayed prices represent editable demonstration estimates. Diagnostic repairs, painting scopes, custom cleaning plans, and construction quotations are confirmed only after scope review or site inspection.
          </p>
        </div>

        <div id="refund" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Cancellation & Refund Policy (Editable Template)</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Customers can cancel or reschedule demo bookings directly from My Bookings. Configure official cancellation windows, reschedule cutoffs, and refund timelines once live payment processing is connected.
          </p>
        </div>

        <div className="rounded-2xl bg-[#EAF2E9] border border-[#245B40]/20 p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#153F2D]">Backend Integration Readiness</h2>
          <p className="text-sm text-[#153F2D]/90 leading-relaxed">
            All cart, booking, quotation, and customer account actions are isolated behind clean service functions in the codebase so REST or GraphQL APIs and payment gateways can be plugged in without rebuilding UI workflows.
          </p>
        </div>
      </section>
    </div>
  );
};
