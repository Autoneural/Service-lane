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
      className="group flex flex-col rounded-2xl bg-white border border-[#E5EAE3] overflow-hidden hover:-translate-y-1 hover:shadow-lg hover:shadow-[#153F2D]/6 hover:border-[#245B40]/40 active:scale-[0.99] transition-all duration-300 h-full"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAF2E9]">
        <ServiceVisual
          visual={category.visual}
          alt={category.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />
      </div>

      <div className={`flex flex-col flex-1 justify-between ${compact ? 'p-4' : 'p-5'}`}>
        <div>
          <p className="text-xs text-[#526258] tabular-nums mb-1.5">
            {category.subcategories.length} sections · {totalServices} services
          </p>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#17231C] group-hover:text-[#153F2D] transition-colors leading-snug">
            {category.name}
          </h3>
          <p className="text-sm text-[#526258] mt-2 line-clamp-2 leading-relaxed">
            {category.description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E5EAE3] flex items-center justify-between text-sm font-semibold text-[#153F2D]">
          <span>Explore Services</span>
          <ArrowRight
            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
};
