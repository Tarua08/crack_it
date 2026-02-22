import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Building2,
  ArrowRight,
  BarChart3,
  Shield,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import api from '@/config/api';

const DIFFICULTY_BADGE = {
  Easy: 'badge-easy',
  Medium: 'badge-medium',
  Hard: 'badge-hard',
};

const DIFFICULTY_BAR_COLOR = {
  Easy: 'bg-green-500',
  Medium: 'bg-amber-500',
  Hard: 'bg-red-500',
};

export default function CompanyPrep() {
  const [search, setSearch] = useState('');
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchCompanies() {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get('/companies');
        setCompanies(response.data.companies || []);
      } catch (err) {
        console.error('Failed to fetch companies:', err);
        setError('Failed to load companies. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    fetchCompanies();
  }, []);

  const filtered = companies.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          <p className="text-sm text-surface-500 dark:text-surface-400">Loading companies...</p>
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
          <button
            onClick={() => window.location.reload()}
            className="btn-primary text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
          Company Prep
        </h1>
        <p className="mt-1 text-surface-600 dark:text-surface-400">
          Practice problems frequently asked at top tech companies and ace your interviews.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies..."
          className="input-field pl-10"
        />
      </div>

      {/* Company Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((company) => (
          <Link
            key={company.id}
            to={`/company-prep/${company.slug}`}
            className="card-hover group relative overflow-hidden"
          >
            {/* Colored accent bar at top */}
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: company.color || '#6366f1' }}
            />

            <div className="p-5">
              {/* Company name and icon */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: company.color
                        ? `${company.color}18`
                        : 'rgb(var(--color-surface-100))',
                    }}
                  >
                    {company.logo_url ? (
                      <img
                        src={company.logo_url}
                        alt={company.name}
                        className="w-6 h-6 object-contain"
                      />
                    ) : (
                      <Building2
                        className="w-5 h-5"
                        style={{ color: company.color || 'rgb(var(--color-surface-500))' }}
                      />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-surface-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {company.name}
                    </h3>
                    {company.difficulty_level && (
                      <span
                        className={`mt-0.5 inline-block ${
                          DIFFICULTY_BADGE[company.difficulty_level] || 'badge-medium'
                        }`}
                      >
                        {company.difficulty_level}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400 opacity-0 group-hover:opacity-100 transition-opacity mt-1" />
              </div>

              {/* Description */}
              {company.description && (
                <p className="mt-3 text-sm text-surface-600 dark:text-surface-400 line-clamp-2">
                  {company.description}
                </p>
              )}

              {/* Stats row */}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-surface-400" />
                  <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                    {company.problem_count} problems
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-surface-400" />
                  <span className="text-sm text-surface-500 dark:text-surface-400">
                    0 / {company.problem_count} solved
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="w-full h-1.5 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      DIFFICULTY_BAR_COLOR[company.difficulty_level] || 'bg-primary-500'
                    }`}
                    style={{ width: '0%' }}
                  />
                </div>
              </div>

              {/* Start Prep button */}
              <div className="mt-4">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors"
                  style={{
                    color: company.color || 'rgb(99 102 241)',
                    backgroundColor: company.color
                      ? `${company.color}12`
                      : 'rgb(99 102 241 / 0.08)',
                  }}
                >
                  Start Prep
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Empty state */}
      {filtered.length === 0 && !loading && (
        <div className="text-center py-16">
          <Building2 className="w-10 h-10 text-surface-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-surface-600 dark:text-surface-300">
            No companies match your search.
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
            Try a different search term.
          </p>
        </div>
      )}
    </div>
  );
}
