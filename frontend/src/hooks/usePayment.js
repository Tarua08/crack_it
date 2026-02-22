import { useState, useCallback, useRef, useEffect } from 'react';
import api from '@/config/api';
import useAuth from '@/hooks/useAuth';

/**
 * Dynamically loads the Razorpay checkout script if it hasn't been loaded yet.
 * Returns a promise that resolves when the script is ready.
 */
function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      // Script tag exists but hasn't finished loading yet
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Razorpay SDK')),
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.body.appendChild(script);
  });
}

/**
 * Custom hook for handling payment flows (Razorpay and Stripe).
 *
 * @returns {{
 *   loading: boolean,
 *   error: string | null,
 *   initiateRazorpay: (planId: string) => Promise<void>,
 *   initiateStripe: (planId: string) => Promise<void>,
 *   currentPlan: string | null,
 *   clearError: () => void,
 * }}
 */
export default function usePayment() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const safeSet = useCallback((setter, value) => {
    if (mountedRef.current) setter(value);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  // ── Current plan derived from auth context ──────────────────────────────
  const currentPlan = user?.plan || 'free';

  // ── Razorpay Flow ───────────────────────────────────────────────────────
  const initiateRazorpay = useCallback(
    async (planId) => {
      try {
        safeSet(setError, null);
        safeSet(setLoading, true);

        // 1. Load the Razorpay SDK script
        await loadRazorpayScript();

        // 2. Create an order on the backend
        const { data } = await api.post('/payments/razorpay/create-order', {
          plan_id: planId,
        });

        const { order_id, amount, currency, key_id } = data;

        // 3. Open the Razorpay checkout modal
        await new Promise((resolve, reject) => {
          const options = {
            key: key_id,
            amount,
            currency,
            name: 'CrackIt AI',
            description: `Upgrade to ${planId.charAt(0).toUpperCase() + planId.slice(1)} Plan`,
            order_id,
            prefill: {
              email: user?.email || '',
              name: user?.displayName || '',
            },
            theme: {
              color: '#4f46e5', // primary-600
            },
            handler: async (response) => {
              // 4. Verify payment on the backend
              try {
                await api.post('/payments/razorpay/verify', {
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                });

                // Payment verified successfully
                resolve();
              } catch (verifyErr) {
                reject(
                  new Error(
                    verifyErr.response?.data?.detail ||
                      'Payment verification failed. Please contact support if you were charged.',
                  ),
                );
              }
            },
            modal: {
              ondismiss: () => {
                reject(new Error('Payment cancelled'));
              },
              escape: true,
              confirm_close: true,
            },
          };

          const razorpay = new window.Razorpay(options);
          razorpay.on('payment.failed', (resp) => {
            reject(
              new Error(
                resp.error?.description || 'Payment failed. Please try again.',
              ),
            );
          });
          razorpay.open();
        });

        // If we reach here, payment was successful and verified
        safeSet(setLoading, false);

        // Reload the page to refresh user context with the new plan
        // A more sophisticated approach would update the user context directly,
        // but a reload is the simplest way to ensure all guards and UI update.
        window.location.reload();
      } catch (err) {
        const message =
          err.message === 'Payment cancelled'
            ? null // Don't show an error for user-initiated cancellation
            : err.response?.data?.detail || err.message || 'Payment failed. Please try again.';

        safeSet(setError, message);
        safeSet(setLoading, false);
      }
    },
    [user, safeSet],
  );

  // ── Stripe Flow ─────────────────────────────────────────────────────────
  const initiateStripe = useCallback(
    async (planId) => {
      try {
        safeSet(setError, null);
        safeSet(setLoading, true);

        // 1. Create a Stripe Checkout session on the backend
        const { data } = await api.post('/payments/stripe/create-checkout', {
          plan_id: planId,
        });

        const { url } = data;

        if (!url) {
          throw new Error('No checkout URL received from server.');
        }

        // 2. Redirect to Stripe Checkout
        window.location.href = url;

        // Loading stays true since we're navigating away
      } catch (err) {
        const message =
          err.response?.data?.detail ||
          err.message ||
          'Failed to start checkout. Please try again.';

        safeSet(setError, message);
        safeSet(setLoading, false);
      }
    },
    [safeSet],
  );

  return {
    loading,
    error,
    initiateRazorpay,
    initiateStripe,
    currentPlan,
    clearError,
  };
}
