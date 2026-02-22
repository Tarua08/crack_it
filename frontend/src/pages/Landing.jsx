import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Code2,
  Bot,
  Building2,
  CheckCircle2,
  Brain,
  Calendar,
  FileCode2,
  Mic,
  TrendingUp,
  ChevronDown,
  Target,
  Rocket,
  Trophy,
  Check,
  X,
  Zap,
  Menu,
  XIcon,
} from 'lucide-react';
import { APP_NAME } from '@/config/constants';

// ─── Intersection Observer Hook for Scroll Animations ────────────────────────
function useInView(options = {}) {
  const ref = useRef(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsInView(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.1, ...options });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, isInView];
}

// ─── Animated Section Wrapper ────────────────────────────────────────────────
function AnimatedSection({ children, className = '', delay = 0 }) {
  const [ref, isInView] = useInView();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        isInView
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-8'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// ─── Data ────────────────────────────────────────────────────────────────────

const features = [
  {
    icon: Brain,
    title: 'Adaptive AI Tutor',
    description: 'Get Socratic-method hints that guide you to the solution without giving it away.',
  },
  {
    icon: Building2,
    title: 'Company-Specific Prep',
    description: "Learn each company's interview DNA and focus areas with curated problem sets.",
  },
  {
    icon: Calendar,
    title: 'Smart Study Plans',
    description: 'AI generates a personalized day-by-day prep plan based on your timeline and goals.',
  },
  {
    icon: FileCode2,
    title: 'Code Quality Scoring',
    description: 'Get detailed code reviews scored on correctness, efficiency, readability, and style.',
  },
  {
    icon: Mic,
    title: 'Mock Interviews',
    description: 'Practice with AI interviewers in realistic 45-minute timed sessions.',
  },
  {
    icon: TrendingUp,
    title: 'Progress Analytics',
    description: 'Track mastery across 16 topics with detailed dashboards and trend insights.',
  },
];

const steps = [
  {
    icon: Target,
    number: '01',
    title: 'Set your target',
    description: 'Choose your dream company and interview timeline. We tailor everything to your goals.',
  },
  {
    icon: Rocket,
    number: '02',
    title: 'Follow your AI plan',
    description: 'Solve curated problems with adaptive hints. Your plan evolves as you improve.',
  },
  {
    icon: Trophy,
    number: '03',
    title: 'Ace the interview',
    description: 'Mock interviews build confidence. Walk in prepared and walk out with an offer.',
  },
];

const pricingTiers = [
  {
    name: 'Free',
    price: '0',
    period: 'forever',
    description: 'Get started with the basics',
    features: [
      '20 practice problems',
      '20 AI messages per day',
      'Basic progress analytics',
      'Community support',
    ],
    excluded: [
      'Company-specific prep',
      'Smart study plans',
      'Mock interviews',
      'Priority support',
    ],
    cta: 'Start Free',
    popular: false,
  },
  {
    name: 'Pro',
    price: '799',
    period: '/month',
    description: 'Everything you need to crack it',
    features: [
      'All 500+ problems',
      '100 AI messages per day',
      'Smart study plans',
      'Company-specific prep',
      'Mock interviews',
      'Advanced analytics',
      'Code quality scoring',
    ],
    excluded: [
      'Unlimited AI messages',
      'Priority support',
    ],
    cta: 'Go Pro',
    popular: true,
  },
  {
    name: 'Premium',
    price: '1,499',
    period: '/month',
    description: 'For the most serious candidates',
    features: [
      'Everything in Pro',
      'Unlimited AI messages',
      'Priority support',
      'Early access to features',
      'Resume review',
      'Interview scheduling help',
    ],
    excluded: [],
    cta: 'Go Premium',
    popular: false,
  },
];

const faqs = [
  {
    question: 'Is CrackIt AI better than LeetCode?',
    answer:
      "CrackIt AI complements platforms like LeetCode by adding what they lack: an adaptive AI tutor that uses the Socratic method to guide you, company-specific preparation profiles, personalized study plans, and realistic mock interviews. Instead of just grinding problems, you learn the underlying patterns and strategies that interviewers look for.",
  },
  {
    question: 'How does the AI tutor work?',
    answer:
      "Our AI tutor uses the Socratic method \u2014 instead of giving you the answer, it asks guiding questions that lead you to discover the solution yourself. It analyzes your code in real time, identifies where you're stuck, and provides progressively more specific hints. This approach builds deeper understanding and better retention.",
  },
  {
    question: 'Can I cancel anytime?',
    answer:
      "Absolutely. There are no long-term contracts or cancellation fees. You can upgrade, downgrade, or cancel your subscription at any time from your account settings. If you cancel, you'll retain access until the end of your current billing period.",
  },
  {
    question: 'What programming languages are supported?',
    answer:
      "We support Python, JavaScript, TypeScript, Java, C++, Go, and Rust. Our AI tutor and code quality scoring work with all supported languages, and our code editor provides full syntax highlighting and autocomplete for each.",
  },
  {
    question: 'How is the study plan generated?',
    answer:
      "Our AI analyzes your target company, interview timeline, current skill level (based on an initial assessment or your problem-solving history), and weak areas. It then creates a day-by-day plan that prioritizes high-impact topics, spaces repetition for retention, and adapts as you progress. The plan updates dynamically based on your performance.",
  },
];

const companies = ['Google', 'Amazon', 'Meta', 'Microsoft', 'Apple', 'Netflix'];

// ─── FAQ Accordion Item ──────────────────────────────────────────────────────
function FAQItem({ question, answer }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-surface-200 rounded-xl overflow-hidden transition-all duration-200 hover:border-surface-300">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-6 py-5 text-left bg-white hover:bg-surface-50 transition-colors duration-200"
      >
        <span className="text-base font-semibold text-surface-900 pr-4">{question}</span>
        <ChevronDown
          className={`w-5 h-5 text-surface-400 shrink-0 transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 pb-5 text-surface-600 leading-relaxed text-[15px]">
          {answer}
        </div>
      </div>
    </div>
  );
}

// ─── Code Editor Mockup ──────────────────────────────────────────────────────
function CodeEditorMockup() {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      {/* Glow effect behind the editor */}
      <div className="absolute -inset-4 bg-gradient-to-r from-primary-500/20 via-accent-500/20 to-purple-500/20 rounded-3xl blur-2xl" />

      <div className="relative bg-surface-900 rounded-2xl shadow-2xl border border-surface-700/50 overflow-hidden">
        {/* Title bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-surface-800/80 border-b border-surface-700/50">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <div className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          <span className="text-xs text-surface-400 font-mono">two_sum.py</span>
          <div className="w-16" />
        </div>

        {/* Code content */}
        <div className="p-5 font-mono text-sm leading-relaxed">
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">1</span>
            <div>
              <span className="text-purple-400">def</span>{' '}
              <span className="text-accent-400">two_sum</span>
              <span className="text-surface-300">(nums, target):</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">2</span>
            <div className="pl-6">
              <span className="text-surface-400">seen = {'{}'}</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">3</span>
            <div className="pl-6">
              <span className="text-purple-400">for</span>{' '}
              <span className="text-surface-300">i, num</span>{' '}
              <span className="text-purple-400">in</span>{' '}
              <span className="text-accent-400">enumerate</span>
              <span className="text-surface-300">(nums):</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">4</span>
            <div className="pl-12">
              <span className="text-surface-400">comp = target - num</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">5</span>
            <div className="pl-12">
              <span className="text-purple-400">if</span>{' '}
              <span className="text-surface-300">comp</span>{' '}
              <span className="text-purple-400">in</span>{' '}
              <span className="text-surface-300">seen:</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">6</span>
            <div className="pl-18">
              <span className="text-purple-400">return</span>{' '}
              <span className="text-surface-300">[seen[comp], i]</span>
            </div>
          </div>
          <div className="flex">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs">7</span>
            <div className="pl-12">
              <span className="text-surface-300">seen[num] = i</span>
            </div>
          </div>
          <div className="flex mt-1 items-start">
            <span className="text-surface-600 w-8 text-right mr-4 select-none text-xs mt-0.5">8</span>
            <div className="w-2 h-5 bg-primary-400 animate-pulse rounded-sm" />
          </div>
        </div>

        {/* AI hint bar */}
        <div className="mx-4 mb-4 p-3 bg-primary-500/10 border border-primary-500/20 rounded-lg flex items-start gap-3">
          <Bot className="w-4 h-4 text-primary-400 mt-0.5 shrink-0" />
          <p className="text-xs text-primary-300 leading-relaxed">
            <span className="font-semibold text-primary-200">AI Hint:</span>{' '}
            Great use of a hash map! Consider the edge case where the same element is used twice.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Landing Component ──────────────────────────────────────────────────

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/80 backdrop-blur-xl shadow-sm border-b border-surface-100'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-18">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center shadow-glow">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  CrackIt
                </span>{' '}
                <span className="text-surface-900">AI</span>
              </span>
            </div>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection('features')}
                className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection('pricing')}
                className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors"
              >
                Pricing
              </button>
              <button
                onClick={() => scrollToSection('faq')}
                className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors"
              >
                FAQ
              </button>
            </div>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-surface-600 hover:text-surface-900 hover:bg-surface-100 rounded-lg transition-all duration-200"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg hover:shadow-primary-500/25"
              >
                Start Free
              </Link>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 text-surface-600 hover:text-surface-900"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <XIcon className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-surface-100 shadow-lg animate-slide-down">
            <div className="px-4 py-4 space-y-1">
              <button
                onClick={() => scrollToSection('features')}
                className="block w-full text-left px-4 py-3 text-sm font-medium text-surface-700 hover:bg-surface-50 rounded-lg"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection('pricing')}
                className="block w-full text-left px-4 py-3 text-sm font-medium text-surface-700 hover:bg-surface-50 rounded-lg"
              >
                Pricing
              </button>
              <button
                onClick={() => scrollToSection('faq')}
                className="block w-full text-left px-4 py-3 text-sm font-medium text-surface-700 hover:bg-surface-50 rounded-lg"
              >
                FAQ
              </button>
              <div className="pt-3 border-t border-surface-100 flex flex-col gap-2">
                <Link to="/login" className="btn-ghost text-sm justify-center">
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-accent-600 rounded-lg text-center"
                >
                  Start Free
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero Section ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Background gradients */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-white to-accent-50" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-primary-100/40 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-accent-100/40 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 lg:pt-28 pb-20 sm:pb-28 lg:pb-36">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Copy */}
            <div className="text-center lg:text-left">
              <AnimatedSection>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100 text-primary-700 text-sm font-medium mb-6 border border-primary-200/50">
                  <Sparkles className="w-4 h-4" />
                  AI-Powered Interview Prep
                </div>
              </AnimatedSection>

              <AnimatedSection delay={100}>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-surface-900 tracking-tight leading-[1.1]">
                  Crack Your Next{' '}
                  <span className="bg-gradient-to-r from-primary-600 via-accent-600 to-purple-600 bg-clip-text text-transparent">
                    Coding Interview
                  </span>{' '}
                  with AI
                </h1>
              </AnimatedSection>

              <AnimatedSection delay={200}>
                <p className="mt-6 text-lg sm:text-xl text-surface-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  AI-powered adaptive learning that personalizes your prep for Google, Amazon, Meta, and more.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={300}>
                <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
                  <Link
                    to="/signup"
                    className="group px-8 py-3.5 text-base font-semibold text-white bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl hover:shadow-primary-500/25 w-full sm:w-auto text-center flex items-center justify-center gap-2"
                  >
                    Start Preparing Free
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                  <button
                    onClick={() => scrollToSection('how-it-works')}
                    className="px-8 py-3.5 text-base font-semibold text-surface-700 bg-white hover:bg-surface-50 border border-surface-200 hover:border-surface-300 rounded-xl transition-all duration-200 w-full sm:w-auto text-center"
                  >
                    See How It Works
                  </button>
                </div>
              </AnimatedSection>

              <AnimatedSection delay={400}>
                <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-sm text-surface-500">
                  <span className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center">
                      <Code2 className="w-3.5 h-3.5 text-primary-600" />
                    </div>
                    500+ Problems
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-accent-100 flex items-center justify-center">
                      <Building2 className="w-3.5 h-3.5 text-accent-600" />
                    </div>
                    6 Company Profiles
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center">
                      <Bot className="w-3.5 h-3.5 text-purple-600" />
                    </div>
                    AI-Powered Hints
                  </span>
                </div>
              </AnimatedSection>
            </div>

            {/* Right: Code Editor Mockup */}
            <AnimatedSection delay={300} className="hidden lg:block">
              <CodeEditorMockup />
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ── Company Logos Section ───────────────────────────────────────── */}
      <section className="py-16 bg-white border-y border-surface-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <p className="text-center text-sm font-semibold text-surface-400 uppercase tracking-wider mb-10">
              Prepare for top tech companies
            </p>
          </AnimatedSection>
          <AnimatedSection delay={100}>
            <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
              {companies.map((company) => (
                <span
                  key={company}
                  className="text-xl sm:text-2xl font-bold text-surface-300 hover:text-surface-400 transition-colors duration-200 select-none"
                >
                  {company}
                </span>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Features Grid ──────────────────────────────────────────────── */}
      <section id="features" className="py-20 sm:py-28 bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="inline-block text-sm font-semibold text-primary-600 mb-3 uppercase tracking-wider">
                Features
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 tracking-tight">
                Everything you need to{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  succeed
                </span>
              </h2>
              <p className="mt-4 text-lg text-surface-500 leading-relaxed">
                A complete platform designed to maximize your interview success with intelligent, adaptive tools.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <AnimatedSection key={feature.title} delay={index * 80}>
                <div className="group bg-white rounded-2xl border border-surface-200 p-7 hover:shadow-xl hover:shadow-surface-200/50 hover:-translate-y-1 transition-all duration-300 h-full">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center mb-5 group-hover:from-primary-200 group-hover:to-accent-200 transition-colors duration-300">
                    <feature.icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="text-lg font-bold text-surface-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-[15px] text-surface-500 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ───────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="inline-block text-sm font-semibold text-primary-600 mb-3 uppercase tracking-wider">
                How it works
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 tracking-tight">
                Three steps to your{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  dream offer
                </span>
              </h2>
              <p className="mt-4 text-lg text-surface-500 leading-relaxed">
                A proven framework that has helped thousands of engineers prepare efficiently.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-4 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-16 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] h-0.5 bg-gradient-to-r from-primary-300 via-accent-300 to-purple-300" />

            {steps.map((step, index) => (
              <AnimatedSection key={step.number} delay={index * 150}>
                <div className="relative flex flex-col items-center text-center px-4">
                  {/* Step circle */}
                  <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/25 mb-6">
                    <step.icon className="w-7 h-7 text-white" />
                  </div>
                  {/* Step number */}
                  <span className="text-xs font-bold text-primary-500 uppercase tracking-widest mb-2">
                    Step {step.number}
                  </span>
                  <h3 className="text-xl font-bold text-surface-900 mb-3">
                    {step.title}
                  </h3>
                  <p className="text-surface-500 leading-relaxed max-w-xs">
                    {step.description}
                  </p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Section ────────────────────────────────────────────── */}
      <section id="pricing" className="py-20 sm:py-28 bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="inline-block text-sm font-semibold text-primary-600 mb-3 uppercase tracking-wider">
                Pricing
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 tracking-tight">
                Simple, transparent{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  pricing
                </span>
              </h2>
              <p className="mt-4 text-lg text-surface-500 leading-relaxed">
                Start free. Upgrade when you are ready. Cancel anytime.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto items-start">
            {pricingTiers.map((tier, index) => (
              <AnimatedSection key={tier.name} delay={index * 100}>
                <div
                  className={`relative bg-white rounded-2xl border-2 p-8 h-full flex flex-col ${
                    tier.popular
                      ? 'border-primary-500 shadow-xl shadow-primary-500/10 scale-[1.02] md:scale-105'
                      : 'border-surface-200 hover:border-surface-300'
                  } transition-all duration-300`}
                >
                  {tier.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="px-4 py-1 bg-gradient-to-r from-primary-600 to-accent-600 text-white text-xs font-bold rounded-full uppercase tracking-wider shadow-lg">
                        Most Popular
                      </span>
                    </div>
                  )}

                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-surface-900">{tier.name}</h3>
                    <p className="text-sm text-surface-500 mt-1">{tier.description}</p>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-surface-500">{'\u20B9'}</span>
                      <span className="text-4xl font-extrabold text-surface-900">{tier.price}</span>
                      <span className="text-sm text-surface-500">{tier.period}</span>
                    </div>
                  </div>

                  <Link
                    to="/signup"
                    className={`block w-full py-3 text-center text-sm font-semibold rounded-xl transition-all duration-200 mb-8 ${
                      tier.popular
                        ? 'bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-700 hover:to-accent-700 text-white shadow-md hover:shadow-lg hover:shadow-primary-500/25'
                        : 'bg-surface-100 hover:bg-surface-200 text-surface-700'
                    }`}
                  >
                    {tier.cta}
                    {tier.popular && ' \u2192'}
                  </Link>

                  <div className="space-y-3 flex-1">
                    {tier.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-3">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                        <span className="text-sm text-surface-700">{feature}</span>
                      </div>
                    ))}
                    {tier.excluded.map((feature) => (
                      <div key={feature} className="flex items-start gap-3">
                        <X className="w-4 h-4 text-surface-300 mt-0.5 shrink-0" />
                        <span className="text-sm text-surface-400">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ Section ────────────────────────────────────────────────── */}
      <section id="faq" className="py-20 sm:py-28 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-primary-600 mb-3 uppercase tracking-wider">
                FAQ
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-surface-900 tracking-tight">
                Frequently asked{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                  questions
                </span>
              </h2>
            </div>
          </AnimatedSection>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <AnimatedSection key={faq.question} delay={index * 60}>
                <FAQItem question={faq.question} answer={faq.answer} />
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────────────── */}
      <section className="py-20 sm:py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <AnimatedSection>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Ready to crack your next interview?
            </h2>
            <p className="mt-5 text-lg text-primary-100 max-w-2xl mx-auto leading-relaxed">
              Join thousands of engineers who are preparing smarter, not harder. Start your journey today.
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
                <CheckCircle2 className="w-4 h-4" />
                No credit card required
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Free tier available
              </span>
            </p>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="bg-surface-900 text-surface-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white">
                  CrackIt AI
                </span>
              </div>
              <p className="text-sm text-surface-400 leading-relaxed mb-6">
                AI-powered interview preparation platform that adapts to your learning style and goals.
              </p>
              <p className="text-xs text-surface-500">
                Made with AI for future engineers
              </p>
            </div>

            {/* Product */}
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                Product
              </h4>
              <ul className="space-y-3">
                <li>
                  <button onClick={() => scrollToSection('features')} className="text-sm text-surface-400 hover:text-white transition-colors">
                    Features
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('pricing')} className="text-sm text-surface-400 hover:text-white transition-colors">
                    Pricing
                  </button>
                </li>
                <li>
                  <Link to="/problems" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Problems
                  </Link>
                </li>
                <li>
                  <Link to="/company-prep" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Company Prep
                  </Link>
                </li>
                <li>
                  <Link to="/mock-interview" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Mock Interviews
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                Company
              </h4>
              <ul className="space-y-3">
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                Legal
              </h4>
              <ul className="space-y-3">
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-surface-400 hover:text-white transition-colors">
                    Refund Policy
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-12 pt-8 border-t border-surface-700/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-surface-500">
              &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </p>
            <div className="flex items-center gap-1 text-xs text-surface-500">
              <Zap className="w-3 h-3" />
              <span>Powered by AI</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
