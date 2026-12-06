import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ServiceCategory } from '../types';
import { ServiceVisual } from './SafeImage';

interface CategoryCardProps {
  category: ServiceCategory;
  compact?: boolean;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, compact = false }) => {
  const totalServices = category.subcategories.reduce((acc, sub) => acc + sub.services.length, 0);

  return (
    <Link
      to={`/services/${category.slug}`}
      className="group flex flex-col rounded-[22px] bg-white ring-1 ring-[#17231C]/8 overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(21,63,45,0.2)] hover:ring-[#153F2D]/25 active:scale-[0.99] transition-all duration-300 h-full"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAF2E9]">
        <ServiceVisual
          visual={category.visual}
          alt={category.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
        />
        <span className="absolute top-3 right-3 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-[#153F2D] tabular-nums ring-1 ring-[#17231C]/8">
          {totalServices} services
        </span>
      </div>

      <div className={`flex flex-col flex-1 justify-between ${compact ? 'p-4' : 'p-5'}`}>
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base sm:text-[17px] font-semibold text-[#17231C] group-hover:text-[#153F2D] transition-colors leading-snug">
              {category.name}
            </h3>
            <ArrowRight
              className="w-4 h-4 text-[#526258] shrink-0 mt-0.5 group-hover:text-[#153F2D] group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <p className="text-[13.5px] text-[#526258] mt-1.5 line-clamp-2 leading-relaxed">
            {category.description}
          </p>
        </div>
      </div>
    </Link>
  );
};
