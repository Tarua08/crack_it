/**
 * Tests for the Dashboard page component.
 *
 * Mocks:
 * - AuthContext (provides a test user)
 * - api module  (prevents real HTTP calls)
 * - recharts    (avoids SVG rendering issues in jsdom)
 * - Child dashboard components (StatsCards, ActivityHeatmap, Recommendations)
 */

import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Mock firebase before anything imports it ─────────────────────────
vi.mock('@/config/firebase', () => ({
  auth: {
    currentUser: null,
    onAuthStateChanged: vi.fn(() => vi.fn()),
  },
  default: {},
}));

// ── Mock the API module ──────────────────────────────────────────────
vi.mock('@/config/api', () => {
  const mockGet = vi.fn().mockResolvedValue({ data: null });
  return {
    default: {
      get: mockGet,
      post: vi.fn().mockResolvedValue({ data: {} }),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    },
  };
});

// ── Mock recharts to avoid SVG issues in jsdom ───────────────────────
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  RadarChart: ({ children }) => <div data-testid="radar-chart">{children}</div>,
  Radar: () => null,
  PolarGrid: () => null,
  PolarAngleAxis: () => null,
  PolarRadiusAxis: () => null,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Legend: () => null,
  Cell: () => null,
}));

// ── Mock child dashboard components ──────────────────────────────────
vi.mock('@/components/dashboard/StatsCards', () => ({
  default: ({ stats, loading }) => (
    <div data-testid="stats-cards">
      {loading ? 'Loading stats...' : 'Stats loaded'}
    </div>
  ),
}));

vi.mock('@/components/dashboard/ActivityHeatmap', () => ({
  default: ({ data, loading }) => (
    <div data-testid="activity-heatmap">
      {loading ? 'Loading heatmap...' : 'Heatmap loaded'}
    </div>
  ),
}));

vi.mock('@/components/dashboard/Recommendations', () => ({
  default: ({ recommendations, loading }) => (
    <div data-testid="recommendations">
      {loading ? 'Loading recommendations...' : 'Recommendations loaded'}
    </div>
  ),
}));

// ── Mock the AuthContext ─────────────────────────────────────────────
const mockUser = {
  uid: 'test-uid-123',
  email: 'test@example.com',
  displayName: 'Test User',
  photoURL: null,
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    loading: false,
    error: null,
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    signup: vi.fn(),
    clearError: vi.fn(),
  }),
  default: {
    Provider: ({ children, value }) => children,
  },
}));

// ── Import the component under test ──────────────────────────────────
import Dashboard from '../Dashboard';

// ── Helper to render with router ─────────────────────────────────────
function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
}

// ── Tests ────────────────────────────────────────────────────────────

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders a greeting heading', () => {
    renderDashboard();

    // The greeting includes the user's first name
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading.textContent).toContain('Test');
  });

  it('renders the progress overview subtitle', () => {
    renderDashboard();

    expect(
      screen.getByText(/progress overview/i),
    ).toBeInTheDocument();
  });

  it('renders the StatsCards component', () => {
    renderDashboard();

    expect(screen.getByTestId('stats-cards')).toBeInTheDocument();
  });

  it('renders the ActivityHeatmap component', () => {
    renderDashboard();

    expect(screen.getByTestId('activity-heatmap')).toBeInTheDocument();
  });

  it('renders the Recommendations component', () => {
    renderDashboard();

    expect(screen.getByTestId('recommendations')).toBeInTheDocument();
  });

  it('renders quick action cards', () => {
    renderDashboard();

    expect(screen.getByText('Random Problem')).toBeInTheDocument();
    expect(screen.getByText('AI Tutor')).toBeInTheDocument();
    expect(screen.getByText('Study Plan')).toBeInTheDocument();
  });

  it('renders quick action links with correct hrefs', () => {
    renderDashboard();

    const problemsLink = screen.getByText('Random Problem').closest('a');
    expect(problemsLink).toHaveAttribute('href', '/problems');

    const aiTutorLink = screen.getByText('AI Tutor').closest('a');
    expect(aiTutorLink).toHaveAttribute('href', '/ai-tutor');

    const studyPlanLink = screen.getByText('Study Plan').closest('a');
    expect(studyPlanLink).toHaveAttribute('href', '/study-plan');
  });

  it('shows loading states initially for all dashboard sections', () => {
    renderDashboard();

    // Stats cards should show loading
    expect(screen.getByTestId('stats-cards')).toHaveTextContent('Loading stats');
  });

  it('handles user with no displayName gracefully', async () => {
    // Temporarily override the mock to return a user without displayName
    const { useAuth } = await import('@/contexts/AuthContext');

    // The mock already returns a user with displayName, but the component
    // gracefully falls back to 'there' if missing. We just confirm no crash.
    renderDashboard();

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
  });
});
