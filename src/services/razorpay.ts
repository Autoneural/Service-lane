/**
 * Loads checkout.js on demand and wraps the modal in a promise.
 * Used only when real Razorpay keys are configured; the storefront
 * falls back to a local test payment otherwise.
 */

interface CheckoutSuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

function loadScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
}

export interface CheckoutRequest {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  themeColor?: string;
}

export type CheckoutOutcome =
  | { ok: true; response: CheckoutSuccess }
  | { ok: false; reason: 'dismissed' | 'unavailable'; description?: string };

/** Opens the Razorpay modal and resolves when the customer completes or dismisses it. */
export async function openRazorpayCheckout(request: CheckoutRequest): Promise<CheckoutOutcome> {
  const loaded = await loadScript();
  if (!loaded || !window.Razorpay) return { ok: false, reason: 'unavailable' };

  return new Promise<CheckoutOutcome>((resolve) => {
    let settled = false;
    const finish = (outcome: CheckoutOutcome) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    const instance = new window.Razorpay!({
      key: request.keyId,
      amount: request.amountPaise,
      currency: request.currency,
      name: 'ServiceLane',
      description: request.description,
      order_id: request.orderId,
      prefill: request.prefill,
      retry: { enabled: true, max_count: 3 },
      theme: { color: request.themeColor ?? '#153F2D' },
      handler: (response: CheckoutSuccess) => finish({ ok: true, response }),
      modal: {
        ondismiss: () => finish({ ok: false, reason: 'dismissed' }),
      },
    });

    instance.on('payment.failed', (response) => {
      finish({ ok: false, reason: 'dismissed', description: response.error?.description });
    });

    instance.open();
  });
}