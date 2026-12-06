import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ServiceItem } from '../types';

interface ServiceCardProps {
  service: ServiceItem;
}

const MODEL_LABEL: Record<ServiceItem['bookingModel'], string> = {
  fixed: 'Instant booking',
  diagnostic: 'Diagnostic visit',
  subscription: 'Flexible plan',
  quote: 'Custom quotation',
};

export const ServiceCard: React.FC<ServiceCardProps> = ({ service }) => {
  const { savedServiceIds, toggleSavedService } = useApp();
  const isSaved = savedServiceIds.includes(service.id);

  const actionPath =
    service.bookingModel === 'quote' && service.categorySlug === 'construction-renovation'
      ? `/services/construction-renovation#assessment-form`
      : service.bookingModel === 'quote' && service.categorySlug === 'cleaning-pest'
        ? `/custom-cleaning`
        : `/service/${service.slug}`;

  const actionLabel =
    service.bookingModel === 'quote'
      ? 'Request Quote'
      : service.bookingModel === 'diagnostic'
        ? 'Book Inspection'
        : service.bookingModel === 'subscription'
          ? 'Configure Plan'
          : 'View & Book';

  return (
    <article className="group/card flex flex-col justify-between rounded-2xl bg-white border border-[#17231C]/8 p-5 hover:-translate-y-0.5 hover:border-[#245B40]/30 hover:shadow-md hover:shadow-[#153F2D]/5 transition-all duration-300 h-full">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <p className="text-xs text-[#526258] leading-snug">
            <span>{service.subcategoryName}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-medium text-[#245B40]">{MODEL_LABEL[service.bookingModel]}</span>
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            onClick={() => toggleSavedService(service.id, service.name)}
            aria-label={isSaved ? `Remove ${service.name} from saved services` : `Save ${service.name}`}
            aria-pressed={isSaved}
            className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition-colors shrink-0 ${
              isSaved
                ? 'text-[#153F2D] bg-[#EAF2E9]'
                : 'text-[#526258] hover:text-[#153F2D] hover:bg-[#F7F8F4]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </motion.button>
        </div>

        <Link to={`/service/${service.slug}`} className="group block">
          <h3 className="font-display text-[16px] font-semibold text-[#17231C] group-hover:text-[#153F2D] transition-colors leading-snug">
            {service.name}
          </h3>
        </Link>

        <p className="text-[13.5px] text-[#526258] mt-1.5 leading-relaxed line-clamp-2">
          {service.shortDescription}
        </p>
      </div>

      <div className="mt-5 pt-3.5 border-t border-[#17231C]/6 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-[#17231C] tabular-nums whitespace-nowrap truncate">{service.priceLabel}</p>
          {service.durationEstimate && (
            <p className="text-xs text-[#526258] mt-0.5">{service.durationEstimate}</p>
          )}
        </div>

        <Link
          to={actionPath}
          className="group/btn inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};
