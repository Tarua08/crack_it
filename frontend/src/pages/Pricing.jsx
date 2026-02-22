import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  X,
  Star,
  Crown,
  Zap,
  Shield,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Users,
  Bot,
  Calendar,
  Mic,
  FileText,
  Headphones,
  Clock,
  Globe,
  IndianRupee,
  DollarSign,
} from 'lucide-react';
import usePayment from '@/hooks/usePayment';

// ─── Intersection-Observer hook for scroll animations ───────────────────────
function useInView(options = {}) {
  const ref = useRef(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, ...options },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, isInView];
}

function AnimatedSection({ children, className = '', delay = 0 }) {
  const [ref, isInView] = useInView();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// ─── Detect if the user's locale is India-based ─────────────────────────────
function detectIsIndian() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('Asia/Kolkata') || tz.startsWith('Asia/Calcutta')) return true;

    const lang = navigator.language || navigator.languages?.[0] || '';
    if (lang.toLowerCase().includes('hi') || lang.toLowerCase().includes('in')) return true;
  } catch {
    // ignore
  }
  return true; // Default to INR for an India-focused product
}

// ─── Pricing data ───────────────────────────────────────────────────────────
const PLANS = [
  {
    id: 'free',
    name: 'Free',
    icon: Zap,
    monthlyINR: 0,
    annualINR: 0,
    monthlyUSD: 0,
    annualUSD: 0,
    description: 'Get started with the basics',
    features: [
      { text: '5 problems per day', included: true },
      { text: 'Basic AI hints', included: true },
      { text: '2 companies', included: true },
      { text: 'Community support', included: true },
      { text: 'Smart study plans', included: false },
      { text: 'Mock interviews', included: false },
      { text: 'Priority support', included: false },
    ],
    cta: 'Get Started Free',
    ctaLink: '/signup',
    popular: false,
    gradient: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    icon: Star,
    monthlyINR: 799,
    annualINR: 7670,
    monthlyUSD: 10,
    annualUSD: 96,
    description: 'Everything you need to crack it',
    features: [
      { text: 'Unlimited problems', included: true },
      { text: 'Full AI tutor access', included: true },
      { text: 'All 6 companies', included: true },
      { text: 'Mock interviews (5/month)', included: true },
      { text: 'Smart study plans', included: true },
      { text: 'Code quality scoring', included: true },
      { text: 'Priority support', included: false },
    ],
    cta: 'Upgrade to Pro',
    ctaLink: null,
    popular: true,
    gradient: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    icon: Crown,
    monthlyINR: 1499,
    annualINR: 14390,
    monthlyUSD: 18,
    annualUSD: 173,
    description: 'For the most serious candidates',
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Unlimited mock interviews', included: true },
      { text: 'Priority AI responses', included: true },
      { text: 'Resume review (AI)', included: true },
      { text: 'Priority support', included: true },
      { text: '1-on-1 mentoring', included: true, comingSoon: true },
    ],
    cta: 'Go Premium',
    ctaLink: null,
    popular: false,
    gradient: false,
  },
];

const FAQS = [
  {
    question: 'Can I cancel my subscription at any time?',
    answer:
      'Absolutely. There are no long-term contracts or cancellation fees. You can upgrade, downgrade, or cancel your subscription at any time from your account settings. If you cancel, you retain access until the end of your current billing period.',
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'We accept UPI, credit cards, debit cards, net banking, and wallets via Razorpay for Indian users. International users can pay via Stripe using Visa, Mastercard, American Express, and other major cards.',
  },
  {
    question: 'Is there a free trial for Pro or Premium?',
    answer:
      'We offer a generous free tier so you can experience the platform before upgrading. The free plan includes 5 problems per day, basic AI hints, and access to 2 company prep profiles. No credit card required.',
  },
  {
    question: 'What happens to my progress if I downgrade?',
    answer:
      'Your progress, solved problems, and analytics are always saved regardless of your plan. If you downgrade, you keep all your data but lose access to premium features like unlimited problems and mock interviews.',
  },
  {
    question: 'Do you offer refunds?',
    answer:
      'Yes, we offer a full refund within 7 days of purchase if you are not satisfied. Simply reach out to our support team and we will process the refund, no questions asked.',
  },
  {
    question: 'Can I switch between monthly and annual billing?',
    answer:
      'Yes. You can switch from monthly to annual billing (and save 20%) at any time. When you switch, the remaining balance from your monthly plan is prorated and applied to the annual plan.',
  },
];

