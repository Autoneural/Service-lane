import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getServiceBySlug } from '../data/catalog';
import { CartItem } from '../types';
import { formatINR, formatPaiseINR } from '../utils/marketplace';

type HomeSizeKey = '1bhk' | '2bhk' | '3bhk' | 'villa';

interface HomeSizeOption {
  key: HomeSizeKey;
  label: string;
  sublabel: string;
  cleaningSlug: string | null;
}

const HOME_SIZES: HomeSizeOption[] = [
  { key: '1bhk', label: '1 BHK', sublabel: 'Up to 650 sq ft', cleaningSlug: 'cleaning-pest-full-home-cleaning-1-bhk-cleaning' },
  { key: '2bhk', label: '2 BHK', sublabel: '650–1,150 sq ft', cleaningSlug: 'cleaning-pest-full-home-cleaning-2-bhk-cleaning' },
  { key: '3bhk', label: '3 BHK', sublabel: '1,150–1,750 sq ft', cleaningSlug: 'cleaning-pest-full-home-cleaning-3-bhk-cleaning' },
  { key: 'villa', label: 'Villa / Independent Home', sublabel: '1,800+ sq ft · Custom', cleaningSlug: null },
];

interface AddonItemDef {
  slug: string;
  shortLabel: string;
  unitLabel: string;
  maxQty: number;
}

