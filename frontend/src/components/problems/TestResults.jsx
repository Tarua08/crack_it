import { CheckCircle2, XCircle, Clock, Loader2, Copy, Check } from 'lucide-react';
import { useState } from 'react';

/**
 * Display test case results after running or submitting code.
 *
 * Props:
 *  - results     (object|null) — the test/submission results object
 *      {
 *        verdict:    string  — "Accepted", "Wrong Answer", "Time Limit Exceeded", "Runtime Error", "Compilation Error"
 *        runtime:    string  — e.g. "52ms"
 *        memory:     string  — e.g. "14.2 MB"
 *        passed:     number  — # of test cases passed
 *        total:      number  — total # of test cases
 *        test_cases: [{ input, expected, actual, passed, error }]
 *      }
 *  - loading     (bool)    — true while code is being evaluated
 *  - mode        (string)  — "run" or "submit"
 */

const VERDICT_STYLES = {
  Accepted: {
    text: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-950/30',
    border: 'border-green-200 dark:border-green-800/50',
    icon: CheckCircle2,
  },
  'Wrong Answer': {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800/50',
    icon: XCircle,
  },
  'Time Limit Exceeded': {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-800/50',
    icon: Clock,
  },
  'Runtime Error': {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800/50',
    icon: XCircle,
  },
  'Compilation Error': {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800/50',
    icon: XCircle,
  },
};

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback — silently fail
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-600 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors"
      title="Copy"
    >
      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

export default function TestResults({ results, loading, mode = 'run' }) {
  // Loading state
  if (loading) {
    return (
      <div className="flex items-center gap-3 p-4">
        <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
        <span className="text-sm text-surface-600 dark:text-surface-400">
          {mode === 'submit' ? 'Submitting solution...' : 'Running test cases...'}
        </span>
      </div>
    );
  }

  // Nothing to show yet
  if (!results) {
    return null;
  }

  const verdictStyle = VERDICT_STYLES[results.verdict] || VERDICT_STYLES['Wrong Answer'];
  const VerdictIcon = verdictStyle.icon;

  return (
    <div className="space-y-3 p-4">
      {/* Verdict banner */}
      <div className={`flex items-center justify-between p-3 rounded-lg border ${verdictStyle.bg} ${verdictStyle.border}`}>
        <div className="flex items-center gap-2.5">
          <VerdictIcon className={`w-5 h-5 ${verdictStyle.text}`} />
          <span className={`text-sm font-semibold ${verdictStyle.text}`}>
            {results.verdict}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-surface-500 dark:text-surface-400">
          {results.passed !== undefined && results.total !== undefined && (
            <span>
              <span className="font-medium">{results.passed}/{results.total}</span> test cases passed
            </span>
          )}
          {results.runtime && (
            <span>
              Runtime: <span className="font-medium">{results.runtime}</span>
            </span>
          )}
          {results.memory && (
            <span>
              Memory: <span className="font-medium">{results.memory}</span>
            </span>
          )}
        </div>
      </div>

      {/* Individual test cases */}
      {results.test_cases && results.test_cases.length > 0 && (
        <div className="space-y-2">
          {results.test_cases.map((tc, idx) => (
            <TestCaseRow key={idx} index={idx} testCase={tc} />
          ))}
        </div>
      )}

      {/* Compilation / runtime error message */}
      {results.error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-950/30 p-3">
          <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1">Error:</p>
          <pre className="text-xs font-mono text-red-700 dark:text-red-300 whitespace-pre-wrap break-words">
            {results.error}
          </pre>
        </div>
      )}
    </div>
  );
}

function TestCaseRow({ index, testCase }) {
  const [expanded, setExpanded] = useState(index === 0 || !testCase.passed);

  return (
    <div className={`rounded-lg border ${testCase.passed
      ? 'border-green-200 dark:border-green-800/40'
      : 'border-red-200 dark:border-red-800/40'
    } overflow-hidden`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors ${
          testCase.passed
            ? 'bg-green-50/50 dark:bg-green-950/20 hover:bg-green-50 dark:hover:bg-green-950/30'
            : 'bg-red-50/50 dark:bg-red-950/20 hover:bg-red-50 dark:hover:bg-red-950/30'
        }`}
      >
        <div className="flex items-center gap-2">
          {testCase.passed ? (
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          ) : (
            <XCircle className="w-4 h-4 text-red-500" />
          )}
          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
            Test Case {index + 1}
          </span>
        </div>
        <svg
          className={`w-4 h-4 text-surface-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Details */}
      {expanded && (
        <div className="px-3 py-2.5 space-y-2 bg-white dark:bg-surface-900 border-t border-surface-100 dark:border-surface-800">
          {testCase.input !== undefined && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                  Input
                </span>
                <CopyButton text={testCase.input} />
              </div>
              <pre className="text-xs font-mono text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-800 rounded p-2 whitespace-pre-wrap break-words">
                {testCase.input}
              </pre>
            </div>
          )}

          {testCase.expected !== undefined && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                  Expected Output
                </span>
                <CopyButton text={testCase.expected} />
              </div>
              <pre className="text-xs font-mono text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-800 rounded p-2 whitespace-pre-wrap break-words">
                {testCase.expected}
              </pre>
            </div>
          )}

          {testCase.actual !== undefined && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                  Your Output
                </span>
                <CopyButton text={testCase.actual} />
              </div>
              <pre className={`text-xs font-mono rounded p-2 whitespace-pre-wrap break-words ${
                testCase.passed
                  ? 'text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950/30'
                  : 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30'
              }`}>
                {testCase.actual}
              </pre>
            </div>
          )}

          {testCase.error && (
            <div>
              <span className="text-2xs font-semibold text-red-500 uppercase tracking-wider">
                Error
              </span>
              <pre className="text-xs font-mono text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 rounded p-2 mt-1 whitespace-pre-wrap break-words">
                {testCase.error}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
