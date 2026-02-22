import { useMemo, useState } from 'react';

/**
 * GitHub-style contribution heatmap.
 *
 * Renders 365 days as a grid of small coloured squares organised by
 * week (columns) and day-of-week (rows, Mon-Sun).  Hovering a cell
 * shows a tooltip with the date and count.
 */

const CELL_SIZE = 13;
const CELL_GAP = 3;
const TOTAL_SIZE = CELL_SIZE + CELL_GAP;
const DAYS_IN_WEEK = 7;
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Color scale: 0 = empty, 1-2 = light, 3-4 = medium, 5+ = dark
const COLORS = {
  light: {
    0: '#ebedf0',
    1: '#9be9a8',
    2: '#40c463',
    3: '#30a14e',
    4: '#216e39',
  },
  dark: {
    0: '#161b22',
    1: '#0e4429',
    2: '#006d32',
    3: '#26a641',
    4: '#39d353',
  },
};

function getColorLevel(count) {
  if (count === 0) return 0;
  if (count <= 1) return 1;
  if (count <= 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function SkeletonHeatmap() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="h-5 w-40 bg-surface-200 dark:bg-surface-700 rounded mb-4" />
      <div className="h-[120px] w-full bg-surface-200 dark:bg-surface-700 rounded" />
    </div>
  );
}

export default function ActivityHeatmap({ data, loading }) {
  const [tooltip, setTooltip] = useState(null);

  // Detect dark mode from <html> class
  const isDark = useMemo(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  }, []);

  // Build the grid data: 53 columns x 7 rows
  const { weeks, monthLabels } = useMemo(() => {
    if (!data || data.length === 0) {
      return { weeks: [], monthLabels: [] };
    }

    // Create a map from date string -> count
    const countMap = {};
    for (const day of data) {
      countMap[day.date] = day.problems_solved;
    }

    // Build array of days for last 365 days ending today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = [];
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      days.push({
        date: dateStr,
        count: countMap[dateStr] || 0,
        dayOfWeek: d.getDay(), // 0=Sun, 6=Sat
        month: d.getMonth(),
      });
    }

    // Group into weeks (columns). Each week starts on Sunday.
    const weeksArr = [];
    let currentWeek = [];

    // Pad the first week if it doesn't start on Sunday
    const firstDow = days[0].dayOfWeek;
    for (let i = 0; i < firstDow; i++) {
      currentWeek.push(null); // empty cell
    }

    for (const day of days) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeksArr.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      weeksArr.push(currentWeek);
    }

    // Calculate month label positions
    const labels = [];
    let lastMonth = -1;
    for (let w = 0; w < weeksArr.length; w++) {
      const firstDay = weeksArr[w].find((d) => d !== null);
      if (firstDay && firstDay.month !== lastMonth) {
        labels.push({ month: firstDay.month, weekIndex: w });
        lastMonth = firstDay.month;
      }
    }

    return { weeks: weeksArr, monthLabels: labels };
  }, [data]);

  if (loading) {
    return <SkeletonHeatmap />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="card p-5">
        <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
          Activity
        </h3>
        <div className="flex flex-col items-center justify-center py-8 text-surface-500 dark:text-surface-400">
          <p className="text-sm">No activity data yet. Start solving problems!</p>
        </div>
      </div>
    );
  }

  const palette = isDark ? COLORS.dark : COLORS.light;
  const totalSolved = data.reduce((sum, d) => sum + d.problems_solved, 0);
  const svgWidth = weeks.length * TOTAL_SIZE + 30;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
          Activity
        </h3>
        <span className="text-sm text-surface-500 dark:text-surface-400">
          {totalSolved} problems in the last year
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="relative" style={{ minWidth: svgWidth }}>
          {/* Month labels */}
          <div className="flex text-xs text-surface-500 dark:text-surface-400 mb-1 ml-[30px]">
            {monthLabels.map((ml, i) => (
              <span
                key={i}
                className="absolute"
                style={{ left: ml.weekIndex * TOTAL_SIZE + 30 }}
              >
                {MONTH_LABELS[ml.month]}
              </span>
            ))}
          </div>

          <svg
            width={svgWidth}
            height={DAYS_IN_WEEK * TOTAL_SIZE + 20}
            className="mt-4"
          >
            {/* Day-of-week labels */}
            {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((label, i) => (
              <text
                key={i}
                x={0}
                y={i * TOTAL_SIZE + CELL_SIZE + 1}
                className="fill-surface-400 dark:fill-surface-500"
                style={{ fontSize: '10px' }}
              >
                {label}
              </text>
            ))}

            {/* Heatmap cells */}
            {weeks.map((week, wi) =>
              week.map((day, di) => {
                if (!day) return null;
                const level = getColorLevel(day.count);
                const x = wi * TOTAL_SIZE + 30;
                const y = di * TOTAL_SIZE;

                return (
                  <rect
                    key={`${wi}-${di}`}
                    x={x}
                    y={y}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    rx={2}
                    ry={2}
                    fill={palette[level]}
                    className="cursor-pointer transition-opacity hover:opacity-80"
                    onMouseEnter={(e) => {
                      const rect = e.target.getBoundingClientRect();
                      setTooltip({
                        text: `${day.count} problem${day.count !== 1 ? 's' : ''} on ${formatDate(day.date)}`,
                        x: rect.left + rect.width / 2,
                        y: rect.top - 8,
                      });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                );
              })
            )}
          </svg>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 mt-3 text-xs text-surface-500 dark:text-surface-400">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className="rounded-sm"
            style={{
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
              backgroundColor: palette[level],
            }}
          />
        ))}
        <span>More</span>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 px-2.5 py-1.5 rounded-md text-xs font-medium
                     bg-surface-900 text-white dark:bg-surface-100 dark:text-surface-900
                     shadow-lg pointer-events-none -translate-x-1/2 -translate-y-full"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