const PLANNER_ADDONS: AddonItemDef[] = [
  { slug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', shortLabel: 'Foam-Jet AC Service', unitLabel: 'unit', maxQty: 4 },
  { slug: 'cleaning-pest-bathroom-cleaning-single-bathroom-cleaning', shortLabel: 'Bathroom Deep Clean', unitLabel: 'bath', maxQty: 4 },
  { slug: 'cleaning-pest-kitchen-cleaning-complete-kitchen-deep-cleaning', shortLabel: 'Kitchen Deep Clean', unitLabel: 'kitchen', maxQty: 1 },
  { slug: 'cleaning-pest-sofa-seating-fabric-sofa-shampooing', shortLabel: 'Sofa Shampooing', unitLabel: 'sofa', maxQty: 3 },
  { slug: 'appliance-repair-chimney-hob-stove-deep-chimney-servicing', shortLabel: 'Chimney Degreasing', unitLabel: 'unit', maxQty: 2 },
  { slug: 'electrician-security-av-ev-on-site-electrician-consultation', shortLabel: 'Electrician Inspection', unitLabel: 'visit', maxQty: 1 },
];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const HomeScopePlanner: React.FC = () => {
  const { addCartBundle, openCart, location, config } = useApp();
  const [homeSize, setHomeSize] = useState<HomeSizeKey>('2bhk');
  const [includeFullHomeClean, setIncludeFullHomeClean] = useState(true);
  const [quantities, setQuantities] = useState<Record<string, number>>({
    'appliance-repair-air-conditioner-foam-jet-ac-servicing': 2,
    'cleaning-pest-kitchen-cleaning-complete-kitchen-deep-cleaning': 0,
    'cleaning-pest-sofa-seating-fabric-sofa-shampooing': 1,
  });

  const activeSize = HOME_SIZES.find((s) => s.key === homeSize) ?? HOME_SIZES[1];
  const fullHomeService = activeSize.cleaningSlug ? getServiceBySlug(activeSize.cleaningSlug) : undefined;

  const selectedLines = useMemo(() => {
    const lines: Array<{ service: NonNullable<ReturnType<typeof getServiceBySlug>>; qty: number }> = [];
    if (includeFullHomeClean && fullHomeService) {
      lines.push({ service: fullHomeService, qty: 1 });
    }
    for (const addon of PLANNER_ADDONS) {
      const qty = quantities[addon.slug] ?? 0;
      if (qty <= 0) continue;
      const svc = getServiceBySlug(addon.slug);
      if (svc) lines.push({ service: svc, qty });
    }
    return lines;
  }, [includeFullHomeClean, fullHomeService, quantities]);

  const subtotalRupees = selectedLines.reduce((sum, l) => sum + (l.service.demoPrice ?? 0) * l.qty, 0);
  const taxPercent = config?.taxPercent ?? 18;
  const taxPaise = Math.round((subtotalRupees * 100 * taxPercent) / 100);
  const totalPaise = subtotalRupees * 100 + taxPaise;

  const setAddonQty = (slug: string, next: number, maxQty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [slug]: Math.max(0, Math.min(maxQty, next)),
    }));
  };

  const handleAddBundleToCart = () => {
    if (selectedLines.length === 0) return;
    const preferredDate = getTomorrowIso();
    const bundleItems: CartItem[] = selectedLines.map((line) => ({
      cartItemId: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      serviceId: line.service.id,
      serviceSlug: line.service.slug,
      serviceName: line.service.name,
      categorySlug: line.service.categorySlug,
      subcategoryName: line.service.subcategoryName,
      bookingModel: line.service.bookingModel,
      quantity: line.qty,
      demoPrice: line.service.demoPrice,
      priceLabel: line.service.priceLabel,
      preferredDate,
      preferredSlot: '10:00 AM – 12:00 PM',
      location: {
        city: location.city,
        locality: location.locality,
        pinCode: location.pinCode,
      },
      packageVariant: line.service.bookingModel === 'fixed' ? 'Standard Scope' : undefined,
      issueType: line.service.bookingModel === 'diagnostic' ? 'General check-up or consultation' : undefined,
      issueDescription: line.service.bookingModel === 'diagnostic' ? 'Scheduled as part of multi-service home visit' : undefined,
    }));
    addCartBundle(bundleItems, `${bundleItems.length} service${bundleItems.length === 1 ? '' : 's'} added for ${preferredDate}`);
    openCart();
  };

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#17231C] tracking-tight">
          Build Your Instant Home-Care Estimate
        </h2>
        <p className="text-sm sm:text-base text-[#526258] mt-2 leading-relaxed">
          Combine full-home cleaning, AC servicing, upholstery care, and technician visits into one transparent visit—calculated live from ServiceLane rates.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 rounded-[28px] bg-white ring-1 ring-[#17231C]/8 p-6 sm:p-8 space-y-7">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#245B40]">1. Select your property size</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {HOME_SIZES.map((opt) => {
                const active = opt.key === homeSize;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHomeSize(opt.key)}
                    className={`min-h-[60px] text-left rounded-2xl border p-3.5 transition-all ${
                      active
                        ? 'bg-[#EAF2E9] border-[#153F2D] text-[#153F2D]'
                        : 'bg-[#F7F8F4]/70 border-[#17231C]/8 text-[#17231C] hover:border-[#245B40]/35'
                    }`}
                  >
                    <span className="font-display text-sm font-bold block">{opt.label}</span>
                    <span className="text-[11px] text-[#526258] mt-0.5 block">{opt.sublabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {fullHomeService ? (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F7F8F4] border border-[#17231C]/8 p-4">
              <div>
                <p className="font-display text-sm font-bold text-[#17231C]">{fullHomeService.name}</p>
                <p className="text-xs text-[#526258] mt-0.5">
                  Full deep cleaning across bedrooms, living room, bathrooms, kitchen &amp; floors
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-display text-sm font-bold text-[#17231C] tabular-nums">
                  {fullHomeService.demoPrice ? formatINR(fullHomeService.demoPrice) : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setIncludeFullHomeClean((v) => !v)}
                  aria-pressed={includeFullHomeClean}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    includeFullHomeClean
                      ? 'bg-[#153F2D] text-white'
                      : 'bg-white border border-[#17231C]/12 text-[#17231C] hover:bg-[#EAF2E9]'
                  }`}
                >
                  {includeFullHomeClean ? 'Included' : 'Add'}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#EAF2E9] border border-[#245B40]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-bold text-[#153F2D]">Custom Quote for Villas &amp; Independent Homes</p>
                <p className="text-xs text-[#153F2D]/85 mt-0.5">
                  Multi-floor properties receive photo-backed scoping instead of flat apartment pricing.
                </p>
              </div>
              <Link
                to="/custom-cleaning"
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40]"
              >
                <span>Open Custom Quote</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#245B40]">2. Add appliances, upholstery &amp; upkeep</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PLANNER_ADDONS.map((addon) => {
                const svc = getServiceBySlug(addon.slug);
                if (!svc) return null;
                const qty = quantities[addon.slug] ?? 0;
                const selected = qty > 0;
                return (
                  <div
                    key={addon.slug}
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                      selected ? 'bg-[#EAF2E9]/55 border-[#153F2D]/35' : 'bg-white border-[#17231C]/8'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#17231C] truncate">{addon.shortLabel}</p>
                      <p className="text-xs text-[#526258] tabular-nums mt-0.5">
                        {svc.priceLabel} / {addon.unitLabel}
                      </p>
                    </div>

                    {addon.maxQty === 1 ? (
                      <button
                        type="button"
                        onClick={() => setAddonQty(addon.slug, selected ? 0 : 1, 1)}
                        aria-pressed={selected}
                        aria-label={`Toggle ${addon.shortLabel}`}
                        className={`min-w-[40px] min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors shrink-0 ${
                          selected
                            ? 'bg-[#153F2D] text-white'
                            : 'bg-[#F7F8F4] text-[#17231C] hover:bg-[#EAF2E9]'
                        }`}
                      >
                        {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{selected ? 'Added' : 'Add'}</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#17231C]/10 bg-white px-1.5 py-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setAddonQty(addon.slug, qty - 1, addon.maxQty)}
                          aria-label={`Decrease ${addon.shortLabel}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#17231C] hover:bg-[#F7F8F4]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold tabular-nums min-w-[16px] text-center">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setAddonQty(addon.slug, qty + 1, addon.maxQty)}
                          aria-label={`Increase ${addon.shortLabel}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#17231C] hover:bg-[#F7F8F4]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[28px] bg-[#153F2D] text-white p-6 sm:p-8 space-y-6 lg:sticky lg:top-24 shadow-[0_24px_60px_-24px_rgba(21,63,45,0.45)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#F5C542]">Live Estimate · {location.locality}, {location.city}</p>
              <h3 className="font-display text-2xl font-bold mt-1">
                {selectedLines.length === 0 ? 'Select Services' : formatPaiseINR(totalPaise)}
              </h3>
              {selectedLines.length > 0 && (
                <p className="text-xs text-[#EAF2E9]/80 mt-0.5 tabular-nums">
                  Includes {formatPaiseINR(taxPaise)} GST ({taxPercent}%) · {selectedLines.length}{' '}
                  {selectedLines.length === 1 ? 'service' : 'services'}
                </p>
              )}
            </div>
          </div>

          <div className="divide-y divide-white/12 border-y border-white/12 max-h-64 overflow-y-auto">
            {selectedLines.length === 0 ? (
              <p className="py-6 text-sm text-[#EAF2E9]/75">
                Pick a home cleaning size or add appliance &amp; upholstery services on the left to see an itemised breakdown.
              </p>
            ) : (
              selectedLines.map(({ service, qty }) => (
                <div key={service.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#EAF2E9]/95 truncate">
                    {service.name}
                    {qty > 1 ? ` × ${qty}` : ''}
                  </span>
                  <span className="font-semibold text-white tabular-nums shrink-0">
                    {formatINR((service.demoPrice ?? 0) * qty)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={selectedLines.length === 0}
              onClick={handleAddBundleToCart}
              className="w-full min-h-[48px] px-6 py-3.5 rounded-full bg-[#F5C542] text-[#17231C] font-bold text-sm hover:bg-[#E5B32E] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>
                {selectedLines.length === 0
                  ? 'Select at least 1 service'
                  : `Add ${selectedLines.length} Selected to Cart`}
              </span>
            </button>
            <p className="text-[11px] text-[#EAF2E9]/75 text-center">
              Preferred arrival slot and detailed address can be customised before checkout.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
