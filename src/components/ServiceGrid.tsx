import React from 'react';
import { Link } from 'react-router-dom';
import { ServiceItem } from '../types';
import { ServiceCard } from './ServiceCard';

interface ServiceGridProps {
  services: ServiceItem[];
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
}

export const ServiceGrid: React.FC<ServiceGridProps> = ({
  services,
  emptyTitle = 'No services match your current filters',
  emptyDescription = 'Try clearing your search or choosing another subcategory, or send us a custom quotation request.',
  onResetFilters,
}) => {
  if (services.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E5EAE3] bg-white p-10 text-center">
        <h3 className="font-display text-lg font-bold text-[#17231C]">{emptyTitle}</h3>
        <p className="text-sm text-[#526258] mt-2 max-w-md mx-auto">{emptyDescription}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2.5 rounded-xl border border-[#E5EAE3] text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
            >
              Reset Filters
            </button>
          )}
          <Link
            to="/request-quote"
            className="px-4 py-2.5 rounded-xl bg-[#F5C542] text-[#17231C] text-sm font-semibold hover:bg-[#E5B32E] transition-colors"
          >
            Request a Custom Quote
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {services.map((service) => (
        <ServiceCard key={service.id} service={service} />
      ))}
    </div>
  );
};
