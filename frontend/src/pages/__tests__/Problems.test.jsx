/**
 * Tests for the Problems page component.
 *
 * Mocks:
 * - useProblems hook (returns controlled problem data)
 * - AuthContext (provides a test user)
 * - react-router-dom useNavigate
 */

import { render, screen, within } from '@testing-library/react';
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
vi.mock('@/config/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

// ── Mock useProblems hook ────────────────────────────────────────────
const mockSetPage = vi.fn();
const mockSetFilter = vi.fn();
const mockSetSearch = vi.fn();
const mockResetFilters = vi.fn();

const defaultHookReturn = {
  problems: [
    {
      id: 1,
      slug: 'two-sum',
      title: 'Two Sum',
      difficulty: 'easy',
      topic: 'Arrays',
      acceptance_rate: 49.2,
      status: 'solved',
      companies: ['Google', 'Amazon'],
      tags: ['Array', 'Hash Table'],
    },
    {
      id: 2,
      slug: 'add-two-numbers',
      title: 'Add Two Numbers',
      difficulty: 'medium',
      topic: 'Linked Lists',
      acceptance_rate: 40.1,
      status: 'unsolved',
      companies: ['Amazon'],
      tags: ['Linked List'],
    },
  ],
  loading: false,
  error: null,
  page: 1,
  totalPages: 1,
  total: 2,
  filters: {
    difficulty: 'all',
    topic: 'all',
    status: 'all',
    search: '',
  },
  setPage: mockSetPage,
  setFilter: mockSetFilter,
  setSearch: mockSetSearch,
  resetFilters: mockResetFilters,
  refetch: vi.fn(),
};

vi.mock('@/hooks/useProblems', () => ({
  default: vi.fn(() => defaultHookReturn),
}));

// ── Mock AuthContext ─────────────────────────────────────────────────
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'test-uid',
      email: 'test@example.com',
      displayName: 'Test User',
    },
    loading: false,
    isAuthenticated: true,
  }),
  default: {
    Provider: ({ children }) => children,
  },
}));

// ── Import component under test ──────────────────────────────────────
import Problems from '../Problems';
import useProblems from '@/hooks/useProblems';

// ── Helper to render with router ─────────────────────────────────────
function renderProblems() {
  return render(
    <MemoryRouter>
      <Problems />
    </MemoryRouter>,
  );
}

// ── Tests ────────────────────────────────────────────────────────────

describe('Problems page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProblems.mockReturnValue(defaultHookReturn);
  });

  it('renders the Problems heading', () => {
    renderProblems();

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent('Problems');
  });

  it('renders the problem count subtitle', () => {
    renderProblems();

    expect(screen.getByText(/problems available/i)).toBeInTheDocument();
  });

  it('renders the search input', () => {
    renderProblems();

    const searchInput = screen.getByPlaceholderText(/search problems/i);
    expect(searchInput).toBeInTheDocument();
  });

  it('renders difficulty filter dropdown', () => {
    renderProblems();

    expect(screen.getByDisplayValue('All Difficulties')).toBeInTheDocument();
  });

  it('renders topic filter dropdown', () => {
    renderProblems();

    expect(screen.getByDisplayValue('All Topics')).toBeInTheDocument();
  });

  it('renders status filter dropdown', () => {
    renderProblems();

    expect(screen.getByDisplayValue('All Status')).toBeInTheDocument();
  });

  it('renders problem titles in the list', () => {
    renderProblems();

    // Titles appear in both desktop table and mobile card layout
    const twoSumElements = screen.getAllByText('Two Sum');
    expect(twoSumElements.length).toBeGreaterThanOrEqual(1);

    const addTwoElements = screen.getAllByText('Add Two Numbers');
    expect(addTwoElements.length).toBeGreaterThanOrEqual(1);
  });

  it('renders the table headers on desktop', () => {
    renderProblems();

    // The table headers are rendered (may be hidden on mobile via CSS classes)
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Difficulty')).toBeInTheDocument();
    expect(screen.getByText('Topic')).toBeInTheDocument();
    expect(screen.getByText('Acceptance')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading', () => {
    useProblems.mockReturnValue({
      ...defaultHookReturn,
      problems: [],
      loading: true,
    });

    renderProblems();

    // When loading, the table is not rendered; skeleton is shown instead
    expect(screen.queryByText('Two Sum')).not.toBeInTheDocument();
  });

  it('shows empty state when no problems match filters', () => {
    // When apiProblems is empty and not loading, the component falls back
    // to SAMPLE_PROBLEMS. To trigger the empty state, we use a search
    // filter that matches nothing in the sample data.
    useProblems.mockReturnValue({
      ...defaultHookReturn,
      problems: [],
      loading: false,
      total: 0,
      filters: {
        difficulty: 'all',
        topic: 'all',
        status: 'all',
        search: 'zzz_nonexistent_query_xyz',
      },
    });

    renderProblems();

    // Empty state appears in both desktop table and mobile card layout
    const emptyMessages = screen.getAllByText(/no problems found/i);
    expect(emptyMessages.length).toBeGreaterThanOrEqual(1);
  });

  it('shows error message when API fails', () => {
    useProblems.mockReturnValue({
      ...defaultHookReturn,
      problems: [],
      error: 'Failed to load problems. Please try again.',
    });

    renderProblems();

    expect(
      screen.getByText(/failed to load problems/i),
    ).toBeInTheDocument();
  });

  it('does not show Clear filters button when no filters active', () => {
    renderProblems();

    expect(screen.queryByText(/clear filters/i)).not.toBeInTheDocument();
  });

  it('shows Clear filters button when filters are active', () => {
    useProblems.mockReturnValue({
      ...defaultHookReturn,
      filters: {
        difficulty: 'easy',
        topic: 'all',
        status: 'all',
        search: '',
      },
    });

    renderProblems();

    expect(screen.getByText(/clear filters/i)).toBeInTheDocument();
  });

  it('does not render pagination when totalPages is 1', () => {
    renderProblems();

    expect(screen.queryByText('Previous')).not.toBeInTheDocument();
    expect(screen.queryByText('Next')).not.toBeInTheDocument();
  });

  it('renders pagination when there are multiple pages', () => {
    useProblems.mockReturnValue({
      ...defaultHookReturn,
      totalPages: 3,
      total: 60,
    });

    renderProblems();

    expect(screen.getByText('Previous')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });
});
