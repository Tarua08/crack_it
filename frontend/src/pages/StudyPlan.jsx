import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  Loader2,
  AlertCircle,
  Sparkles,
  Target,
  Trophy,
  RotateCcw,
  Pause,
  Play,
  ArrowLeft,
  Building2,
  Zap,
  RefreshCw,
} from 'lucide-react';
import useStudyPlan from '@/hooks/useStudyPlan';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COMPANIES = [
  'Google',
  'Amazon',
  'Meta',
  'Apple',
  'Microsoft',
  'Netflix',
  'Uber',
  'Airbnb',
  'Twitter',
  'LinkedIn',
  'Stripe',
  'Salesforce',
  'Adobe',
  'Oracle',
  'Goldman Sachs',
  'JPMorgan',
  'Bloomberg',
  'Atlassian',
  'Shopify',
  'Snap',
];

const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner', desc: 'New to DSA / coding interviews' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Solved 50-100 problems' },
  { value: 'advanced', label: 'Advanced', desc: 'Solved 100-300 problems' },
  { value: 'expert', label: 'Expert', desc: 'Solved 300+ problems' },
];

const DIFFICULTY_CLASSES = {
  Easy: 'badge-easy',
  Medium: 'badge-medium',
  Hard: 'badge-hard',
};

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Circular progress ring for the plan header */
function ProgressRing({ current, total, size = 80, strokeWidth = 6 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.min(current / total, 1) : 0;
  const offset = circumference * (1 - progress);

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        className="stroke-surface-200 dark:stroke-surface-700"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="stroke-primary-600 transition-all duration-700"
      />
    </svg>
  );
}

/** Single day card within a week */
function DayCard({ day, currentDay, onNavigate }) {
  const isToday = day.day_number === currentDay;
  const isCompleted = day.day_number < currentDay;
  const isFuture = day.day_number > currentDay;

  let borderClass = 'border-surface-200 dark:border-surface-700';
  let bgClass = 'bg-white dark:bg-surface-900';

  if (isToday) {
    borderClass = 'border-primary-400 dark:border-primary-500 ring-2 ring-primary-100 dark:ring-primary-900/30';
    bgClass = 'bg-primary-50/50 dark:bg-primary-950/20';
  } else if (day.is_mock_day) {
    borderClass = 'border-amber-300 dark:border-amber-600';
    bgClass = 'bg-amber-50/50 dark:bg-amber-950/20';
  } else if (day.is_review_day) {
    borderClass = 'border-accent-300 dark:border-accent-600';
    bgClass = 'bg-accent-50/50 dark:bg-accent-950/20';
  }

  return (
    <div className={`rounded-lg border ${borderClass} ${bgClass} p-4 transition-all duration-200`}>
      {/* Day header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isCompleted ? (
            <CheckCircle2 className="w-4.5 h-4.5 text-green-500 shrink-0" />
          ) : isToday ? (
            <Zap className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400 shrink-0" />
          ) : (
            <Circle className="w-4.5 h-4.5 text-surface-300 dark:text-surface-600 shrink-0" />
          )}
          <span className={`text-sm font-semibold ${
            isToday
              ? 'text-primary-700 dark:text-primary-300'
              : 'text-surface-900 dark:text-surface-100'
          }`}>
            Day {day.day_number}
          </span>
          {isToday && (
            <span className="text-2xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/40 px-1.5 py-0.5 rounded">
              Today
            </span>
          )}
        </div>
        <span className="text-xs text-surface-500 dark:text-surface-400">
          {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
      </div>

      {/* Topic label */}
      <div className="mb-3">
        {day.is_mock_day ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-full">
            <Trophy className="w-3 h-3" />
            Mock Interview Day
          </span>
        ) : day.is_review_day ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-700 dark:text-accent-300 bg-accent-100 dark:bg-accent-900/40 px-2 py-0.5 rounded-full">
            <RotateCcw className="w-3 h-3" />
            Review Day
          </span>
        ) : (
          <span className="text-xs font-medium text-surface-600 dark:text-surface-400">
            {day.topic}
          </span>
        )}
      </div>

      {/* Problems list */}
      <div className="space-y-2">
        {day.problems && day.problems.length > 0 ? (
          day.problems.map((problem) => (
            <Link
              key={problem.id}
              to={`/problems/${problem.slug}`}
              className="flex items-center justify-between gap-2 p-2 rounded-md
                         hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors
                         group"
            >
              <span className={`text-sm truncate ${
                isFuture
                  ? 'text-surface-500 dark:text-surface-400'
                  : 'text-surface-800 dark:text-surface-200 group-hover:text-primary-600 dark:group-hover:text-primary-400'
              }`}>
                {problem.title}
              </span>
              <span className={`shrink-0 ${DIFFICULTY_CLASSES[problem.difficulty] || 'badge-medium'}`}>
                {problem.difficulty}
              </span>
            </Link>
          ))
        ) : (
          <p className="text-xs text-surface-400 dark:text-surface-500 italic">
            No problems assigned
          </p>
        )}
      </div>
    </div>
  );
}

