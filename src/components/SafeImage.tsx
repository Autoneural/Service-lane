import React, { useState } from 'react';
import { MEDIA_PHOTOS } from '../data/media';
import { VisualKind } from '../types';

interface ServiceVisualProps {
  visual: VisualKind;
  alt?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export const ServiceVisual: React.FC<ServiceVisualProps> = ({
  visual,
  alt,
  className = '',
  loading = 'lazy',
  fetchPriority = 'auto',
}) => {
  const [hasError, setHasError] = useState(false);

  const photo = MEDIA_PHOTOS[visual];

  if (!photo || hasError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#153F2D] to-[#245B40] flex flex-col items-center justify-center p-6 text-center text-white ${className}`}
      >
        <span className="font-display font-semibold text-base tracking-tight">ServiceLane</span>
        <span className="text-xs text-[#EAF2E9]/80 mt-1">{alt || 'Home Care Service'}</span>
      </div>
    );
  }

  return (
    <img
      src={photo.src}
      alt={alt || photo.alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
