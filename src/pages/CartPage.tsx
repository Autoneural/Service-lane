import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Minus, Plus, ArrowRight, ShoppingCart, Calendar, Clock, MapPin } from 'lucide-react';
import { BookingSummary } from '../components/BookingSummary';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/marketplace';

export const CartPage: React.FC = () => {
  const { cart, removeFromCart, updateCartQuantity, clearCart } = useApp();

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <SeoHead
        title="Booking Cart"
        description="Review your selected ServiceLane home services before scheduling and checkout."
        canonicalPath="/cart"
        noIndex
      />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5EAE3] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#245B40]">ServiceLane Cart</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17231C] mt-1">
            Your Selected Services
          </h1>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-red-700 hover:underline self-start sm:self-auto"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#E5EAE3] p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#17231C]">Your cart is currently empty</h2>
          <p className="text-sm text-[#526258] leading-relaxed">
            Browse our full catalogue of AC repair, cleaning, domestic help, electrical, plumbing, and carpentry services to schedule a visit.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
            >
              <span>Browse All Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/custom-cleaning"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5C542] text-[#17231C] text-sm font-semibold hover:bg-[#E5B32E]"
            >
              <span>Custom Cleaning Quote</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => {
              const visitsMult = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
              const lineTotal =
                typeof item.demoPrice === 'number' ? item.demoPrice * item.quantity * visitsMult : null;

              return (
                <article
                  key={item.cartItemId}
                  className="rounded-2xl bg-white border border-[#E5EAE3] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#245B40]">{item.subcategoryName}</p>
                    <Link
                      to={`/service/${item.serviceSlug}`}
                      className="font-display text-lg font-bold text-[#17231C] hover:text-[#153F2D] block"
                    >
                      {item.serviceName}
                    </Link>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#526258]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#153F2D]" />
                        {item.preferredDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#153F2D]" />
                        {item.preferredSlot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#153F2D]" />
                        {item.location.locality}, {item.location.city} ({item.location.pinCode})
                      </span>
                    </div>

                    {item.issueDescription && (
                      <p className="text-xs text-[#526258] bg-[#F7F8F4] rounded-lg px-3 py-2">
                        Issue note: {item.issueType} — {item.issueDescription}
                      </p>
                    )}
                    {item.scheduleFrequency && (
                      <p className="text-xs text-[#245B40]">
                        Plan: {item.durationHours} · {item.visitsCount} visit(s) · {item.scheduleFrequency}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E5EAE3]">
                    <p className="font-display text-lg font-bold text-[#17231C] tabular-nums">
                      {lineTotal !== null ? formatINR(lineTotal) : 'Price TBD'}
                    </p>

                    <div className="flex items-center gap-3">
                      {item.bookingModel === 'fixed' && (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAE3] px-2 py-1">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.serviceName}`}
                            className="p-1 text-[#17231C] hover:bg-[#F7F8F4] rounded"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-semibold tabular-nums min-w-[20px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.serviceName}`}
                            className="p-1 text-[#17231C] hover:bg-[#F7F8F4] rounded"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartItemId)}
                        aria-label={`Remove ${item.serviceName} from cart`}
                        className="p-2 rounded-xl border border-[#E5EAE3] text-[#526258] hover:text-red-700 hover:border-red-200 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            <div className="pt-2">
              <Link
                to="/services"
                className="text-sm font-semibold text-[#153F2D] hover:underline"
              >
                ← Continue browsing services
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <BookingSummary items={cart} />
            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#F5C542] text-[#17231C] font-bold text-sm hover:bg-[#E5B32E] transition-colors"
            >
              <span>Continue to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