/** Expandable week section */
function WeekSection({ week, currentDay, isCurrentWeek, onNavigate }) {
  const [expanded, setExpanded] = useState(isCurrentWeek);

  // Compute week completion
  const totalDays = week.days.length;
  const completedDays = week.days.filter((d) => d.day_number < currentDay).length;
  const weekProgress = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

  return (
    <div className={`card overflow-hidden ${
      isCurrentWeek ? 'ring-1 ring-primary-300 dark:ring-primary-700' : ''
    }`}>
      {/* Week header — clickable to expand/collapse */}
      <button
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between p-4 md:p-5 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          {expanded ? (
            <ChevronDown className="w-5 h-5 text-surface-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-surface-400 shrink-0" />
          )}
          <div>
            <h3 className="text-base font-semibold text-surface-900 dark:text-white">
              {week.theme}
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
              {totalDays} days &middot; {completedDays} completed
            </p>
          </div>
        </div>

        {/* Mini progress bar */}
        <div className="flex items-center gap-3">
          {isCurrentWeek && (
            <span className="hidden sm:inline text-2xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/40 px-2 py-0.5 rounded">
              Current
            </span>
          )}
          <div className="w-20 h-1.5 rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-600 transition-all duration-500"
              style={{ width: `${weekProgress}%` }}
            />
          </div>
          <span className="text-xs font-medium text-surface-500 dark:text-surface-400 w-8 text-right">
            {weekProgress}%
          </span>
        </div>
      </button>

      {/* Week body (expanded) */}
      {expanded && (
        <div className="border-t border-surface-200 dark:border-surface-700 p-4 md:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {week.days.map((day) => (
              <DayCard
                key={day.day_number}
                day={day}
                currentDay={currentDay}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Plan Generator Form (View 1)
// ---------------------------------------------------------------------------

function PlanGeneratorForm({ onGenerate, generating, error }) {
  const [company, setCompany] = useState('');
  const [days, setDays] = useState(30);
  const [experience, setExperience] = useState('intermediate');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!company) return;
    onGenerate({
      target_company: company,
      days_available: days,
      experience_level: experience,
    });
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-100 dark:bg-primary-900/40 mb-4">
          <Sparkles className="w-8 h-8 text-primary-600 dark:text-primary-400" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-surface-900 dark:text-white">
          AI Study Plan Generator
        </h1>
        <p className="mt-2 text-surface-600 dark:text-surface-400 max-w-lg mx-auto">
          Get a personalised, week-by-week study plan tailored to your target company,
          timeline, and skill level. Our algorithm prioritises your weak areas and
          company-relevant problems.
        </p>
      </div>

      {/* Form card */}
      <form onSubmit={handleSubmit} className="card p-6 md:p-8 space-y-6">
        {/* Target company */}
        <div>
          <label
            htmlFor="company"
            className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5"
          >
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Target Company
            </div>
          </label>
          <select
            id="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="input-field"
            required
          >
            <option value="">Select a company...</option>
            {COMPANIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Days available */}
        <div>
          <label
            htmlFor="days"
            className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Days Available
            </div>
          </label>
          <div className="flex items-center gap-4">
            <input
              id="days"
              type="range"
              min={7}
              max={90}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="flex-1 h-2 rounded-full appearance-none cursor-pointer
                         bg-surface-200 dark:bg-surface-700
                         accent-primary-600"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={7}
                max={90}
                value={days}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v >= 7 && v <= 90) setDays(v);
                }}
                className="input-field w-20 text-center font-mono text-sm"
              />
              <span className="text-sm text-surface-500 dark:text-surface-400">days</span>
            </div>
          </div>
          <p className="mt-1 text-xs text-surface-400 dark:text-surface-500">
            That is roughly {Math.ceil(days / 7)} week{Math.ceil(days / 7) !== 1 ? 's' : ''} of preparation.
          </p>
        </div>

        {/* Experience level */}
        <div>
          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              Experience Level
            </div>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {EXPERIENCE_LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                onClick={() => setExperience(level.value)}
                className={`text-left p-3 rounded-lg border-2 transition-all duration-200 ${
                  experience === level.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30 dark:border-primary-400'
                    : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                }`}
              >
                <p className={`text-sm font-medium ${
                  experience === level.value
                    ? 'text-primary-700 dark:text-primary-300'
                    : 'text-surface-800 dark:text-surface-200'
                }`}>
                  {level.label}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                  {level.desc}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={!company || generating}
          className="btn-primary w-full py-3 text-base gap-2"
        >
          {generating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating Your Plan...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Generate My Plan
            </>
          )}
        </button>
      </form>

      {/* Explainer */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: Target,
            title: 'Company-Focused',
            text: 'Problems are sourced from your target company\'s interview bank.',
          },
          {
            icon: BookOpen,
            title: 'Adaptive Difficulty',
            text: 'Difficulty ramps up as you progress, matching your growth.',
          },
          {
            icon: Clock,
            title: 'Built-in Reviews',
            text: 'Every 5th day is a review day to reinforce learning.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-4 text-center">
            <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-surface-900 dark:text-white mb-1">
              {title}
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Plan Timeline (View 2)
// ---------------------------------------------------------------------------

function PlanTimeline({ plan, plans, onSwitchPlan, onUpdateProgress, onBack }) {
  const planData = plan.plan_data || {};
  const weeks = planData.weeks || [];
  const currentDay = plan.current_day || 1;
  const totalDays = plan.total_days || 0;
  const progressPercent = totalDays > 0 ? Math.round((currentDay / totalDays) * 100) : 0;

  // Find which week is current
  const currentWeekNumber = useMemo(() => {
    for (const week of weeks) {
      for (const day of week.days) {
        if (day.day_number === currentDay) {
          return week.week_number;
        }
      }
    }
    return 1;
  }, [weeks, currentDay]);

  const handleAdvanceDay = () => {
    if (currentDay < totalDays) {
      onUpdateProgress(plan.id, { current_day: currentDay + 1 });
    }
  };

  const handleTogglePause = () => {
    const newStatus = plan.status === 'paused' ? 'active' : 'paused';
    onUpdateProgress(plan.id, { status: newStatus });
  };

  const handleComplete = () => {
    onUpdateProgress(plan.id, { status: 'completed' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top bar: back + plan switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          onClick={onBack}
          className="btn-ghost gap-1.5 text-sm self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          All Plans
        </button>

        {plans.length > 1 && (
          <div className="flex items-center gap-2">
            <label htmlFor="plan-switcher" className="text-xs text-surface-500 dark:text-surface-400">
              Switch plan:
            </label>
            <select
              id="plan-switcher"
              value={plan.id}
              onChange={(e) => onSwitchPlan(e.target.value)}
              className="input-field text-sm py-1.5 w-auto min-w-[200px]"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Plan header card */}
      <div className="card p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          {/* Progress ring */}
          <div className="relative shrink-0 self-center md:self-auto">
            <ProgressRing current={currentDay} total={totalDays} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-surface-900 dark:text-white">
                {progressPercent}%
              </span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-surface-900 dark:text-white truncate">
              {plan.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-surface-600 dark:text-surface-400">
              {plan.target_company_name && (
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  {plan.target_company_name}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {totalDays} days ({weeks.length} weeks)
              </span>
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                {plan.experience_level}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                plan.status === 'active'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                  : plan.status === 'paused'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                  : plan.status === 'completed'
                  ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                  : 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-400'
              }`}>
                {plan.status}
              </span>
            </div>

            {/* Progress bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-surface-500 dark:text-surface-400 mb-1">
                <span>Day {currentDay} of {totalDays}</span>
                <span>{progressPercent}% complete</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-row md:flex-col gap-2 shrink-0">
            {plan.status !== 'completed' && (
              <>
                <button
                  onClick={handleAdvanceDay}
                  disabled={currentDay >= totalDays}
                  className="btn-primary text-sm gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Mark Day Done</span>
                  <span className="sm:hidden">Done</span>
                </button>
                <button
                  onClick={handleTogglePause}
                  className="btn-secondary text-sm gap-1.5"
                >
                  {plan.status === 'paused' ? (
                    <>
                      <Play className="w-4 h-4" />
                      <span className="hidden sm:inline">Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      <span className="hidden sm:inline">Pause</span>
                    </>
                  )}
                </button>
              </>
            )}
            {currentDay >= totalDays && plan.status !== 'completed' && (
              <button
                onClick={handleComplete}
                className="btn-primary text-sm gap-1.5 bg-green-600 hover:bg-green-700"
              >
                <Trophy className="w-4 h-4" />
                Complete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Week-by-week timeline */}
      <div className="space-y-4">
        {weeks.map((week) => (
          <WeekSection
            key={week.week_number}
            week={week}
            currentDay={currentDay}
            isCurrentWeek={week.week_number === currentWeekNumber}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="card p-4">
        <h3 className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-3">
          Legend
        </h3>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-surface-600 dark:text-surface-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            Completed
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            Today
          </span>
          <span className="flex items-center gap-1.5">
            <Circle className="w-4 h-4 text-surface-300 dark:text-surface-600" />
            Upcoming
          </span>
          <span className="flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-accent-500" />
            Review Day
          </span>
          <span className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            Mock Interview
          </span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Plans list (shown when user has plans but no specific plan is selected)
// ---------------------------------------------------------------------------

function PlansList({ plans, onSelectPlan, onNewPlan, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          <p className="text-sm text-surface-500 dark:text-surface-400">
            Loading your plans...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
            My Study Plans
          </h1>
          <p className="mt-1 text-surface-600 dark:text-surface-400">
            {plans.length} plan{plans.length !== 1 ? 's' : ''} created
          </p>
        </div>
        <button onClick={onNewPlan} className="btn-primary gap-1.5">
          <Sparkles className="w-4 h-4" />
          New Plan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const progress = plan.total_days > 0
            ? Math.round((plan.current_day / plan.total_days) * 100)
            : 0;

          return (
            <button
              key={plan.id}
              onClick={() => onSelectPlan(plan.id)}
              className="card-hover p-5 text-left group"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-base font-semibold text-surface-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  {plan.title}
                </h3>
                <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                  plan.status === 'active'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                    : plan.status === 'paused'
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    : plan.status === 'completed'
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                    : 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-400'
                }`}>
                  {plan.status}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-2 text-xs text-surface-500 dark:text-surface-400">
                {plan.target_company_name && (
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {plan.target_company_name}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {plan.total_days} days
                </span>
                <span className="flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" />
                  {plan.experience_level}
                </span>
              </div>

              {/* Progress */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-surface-500 dark:text-surface-400 mb-1">
                  <span>Day {plan.current_day} / {plan.total_days}</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-600 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs text-surface-400 dark:text-surface-500">
                Created {new Date(plan.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function StudyPlan() {
  const {
    plans,
    currentPlan,
    loading,
    generating,
    error,
    generatePlan,
    loadPlans,
    loadPlan,
    updateProgress,
    clearError,
    clearCurrentPlan,
  } = useStudyPlan();

  // View state: 'loading' | 'generator' | 'list' | 'detail'
  const [view, setView] = useState('loading');

  // Initial load
  useEffect(() => {
    async function init() {
      await loadPlans();
      setView('list');
    }
    init();
  }, [loadPlans]);

  // After plans load, decide view
  useEffect(() => {
    if (view === 'list' && plans.length === 0 && !loading) {
      setView('generator');
    }
  }, [view, plans.length, loading]);

  // When a plan is generated, switch to detail view
  useEffect(() => {
    if (currentPlan && !generating) {
      setView('detail');
    }
  }, [currentPlan, generating]);

  const handleGenerate = async (config) => {
    clearError();
    const plan = await generatePlan(config);
    if (plan) {
      setView('detail');
    }
  };

  const handleSelectPlan = async (planId) => {
    const plan = await loadPlan(planId);
    if (plan) {
      setView('detail');
    }
  };

  const handleBack = () => {
    clearCurrentPlan();
    if (plans.length > 0) {
      setView('list');
    } else {
      setView('generator');
    }
  };

  const handleNewPlan = () => {
    clearCurrentPlan();
    clearError();
    setView('generator');
  };

  const handleSwitchPlan = async (planId) => {
    await loadPlan(planId);
  };

  // ---- Render ----

  if (view === 'loading' || (loading && !currentPlan && plans.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          <p className="text-sm text-surface-500 dark:text-surface-400">
            Loading study plans...
          </p>
        </div>
      </div>
    );
  }

  if (view === 'generator') {
    return (
      <div className="p-4 md:p-6">
        {plans.length > 0 && (
          <button
            onClick={() => setView('list')}
            className="btn-ghost gap-1.5 text-sm mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Plans
          </button>
        )}
        <PlanGeneratorForm
          onGenerate={handleGenerate}
          generating={generating}
          error={error}
        />
      </div>
    );
  }

  if (view === 'detail' && currentPlan) {
    return (
      <div className="p-4 md:p-6">
        <PlanTimeline
          plan={currentPlan}
          plans={plans}
          onSwitchPlan={handleSwitchPlan}
          onUpdateProgress={updateProgress}
          onBack={handleBack}
        />
      </div>
    );
  }

  // Default: list view
  return (
    <div className="p-4 md:p-6">
      <PlansList
        plans={plans}
        onSelectPlan={handleSelectPlan}
        onNewPlan={handleNewPlan}
        loading={loading}
      />
    </div>
  );
}