// ─── FAQ Accordion Item ─────────────────────────────────────────────────────
function FAQItem({ question, answer }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className={`border rounded-xl overflow-hidden transition-all duration-200 ${
        isOpen
          ? 'border-primary-200 dark:border-primary-800 bg-primary-50/30 dark:bg-primary-950/20'
          : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
      }`}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-6 py-5 text-left transition-colors duration-200"
      >
        <span className="text-base font-semibold text-surface-900 dark:text-surface-100 pr-4">
          {question}
        </span>
        <ChevronDown
          className={`w-5 h-5 text-surface-400 dark:text-surface-500 shrink-0 transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 pb-5 text-surface-600 dark:text-surface-400 leading-relaxed text-[15px]">
          {answer}
        </div>
      </div>
    </div>
  );
}

// ─── Pricing Card ───────────────────────────────────────────────────────────
function PricingCard({ plan, isAnnual, isINR, onSelectPlan, loading }) {
  const navigate = useNavigate();

  const price = isINR
    ? isAnnual
      ? plan.annualINR
      : plan.monthlyINR
    : isAnnual
      ? plan.annualUSD
      : plan.monthlyUSD;

  const monthlyEquivalent = isAnnual && price > 0
    ? Math.round(price / 12)
    : null;

  const currencySymbol = isINR ? '\u20B9' : '$';

  const formattedPrice = price.toLocaleString(isINR ? 'en-IN' : 'en-US');

  const handleClick = () => {
    if (plan.ctaLink) {
      navigate(plan.ctaLink);
    } else if (onSelectPlan) {
      onSelectPlan(plan.id);
    }
  };

  return (
    <div className={`relative h-full ${plan.popular ? 'z-10' : ''}`}>
      {/* Gradient border glow for popular plan */}
      {plan.popular && (
        <div className="absolute -inset-[2px] bg-gradient-to-br from-primary-500 via-accent-500 to-purple-500 rounded-2xl opacity-100 blur-[1px]" />
      )}

      <div
        className={`relative h-full flex flex-col rounded-2xl p-8 transition-all duration-300 ${
          plan.popular
            ? 'bg-white dark:bg-surface-900 shadow-2xl shadow-primary-500/10 dark:shadow-primary-500/5 md:scale-105'
            : 'card hover:shadow-lg hover:-translate-y-1'
        }`}
      >
        {/* Most Popular badge */}
        {plan.popular && (
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 bg-gradient-to-r from-primary-600 to-accent-600 text-white text-xs font-bold rounded-full uppercase tracking-wider shadow-lg">
              <Star className="w-3 h-3 fill-white" />
              Most Popular
            </span>
          </div>
        )}

        {/* Plan icon and name */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              plan.popular
                ? 'bg-gradient-to-br from-primary-500 to-accent-500 shadow-glow'
                : 'bg-surface-100 dark:bg-surface-800'
            }`}
          >
            <plan.icon
              className={`w-5 h-5 ${
                plan.popular ? 'text-white' : 'text-surface-600 dark:text-surface-400'
              }`}
            />
          </div>
          <div>
            <h3 className="text-lg font-bold text-surface-900 dark:text-surface-100">
              {plan.name}
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              {plan.description}
            </p>
          </div>
        </div>

        {/* Price */}
        <div className="mb-6">
          <div className="flex items-baseline gap-1">
            <span className="text-sm font-medium text-surface-500 dark:text-surface-400">
              {currencySymbol}
            </span>
            <span className="text-4xl font-extrabold text-surface-900 dark:text-surface-50">
              {formattedPrice}
            </span>
            {price > 0 && (
              <span className="text-sm text-surface-500 dark:text-surface-400">
                /{isAnnual ? 'year' : 'month'}
              </span>
            )}
            {price === 0 && (
              <span className="text-sm text-surface-500 dark:text-surface-400">
                /forever
              </span>
            )}
          </div>
          {monthlyEquivalent !== null && (
            <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
              {currencySymbol}
              {monthlyEquivalent.toLocaleString(isINR ? 'en-IN' : 'en-US')}/month
              billed annually
            </p>
          )}
        </div>

        {/* CTA Button */}
        <button
          onClick={handleClick}
          disabled={loading}
          className={`group w-full py-3 px-4 text-sm font-semibold rounded-xl transition-all duration-200 mb-8 flex items-center justify-center gap-2 ${
            plan.popular
              ? 'bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 text-white shadow-md hover:shadow-lg hover:shadow-primary-500/25 disabled:opacity-60'
              : plan.id === 'premium'
                ? 'bg-surface-900 dark:bg-surface-100 hover:bg-surface-800 dark:hover:bg-surface-200 text-white dark:text-surface-900 shadow-md hover:shadow-lg disabled:opacity-60'
                : 'bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-200 disabled:opacity-60'
          }`}
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              {plan.cta}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>

        {/* Features list */}
        <div className="space-y-3 flex-1">
          {plan.features.map((feature) => (
            <div key={feature.text} className="flex items-start gap-3">
              {feature.included ? (
                <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 text-green-600 dark:text-green-400" />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center shrink-0 mt-0.5">
                  <X className="w-3 h-3 text-surface-400 dark:text-surface-500" />
                </div>
              )}
              <span
                className={`text-sm ${
                  feature.included
                    ? 'text-surface-700 dark:text-surface-300'
                    : 'text-surface-400 dark:text-surface-500'
                }`}
              >
                {feature.text}
                {feature.comingSoon && (
                  <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 text-2xs font-medium bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300 rounded">
                    Soon
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Feature Comparison Table ───────────────────────────────────────────────
const COMPARISON_FEATURES = [
  { name: 'Daily problems', free: '5/day', pro: 'Unlimited', premium: 'Unlimited', icon: Zap },
  { name: 'AI tutor access', free: 'Basic hints', pro: 'Full access', premium: 'Priority access', icon: Bot },
  { name: 'Company prep profiles', free: '2', pro: 'All 6', premium: 'All 6', icon: Users },
  { name: 'Mock interviews', free: '-', pro: '5/month', premium: 'Unlimited', icon: Mic },
  { name: 'Study plans', free: '-', pro: 'Yes', premium: 'Yes', icon: Calendar },
  { name: 'Resume review', free: '-', pro: '-', premium: 'AI-powered', icon: FileText },
  { name: 'Support', free: 'Community', pro: 'Email', premium: 'Priority', icon: Headphones },
  { name: 'Response time', free: 'Standard', pro: 'Fast', premium: 'Fastest', icon: Clock },
];

// ─── Billing Toggle ─────────────────────────────────────────────────────────
function BillingToggle({ isAnnual, onToggle }) {
  return (
    <div className="flex items-center justify-center gap-4">
      <span
        className={`text-sm font-medium transition-colors duration-200 ${
          !isAnnual
            ? 'text-surface-900 dark:text-surface-100'
            : 'text-surface-500 dark:text-surface-400'
        }`}
      >
        Monthly
      </span>

      <button
        onClick={onToggle}
        className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-900 ${
          isAnnual
            ? 'bg-primary-600'
            : 'bg-surface-300 dark:bg-surface-600'
        }`}
        role="switch"
        aria-checked={isAnnual}
        aria-label="Toggle annual billing"
      >
        <span
          className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-300 ${
            isAnnual ? 'translate-x-7' : 'translate-x-0'
          }`}
        />
      </button>

      <span
        className={`text-sm font-medium transition-colors duration-200 ${
          isAnnual
            ? 'text-surface-900 dark:text-surface-100'
            : 'text-surface-500 dark:text-surface-400'
        }`}
      >
        Annual
      </span>

      {isAnnual && (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 animate-fade-in">
          Save 20%
        </span>
      )}
    </div>
  );
}

// ─── Currency Toggle ────────────────────────────────────────────────────────
function CurrencyToggle({ isINR, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 dark:text-surface-400 transition-all duration-200"
      aria-label="Toggle currency"
    >
      <Globe className="w-3.5 h-3.5" />
      {isINR ? (
        <span className="flex items-center gap-1">
          <IndianRupee className="w-3 h-3" />
          INR
        </span>
      ) : (
        <span className="flex items-center gap-1">
          <DollarSign className="w-3 h-3" />
          USD
        </span>
      )}
    </button>
  );
}

// ─── Main Pricing Page ──────────────────────────────────────────────────────
export default function Pricing() {
  const [isAnnual, setIsAnnual] = useState(false);
  const [isINR, setIsINR] = useState(detectIsIndian);
  const { loading, error, initiateRazorpay, initiateStripe, clearError } = usePayment();

  const handleSelectPlan = (planId) => {
    clearError();
    if (isINR) {
      initiateRazorpay(planId);
    } else {
      initiateStripe(planId);
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      {/* ── Navigation bar ────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-surface-950/80 backdrop-blur-xl border-b border-surface-200 dark:border-surface-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center shadow-glow">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  CrackIt
                </span>{' '}
                <span className="text-surface-900 dark:text-surface-100">AI</span>
              </span>
            </Link>

            <div className="flex items-center gap-3">
              <CurrencyToggle isINR={isINR} onToggle={() => setIsINR(!isINR)} />
              <Link
                to="/login"
                className="hidden sm:inline-flex px-4 py-2 text-sm font-medium text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg transition-all duration-200"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg hover:shadow-primary-500/25"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Hero header ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-16 sm:pt-20 pb-8 sm:pb-12">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-surface-50 to-accent-50 dark:from-surface-950 dark:via-surface-950 dark:to-surface-950" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-primary-100/30 dark:from-primary-900/10 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-accent-100/30 dark:from-accent-900/10 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <AnimatedSection>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium mb-6 border border-primary-200/50 dark:border-primary-800/50">
              <Shield className="w-4 h-4" />
              Simple, transparent pricing
            </div>
          </AnimatedSection>

          <AnimatedSection delay={100}>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-surface-900 dark:text-surface-50 tracking-tight leading-[1.1]">
              Choose Your{' '}
              <span className="bg-gradient-to-r from-primary-600 via-accent-600 to-purple-600 bg-clip-text text-transparent">
                Plan
              </span>
            </h1>
          </AnimatedSection>

          <AnimatedSection delay={200}>
            <p className="mt-5 text-lg sm:text-xl text-surface-600 dark:text-surface-400 max-w-2xl mx-auto leading-relaxed">
              Start free. Upgrade when you are ready. Cancel anytime. All plans include core
              features to help you crack your next coding interview.
            </p>
          </AnimatedSection>

          {/* Billing toggle */}
          <AnimatedSection delay={300}>
            <div className="mt-10">
              <BillingToggle
                isAnnual={isAnnual}
                onToggle={() => setIsAnnual(!isAnnual)}
              />
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Error banner ──────────────────────────────────────────────── */}
      {error && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
          <div className="flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300">
            <X className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              onClick={clearError}
              className="text-red-500 hover:text-red-700 dark:hover:text-red-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Pricing cards ─────────────────────────────────────────────── */}
      <section className="relative pb-20 sm:pb-28">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
            {PLANS.map((plan, index) => (
              <AnimatedSection key={plan.id} delay={index * 120}>
                <PricingCard
                  plan={plan}
                  isAnnual={isAnnual}
                  isINR={isINR}
                  onSelectPlan={handleSelectPlan}
                  loading={loading}
                />
              </AnimatedSection>
            ))}
          </div>

          {/* Trust indicators */}
          <AnimatedSection delay={400}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-surface-500 dark:text-surface-400">
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-500" />
                7-day money-back guarantee
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary-500" />
                No credit card for free tier
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent-500" />
                Cancel anytime
              </span>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Feature Comparison Table ──────────────────────────────────── */}
      <section className="py-20 sm:py-28 bg-white dark:bg-surface-900 border-t border-surface-200 dark:border-surface-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-primary-600 dark:text-primary-400 mb-3 uppercase tracking-wider">
                Compare Plans
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 dark:text-surface-50 tracking-tight">
                Feature{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  comparison
                </span>
              </h2>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={100}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-surface-200 dark:border-surface-700">
                    <th className="text-left py-4 pr-4 text-sm font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Feature
                    </th>
                    <th className="text-center py-4 px-4 text-sm font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Free
                    </th>
                    <th className="text-center py-4 px-4 text-sm font-semibold text-primary-600 dark:text-primary-400 uppercase tracking-wider">
                      Pro
                    </th>
                    <th className="text-center py-4 pl-4 text-sm font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Premium
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_FEATURES.map((feature, index) => (
                    <tr
                      key={feature.name}
                      className={`border-b border-surface-100 dark:border-surface-800 ${
                        index % 2 === 0
                          ? 'bg-surface-50/50 dark:bg-surface-800/20'
                          : ''
                      }`}
                    >
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3">
                          <feature.icon className="w-4 h-4 text-surface-400 dark:text-surface-500 shrink-0" />
                          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                            {feature.name}
                          </span>
                        </div>
                      </td>
                      <td className="text-center py-4 px-4">
                        <span className="text-sm text-surface-600 dark:text-surface-400">
                          {feature.free === '-' ? (
                            <X className="w-4 h-4 text-surface-300 dark:text-surface-600 mx-auto" />
                          ) : (
                            feature.free
                          )}
                        </span>
                      </td>
                      <td className="text-center py-4 px-4 bg-primary-50/50 dark:bg-primary-950/20">
                        <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                          {feature.pro === '-' ? (
                            <X className="w-4 h-4 text-surface-300 dark:text-surface-600 mx-auto" />
                          ) : (
                            feature.pro
                          )}
                        </span>
                      </td>
                      <td className="text-center py-4 pl-4">
                        <span className="text-sm text-surface-600 dark:text-surface-400">
                          {feature.premium === '-' ? (
                            <X className="w-4 h-4 text-surface-300 dark:text-surface-600 mx-auto" />
                          ) : (
                            feature.premium
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── FAQ Section ───────────────────────────────────────────────── */}
      <section className="py-20 sm:py-28 bg-surface-50 dark:bg-surface-950">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-primary-600 dark:text-primary-400 mb-3 uppercase tracking-wider">
                FAQ
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 dark:text-surface-50 tracking-tight">
                Frequently asked{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  questions
                </span>
              </h2>
              <p className="mt-4 text-lg text-surface-500 dark:text-surface-400 leading-relaxed">
                Can't find the answer? Reach out to our support team.
              </p>
            </div>
          </AnimatedSection>

          <div className="space-y-3">
            {FAQS.map((faq, index) => (
              <AnimatedSection key={faq.question} delay={index * 60}>
                <FAQItem question={faq.question} answer={faq.answer} />
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ───────────────────────────────────────────────── */}
      <section className="py-20 sm:py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <AnimatedSection>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Ready to crack your next interview?
            </h2>
            <p className="mt-5 text-lg text-primary-100 max-w-2xl mx-auto leading-relaxed">
              Join thousands of engineers preparing smarter with AI. Start your journey today.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/signup"
                className="group px-8 py-4 text-base font-semibold text-primary-700 bg-white hover:bg-surface-50 rounded-xl transition-all duration-200 shadow-xl hover:shadow-2xl w-full sm:w-auto text-center flex items-center justify-center gap-2"
              >
                Start Preparing Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
            <p className="mt-5 text-sm text-primary-200 flex items-center justify-center gap-4">
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                No credit card required
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                Free tier forever
              </span>
            </p>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="bg-surface-900 dark:bg-surface-950 text-surface-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-bold text-white">CrackIt AI</span>
            </div>
            <p className="text-xs text-surface-500">
              &copy; {new Date().getFullYear()} CrackIt AI. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link
                to="/"
                className="text-xs text-surface-400 hover:text-white transition-colors"
              >
                Home
              </Link>
              <Link
                to="/login"
                className="text-xs text-surface-400 hover:text-white transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="text-xs text-surface-400 hover:text-white transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
