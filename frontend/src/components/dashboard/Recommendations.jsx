import { ArrowRight, Lightbulb, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const DIFFICULTY_STYLES = {
  Easy: 'badge-easy',
  Medium: 'badge-medium',
  Hard: 'badge-hard',
};

function SkeletonRecommendation() {
  return (
    <div className="p-4 animate-pulse">
      <div className="flex items-start gap-3">
        <div className="h-5 w-14 bg-surface-200 dark:bg-surface-700 rounded-full" />
        <div className="flex-1">
          <div className="h-4 w-40 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="mt-2 h-3 w-56 bg-surface-200 dark:bg-surface-700 rounded" />
        </div>
      </div>
    </div>
  );
}

export default function Recommendations({ recommendations, loading }) {
  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center justify-between p-5 border-b border-surface-200 dark:border-surface-700">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
              Recommended For You
            </h3>
          </div>
        </div>
        <div className="divide-y divide-surface-200 dark:divide-surface-700">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonRecommendation key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="card">
        <div className="flex items-center justify-between p-5 border-b border-surface-200 dark:border-surface-700">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
              Recommended For You
            </h3>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-10 text-surface-500 dark:text-surface-400">
          <Lightbulb className="w-10 h-10 mb-3 text-surface-300 dark:text-surface-600" />
          <p className="text-sm font-medium">No recommendations yet</p>
          <p className="text-xs mt-1">Solve a few problems and we will personalise your path.</p>
          <Link
            to="/problems"
            className="btn-primary mt-4 text-sm"
          >
            Browse Problems
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between p-5 border-b border-surface-200 dark:border-surface-700">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
            Recommended For You
          </h3>
        </div>
      </div>

      <div className="divide-y divide-surface-200 dark:divide-surface-700">
        {recommendations.map((rec) => (
          <Link
            key={rec.id}
            to={`/problems/${rec.slug || rec.id}`}
            className="flex items-start gap-3 p-4 hover:bg-surface-50 dark:hover:bg-surface-800/50
                       transition-colors group"
          >
            {/* Difficulty badge */}
            <span className={DIFFICULTY_STYLES[rec.difficulty] || 'badge-medium'}>
              {rec.difficulty}
            </span>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-surface-900 dark:text-white
                            group-hover:text-primary-600 dark:group-hover:text-primary-400
                            transition-colors truncate">
                {rec.title}
              </p>

              <div className="flex items-center gap-2 mt-1">
                {rec.topic_name && (
                  <span className="text-xs px-2 py-0.5 rounded-full
                                   bg-surface-100 dark:bg-surface-800
                                   text-surface-600 dark:text-surface-400">
                    {rec.topic_name}
                  </span>
                )}
              </div>

              <p className="text-xs text-surface-500 dark:text-surface-400 mt-1.5 flex items-center gap-1">
                <Lightbulb className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{rec.reason}</span>
              </p>
            </div>

            <ArrowRight className="w-4 h-4 text-surface-300 dark:text-surface-600
                                   group-hover:text-primary-500 transition-colors
                                   flex-shrink-0 mt-0.5" />
          </Link>
        ))}
      </div>

      <div className="p-4 border-t border-surface-200 dark:border-surface-700">
        <Link
          to="/problems"
          className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700
                     dark:hover:text-primary-300 font-medium flex items-center justify-center gap-1"
        >
          See all problems <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
