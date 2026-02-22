import { Lightbulb, BookOpen, Code2, Trophy } from 'lucide-react';

/**
 * Row of quick-action buttons for common AI tutor interactions.
 *
 * Each button prefills a specific prompt and context type so the user
 * can get help with a single click.
 */

const QUICK_ACTIONS = [
  {
    id: 'hint',
    label: 'Give me a hint',
    icon: Lightbulb,
    message: 'Can you give me a hint for this problem? I\'m stuck and need a nudge in the right direction.',
    contextType: 'hint',
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 border-amber-200 dark:border-amber-800/50',
  },
  {
    id: 'explain',
    label: 'Explain this concept',
    icon: BookOpen,
    message: 'Can you explain the key concept or pattern behind this problem? Help me understand the approach.',
    contextType: 'explain',
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-950/50 border-blue-200 dark:border-blue-800/50',
  },
  {
    id: 'review',
    label: 'Review my code',
    icon: Code2,
    message: 'Can you review my code? Check for correctness, efficiency, code quality, and edge cases.',
    contextType: 'code_review',
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-950/30 hover:bg-green-100 dark:hover:bg-green-950/50 border-green-200 dark:border-green-800/50',
  },
  {
    id: 'tips',
    label: 'Interview tips',
    icon: Trophy,
    message: 'What are some tips for performing well in a coding interview? How should I communicate my thought process?',
    contextType: 'general',
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-950/50 border-purple-200 dark:border-purple-800/50',
  },
];

/**
 * @param {object} props
 * @param {(message: string, contextType: string) => void} props.onAction - Callback when a quick action is clicked.
 * @param {boolean} [props.disabled=false] - Whether the buttons should be disabled.
 */
export default function QuickActions({ onAction, disabled = false }) {
  return (
    <div className="flex flex-wrap gap-2">
      {QUICK_ACTIONS.map((action) => (
        <button
          key={action.id}
          onClick={() => onAction(action.message, action.contextType)}
          disabled={disabled}
          className={`
            flex items-center gap-2 px-3 py-2 rounded-lg border
            text-xs font-medium transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            ${action.bg}
          `}
        >
          <action.icon className={`w-3.5 h-3.5 ${action.color}`} />
          <span className="text-surface-700 dark:text-surface-300">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  );
}
