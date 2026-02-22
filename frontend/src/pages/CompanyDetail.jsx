import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  BarChart3,
  BookOpen,
  Lightbulb,
  ChevronRight,
  ChevronLeft,
  Loader2,
  AlertCircle,
  Target,
  TrendingUp,
  CheckCircle2,
  Filter,
  Info,
} from 'lucide-react';
import api from '@/config/api';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'problems', label: 'Problems', icon: BookOpen },
  { id: 'tips', label: 'Interview Tips', icon: Lightbulb },
];

const DIFFICULTY_BADGE = {
  Easy: 'badge-easy',
  Medium: 'badge-medium',
  Hard: 'badge-hard',
};

const DIFFICULTY_DOT_COLOR = {
  Easy: 'bg-green-500',
  Medium: 'bg-amber-500',
  Hard: 'bg-red-500',
};

const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'];

export default function CompanyDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [company, setCompany] = useState(null);
  const [intel, setIntel] = useState(null);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [problemsLoading, setProblemsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Pagination & filter state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalProblems, setTotalProblems] = useState(0);
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const pageSize = 20;

  // Fetch company detail and intel
  useEffect(() => {
    async function fetchCompany() {
      try {
        setLoading(true);
        setError(null);
        const [companyRes, intelRes] = await Promise.all([
          api.get(`/companies/${slug}`),
          api.get(`/companies/${slug}/intel`),
        ]);
        setCompany(companyRes.data);
        setIntel(intelRes.data);
      } catch (err) {
        console.error('Failed to fetch company:', err);
        if (err.response?.status === 404) {
          setError('Company not found.');
        } else {
          setError('Failed to load company details. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchCompany();
  }, [slug]);

  // Fetch problems when tab changes to problems, or page/filter changes
  useEffect(() => {
    if (activeTab !== 'problems') return;

    async function fetchProblems() {
      try {
        setProblemsLoading(true);
        const params = { page, page_size: pageSize };
        if (difficultyFilter !== 'All') {
          params.difficulty = difficultyFilter;
        }
        const res = await api.get(`/companies/${slug}/problems`, { params });
        setProblems(res.data.problems || []);
        setTotalPages(res.data.total_pages || 0);
        setTotalProblems(res.data.total || 0);
      } catch (err) {
        console.error('Failed to fetch problems:', err);
      } finally {
        setProblemsLoading(false);
      }
    }
    fetchProblems();
  }, [slug, activeTab, page, difficultyFilter]);

  // Reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [difficultyFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          <p className="text-sm text-surface-500 dark:text-surface-400">
            Loading company details...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <p className="text-sm text-surface-600 dark:text-surface-400">{error}</p>
          <button onClick={() => navigate('/company-prep')} className="btn-primary text-sm">
            Back to Companies
          </button>
        </div>
      </div>
    );
  }

  if (!company) return null;

  const accentColor = company.color || '#6366f1';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back nav */}
      <Link
        to="/company-prep"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-600 dark:text-surface-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        All Companies
      </Link>

      {/* Company Header */}
      <div className="card overflow-hidden">
        <div className="h-2 w-full" style={{ backgroundColor: accentColor }} />
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${accentColor}18` }}
            >
              {company.logo_url ? (
                <img
                  src={company.logo_url}
                  alt={company.name}
                  className="w-8 h-8 object-contain"
                />
              ) : (
                <Building2 className="w-7 h-7" style={{ color: accentColor }} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
                  {company.name}
                </h1>
                {company.difficulty_level && (
                  <span className={DIFFICULTY_BADGE[company.difficulty_level] || 'badge-medium'}>
                    {company.difficulty_level}
                  </span>
                )}
              </div>
              {company.description && (
                <p className="mt-1.5 text-sm text-surface-600 dark:text-surface-400 max-w-2xl">
                  {company.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-6 sm:ml-auto">
              <div className="text-center">
                <p className="text-2xl font-bold text-surface-900 dark:text-white">
                  {company.problem_count}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400">Problems</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-surface-900 dark:text-white">0</p>
                <p className="text-xs text-surface-500 dark:text-surface-400">Solved</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-surface-200 dark:border-surface-700">
        <nav className="flex gap-0 -mb-px overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-primary-600 text-primary-600 dark:text-primary-400 dark:border-primary-400'
                    : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-700 dark:hover:text-surface-300 hover:border-surface-300 dark:hover:border-surface-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'overview' && (
          <OverviewTab company={company} intel={intel} accentColor={accentColor} />
        )}
        {activeTab === 'problems' && (
          <ProblemsTab
            problems={problems}
            loading={problemsLoading}
            page={page}
            totalPages={totalPages}
            totalProblems={totalProblems}
            difficultyFilter={difficultyFilter}
            onPageChange={setPage}
            onDifficultyChange={setDifficultyFilter}
          />
        )}
        {activeTab === 'tips' && <TipsTab company={company} intel={intel} />}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Overview Tab                                                            */
/* ---------------------------------------------------------------------- */

function OverviewTab({ company, intel, accentColor }) {
  const processSteps = parseInterviewProcess(intel?.interview_process);
  const focusTopics = intel?.focus_topics || [];

  return (
    <div className="space-y-6">
      {/* Interview Process Timeline */}
      {processSteps.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-5 flex items-center gap-2">
            <Target className="w-5 h-5" style={{ color: accentColor }} />
            Interview Process
          </h2>
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-5 top-3 bottom-3 w-0.5 bg-surface-200 dark:bg-surface-700" />

            <div className="space-y-6">
              {processSteps.map((step, idx) => (
                <div key={idx} className="relative flex items-start gap-4">
                  {/* Step number circle */}
                  <div
                    className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white text-sm font-bold"
                    style={{ backgroundColor: accentColor }}
                  >
                    {idx + 1}
                  </div>
                  {/* Step content */}
                  <div className="pt-2 min-w-0">
                    <p className="text-sm font-medium text-surface-900 dark:text-white">
                      {step}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Focus Topics */}
      {focusTopics.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" style={{ color: accentColor }} />
            Focus Topics
          </h2>
          <div className="space-y-3">
            {focusTopics.map((topic, idx) => {
              const topicName = typeof topic === 'string' ? topic : topic.name || topic.topic || String(topic);
              const weight = typeof topic === 'object' && topic.weight ? topic.weight : null;

              return (
                <div key={idx} className="flex items-center gap-3">
                  <span className="text-sm text-surface-700 dark:text-surface-300 w-40 shrink-0 truncate">
                    {topicName}
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        backgroundColor: accentColor,
                        width: weight ? `${Math.min(weight, 100)}%` : `${Math.max(20, 80 - idx * 12)}%`,
                      }}
                    />
                  </div>
                  {weight && (
                    <span className="text-xs text-surface-500 dark:text-surface-400 w-10 text-right">
                      {weight}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${accentColor}18` }}
            >
              <BarChart3 className="w-5 h-5" style={{ color: accentColor }} />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900 dark:text-white">
                {company.problem_count}
              </p>
              <p className="text-xs text-surface-500 dark:text-surface-400">Total Problems</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-900/20 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900 dark:text-white">0</p>
              <p className="text-xs text-surface-500 dark:text-surface-400">Solved</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${accentColor}18` }}
            >
              <Target className="w-5 h-5" style={{ color: accentColor }} />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900 dark:text-white">
                {company.difficulty_level || 'N/A'}
              </p>
              <p className="text-xs text-surface-500 dark:text-surface-400">Difficulty</p>
            </div>
          </div>
        </div>
      </div>

      {/* Empty state if no process and no topics */}
      {processSteps.length === 0 && focusTopics.length === 0 && (
        <div className="card p-8 text-center">
          <Info className="w-8 h-8 text-surface-400 mx-auto mb-3" />
          <p className="text-sm text-surface-600 dark:text-surface-400">
            Interview intelligence data for {company.name} is being curated. Check back soon.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Problems Tab                                                            */
/* ---------------------------------------------------------------------- */

function ProblemsTab({
  problems,
  loading,
  page,
  totalPages,
  totalProblems,
  difficultyFilter,
  onPageChange,
  onDifficultyChange,
}) {
  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-surface-600 dark:text-surface-400">
          {totalProblems} problem{totalProblems !== 1 ? 's' : ''} found
        </p>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-surface-400" />
          <select
            value={difficultyFilter}
            onChange={(e) => onDifficultyChange(e.target.value)}
            className="input-field py-1.5 px-3 w-auto text-sm"
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All Difficulties' : opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Problem list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
        </div>
      ) : problems.length === 0 ? (
        <div className="card p-8 text-center">
          <BookOpen className="w-8 h-8 text-surface-400 mx-auto mb-3" />
          <p className="text-sm text-surface-600 dark:text-surface-400">
            No problems found{difficultyFilter !== 'All' ? ` for ${difficultyFilter} difficulty` : ''}.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          {/* Table header */}
          <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-5 py-3 bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-700 text-xs font-medium text-surface-500 dark:text-surface-400 uppercase tracking-wider">
            <div className="col-span-1">#</div>
            <div className="col-span-5">Title</div>
            <div className="col-span-2">Difficulty</div>
            <div className="col-span-2">Topic</div>
            <div className="col-span-2">Frequency</div>
          </div>

          {/* Problem rows */}
          <div className="divide-y divide-surface-100 dark:divide-surface-800">
            {problems.map((problem, idx) => (
              <Link
                key={problem.id}
                to={`/problems/${problem.slug}`}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-5 py-3.5 hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors group"
              >
                {/* Index */}
                <div className="hidden sm:flex col-span-1 items-center">
                  <span className="text-sm text-surface-400">
                    {(page - 1) * 20 + idx + 1}
                  </span>
                </div>

                {/* Title */}
                <div className="sm:col-span-5 flex items-center">
                  <span className="text-sm font-medium text-surface-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {problem.title}
                  </span>
                </div>

                {/* Difficulty */}
                <div className="sm:col-span-2 flex items-center">
                  <span className={DIFFICULTY_BADGE[problem.difficulty] || 'badge-medium'}>
                    {problem.difficulty}
                  </span>
                </div>

                {/* Topic */}
                <div className="sm:col-span-2 flex items-center">
                  <span className="text-sm text-surface-500 dark:text-surface-400">
                    {problem.topic_name || '-'}
                  </span>
                </div>

                {/* Frequency */}
                <div className="sm:col-span-2 flex items-center gap-2">
                  {problem.frequency && (
                    <>
                      <div
                        className={`w-2 h-2 rounded-full ${
                          DIFFICULTY_DOT_COLOR[problem.frequency] || 'bg-surface-400'
                        }`}
                      />
                      <span className="text-sm text-surface-500 dark:text-surface-400">
                        {problem.frequency}
                      </span>
                    </>
                  )}
                  {!problem.frequency && (
                    <span className="text-sm text-surface-400">-</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="btn-secondary text-sm gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex items-center gap-1">
            {generatePageNumbers(page, totalPages).map((p, idx) =>
              p === '...' ? (
                <span key={`dots-${idx}`} className="px-2 text-surface-400">
                  ...
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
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

          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="btn-secondary text-sm gap-1"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Interview Tips Tab                                                      */
/* ---------------------------------------------------------------------- */

function TipsTab({ company, intel }) {
  const tips = parseTips(intel?.tips);
  const processSteps = parseInterviewProcess(intel?.interview_process);
  const accentColor = company.color || '#6366f1';

  return (
    <div className="space-y-6">
      {/* Tips Cards */}
      {tips.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            Interview Tips
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tips.map((tip, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold text-white mt-0.5"
                    style={{ backgroundColor: accentColor }}
                  >
                    {idx + 1}
                  </div>
                  <p className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed">
                    {tip}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Interview Process */}
      {processSteps.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5" style={{ color: accentColor }} />
            Detailed Interview Process
          </h2>
          <div className="space-y-4">
            {processSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-4 p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-bold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {idx + 1}
                </div>
                <div>
                  <p className="text-sm font-medium text-surface-900 dark:text-white">
                    Step {idx + 1}
                  </p>
                  <p className="text-sm text-surface-600 dark:text-surface-400 mt-0.5">
                    {step}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {tips.length === 0 && processSteps.length === 0 && (
        <div className="card p-8 text-center">
          <Lightbulb className="w-8 h-8 text-surface-400 mx-auto mb-3" />
          <p className="text-sm text-surface-600 dark:text-surface-400">
            Interview tips for {company.name} are being curated. Check back soon.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Helpers                                                                 */
/* ---------------------------------------------------------------------- */

/**
 * Parse the interview_process text into an array of steps.
 * Handles numbered lists, bullet points, or newline-separated text.
 */
function parseInterviewProcess(text) {
  if (!text) return [];

  const lines = text
    .split(/\n/)
    .map((line) => line.replace(/^\s*[\d]+[.)]\s*/, '').replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  return lines;
}

/**
 * Parse tips text into an array of individual tip strings.
 * Handles numbered lists, bullet points, or newline-separated text.
 */
function parseTips(text) {
  if (!text) return [];

  const lines = text
    .split(/\n/)
    .map((line) => line.replace(/^\s*[\d]+[.)]\s*/, '').replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  return lines;
}

/**
 * Generate an array of page numbers for the pagination control,
 * including ellipsis markers where appropriate.
 */
function generatePageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = [];

  pages.push(1);

  if (current > 3) {
    pages.push('...');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push('...');
  }

  pages.push(total);

  return pages;
}
