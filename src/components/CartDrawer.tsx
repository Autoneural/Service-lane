import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X, Trash2, Minus, Plus, ShoppingCart, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import { calculateCartTotals, formatINR } from '../utils/marketplace';

export const CartDrawer: React.FC = () => {
  const { cart, isCartOpen, closeCart, removeFromCart, updateCartQuantity } = useApp();
  const totals = calculateCartTotals(cart);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Booking cart"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={closeCart}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAE3]">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-[#153F2D]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#17231C]">
              Your Booking Cart ({totals.totalQuantity})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close booking cart"
            className="p-2 rounded-lg text-[#526258] hover:bg-[#F7F8F4] hover:text-[#17231C]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center mb-4">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#17231C]">Your cart is empty</h3>
              <p className="text-sm text-[#526258] mt-1.5 max-w-xs">
                Explore standard home services or request a custom quotation for larger properties.
              </p>
              <Link
                to="/services"
                onClick={closeCart}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40]"
              >
                <span>Browse Services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
              <motion.ul layout className="space-y-4">
              <AnimatePresence initial={false}>
              {cart.map((item) => {
                const visitsMult = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
                const lineTotal =
                  typeof item.demoPrice === 'number' ? item.demoPrice * item.quantity * visitsMult : null;

                return (
                  <motion.li
                    key={item.cartItemId}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 24 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-[#E5EAE3] bg-[#F7F8F4] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#17231C] leading-snug">{item.serviceName}</p>
                        <p className="text-xs text-[#526258] mt-0.5">
                          {item.preferredDate} · {item.preferredSlot}
                        </p>
                        <p className="text-xs text-[#526258]">
                          {item.location.locality}, {item.location.city} ({item.location.pinCode})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartItemId)}
                        aria-label={`Remove ${item.serviceName} from cart`}
                        className="p-1.5 rounded-lg text-[#526258] hover:text-red-700 hover:bg-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E5EAE3]">
                      {item.bookingModel === 'fixed' ? (
                        <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5EAE3] bg-white px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.serviceName}`}
                            className="p-1 text-[#17231C] hover:bg-[#F7F8F4] rounded"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums min-w-[20px] text-center">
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
                      ) : (
                        <span className="text-xs text-[#245B40] font-medium">
                          {item.bookingModel === 'diagnostic'
                            ? 'Diagnostic visit'
                            : `${item.visitsCount ?? 1} visit(s)`}
                        </span>
                      )}

                      <span className="text-sm font-bold text-[#17231C] tabular-nums">
                        {lineTotal !== null ? formatINR(lineTotal) : 'Price TBD'}
                      </span>
                    </div>
                  </motion.li>
                );
              })}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E5EAE3] bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#526258]">Estimated Subtotal</span>
              <span className="text-lg font-bold text-[#17231C] tabular-nums">
                {totals.demoSubtotal > 0 ? formatINR(totals.demoSubtotal) : 'To be confirmed'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={closeCart}
                className="py-3 px-4 rounded-xl border border-[#E5EAE3] text-center text-sm font-semibold text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={closeCart}
                className="py-3 px-4 rounded-xl bg-[#F5C542] text-center text-sm font-semibold text-[#17231C] hover:bg-[#E5B32E] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
