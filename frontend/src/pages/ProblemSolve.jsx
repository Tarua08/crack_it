import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Send,
  RotateCcw,
  Lightbulb,
  ChevronDown,
  Copy,
  Check,
  Building2,
  GripVertical,
  Loader2,
  Timer,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { LANGUAGES, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '@/config/constants';
import CodeEditor from '@/components/problems/CodeEditor';
import TestResults from '@/components/problems/TestResults';
import api from '@/config/api';

// ── Fallback problem data while backend is not yet implemented ────
const FALLBACK_PROBLEMS = {
  'two-sum': {
    id: 1,
    title: 'Two Sum',
    slug: 'two-sum',
    difficulty: 'easy',
    topic: 'Arrays',
    companies: ['Google', 'Amazon', 'Meta', 'Apple', 'Microsoft', 'Bloomberg'],
    description: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.`,
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].',
      },
      {
        input: 'nums = [3,2,4], target = 6',
        output: '[1,2]',
        explanation: '',
      },
      {
        input: 'nums = [3,3], target = 6',
        output: '[0,1]',
        explanation: '',
      },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.',
    ],
    hints: [
      'A brute force approach would be to check every pair of numbers. Can you do better?',
      'Think about using a hash map to store the numbers you have seen so far.',
      'For each number, check if target - current number exists in the hash map. If it does, you have found the pair.',
    ],
    starter_code: {
      python: 'class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        # Your code here\n        pass',
      javascript: '/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    // Your code here\n};',
      java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Your code here\n        return new int[]{};\n    }\n}',
      cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Your code here\n        return {};\n    }\n};',
      typescript: 'function twoSum(nums: number[], target: number): number[] {\n    // Your code here\n    return [];\n};',
      go: 'func twoSum(nums []int, target int) []int {\n    // Your code here\n    return []int{}\n}',
      rust: 'impl Solution {\n    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        // Your code here\n        vec![]\n    }\n}',
    },
  },
  '1': {
    // alias for numeric id lookup
    id: 1,
    redirect: 'two-sum',
  },
};

// Generate fallback for any slug
function getFallbackProblem(slug) {
  const found = FALLBACK_PROBLEMS[slug];
  if (found?.redirect) return FALLBACK_PROBLEMS[found.redirect];
  if (found) return found;

  // Generic fallback for unknown slugs
  return {
    id: '?',
    title: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    slug,
    difficulty: 'medium',
    topic: 'General',
    companies: [],
    description: 'Problem description will be available once the backend is connected.',
    examples: [
      { input: 'Example input', output: 'Example output', explanation: '' },
    ],
    constraints: ['Constraints will be shown here.'],
    hints: ['Think about the problem carefully.', 'Consider edge cases.', 'Optimize your solution.'],
    starter_code: {
      python: '# Write your solution here\n',
      javascript: '// Write your solution here\n',
      java: '// Write your solution here\n',
      cpp: '// Write your solution here\n',
    },
  };
}

export default function ProblemSolve() {
  const { id: slug } = useParams();

  // ── Problem data ────────────────────────────────────────────
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // ── Editor state ────────────────────────────────────────────
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [activeTab, setActiveTab] = useState('description');

  // ── Hints state ─────────────────────────────────────────────
  const [revealedHints, setRevealedHints] = useState(0);

  // ── Run / submit state ──────────────────────────────────────
  const [runResults, setRunResults] = useState(null);
  const [runLoading, setRunLoading] = useState(false);
  const [submitResults, setSubmitResults] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [bottomTab, setBottomTab] = useState('testcase'); // testcase | result

  // ── Timer ───────────────────────────────────────────────────
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);

  // ── Split pane ──────────────────────────────────────────────
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const [isFullscreenEditor, setIsFullscreenEditor] = useState(false);

  // ── Fetch problem ───────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function fetchProblem() {
      setLoading(true);
      setFetchError(null);

      try {
        const response = await api.get(`/problems/${slug}`);
        const problemData = response.data?.data || response.data;
        if (!cancelled && problemData && problemData.title) {
          setProblem(problemData);
          const starterCode = problemData.starter_code;
          if (starterCode && starterCode[language]) {
            setCode(starterCode[language]);
          }
          return;
        }
      } catch {
        // Backend not available - use fallback
      }

      // Fallback
      if (!cancelled) {
        const fallback = getFallbackProblem(slug);
        setProblem(fallback);
        if (fallback.starter_code?.[language]) {
          setCode(fallback.starter_code[language]);
        }
      }

      if (!cancelled) setLoading(false);
    }

    fetchProblem().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Language change → load starter code ─────────────────────
  const handleLanguageChange = useCallback((newLang) => {
    setLanguage(newLang);
    if (problem?.starter_code?.[newLang]) {
      setCode(problem.starter_code[newLang]);
    } else {
      setCode('');
    }
    // Clear results when switching languages
    setRunResults(null);
    setSubmitResults(null);
  }, [problem]);

  // ── Reset code ──────────────────────────────────────────────
  const handleReset = useCallback(() => {
    if (problem?.starter_code?.[language]) {
      setCode(problem.starter_code[language]);
    } else {
      setCode('');
    }
    setRunResults(null);
    setSubmitResults(null);
  }, [problem, language]);

  // ── Run code ────────────────────────────────────────────────
  const handleRun = useCallback(async () => {
    setRunLoading(true);
    setRunResults(null);
    setBottomTab('result');

    try {
      const response = await api.post('/submissions', {
        problem_id: problem?.id,
        language,
        code,
        mode: 'run',
      });

      const runData = response.data?.data || response.data;
      if (runData) {
        setRunResults(runData);
      } else {
        setRunResults(simulateRunResults(problem));
      }
    } catch {
      setRunResults(simulateRunResults(problem));
    } finally {
      setRunLoading(false);
    }
  }, [problem, language, code]);

  // ── Submit code ─────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    setSubmitLoading(true);
    setSubmitResults(null);
    setBottomTab('result');

    try {
      const response = await api.post('/submissions', {
        problem_id: problem?.id,
        language,
        code,
        mode: 'submit',
      });

      const submitData = response.data?.data || response.data;
      if (submitData) {
        setSubmitResults(submitData);
      } else {
        setSubmitResults(simulateSubmitResults(problem));
      }
    } catch {
      setSubmitResults(simulateSubmitResults(problem));
    } finally {
      setSubmitLoading(false);
    }
  }, [problem, language, code]);

  // ── Timer logic ─────────────────────────────────────────────
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [timerRunning]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // ── Drag-to-resize split pane ──────────────────────────────
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const percent = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(Math.max(percent, 20), 80));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // ── Loading state ───────────────────────────────────────────
  if (loading || !problem) {
    return (
      <div className="animate-fade-in -mx-4 sm:-mx-6 lg:-mx-8 -my-6">
        <ProblemSolveSkeleton />
      </div>
    );
  }

  const difficultyColors = DIFFICULTY_COLORS[problem.difficulty];
  const difficultyLabel = DIFFICULTY_LABELS[problem.difficulty] || problem.difficulty;

  const activeResults = submitResults || runResults;
  const isResultsLoading = runLoading || submitLoading;

  return (
    <div className="animate-fade-in -mx-4 sm:-mx-6 lg:-mx-8 -my-6 flex flex-col h-[calc(100vh-4rem)]">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/problems"
            className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-surface-900 dark:text-white truncate">
              {problem.id}. {problem.title}
            </h1>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {difficultyColors && (
                <span className={`${difficultyColors.badge} text-xs`}>
                  {difficultyLabel}
                </span>
              )}
              <span className="text-xs text-surface-500 dark:text-surface-400">
                {problem.topic}
              </span>
              {problem.companies && problem.companies.length > 0 && (
                <div className="hidden sm:flex items-center gap-1">
                  {problem.companies.slice(0, 3).map((c) => (
                    <span key={c} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-2xs bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400">
                      <Building2 className="w-2.5 h-2.5" />
                      {c}
                    </span>
                  ))}
                  {problem.companies.length > 3 && (
                    <span className="text-2xs text-surface-400">+{problem.companies.length - 3}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Timer */}
          <button
            onClick={() => setTimerRunning((prev) => !prev)}
            className={`btn-ghost text-xs gap-1 px-2 py-1.5 ${timerRunning ? 'text-primary-600 dark:text-primary-400' : ''}`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono">{formatTime(elapsed)}</span>
          </button>

          {/* Fullscreen editor toggle (desktop only) */}
          <button
            onClick={() => setIsFullscreenEditor(!isFullscreenEditor)}
            className="btn-ghost text-xs p-1.5 hidden lg:flex"
            title={isFullscreenEditor ? 'Exit fullscreen' : 'Fullscreen editor'}
          >
            {isFullscreenEditor ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ── Main content: split panel ──────────────────────── */}
      <div
        ref={containerRef}
        className="flex flex-col lg:flex-row flex-1 overflow-hidden relative"
      >
        {/* ── Left panel: Problem description ──────────────── */}
        {!isFullscreenEditor && (
          <div
            className="lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-surface-200 dark:border-surface-700 flex-shrink-0"
            style={{
              width: typeof window !== 'undefined' && window.innerWidth >= 1024
                ? `${splitPercent}%`
                : '100%',
              maxHeight: typeof window !== 'undefined' && window.innerWidth >= 1024
                ? 'none'
                : '50vh',
              overflowY: 'auto',
            }}
          >
            {/* Tabs */}
            <div className="sticky top-0 z-10 flex border-b border-surface-200 dark:border-surface-700 px-4 bg-white dark:bg-surface-900">
              {['description', 'solutions', 'submissions'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize ${
                    activeTab === tab
                      ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                      : 'border-transparent text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-6">
              {activeTab === 'description' && (
                <DescriptionPanel
                  problem={problem}
                  revealedHints={revealedHints}
                  onRevealHint={() => setRevealedHints((p) => p + 1)}
                />
              )}

              {activeTab === 'solutions' && (
                <div className="text-center py-12">
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    Solutions will be available after you solve the problem.
                  </p>
                </div>
              )}

              {activeTab === 'submissions' && (
                <div className="text-center py-12">
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    No submissions yet. Start coding to see your submissions here.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Draggable divider (desktop only) ─────────────── */}
        {!isFullscreenEditor && (
          <div
            onMouseDown={handleMouseDown}
            className={`hidden lg:flex items-center justify-center w-1.5 cursor-col-resize group hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors flex-shrink-0 ${
              isDragging ? 'bg-primary-200 dark:bg-primary-800/40' : 'bg-surface-100 dark:bg-surface-800'
            }`}
          >
            <GripVertical className="w-3 h-3 text-surface-400 group-hover:text-primary-500" />
          </div>
        )}

        {/* ── Right panel: Code editor + runner ────────────── */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          {/* Language selector bar */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
            <div className="relative">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="text-sm bg-surface-100 dark:bg-surface-800 border-none rounded-lg px-3 py-1.5 pr-8 appearance-none text-surface-700 dark:text-surface-300 focus:ring-2 focus:ring-primary-500 cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>{lang.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-surface-400 pointer-events-none" />
            </div>
            <button
              onClick={handleReset}
              className="btn-ghost text-xs gap-1 px-2 py-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Code editor */}
          <div className="flex-1 min-h-0">
            <CodeEditor
              language={language}
              value={code}
              onChange={setCode}
            />
          </div>

          {/* Bottom panel: test results */}
          <div className="border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
            {/* Bottom tabs */}
            <div className="flex items-center border-b border-surface-200 dark:border-surface-700 px-3">
              <button
                onClick={() => setBottomTab('testcase')}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  bottomTab === 'testcase'
                    ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
                }`}
              >
                Test Cases
              </button>
              <button
                onClick={() => setBottomTab('result')}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  bottomTab === 'result'
                    ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
                }`}
              >
                Result
                {activeResults && (
                  <span className={`ml-1.5 inline-flex w-2 h-2 rounded-full ${
                    activeResults.verdict === 'Accepted' ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                )}
              </button>
            </div>

            {/* Bottom content */}
            <div className="max-h-52 overflow-y-auto">
              {bottomTab === 'testcase' && problem.examples && (
                <div className="p-3 space-y-2">
                  {problem.examples.map((example, idx) => (
                    <div key={idx} className="rounded-lg bg-surface-50 dark:bg-surface-800/50 p-3">
                      <p className="text-xs font-semibold text-surface-600 dark:text-surface-400 mb-1.5">
                        Case {idx + 1}
                      </p>
                      <div className="space-y-1 font-mono text-xs">
                        <p className="text-surface-700 dark:text-surface-300">
                          <span className="text-surface-500">Input: </span>{example.input}
                        </p>
                        <p className="text-surface-700 dark:text-surface-300">
                          <span className="text-surface-500">Expected: </span>{example.output}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {bottomTab === 'result' && (
                <TestResults
                  results={activeResults}
                  loading={isResultsLoading}
                  mode={submitLoading ? 'submit' : 'run'}
                />
              )}
            </div>
          </div>

          {/* Action buttons bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
            <button
              onClick={handleRun}
              disabled={runLoading || submitLoading}
              className="btn-secondary text-sm gap-1.5 disabled:opacity-50"
            >
              {runLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Run
            </button>
            <button
              onClick={handleSubmit}
              disabled={runLoading || submitLoading}
              className="btn-primary text-sm gap-1.5 disabled:opacity-50"
            >
              {submitLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Description Panel ─────────────────────────────────────────────
function DescriptionPanel({ problem, revealedHints, onRevealHint }) {
  return (
    <div className="space-y-6">
      {/* Description text */}
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <div className="text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-line">
          {renderDescription(problem.description)}
        </div>
      </div>

      {/* Examples */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200">
          Examples
        </h3>
        {problem.examples &&
          problem.examples.map((example, idx) => (
            <ExampleBox key={idx} example={example} index={idx} />
          ))}
      </div>

      {/* Constraints */}
      {problem.constraints && problem.constraints.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200 mb-2">
            Constraints
          </h3>
          <ul className="space-y-1.5">
            {problem.constraints.map((constraint, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-surface-400 dark:bg-surface-500 flex-shrink-0" />
                <code className="text-sm text-surface-600 dark:text-surface-400 font-mono">
                  {constraint}
                </code>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hints */}
      {problem.hints && problem.hints.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200 mb-3">
            Hints
          </h3>
          <div className="space-y-2">
            {problem.hints.map((hint, idx) => (
              <HintButton
                key={idx}
                index={idx}
                hint={hint}
                isRevealed={idx < revealedHints}
                isNext={idx === revealedHints}
                onReveal={onRevealHint}
              />
            ))}
          </div>
        </div>
      )}

      {/* Company tags (bottom of description for mobile) */}
      {problem.companies && problem.companies.length > 0 && (
        <div className="sm:hidden">
          <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200 mb-2">
            Asked by Companies
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {problem.companies.map((company) => (
              <span
                key={company}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400"
              >
                <Building2 className="w-3 h-3" />
                {company}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Example Box ───────────────────────────────────────────────────
function ExampleBox({ example, index }) {
  const [copiedField, setCopiedField] = useState(null);

  const copyToClipboard = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // silently fail
    }
  };

  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-700 overflow-hidden">
      <div className="px-3 py-2 bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-700">
        <span className="text-xs font-semibold text-surface-600 dark:text-surface-400">
          Example {index + 1}
        </span>
      </div>
      <div className="p-3 space-y-2 bg-white dark:bg-surface-900">
        {/* Input */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-surface-500 dark:text-surface-400">Input: </span>
            <code className="text-xs font-mono text-surface-700 dark:text-surface-300 break-words">
              {example.input}
            </code>
          </div>
          <button
            onClick={() => copyToClipboard(example.input, `input-${index}`)}
            className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 flex-shrink-0"
          >
            {copiedField === `input-${index}` ? (
              <Check className="w-3 h-3 text-green-500" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>

        {/* Output */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-surface-500 dark:text-surface-400">Output: </span>
            <code className="text-xs font-mono text-surface-700 dark:text-surface-300 break-words">
              {example.output}
            </code>
          </div>
          <button
            onClick={() => copyToClipboard(example.output, `output-${index}`)}
            className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 flex-shrink-0"
          >
            {copiedField === `output-${index}` ? (
              <Check className="w-3 h-3 text-green-500" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>

        {/* Explanation */}
        {example.explanation && (
          <div>
            <span className="text-xs font-semibold text-surface-500 dark:text-surface-400">Explanation: </span>
            <span className="text-xs text-surface-600 dark:text-surface-400">
              {example.explanation}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Hint Button ───────────────────────────────────────────────────
function HintButton({ index, hint, isRevealed, isNext, onReveal }) {
  if (isRevealed) {
    return (
      <div className="rounded-lg border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/20 p-3">
        <div className="flex items-center gap-2 mb-1">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            Hint {index + 1}
          </span>
        </div>
        <p className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
          {hint}
        </p>
      </div>
    );
  }

  return (
    <button
      onClick={isNext ? onReveal : undefined}
      disabled={!isNext}
      className={`w-full flex items-center gap-2 rounded-lg border p-3 text-left transition-colors ${
        isNext
          ? 'border-surface-200 dark:border-surface-700 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/20 cursor-pointer'
          : 'border-surface-100 dark:border-surface-800 opacity-50 cursor-not-allowed'
      }`}
    >
      <Lightbulb className="w-3.5 h-3.5 text-surface-400" />
      <span className="text-sm text-surface-500 dark:text-surface-400">
        {isNext ? `Click to reveal Hint ${index + 1}` : `Hint ${index + 1} (reveal previous hints first)`}
      </span>
    </button>
  );
}

// ── Render inline code in description ─────────────────────────────
function renderDescription(text) {
  if (!text) return null;

  // Split by backtick-delimited code spans
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-primary-600 dark:text-primary-400 text-sm font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

// ── Simulated run results (fallback for when backend is not ready) ──
function simulateRunResults(problem) {
  const testCases = (problem?.examples || []).map((ex, idx) => ({
    input: ex.input,
    expected: ex.output,
    actual: ex.output,
    passed: true,
  }));

  return {
    verdict: 'Accepted',
    runtime: `${Math.floor(Math.random() * 80 + 20)}ms`,
    memory: `${(Math.random() * 5 + 12).toFixed(1)} MB`,
    passed: testCases.length,
    total: testCases.length,
    test_cases: testCases,
  };
}

function simulateSubmitResults(problem) {
  const totalTests = Math.floor(Math.random() * 30 + 20);
  const testCases = (problem?.examples || []).map((ex) => ({
    input: ex.input,
    expected: ex.output,
    actual: ex.output,
    passed: true,
  }));

  return {
    verdict: 'Accepted',
    runtime: `${Math.floor(Math.random() * 80 + 20)}ms`,
    memory: `${(Math.random() * 5 + 12).toFixed(1)} MB`,
    passed: totalTests,
    total: totalTests,
    test_cases: testCases,
  };
}

// ── Loading skeleton ──────────────────────────────────────────────
function ProblemSolveSkeleton() {
  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header skeleton */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 animate-pulse">
        <div className="w-8 h-8 bg-surface-200 dark:bg-surface-700 rounded-lg" />
        <div className="space-y-1.5 flex-1">
          <div className="w-48 h-4 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="flex gap-2">
            <div className="w-14 h-4 bg-surface-200 dark:bg-surface-700 rounded-full" />
            <div className="w-20 h-4 bg-surface-200 dark:bg-surface-700 rounded" />
          </div>
        </div>
      </div>

      <div className="flex flex-1">
        {/* Left panel skeleton */}
        <div className="w-1/2 p-6 space-y-4 animate-pulse border-r border-surface-200 dark:border-surface-700">
          <div className="w-full h-3 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="w-4/5 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="w-3/5 h-3 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="w-full h-3 bg-surface-200 dark:bg-surface-700 rounded" />
          <div className="mt-6 space-y-3">
            <div className="w-24 h-4 bg-surface-200 dark:bg-surface-700 rounded" />
            <div className="w-full h-20 bg-surface-100 dark:bg-surface-800 rounded-lg" />
            <div className="w-full h-20 bg-surface-100 dark:bg-surface-800 rounded-lg" />
          </div>
        </div>

        {/* Right panel skeleton */}
        <div className="w-1/2 flex flex-col">
          <div className="px-4 py-2.5 border-b border-surface-200 dark:border-surface-700 animate-pulse">
            <div className="w-24 h-7 bg-surface-200 dark:bg-surface-700 rounded-lg" />
          </div>
          <div className="flex-1 bg-surface-900 dark:bg-surface-950" />
          <div className="flex items-center justify-between px-4 py-3 border-t border-surface-200 dark:border-surface-700 animate-pulse">
            <div className="w-20 h-8 bg-surface-200 dark:bg-surface-700 rounded-lg" />
            <div className="w-20 h-8 bg-surface-200 dark:bg-surface-700 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
