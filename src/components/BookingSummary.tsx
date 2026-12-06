import React from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { CartItem } from '../types';
import { useApp } from '../context/AppContext';
import { calculateCartTotals, formatINR, formatPaiseINR } from '../utils/marketplace';

interface BookingSummaryProps {
  items: CartItem[];
  compact?: boolean;
}

export const BookingSummary: React.FC<BookingSummaryProps> = ({ items, compact = false }) => {
  const { config } = useApp();
  const totals = calculateCartTotals(items);
  const taxPercent = config?.taxPercent ?? 0;
  const subtotalPaise = Math.round(totals.demoSubtotal * 100);
  const taxPaise = Math.round((subtotalPaise * taxPercent) / 100);
  const grandTotalPaise = subtotalPaise + taxPaise;

  return (
    <div className="rounded-2xl border border-[#E5EAE3] bg-white p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="font-display text-lg font-bold text-[#17231C]">Booking Summary</h3>
        <p className="text-xs text-[#526258] mt-0.5 tabular-nums">
          {totals.itemCount} {totals.itemCount === 1 ? 'service' : 'services'} · {totals.totalQuantity}{' '}
          {totals.totalQuantity === 1 ? 'unit' : 'units'}
        </p>
      </div>

      <ul className="divide-y divide-[#E5EAE3]">
        {items.map((item) => {
          const visitsMult = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
          const lineTotal =
            typeof item.demoPrice === 'number' ? item.demoPrice * item.quantity * visitsMult : null;

          return (
            <li key={item.cartItemId} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#17231C] leading-snug">{item.serviceName}</p>
                  <p className="text-xs text-[#526258] mt-0.5">
                    {item.subcategoryName}
                    {item.packageVariant ? ` · ${item.packageVariant}` : ''}
                    {item.visitsCount ? ` · ${item.visitsCount} visits (${item.scheduleFrequency})` : ''}
                    {item.issueType ? ` · ${item.issueType}` : ''}
                    {item.paintBrand ? ` · ${item.paintBrand}` : ''}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#17231C] tabular-nums whitespace-nowrap">
                  {lineTotal !== null ? formatINR(lineTotal) : 'TBD'}
                </span>
              </div>

              {!compact && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#526258]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#153F2D]" />
                    {item.preferredDate}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#153F2D]" />
                    {item.preferredSlot}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#153F2D]" />
                    {item.location.locality}, {item.location.city} ({item.location.pinCode})
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="pt-4 border-t border-[#E5EAE3] space-y-2 text-sm">
        <div className="flex items-center justify-between text-[#526258]">
          <span>Estimated Subtotal</span>
          <span className="font-semibold text-[#17231C] tabular-nums">
            {totals.demoSubtotal > 0 ? formatINR(totals.demoSubtotal) : 'To be confirmed'}
          </span>
        </div>
        {totals.demoSubtotal > 0 && taxPaise > 0 && (
          <>
            <div className="flex items-center justify-between text-[#526258]">
              <span>GST ({taxPercent}%)</span>
              <span className="font-semibold text-[#17231C] tabular-nums">{formatPaiseINR(taxPaise)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E5EAE3] text-[#17231C]">
              <span className="font-semibold">Total</span>
              <span className="font-bold tabular-nums">{formatPaiseINR(grandTotalPaise)}</span>
            </div>
          </>
        )}
        {totals.hasDiagnosticItems && (
          <p className="text-xs text-[#245B40] bg-[#EAF2E9] rounded-xl p-3 leading-relaxed">
            Includes diagnostic inspection visit(s). Any repair work or replacement parts are quoted on-site before approval.
          </p>
        )}
        {totals.unpricedItemsCount > 0 && (
          <p className="text-xs text-[#526258] bg-[#F7F8F4] rounded-xl p-3 leading-relaxed">
            {totals.unpricedItemsCount} item(s) require price confirmation after scope review.
          </p>
        )}
        <p className="text-[11px] text-[#526258] pt-1">
          Final amount is confirmed before work begins. Services quoted after inspection are billed only once you approve the quotation.
        </p>
      </div>
    </div>
  );
};
