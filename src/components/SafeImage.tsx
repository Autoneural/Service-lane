import React, { useState } from 'react';
import { MEDIA_PHOTOS } from '../data/media';
import { VisualKind } from '../types';

interface ServiceVisualProps {
  visual: VisualKind;
  alt?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

const PlumbingArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`relative w-full h-full overflow-hidden bg-[#153F2D] flex items-center justify-center ${className}`}
    role="img"
    aria-label="Architectural plumbing fixtures and water line engineering illustration"
  >
    <svg viewBox="0 0 640 360" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="plumb-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#EAF2E9" strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#153F2D" />
      <rect width="640" height="360" fill="url(#plumb-grid)" />
      {/* Warm cream ceramic wall panel */}
      <rect x="60" y="36" width="520" height="288" rx="16" fill="#F7F8F4" fillOpacity="0.08" stroke="#EAF2E9" strokeOpacity="0.2" />
      {/* Stylized brass/yellow shower & mixer pipes */}
      <path d="M 150 280 L 150 130 Q 150 96 184 96 L 280 96" fill="none" stroke="#F5C542" strokeWidth="10" strokeLinecap="round" />
      <path d="M 280 96 L 280 120" fill="none" stroke="#F5C542" strokeWidth="8" strokeLinecap="round" />
      <path d="M 244 126 Q 280 110 316 126 L 308 136 L 252 136 Z" fill="#F5C542" />
      {/* Water droplets */}
      <g stroke="#EAF2E9" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.7">
        <line x1="262" y1="152" x2="258" y2="174" />
        <line x1="280" y1="152" x2="280" y2="180" />
        <line x1="298" y1="152" x2="302" y2="174" />
        <line x1="271" y1="192" x2="269" y2="212" />
        <line x1="289" y1="192" x2="291" y2="212" />
      </g>
      {/* Modern basin & mixer silhouette */}
      <path d="M 365 210 L 525 210 Q 515 268 445 268 Q 375 268 365 210 Z" fill="#EAF2E9" fillOpacity="0.92" />
      <path d="M 445 210 L 445 162 Q 445 146 462 146 L 478 146" fill="none" stroke="#F5C542" strokeWidth="8" strokeLinecap="round" />
      <rect x="433" y="268" width="24" height="36" rx="4" fill="#245B40" stroke="#EAF2E9" strokeOpacity="0.4" />
      <circle cx="150" cy="196" r="18" fill="#245B40" stroke="#F5C542" strokeWidth="4" />
      <circle cx="150" cy="196" r="5" fill="#F5C542" />
    </svg>
  </div>
);

const CarpentryArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`relative w-full h-full overflow-hidden bg-[#1D3529] flex items-center justify-center ${className}`}
    role="img"
    aria-label="Architectural joinery, doors, cabinetry, and woodwork illustration"
  >
    <svg viewBox="0 0 640 360" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="carp-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#EAF2E9" strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="640" height="360" fill="#183829" />
      <rect width="640" height="360" fill="url(#carp-grid)" />
      {/* Wooden wardrobe / cabinetry elevation */}
      <rect x="92" y="54" width="210" height="252" rx="8" fill="#245B40" stroke="#EAF2E9" strokeOpacity="0.35" strokeWidth="2" />
      <line x1="197" y1="54" x2="197" y2="306" stroke="#EAF2E9" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="178" y="156" width="6" height="44" rx="3" fill="#F5C542" />
      <rect x="210" y="156" width="6" height="44" rx="3" fill="#F5C542" />
      {/* Floating shelves & carpentry square */}
      <rect x="348" y="96" width="196" height="14" rx="4" fill="#EAF2E9" />
      <rect x="348" y="176" width="196" height="14" rx="4" fill="#EAF2E9" fillOpacity="0.85" />
      <rect x="372" y="64" width="38" height="32" rx="4" fill="#F5C542" fillOpacity="0.9" />
      <rect x="424" y="52" width="24" height="44" rx="4" fill="#245B40" stroke="#EAF2E9" strokeOpacity="0.4" />
      {/* Carpenter L-square & alignment line */}
      <path d="M 360 288 L 360 226 L 516 226 L 516 248 L 382 248 L 382 288 Z" fill="#F5C542" />
      <line x1="382" y1="226" x2="382" y2="236" stroke="#153F2D" strokeWidth="2" />
      <line x1="412" y1="226" x2="412" y2="238" stroke="#153F2D" strokeWidth="2" />
      <line x1="442" y1="226" x2="442" y2="236" stroke="#153F2D" strokeWidth="2" />
      <line x1="472" y1="226" x2="472" y2="238" stroke="#153F2D" strokeWidth="2" />
      <line x1="502" y1="226" x2="502" y2="236" stroke="#153F2D" strokeWidth="2" />
    </svg>
  </div>
);

const DomesticArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`relative w-full h-full overflow-hidden bg-[#EAF2E9] flex items-center justify-center ${className}`}
    role="img"
    aria-label="Scheduled daily domestic upkeep and folded laundry organization illustration"
  >
    <svg viewBox="0 0 640 360" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
      <rect width="640" height="360" fill="#153F2D" />
      <circle cx="520" cy="70" r="140" fill="#245B40" fillOpacity="0.65" />
      <circle cx="110" cy="310" r="110" fill="#245B40" fillOpacity="0.45" />
      {/* Weekly schedule card motif */}
      <rect x="88" y="64" width="236" height="232" rx="14" fill="#FFFFFF" />
      <rect x="88" y="64" width="236" height="46" rx="14" fill="#F5C542" />
      <rect x="88" y="96" width="236" height="14" fill="#F5C542" />
      <rect x="112" y="132" width="188" height="26" rx="6" fill="#EAF2E9" />
      <rect x="112" y="172" width="154" height="26" rx="6" fill="#EAF2E9" />
      <rect x="112" y="212" width="188" height="26" rx="6" fill="#EAF2E9" />
      <rect x="112" y="252" width="120" height="20" rx="6" fill="#153F2D" fillOpacity="0.14" />
      {/* Neatly folded linens & clock */}
      <rect x="372" y="176" width="176" height="34" rx="10" fill="#EAF2E9" />
      <rect x="382" y="216" width="156" height="34" rx="10" fill="#F5C542" />
      <rect x="372" y="256" width="176" height="36" rx="10" fill="#FFFFFF" />
      <circle cx="460" cy="112" r="42" fill="#245B40" stroke="#F5C542" strokeWidth="4" />
      <path d="M 460 88 L 460 112 L 478 122" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

export const ServiceVisual: React.FC<ServiceVisualProps> = ({
  visual,
  alt,
  className = '',
  loading = 'lazy',
}) => {
  const [hasError, setHasError] = useState(false);

  if (visual === 'art-plumbing') return <PlumbingArtwork className={className} />;
  if (visual === 'art-carpentry') return <CarpentryArtwork className={className} />;
  if (visual === 'art-domestic') return <DomesticArtwork className={className} />;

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
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
