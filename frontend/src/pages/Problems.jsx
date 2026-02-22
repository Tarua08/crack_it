import { useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  CheckCircle2,
  Circle,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Building2,
  RotateCcw,
} from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  TOPICS,
} from '@/config/constants';
import useProblems from '@/hooks/useProblems';

// ── Status icon map ──────────────────────────────────────────────
const statusIcon = {
  solved: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  attempted: <Clock className="w-4 h-4 text-amber-500" />,
  unsolved: <Circle className="w-4 h-4 text-surface-300 dark:text-surface-600" />,
};

// ── Fallback sample data (used while backend is not yet implemented) ──
const SAMPLE_PROBLEMS = [
  { id: 1, slug: 'two-sum', title: 'Two Sum', difficulty: 'easy', topic: 'Arrays', acceptance_rate: 49.2, status: 'solved', companies: ['Google', 'Amazon', 'Meta'], tags: ['Array', 'Hash Table'] },
  { id: 2, slug: 'add-two-numbers', title: 'Add Two Numbers', difficulty: 'medium', topic: 'Linked Lists', acceptance_rate: 40.1, status: 'solved', companies: ['Amazon', 'Microsoft'], tags: ['Linked List', 'Math'] },
  { id: 3, slug: 'longest-substring-without-repeating-characters', title: 'Longest Substring Without Repeating Characters', difficulty: 'medium', topic: 'Sliding Window', acceptance_rate: 33.8, status: 'attempted', companies: ['Amazon', 'Bloomberg', 'Meta'], tags: ['Hash Table', 'String', 'Sliding Window'] },
  { id: 4, slug: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays', difficulty: 'hard', topic: 'Binary Search', acceptance_rate: 35.6, status: 'unsolved', companies: ['Google', 'Goldman Sachs'], tags: ['Array', 'Binary Search'] },
  { id: 5, slug: 'longest-palindromic-substring', title: 'Longest Palindromic Substring', difficulty: 'medium', topic: 'Dynamic Programming', acceptance_rate: 32.4, status: 'unsolved', companies: ['Amazon', 'Microsoft', 'Uber'], tags: ['String', 'Dynamic Programming'] },
  { id: 6, slug: 'valid-parentheses', title: 'Valid Parentheses', difficulty: 'easy', topic: 'Stacks', acceptance_rate: 40.5, status: 'solved', companies: ['Google', 'Meta', 'Bloomberg'], tags: ['String', 'Stack'] },
  { id: 7, slug: 'merge-two-sorted-lists', title: 'Merge Two Sorted Lists', difficulty: 'easy', topic: 'Linked Lists', acceptance_rate: 61.8, status: 'solved', companies: ['Amazon', 'Apple', 'Microsoft'], tags: ['Linked List', 'Recursion'] },
  { id: 8, slug: 'maximum-subarray', title: 'Maximum Subarray', difficulty: 'medium', topic: 'Dynamic Programming', acceptance_rate: 49.9, status: 'attempted', companies: ['Amazon', 'Apple', 'LinkedIn'], tags: ['Array', 'Dynamic Programming'] },
  { id: 9, slug: 'climbing-stairs', title: 'Climbing Stairs', difficulty: 'easy', topic: 'Dynamic Programming', acceptance_rate: 51.5, status: 'unsolved', companies: ['Apple', 'Adobe'], tags: ['Math', 'Dynamic Programming'] },
  { id: 10, slug: 'merge-k-sorted-lists', title: 'Merge K Sorted Lists', difficulty: 'hard', topic: 'Heaps', acceptance_rate: 48.1, status: 'unsolved', companies: ['Amazon', 'Meta', 'Uber', 'Airbnb'], tags: ['Linked List', 'Heap'] },
  { id: 11, slug: 'container-with-most-water', title: 'Container With Most Water', difficulty: 'medium', topic: 'Two Pointers', acceptance_rate: 54.3, status: 'unsolved', companies: ['Amazon', 'Goldman Sachs', 'Bloomberg'], tags: ['Array', 'Two Pointers'] },
  { id: 12, slug: 'best-time-to-buy-and-sell-stock', title: 'Best Time to Buy and Sell Stock', difficulty: 'easy', topic: 'Arrays', acceptance_rate: 54.1, status: 'solved', companies: ['Amazon', 'Meta', 'Goldman Sachs'], tags: ['Array', 'Dynamic Programming'] },
  { id: 13, slug: 'group-anagrams', title: 'Group Anagrams', difficulty: 'medium', topic: 'Hash Tables', acceptance_rate: 65.9, status: 'unsolved', companies: ['Amazon', 'Meta', 'Bloomberg'], tags: ['Hash Table', 'String', 'Sorting'] },
  { id: 14, slug: 'trapping-rain-water', title: 'Trapping Rain Water', difficulty: 'hard', topic: 'Monotonic Stack', acceptance_rate: 58.8, status: 'unsolved', companies: ['Google', 'Amazon', 'Goldman Sachs', 'Bloomberg'], tags: ['Array', 'Two Pointers', 'Stack'] },
  { id: 15, slug: 'reverse-linked-list', title: 'Reverse Linked List', difficulty: 'easy', topic: 'Linked Lists', acceptance_rate: 72.5, status: 'solved', companies: ['Amazon', 'Microsoft', 'Apple'], tags: ['Linked List', 'Recursion'] },
  { id: 16, slug: 'course-schedule', title: 'Course Schedule', difficulty: 'medium', topic: 'Graphs', acceptance_rate: 45.4, status: 'unsolved', companies: ['Amazon', 'Meta', 'Google'], tags: ['Graph', 'Topological Sort', 'BFS'] },
  { id: 17, slug: 'word-break', title: 'Word Break', difficulty: 'medium', topic: 'Dynamic Programming', acceptance_rate: 45.0, status: 'attempted', companies: ['Amazon', 'Meta', 'Google', 'Bloomberg'], tags: ['String', 'Dynamic Programming'] },
  { id: 18, slug: 'binary-tree-level-order-traversal', title: 'Binary Tree Level Order Traversal', difficulty: 'medium', topic: 'Trees', acceptance_rate: 63.2, status: 'unsolved', companies: ['Amazon', 'Meta', 'Bloomberg'], tags: ['Tree', 'BFS'] },
  { id: 19, slug: 'lru-cache', title: 'LRU Cache', difficulty: 'medium', topic: 'Design', acceptance_rate: 40.3, status: 'unsolved', companies: ['Amazon', 'Meta', 'Google', 'Microsoft', 'Bloomberg'], tags: ['Hash Table', 'Linked List', 'Design'] },
  { id: 20, slug: 'regular-expression-matching', title: 'Regular Expression Matching', difficulty: 'hard', topic: 'Dynamic Programming', acceptance_rate: 28.2, status: 'unsolved', companies: ['Google', 'Meta', 'Airbnb'], tags: ['String', 'Dynamic Programming', 'Recursion'] },
];

export default function Problems() {
  const navigate = useNavigate();
  const {
    problems: apiProblems,
    loading: apiLoading,
    error: apiError,
    page,
    totalPages,
    total,
    filters,
    setPage,
    setFilter,
    setSearch,
    resetFilters,
  } = useProblems();

  // Use API data if available, otherwise fall back to sample data
  const useSampleData = apiProblems.length === 0 && !apiLoading;

  // Local state for status filter (works with both API + sample data)
  const [statusFilter, setStatusFilter] = useState('all');

  // Client-side filtering for sample/fallback data
  const displayProblems = useMemo(() => {
    if (!useSampleData) return apiProblems;

    return SAMPLE_PROBLEMS.filter((problem) => {
      const matchesSearch = !filters.search ||
        problem.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        String(problem.id).includes(filters.search);
      const matchesDifficulty = filters.difficulty === 'all' || problem.difficulty === filters.difficulty;
      const matchesTopic = filters.topic === 'all' || problem.topic === filters.topic;
      const matchesStatus = statusFilter === 'all' || problem.status === statusFilter;
      return matchesSearch && matchesDifficulty && matchesTopic && matchesStatus;
    });
  }, [useSampleData, apiProblems, filters, statusFilter]);

  const displayTotal = useSampleData ? SAMPLE_PROBLEMS.length : total;
  const displayTotalPages = useSampleData ? 1 : totalPages;

  const hasActiveFilters = filters.difficulty !== 'all' || filters.topic !== 'all' || statusFilter !== 'all' || filters.search !== '';

  const handleRowClick = useCallback((problem) => {
    navigate(`/problems/${problem.slug || problem.id}`);
  }, [navigate]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
            Problems
          </h1>
          <p className="mt-1 text-surface-600 dark:text-surface-400">
            {displayTotal} problems available. Practice by topic and difficulty.
          </p>
        </div>
        {hasActiveFilters && (
          <button
            onClick={() => { resetFilters(); setStatusFilter('all'); }}
            className="btn-ghost text-sm gap-1.5 self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Filters card */}
      <div className="card p-4">
        <div className="flex flex-col gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problems by title or number..."
              className="input-field pl-10 pr-10"
            />
            {filters.search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter row */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Difficulty filter */}
            <div className="relative sm:min-w-[160px]">
              <select
                value={filters.difficulty}
                onChange={(e) => setFilter('difficulty', e.target.value)}
                className="input-field pr-8 appearance-none"
              >
                <option value="all">All Difficulties</option>
                {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
            </div>

            {/* Topic filter */}
            <div className="relative sm:min-w-[180px]">
              <select
                value={filters.topic}
                onChange={(e) => setFilter('topic', e.target.value)}
                className="input-field pr-8 appearance-none"
              >
                <option value="all">All Topics</option>
                {TOPICS.map((topic) => (
                  <option key={topic} value={topic}>{topic}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
            </div>

            {/* Status filter */}
            <div className="relative sm:min-w-[140px]">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field pr-8 appearance-none"
              >
                <option value="all">All Status</option>
                <option value="solved">Solved</option>
                <option value="attempted">Attempted</option>
                <option value="unsolved">Unsolved</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Error state */}
      {apiError && (
        <div className="card border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-950/20 p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{apiError}</p>
        </div>
      )}

      {/* Loading skeletons */}
      {apiLoading && (
        <div className="card overflow-hidden">
          <LoadingSkeleton />
        </div>
      )}

      {/* Desktop table view */}
      {!apiLoading && (
        <>
          {/* Table for md+ screens */}
          <div className="card overflow-hidden hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider w-12">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider w-12">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Title
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Topic
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Difficulty
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Acceptance
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                      Companies
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                  {displayProblems.map((problem) => (
                    <tr
                      key={problem.id}
                      onClick={() => handleRowClick(problem)}
                      className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3.5">
                        {statusIcon[problem.status] || statusIcon.unsolved}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-sm text-surface-500 dark:text-surface-400 font-mono">
                          {problem.id}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/problems/${problem.slug || problem.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm font-medium text-surface-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                        >
                          {problem.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400">
                          {problem.topic}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <DifficultyBadge difficulty={problem.difficulty} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm text-surface-600 dark:text-surface-400">
                          {problem.acceptance_rate != null ? `${problem.acceptance_rate}%` : '--'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <CompanyTags companies={problem.companies} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Empty state */}
            {displayProblems.length === 0 && <EmptyState />}
          </div>

          {/* Card layout for mobile / small screens */}
          <div className="space-y-3 md:hidden">
            {displayProblems.map((problem) => (
              <MobileProblemCard
                key={problem.id}
                problem={problem}
                onClick={() => handleRowClick(problem)}
              />
            ))}

            {displayProblems.length === 0 && (
              <div className="card">
                <EmptyState />
              </div>
            )}
          </div>

          {/* Pagination */}
          {displayTotalPages > 1 && (
            <Pagination
              page={page}
              totalPages={displayTotalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────

function DifficultyBadge({ difficulty }) {
  const colors = DIFFICULTY_COLORS[difficulty];
  const label = DIFFICULTY_LABELS[difficulty];
  if (!colors) return null;

  return (
    <span className={colors.badge}>
      {label}
    </span>
  );
}

function CompanyTags({ companies }) {
  if (!companies || companies.length === 0) return (
    <span className="text-xs text-surface-400 dark:text-surface-500">--</span>
  );

  const shown = companies.slice(0, 3);
  const remaining = companies.length - shown.length;

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {shown.map((company) => (
        <span
          key={company}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400"
        >
          <Building2 className="w-2.5 h-2.5" />
          {company}
        </span>
      ))}
      {remaining > 0 && (
        <span className="text-2xs text-surface-400 dark:text-surface-500">
          +{remaining}
        </span>
      )}
    </div>
  );
}

function MobileProblemCard({ problem, onClick }) {
  return (
    <div
      onClick={onClick}
      className="card-hover p-4 cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {statusIcon[problem.status] || statusIcon.unsolved}
            <span className="text-xs text-surface-400 dark:text-surface-500 font-mono">#{problem.id}</span>
          </div>
          <h3 className="text-sm font-medium text-surface-900 dark:text-white truncate">
            {problem.title}
          </h3>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <DifficultyBadge difficulty={problem.difficulty} />
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-2xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400">
              {problem.topic}
            </span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <span className="text-sm font-medium text-surface-600 dark:text-surface-400">
            {problem.acceptance_rate != null ? `${problem.acceptance_rate}%` : '--'}
          </span>
          <p className="text-2xs text-surface-400 dark:text-surface-500">acceptance</p>
        </div>
      </div>

      {/* Company tags on mobile */}
      {problem.companies && problem.companies.length > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-surface-100 dark:border-surface-800">
          <CompanyTags companies={problem.companies} />
        </div>
      )}
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages = [];
    const delta = 2;
    const start = Math.max(1, page - delta);
    const end = Math.min(totalPages, page + delta);

    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push('...');
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < totalPages) {
      if (end < totalPages - 1) pages.push('...');
      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="btn-secondary text-sm gap-1.5 disabled:opacity-40"
      >
        <ChevronLeft className="w-4 h-4" />
        Previous
      </button>

      <div className="hidden sm:flex items-center gap-1">
        {getPageNumbers().map((p, i) =>
          p === '...' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-surface-400">
              ...
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`min-w-[36px] h-9 rounded-lg text-sm font-medium transition-colors ${
                p === page
                  ? 'bg-primary-600 text-white'
                  : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800'
              }`}
            >
              {p}
            </button>
          )
        )}
      </div>

      {/* Mobile page indicator */}
      <span className="sm:hidden text-sm text-surface-500 dark:text-surface-400">
        Page {page} of {totalPages}
      </span>

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="btn-secondary text-sm gap-1.5 disabled:opacity-40"
      >
        Next
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse">
      {/* Table header skeleton */}
      <div className="hidden md:flex items-center gap-4 px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
        <div className="w-8 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="w-8 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="w-40 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="flex-1" />
        <div className="w-20 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="w-16 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="w-16 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
      </div>

      {/* Row skeletons */}
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4 border-b border-surface-100 dark:border-surface-800">
          <div className="w-4 h-4 bg-surface-200 dark:bg-surface-700 rounded-full" />
          <div className="w-8 h-4 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className={`h-4 bg-surface-200 dark:bg-surface-700 rounded ${i % 3 === 0 ? 'w-48' : i % 3 === 1 ? 'w-64' : 'w-56'}`} />
          <div className="flex-1" />
          <div className="w-20 h-5 bg-surface-200 dark:bg-surface-700 rounded-full" />
          <div className="w-14 h-5 bg-surface-200 dark:bg-surface-700 rounded-full" />
          <div className="w-12 h-4 bg-surface-200 dark:bg-surface-700 rounded" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="p-12 text-center">
      <Filter className="w-10 h-10 text-surface-300 dark:text-surface-600 mx-auto mb-3" />
      <h3 className="text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
        No problems found
      </h3>
      <p className="text-sm text-surface-500 dark:text-surface-400">
        No problems match your current filters. Try adjusting your search criteria or clearing filters.
      </p>
    </div>
  );
}
