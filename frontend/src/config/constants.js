export const APP_NAME = 'CrackIt AI';
export const APP_TAGLINE = 'AI-Powered Technical Interview Preparation';

// Problem difficulty levels
export const DIFFICULTIES = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
};

export const DIFFICULTY_LABELS = {
  [DIFFICULTIES.EASY]: 'Easy',
  [DIFFICULTIES.MEDIUM]: 'Medium',
  [DIFFICULTIES.HARD]: 'Hard',
};

export const DIFFICULTY_COLORS = {
  [DIFFICULTIES.EASY]: {
    text: 'text-green-600 dark:text-green-400',
    bg: 'bg-difficulty-easy-bg dark:bg-difficulty-easy-bg-dark',
    badge: 'badge-easy',
    dot: 'bg-difficulty-easy',
  },
  [DIFFICULTIES.MEDIUM]: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-difficulty-medium-bg dark:bg-difficulty-medium-bg-dark',
    badge: 'badge-medium',
    dot: 'bg-difficulty-medium',
  },
  [DIFFICULTIES.HARD]: {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-difficulty-hard-bg dark:bg-difficulty-hard-bg-dark',
    badge: 'badge-hard',
    dot: 'bg-difficulty-hard',
  },
};

// DSA Topics
export const TOPICS = [
  'Arrays',
  'Strings',
  'Hash Tables',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Binary Search Trees',
  'Heaps',
  'Graphs',
  'Binary Search',
  'Sorting',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Recursion',
  'Bit Manipulation',
  'Math',
  'Two Pointers',
  'Sliding Window',
  'Prefix Sum',
  'Intervals',
  'Monotonic Stack',
  'Trie',
  'Union Find',
  'Segment Tree',
  'Topological Sort',
  'Shortest Path',
  'Minimum Spanning Tree',
  'Design',
];

// Target companies
export const COMPANIES = [
  'Google',
  'Amazon',
  'Meta',
  'Apple',
  'Microsoft',
  'Netflix',
  'Uber',
  'Airbnb',
  'LinkedIn',
  'Twitter',
  'Stripe',
  'Goldman Sachs',
  'JPMorgan',
  'Bloomberg',
  'Salesforce',
  'Adobe',
  'Oracle',
  'Cisco',
  'VMware',
  'Intuit',
  'Snap',
  'Databricks',
  'Palantir',
  'Coinbase',
  'Robinhood',
  'DoorDash',
  'Instacart',
  'ByteDance',
  'TikTok',
  'Nvidia',
];

// Study plan types
export const PLAN_TYPES = {
  QUICK: {
    id: 'quick',
    label: 'Quick Prep',
    description: '1-2 weeks',
    durationDays: 14,
    problemsPerDay: 3,
  },
  STANDARD: {
    id: 'standard',
    label: 'Standard Prep',
    description: '4-6 weeks',
    durationDays: 42,
    problemsPerDay: 2,
  },
  THOROUGH: {
    id: 'thorough',
    label: 'Thorough Prep',
    description: '8-12 weeks',
    durationDays: 84,
    problemsPerDay: 2,
  },
  CUSTOM: {
    id: 'custom',
    label: 'Custom Plan',
    description: 'Set your own pace',
    durationDays: null,
    problemsPerDay: null,
  },
};

// Programming languages supported in the code editor
export const LANGUAGES = [
  { id: 'python', label: 'Python', monacoId: 'python' },
  { id: 'javascript', label: 'JavaScript', monacoId: 'javascript' },
  { id: 'typescript', label: 'TypeScript', monacoId: 'typescript' },
  { id: 'java', label: 'Java', monacoId: 'java' },
  { id: 'cpp', label: 'C++', monacoId: 'cpp' },
  { id: 'go', label: 'Go', monacoId: 'go' },
  { id: 'rust', label: 'Rust', monacoId: 'rust' },
];

// API rate limits (requests per minute)
export const API_RATE_LIMITS = {
  FREE: {
    aiHints: 5,
    codeSubmissions: 10,
    aiTutorMessages: 20,
    mockInterviews: 1,
  },
  PRO: {
    aiHints: 30,
    codeSubmissions: 50,
    aiTutorMessages: 100,
    mockInterviews: 5,
  },
  PREMIUM: {
    aiHints: -1,     // unlimited
    codeSubmissions: -1,
    aiTutorMessages: -1,
    mockInterviews: -1,
  },
};

// Pricing tiers
export const PRICING_TIERS = {
  FREE: {
    id: 'free',
    name: 'Free',
    price: 0,
    features: [
      '50 practice problems',
      '5 AI hints per day',
      'Basic study plans',
      'Community support',
    ],
  },
  PRO: {
    id: 'pro',
    name: 'Pro',
    price: 19,
    features: [
      'All practice problems',
      '30 AI hints per day',
      'Company-specific prep',
      'Personalized study plans',
      'AI Tutor chat',
      'Progress analytics',
    ],
  },
  PREMIUM: {
    id: 'premium',
    name: 'Premium',
    price: 39,
    features: [
      'Everything in Pro',
      'Unlimited AI hints',
      'Mock interviews with AI',
      'Priority support',
      'Resume review',
      'Interview scheduling help',
    ],
  },
};

// Mock interview settings
export const INTERVIEW_DURATIONS = [
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '60 minutes' },
];
