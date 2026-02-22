import { useState, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  Star,
  Crown,
  Zap,
  Lock,
  ArrowRight,
  Shield,
  IndianRupee,
  CreditCard,
} from 'lucide-react';
import usePayment from '@/hooks/usePayment';

// ─── Plan comparison data for the modal ─────────────────────────────────────
const PLANS = [
  {
    id: 'pro',
    name: 'Pro',
    icon: Star,
    priceINR: 799,
    priceUSD: 10,
    period: '/mo',
    features: [
      'Unlimited problems',
      'Full AI tutor access',
      'All 6 companies',
      'Mock interviews (5/month)',
      'Smart study plans',
    ],
    popular: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    icon: Crown,
    priceINR: 1499,
    priceUSD: 18,
    period: '/mo',
    features: [
      'Everything in Pro',
      'Unlimited mock interviews',
      'Priority AI responses',
      'Resume review (AI)',
      'Priority support',
    ],
    popular: false,
  },
];

/**
 * Detect if the user's locale is India-based for currency defaults.
 */
function detectIsIndian() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('Asia/Kolkata') || tz.startsWith('Asia/Calcutta')) return true;
    const lang = navigator.language || navigator.languages?.[0] || '';
    if (lang.toLowerCase().includes('hi') || lang.toLowerCase().includes('in')) return true;
  } catch {
    // ignore
  }
  return true;
}

/**
 * UpgradeModal - A reusable modal shown when a user tries to access a premium feature.
 *
 * @param {object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {() => void} props.onClose - Callback to close the modal
 * @param {string} [props.feature] - Name of the locked feature being accessed
 */
export default function UpgradeModal({ isOpen, onClose, feature = 'this feature' }) {
  const { loading, error, initiateRazorpay, initiateStripe, currentPlan, clearError } =
    usePayment();
  const [isINR] = useState(detectIsIndian);
  const [selectedPlan, setSelectedPlan] = useState(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Clear error when modal closes
  useEffect(() => {
    if (!isOpen) {
      clearError();
      setSelectedPlan(null);
    }
  }, [isOpen, clearError]);

  const handleSelectPlan = useCallback(
    (planId) => {
      setSelectedPlan(planId);
      clearError();

      if (isINR) {
        initiateRazorpay(planId);
      } else {
        initiateStripe(planId);
      }
    },
    [isINR, initiateRazorpay, initiateStripe, clearError],
  );

  if (!isOpen) return null;

  const currencySymbol = isINR ? '\u20B9' : '$';

  // Filter out plans the user already has or below
  const planRank = { free: 0, pro: 1, premium: 2 };
  const availablePlans = PLANS.filter(
    (plan) => planRank[plan.id] > (planRank[currentPlan] || 0),
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-surface-900/60 dark:bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto bg-white dark:bg-surface-900 rounded-2xl shadow-2xl border border-surface-200 dark:border-surface-700 animate-slide-up">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-lg text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="relative overflow-hidden px-8 pt-8 pb-6 border-b border-surface-100 dark:border-surface-800">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-transparent to-accent-50 dark:from-primary-950/30 dark:via-transparent dark:to-accent-950/30" />

          <div className="relative">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-glow">
                <Lock className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-surface-900 dark:text-surface-50">
                  Unlock {feature}
                </h2>
                <p className="text-sm text-surface-500 dark:text-surface-400">
                  Upgrade your plan to access premium features
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-8 mt-4 flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300">
            <X className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Plan cards */}
        <div className="p-8">
          {availablePlans.length === 0 ? (
            <div className="text-center py-8">
              <Crown className="w-12 h-12 text-primary-400 mx-auto mb-4" />
              <p className="text-lg font-semibold text-surface-900 dark:text-surface-100">
                You have the highest plan!
              </p>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-2">
                This feature should be available to you. Please contact support if you are
                experiencing issues.
              </p>
            </div>
          ) : (
            <>
              {/* Value proposition */}
              <div className="mb-6 p-4 bg-primary-50/50 dark:bg-primary-950/20 rounded-xl border border-primary-100 dark:border-primary-900/30">
                <div className="flex items-start gap-3">
                  <Zap className="w-5 h-5 text-primary-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                      Upgrade to unlock your full potential
                    </p>
                    <p className="text-xs text-surface-600 dark:text-surface-400 mt-1 leading-relaxed">
                      Pro and Premium members solve 3x more problems and are 2x more likely
                      to receive offers at their target companies.
                    </p>
                  </div>
                </div>
              </div>

              <div
                className={`grid gap-4 ${
                  availablePlans.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-sm mx-auto'
                }`}
              >
                {availablePlans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`relative rounded-xl border-2 p-6 transition-all duration-200 ${
                      plan.popular
                        ? 'border-primary-500 dark:border-primary-400 bg-primary-50/30 dark:bg-primary-950/20 shadow-lg shadow-primary-500/10'
                        : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                    }`}
                  >
                    {/* Popular badge */}
                    {plan.popular && availablePlans.length > 1 && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-gradient-to-r from-primary-600 to-accent-600 text-white text-2xs font-bold rounded-full uppercase tracking-wider">
                          <Star className="w-2.5 h-2.5 fill-white" />
                          Recommended
                        </span>
                      </div>
                    )}

                    {/* Plan header */}
                    <div className="flex items-center gap-2 mb-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          plan.popular
                            ? 'bg-gradient-to-br from-primary-500 to-accent-500'
                            : 'bg-surface-100 dark:bg-surface-800'
                        }`}
                      >
                        <plan.icon
                          className={`w-4 h-4 ${
                            plan.popular
                              ? 'text-white'
                              : 'text-surface-600 dark:text-surface-400'
                          }`}
                        />
                      </div>
                      <h3 className="text-base font-bold text-surface-900 dark:text-surface-100">
                        {plan.name}
                      </h3>
                    </div>

                    {/* Price */}
                    <div className="mb-4">
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-xs font-medium text-surface-500 dark:text-surface-400">
                          {currencySymbol}
                        </span>
                        <span className="text-2xl font-extrabold text-surface-900 dark:text-surface-50">
                          {(isINR ? plan.priceINR : plan.priceUSD).toLocaleString(
                            isINR ? 'en-IN' : 'en-US',
                          )}
                        </span>
                        <span className="text-xs text-surface-500 dark:text-surface-400">
                          {plan.period}
                        </span>
                      </div>
                    </div>

                    {/* Features */}
                    <ul className="space-y-2 mb-5">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                          <span className="text-xs text-surface-700 dark:text-surface-300">
                            {f}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    <button
                      onClick={() => handleSelectPlan(plan.id)}
                      disabled={loading}
                      className={`group w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 ${
                        plan.popular
                          ? 'bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 text-white shadow-md hover:shadow-lg disabled:opacity-60'
                          : 'bg-surface-900 dark:bg-surface-100 hover:bg-surface-800 dark:hover:bg-surface-200 text-white dark:text-surface-900 disabled:opacity-60'
                      }`}
                    >
                      {loading && selectedPlan === plan.id ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Upgrade to {plan.name}
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              {/* Payment methods note */}
              <div className="mt-6 flex items-center justify-center gap-4 text-xs text-surface-400 dark:text-surface-500">
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Secure payment
                </span>
                <span className="flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  {isINR ? 'UPI, Cards, Net Banking' : 'Visa, Mastercard, Amex'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
