import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ServiceVisual } from '../components/SafeImage';
import { SeoHead, buildBreadcrumbSchema, buildLocalBusinessSchema } from '../components/SeoHead';

interface AboutPageProps {
  focusSection?: 'privacy' | 'terms' | 'refund';
}

const META_BY_FOCUS = {
  privacy: {
    title: 'Privacy Policy | ServiceLane',
    description: 'How ServiceLane collects, protects, and uses customer contact, address, and project upload data.',
    canonicalPath: '/privacy',
    breadcrumb: 'Privacy Policy',
  },
  terms: {
    title: 'Terms & Conditions | ServiceLane',
    description: 'ServiceLane Terms & Conditions for bookings, diagnostic inspections, custom cleaning quotes, and residential renovation work.',
    canonicalPath: '/terms',
    breadcrumb: 'Terms & Conditions',
  },
  refund: {
    title: 'Cancellation & Refund Policy | ServiceLane',
    description: 'Cancellation timelines and Razorpay / original-method refund rules for ServiceLane home services.',
    canonicalPath: '/refund-policy',
    breadcrumb: 'Refund Policy',
  },
};

export const AboutPage: React.FC<AboutPageProps> = ({ focusSection }) => {
  useEffect(() => {
    if (!focusSection) return;
    const el = document.getElementById(focusSection);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusSection]);

  const meta = focusSection
    ? META_BY_FOCUS[focusSection]
    : {
        title: 'About ServiceLane — Policies, Quality Assurance & Company Info',
        description:
          'Learn how ServiceLane (operated by AutoNeural Solutions Private Limited) structures transparent home repairs, cleaning, domestic help, and residential renovation across India.',
        canonicalPath: '/about',
        breadcrumb: 'About',
      };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      <SeoHead
        title={meta.title}
        description={meta.description}
        canonicalPath={meta.canonicalPath}
        schemaGraph={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: meta.breadcrumb, path: meta.canonicalPath },
          ]),
          {
            '@type': 'AboutPage',
            name: meta.breadcrumb,
            url: `https://servicelane.in${meta.canonicalPath}`,
            mainEntity: buildLocalBusinessSchema(),
          },
        ]}
      />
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

      <section id="policies" className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div id="privacy" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Privacy Policy</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Details you share with us — name, mobile, address and booking preferences — are used only to schedule and deliver your services. Photos you upload with a quote request are visible to our sales team while preparing your quotation. We do not sell customer data. Write to info@servicelane.in or official.servicelane15@gmail.com to request deletion of your record.
          </p>
        </div>

        <div id="terms" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Terms & Conditions</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Listed prices are indicative and include applicable tax where shown. Diagnostic repairs, painting scopes, custom cleaning plans and construction work are confirmed only after scope review or site inspection. Work begins once you approve the final quotation.
          </p>
        </div>

        <div id="refund" className="rounded-2xl bg-white border border-[#E5EAE3] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#17231C]">Cancellation & Refund Policy</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Bookings can be cancelled or rescheduled from My Bookings up to 6 hours before the scheduled slot. Payments captured online are refunded to the original method within 5–7 working days; partial refunds apply where work has already begun.
          </p>
        </div>

        <div className="rounded-2xl bg-[#EAF2E9] border border-[#245B40]/20 p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#153F2D]">Verified Service & Quality Assurance</h2>
          <p className="text-sm text-[#153F2D]/90 leading-relaxed">
            Every ServiceLane booking is tracked from confirmation through completion by our operations desk. Fixed-price visits include upfront GST billing, and diagnostic or custom projects proceed only after your explicit quotation approval.
          </p>
        </div>
      </section>
    </div>
  );
};
