import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Flame,
  Target,
  TrendingUp,
  Clock,
  CheckCircle2,
  ArrowRight,
  Code2,
  Brain,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';

import api from '@/config/api';
import StatsCards from '@/components/dashboard/StatsCards';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';
import Recommendations from '@/components/dashboard/Recommendations';

// Quick action cards shown at the top
const quickActions = [
  { label: 'Random Problem', icon: Code2, href: '/problems', color: 'from-primary-500 to-primary-600' },
  { label: 'AI Tutor', icon: Brain, href: '/ai-tutor', color: 'from-accent-500 to-accent-600' },
  { label: 'Study Plan', icon: Calendar, href: '/study-plan', color: 'from-emerald-500 to-emerald-600' },
];

const DIFFICULTY_COLORS = {
  Easy: '#22c55e',
  Medium: '#f59e0b',
  Hard: '#ef4444',
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// ── Skeleton helpers ─────────────────────────────────────────────────

function ChartSkeleton({ title }) {
  return (
    <div className="card p-5 animate-pulse">
      <div className="h-5 w-40 bg-surface-200 dark:bg-surface-700 rounded mb-4" />
      <div className="h-[250px] bg-surface-200 dark:bg-surface-700 rounded" />
    </div>
  );
}

function RecentSubmissionsSkeleton() {
  return (
    <div className="card animate-pulse">
      <div className="p-5 border-b border-surface-200 dark:border-surface-700">
        <div className="h-5 w-40 bg-surface-200 dark:bg-surface-700 rounded" />
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="p-4 border-b border-surface-200 dark:border-surface-700 last:border-0">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 bg-surface-200 dark:bg-surface-700 rounded-full" />
            <div className="flex-1">
              <div className="h-4 w-32 bg-surface-200 dark:bg-surface-700 rounded" />
              <div className="h-3 w-20 bg-surface-200 dark:bg-surface-700 rounded mt-1.5" />
            </div>
            <div className="h-5 w-16 bg-surface-200 dark:bg-surface-700 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Empty state component ────────────────────────────────────────────

function EmptyChart({ title, message }) {
  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
        {title}
      </h3>
      <div className="flex flex-col items-center justify-center h-[250px] text-surface-500 dark:text-surface-400">
        <AlertCircle className="w-10 h-10 mb-3 text-surface-300 dark:text-surface-600" />
        <p className="text-sm">{message}</p>
        <Link to="/problems" className="btn-primary mt-4 text-sm">
          Start Solving
        </Link>
      </div>
    </div>
  );
}

// ── Difficulty Breakdown Chart ───────────────────────────────────────

function DifficultyBreakdown({ data, loading }) {
  if (loading) return <ChartSkeleton title="Difficulty Breakdown" />;

  if (!data || (data.easy_total === 0 && data.medium_total === 0 && data.hard_total === 0)) {
    return <EmptyChart title="Difficulty Breakdown" message="No problems available yet." />;
  }

  const chartData = [
    {
      name: 'Easy',
      solved: data.easy_solved,
      remaining: data.easy_total - data.easy_solved,
      total: data.easy_total,
      fill: DIFFICULTY_COLORS.Easy,
    },
    {
      name: 'Medium',
      solved: data.medium_solved,
      remaining: data.medium_total - data.medium_solved,
      total: data.medium_total,
      fill: DIFFICULTY_COLORS.Medium,
    },
    {
      name: 'Hard',
      solved: data.hard_solved,
      remaining: data.hard_total - data.hard_solved,
      total: data.hard_total,
      fill: DIFFICULTY_COLORS.Hard,
    },
  ];

  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
        Difficulty Breakdown
      </h3>

      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={chartData} layout="vertical" barCategoryGap="20%">
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={70}
            tick={{ fill: 'currentColor', fontSize: 13 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--tooltip-bg, #1f2937)',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '13px',
            }}
            formatter={(value, name) => [value, name === 'solved' ? 'Solved' : 'Remaining']}
          />
          <Bar dataKey="solved" stackId="a" radius={[0, 0, 0, 0]} name="Solved">
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
          <Bar dataKey="remaining" stackId="a" radius={[0, 4, 4, 0]} name="Remaining" opacity={0.2}>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Counts below chart */}
      <div className="grid grid-cols-3 gap-4 mt-4">
        {chartData.map((item) => (
          <div key={item.name} className="text-center">
            <p className="text-lg font-bold" style={{ color: item.fill }}>
              {item.solved}/{item.total}
            </p>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              {item.name}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Topic Mastery Radar Chart ────────────────────────────────────────

function TopicMasteryChart({ data, loading }) {
  if (loading) return <ChartSkeleton title="Topic Mastery" />;

  if (!data || data.length === 0) {
    return <EmptyChart title="Topic Mastery" message="No topic progress yet. Solve problems to build your profile." />;
  }

  // Radar chart needs at least 3 data points to look meaningful
  const chartData = data.map((t) => ({
    topic: t.topic_name.length > 12 ? t.topic_name.slice(0, 10) + '...' : t.topic_name,
    fullName: t.topic_name,
    mastery: t.mastery_score,
    solved: t.problems_solved,
    total: t.problems_total,
  }));

  return (
    <div className="card p-5">
      <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
        Topic Mastery
      </h3>

      {chartData.length < 3 ? (
        // Not enough data for a radar chart; show bars instead
        <div className="space-y-3">
          {data.map((t) => (
            <div key={t.topic_slug}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-surface-700 dark:text-surface-300 font-medium">
                  {t.topic_name}
                </span>
                <span className="text-surface-500 dark:text-surface-400">
                  {t.mastery_score.toFixed(0)}%
                </span>
              </div>
              <div className="h-2 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(t.mastery_score, 100)}%` }}
                />
              </div>
              <p className="text-xs text-surface-400 dark:text-surface-500 mt-0.5">
                {t.problems_solved}/{t.problems_total} solved
              </p>
            </div>
          ))}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="70%">
            <PolarGrid
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <PolarAngleAxis
              dataKey="topic"
              tick={{ fill: 'currentColor', fontSize: 11 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: 'currentColor', fontSize: 10 }}
              tickCount={5}
            />
            <Radar
              dataKey="mastery"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.25}
              strokeWidth={2}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--tooltip-bg, #1f2937)',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '13px',
              }}
              formatter={(value, _name, entry) => {
                const d = entry.payload;
                return [`${value.toFixed(1)}% (${d.solved}/${d.total} solved)`, d.fullName];
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

// ── Recent Submissions ───────────────────────────────────────────────

function RecentSubmissions({ submissions, loading }) {
  if (loading) return <RecentSubmissionsSkeleton />;

  const STATUS_STYLES = {
    accepted: { dot: 'bg-green-500', badge: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', label: 'Accepted' },
    wrong_answer: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', label: 'Wrong Answer' },
    time_limit_exceeded: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400', label: 'TLE' },
    runtime_error: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', label: 'Runtime Error' },
    compile_error: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', label: 'Compile Error' },
  };

  const defaultStatus = { dot: 'bg-surface-400', badge: 'bg-surface-100 text-surface-700 dark:bg-surface-700 dark:text-surface-300', label: 'Submitted' };

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return `${Math.floor(days / 7)}w ago`;
  }

  if (!submissions || submissions.length === 0) {
    return (
      <div className="card">
        <div className="flex items-center justify-between p-5 border-b border-surface-200 dark:border-surface-700">
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
            Recent Submissions
          </h3>
        </div>
        <div className="flex flex-col items-center justify-center py-10 text-surface-500 dark:text-surface-400">
          <Code2 className="w-10 h-10 mb-3 text-surface-300 dark:text-surface-600" />
          <p className="text-sm font-medium">No submissions yet</p>
          <p className="text-xs mt-1">Your recent submissions will appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between p-5 border-b border-surface-200 dark:border-surface-700">
        <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
          Recent Submissions
        </h3>
        <Link
          to="/problems"
          className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700
                     font-medium flex items-center gap-1"
        >
          View all <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="divide-y divide-surface-200 dark:divide-surface-700">
        {submissions.map((sub, i) => {
          const statusStyle = STATUS_STYLES[sub.status] || defaultStatus;

          return (
            <div
              key={sub.id || i}
              className="flex items-center justify-between p-4
                         hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${statusStyle.dot}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-surface-900 dark:text-white truncate">
                    {sub.problem_title || `Problem #${sub.problem_id}`}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-surface-500 dark:text-surface-400">
                      {sub.language}
                    </span>
                    {sub.submitted_at && (
                      <span className="text-xs text-surface-400 dark:text-surface-500">
                        {timeAgo(sub.submitted_at)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span className={`badge text-xs ${statusStyle.badge}`}>
                {statusStyle.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────

export default function Dashboard() {
  const { user } = useAuth();

  // Data states
  const [overview, setOverview] = useState(null);
  const [topicMastery, setTopicMastery] = useState(null);
  const [activity, setActivity] = useState(null);
  const [difficultyBreakdown, setDifficultyBreakdown] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [recentSubmissions, setRecentSubmissions] = useState(null);

  // Loading states
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [loadingDifficulty, setLoadingDifficulty] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    // Fire all requests in parallel -- each has its own loading state
    // so the UI can progressively render as data arrives.

    api.get('/analytics/overview')
      .then((res) => setOverview(res.data))
      .catch(() => setOverview(null))
      .finally(() => setLoadingOverview(false));

    api.get('/analytics/topic-mastery')
      .then((res) => setTopicMastery(res.data))
      .catch(() => setTopicMastery(null))
      .finally(() => setLoadingTopics(false));

    api.get('/analytics/activity?days=365')
      .then((res) => setActivity(res.data))
      .catch(() => setActivity(null))
      .finally(() => setLoadingActivity(false));

    api.get('/analytics/difficulty-breakdown')
      .then((res) => setDifficultyBreakdown(res.data))
      .catch(() => setDifficultyBreakdown(null))
      .finally(() => setLoadingDifficulty(false));

    api.get('/analytics/recommendations?limit=5')
      .then((res) => setRecommendations(res.data))
      .catch(() => setRecommendations(null))
      .finally(() => setLoadingRecs(false));

    // Recent submissions endpoint -- gracefully handle if it doesn't exist yet
    api.get('/submissions/recent?limit=5')
      .then((res) => {
        const body = res.data?.data ?? res.data;
        setRecentSubmissions(Array.isArray(body) ? body : body?.submissions ?? []);
      })
      .catch(() => setRecentSubmissions([]))
      .finally(() => setLoadingSubs(false));
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Welcome header ─────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
          {getGreeting()}, {user?.displayName?.split(' ')[0] || 'there'}!
        </h1>
        <p className="mt-1 text-surface-600 dark:text-surface-400">
          Here&apos;s your progress overview. Keep up the momentum.
        </p>
      </div>

      {/* ── Quick actions ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {quickActions.map((action) => (
          <Link
            key={action.label}
            to={action.href}
            className="group relative overflow-hidden rounded-xl p-4 text-white"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${action.color} transition-transform group-hover:scale-105`} />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <action.icon className="w-5 h-5" />
                <span className="font-semibold">{action.label}</span>
              </div>
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </Link>
        ))}
      </div>

      {/* ── Stats cards ────────────────────────────────────────────── */}
      <StatsCards stats={overview} loading={loadingOverview} />

      {/* ── Middle row: Topic Mastery + Difficulty ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopicMasteryChart data={topicMastery} loading={loadingTopics} />
        <DifficultyBreakdown data={difficultyBreakdown} loading={loadingDifficulty} />
      </div>

      {/* ── Activity heatmap ───────────────────────────────────────── */}
      <ActivityHeatmap data={activity} loading={loadingActivity} />

      {/* ── Bottom row: Recommendations + Recent Submissions ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Recommendations recommendations={recommendations} loading={loadingRecs} />
        <RecentSubmissions submissions={recentSubmissions} loading={loadingSubs} />
      </div>
    </div>
  );
}
