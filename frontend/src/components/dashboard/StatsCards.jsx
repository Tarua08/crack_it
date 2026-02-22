import { CheckCircle2, Flame, Target, Trophy } from 'lucide-react';

const CARD_CONFIG = [
  {
    key: 'problems_solved',
    label: 'Problems Solved',
    icon: CheckCircle2,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-50 dark:bg-green-900/20',
    format: (v) => String(v ?? 0),
  },
  {
    key: 'current_streak',
    label: 'Current Streak',
    icon: Flame,
    color: 'text-orange-500 dark:text-orange-400',
    bgColor: 'bg-orange-50 dark:bg-orange-900/20',
    format: (v) => `${v ?? 0} day${v === 1 ? '' : 's'}`,
  },
  {
    key: 'accuracy_pct',
    label: 'Accuracy',
    icon: Target,
    color: 'text-primary-600 dark:text-primary-400',
    bgColor: 'bg-primary-50 dark:bg-primary-900/20',
    format: (v) => `${(v ?? 0).toFixed(1)}%`,
  },
  {
    key: 'longest_streak',
    label: 'Longest Streak',
    icon: Trophy,
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-900/20',
    format: (v) => `${v ?? 0} day${v === 1 ? '' : 's'}`,
  },
];

function SkeletonCard() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 bg-surface-200 dark:bg-surface-700 rounded" />
        <div className="h-8 w-8 bg-surface-200 dark:bg-surface-700 rounded-lg" />
      </div>
      <div className="mt-3 h-8 w-20 bg-surface-200 dark:bg-surface-700 rounded" />
      <div className="mt-2 h-3 w-28 bg-surface-200 dark:bg-surface-700 rounded" />
    </div>
  );
}

export default function StatsCards({ stats, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {CARD_CONFIG.map((cfg) => {
        const Icon = cfg.icon;
        const value = stats?.[cfg.key];

        return (
          <div key={cfg.key} className="card p-5 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-surface-500 dark:text-surface-400">
                {cfg.label}
              </span>
              <div className={`p-2 rounded-lg ${cfg.bgColor}`}>
                <Icon className={`w-5 h-5 ${cfg.color}`} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-surface-900 dark:text-white">
              {cfg.format(value)}
            </p>
            {cfg.key === 'problems_solved' && stats?.problems_attempted > 0 && (
              <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                {stats.problems_attempted} attempted
              </p>
            )}
            {cfg.key === 'current_streak' && stats?.longest_streak > 0 && (
              <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                Best: {stats.longest_streak} days
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
