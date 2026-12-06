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
      className="group flex flex-col rounded-2xl bg-white border border-[#17231C]/8 overflow-hidden hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#153F2D]/6 hover:border-[#245B40]/30 active:scale-[0.99] transition-all duration-300 h-full"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAF2E9]">
        <ServiceVisual
          visual={category.visual}
          alt={category.name}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
      </div>

      <div className={`flex flex-col flex-1 justify-between ${compact ? 'p-4' : 'p-5'}`}>
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs text-[#526258] tabular-nums">
              {totalServices} services
            </span>
            <ArrowRight
              className="w-3.5 h-3.5 text-[#526258] group-hover:text-[#153F2D] group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <h3 className="font-display text-base sm:text-[17px] font-semibold text-[#17231C] group-hover:text-[#153F2D] transition-colors leading-snug">
            {category.name}
          </h3>
          <p className="text-[13.5px] text-[#526258] mt-1.5 line-clamp-2 leading-relaxed">
            {category.description}
          </p>
        </div>
      </div>
    </Link>
  );
};
