import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Send,
  Clock,
  ChevronDown,
  Loader2,
  AlertCircle,
  Bot,
  User,
  Code2,
  MessageSquare,
  Target,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  BarChart3,
  Lightbulb,
  Timer,
  Square,
  AlertTriangle,
} from 'lucide-react';
import { TOPICS, LANGUAGES } from '@/config/constants';
import CodeEditor from '@/components/problems/CodeEditor';
import api from '@/config/api';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COMPANY_STYLES = [
  'General',
  'Google',
  'Amazon',
  'Meta',
  'Microsoft',
  'Apple',
  'Netflix',
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const INTERVIEW_DURATION = 45 * 60; // 45 minutes in seconds

const TIPS = [
  {
    icon: MessageSquare,
    title: 'Think Out Loud',
    text: 'Explain your thought process as you work through the problem. Interviewers value communication.',
  },
  {
    icon: Target,
    title: 'Clarify First',
    text: 'Ask clarifying questions before diving in. Make sure you understand the problem constraints.',
  },
  {
    icon: Lightbulb,
    title: 'Start Simple',
    text: 'Begin with a brute-force approach, then optimize. It shows systematic thinking.',
  },
  {
    icon: Code2,
    title: 'Test Your Code',
    text: 'Walk through your solution with examples before submitting. Catch bugs early.',
  },
];


// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function MockInterview() {
  const navigate = useNavigate();

  // Phase: 'setup' | 'interview' | 'feedback'
  const [phase, setPhase] = useState('setup');

  // Setup state
  const [companyStyle, setCompanyStyle] = useState('General');
  const [difficulty, setDifficulty] = useState('Medium');
  const [topic, setTopic] = useState('Arrays');
  const [startLoading, setStartLoading] = useState(false);
  const [startError, setStartError] = useState(null);

  // Interview state
  const [interviewId, setInterviewId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [submitting, setSubmitting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(INTERVIEW_DURATION);
  const [problemTitle, setProblemTitle] = useState('');

  // Feedback state
  const [feedback, setFeedback] = useState(null);

  // Refs
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  // ---- Timer -------------------------------------------------------

  useEffect(() => {
    if (phase === 'interview' && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, timeRemaining]);

  const formatTimer = useCallback((seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }, []);

  // ---- Auto-scroll chat -------------------------------------------

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending]);

  // ---- Focus input after send -------------------------------------

  useEffect(() => {
    if (!sending && inputRef.current && phase === 'interview') {
      inputRef.current.focus();
    }
  }, [sending, phase]);

  // ---- Start Interview --------------------------------------------

  const handleStartInterview = useCallback(async () => {
    setStartLoading(true);
    setStartError(null);

    try {
      const response = await api.post('/mock/start', {
        company_style: companyStyle,
        difficulty,
        topic,
      });

      const data = response.data?.data;
      if (data) {
        setInterviewId(data.interview_id);
        setProblemTitle(data.problem_title || '');
        setMessages([
          {
            role: 'interviewer',
            content: data.opening_message,
            timestamp: new Date().toISOString(),
          },
        ]);
        setTimeRemaining(INTERVIEW_DURATION);
        setPhase('interview');
      }
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        'Failed to start interview. Please try again.';
      setStartError(msg);
    } finally {
      setStartLoading(false);
    }
  }, [companyStyle, difficulty, topic]);

  // ---- Send Message ------------------------------------------------

  const handleSendMessage = useCallback(async () => {
    if (!inputMessage.trim() || sending || !interviewId) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');

    // Optimistically add user message
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: userMessage,
        timestamp: new Date().toISOString(),
      },
    ]);

    setSending(true);

    try {
      const response = await api.post(`/mock/${interviewId}/message`, {
        message: userMessage,
      });

      const data = response.data?.data;
      if (data) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'interviewer',
            content: data.response,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content: 'Failed to send message. Please try again.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }, [inputMessage, sending, interviewId]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    },
    [handleSendMessage]
  );

  // ---- Submit Code -------------------------------------------------

  const handleSubmitCode = useCallback(async () => {
    if (!code.trim() || submitting || !interviewId) return;

    setSubmitting(true);

    // Add code submission message
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: `[Code submitted in ${language}]`,
        timestamp: new Date().toISOString(),
        isCode: true,
        code,
        language,
      },
    ]);

    try {
      const response = await api.post(`/mock/${interviewId}/submit`, {
        code,
        language,
      });

      const data = response.data?.data;
      if (data) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'interviewer',
            content: data.response,
            timestamp: new Date().toISOString(),
            executionResult: data.execution_result,
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content: 'Failed to submit code. Please try again.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  }, [code, language, submitting, interviewId]);

  // ---- End Interview -----------------------------------------------

  const handleEndInterview = useCallback(async () => {
    if (ending || !interviewId) return;

    setEnding(true);
    setShowEndConfirm(false);

    try {
      const response = await api.post(`/mock/${interviewId}/end`);

      const data = response.data?.data;
      if (data) {
        setFeedback(data);
        setPhase('feedback');
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content: 'Failed to end interview. Please try again.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setEnding(false);
    }
  }, [ending, interviewId]);

  // ---- Try Again ---------------------------------------------------

  const handleTryAgain = useCallback(() => {
    setPhase('setup');
    setInterviewId(null);
    setMessages([]);
    setInputMessage('');
    setCode('');
    setFeedback(null);
    setTimeRemaining(INTERVIEW_DURATION);
    setProblemTitle('');
    setShowEndConfirm(false);
  }, []);

  // ---- Render phases -----------------------------------------------

  if (phase === 'setup') {
    return (
      <SetupPhase
        companyStyle={companyStyle}
        setCompanyStyle={setCompanyStyle}
        difficulty={difficulty}
        setDifficulty={setDifficulty}
        topic={topic}
        setTopic={setTopic}
        loading={startLoading}
        error={startError}
        onStart={handleStartInterview}
      />
    );
  }

  if (phase === 'feedback') {
    return (
      <FeedbackPhase
        feedback={feedback}
        onTryAgain={handleTryAgain}
        onDashboard={() => navigate('/dashboard')}
      />
    );
  }

  return (
    <InterviewPhase
      messages={messages}
      inputMessage={inputMessage}
      setInputMessage={setInputMessage}
      sending={sending}
      code={code}
      setCode={setCode}
      language={language}
      setLanguage={setLanguage}
      submitting={submitting}
      ending={ending}
      showEndConfirm={showEndConfirm}
      setShowEndConfirm={setShowEndConfirm}
      timeRemaining={timeRemaining}
      formatTimer={formatTimer}
      problemTitle={problemTitle}
      messagesEndRef={messagesEndRef}
      inputRef={inputRef}
      onSendMessage={handleSendMessage}
      onKeyDown={handleKeyDown}
      onSubmitCode={handleSubmitCode}
      onEndInterview={handleEndInterview}
    />
  );
}


// ===========================================================================
// Phase 1: Setup
// ===========================================================================

function SetupPhase({
  companyStyle,
  setCompanyStyle,
  difficulty,
  setDifficulty,
  topic,
  setTopic,
  loading,
  error,
  onStart,
}) {
  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
              AI Mock Interview
            </h1>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Practice with a realistic AI interviewer
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Setup Form */}
        <div className="lg:col-span-2">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-6">
              Configure Your Interview
            </h2>

            <div className="space-y-5">
              {/* Company Style */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Company Style
                </label>
                <div className="relative">
                  <select
                    value={companyStyle}
                    onChange={(e) => setCompanyStyle(e.target.value)}
                    className="input-field appearance-none pr-10"
                  >
                    {COMPANY_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
                </div>
                <p className="mt-1 text-xs text-surface-400 dark:text-surface-500">
                  Choose the interview style you want to practice
                </p>
              </div>

              {/* Difficulty */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Difficulty
                </label>
                <div className="flex gap-3">
                  {DIFFICULTIES.map((d) => {
                    const isSelected = difficulty === d;
                    const colorClasses = {
                      Easy: isSelected
                        ? 'bg-green-100 dark:bg-green-900/30 border-green-400 dark:border-green-600 text-green-700 dark:text-green-400'
                        : 'hover:border-green-300 dark:hover:border-green-700',
                      Medium: isSelected
                        ? 'bg-amber-100 dark:bg-amber-900/30 border-amber-400 dark:border-amber-600 text-amber-700 dark:text-amber-400'
                        : 'hover:border-amber-300 dark:hover:border-amber-700',
                      Hard: isSelected
                        ? 'bg-red-100 dark:bg-red-900/30 border-red-400 dark:border-red-600 text-red-700 dark:text-red-400'
                        : 'hover:border-red-300 dark:hover:border-red-700',
                    };

                    return (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`
                          flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium
                          transition-all duration-200
                          ${isSelected
                            ? colorClasses[d]
                            : `border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400 ${colorClasses[d]}`
                          }
                        `}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Topic
                </label>
                <div className="relative">
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="input-field appearance-none pr-10"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50">
                  <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              {/* Start Button */}
              <button
                onClick={onStart}
                disabled={loading}
                className="w-full btn-primary text-base py-3 gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Preparing Interview...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Start Mock Interview
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Tips Section */}
        <div className="lg:col-span-1">
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-500" />
              What to Expect
            </h3>
            <div className="space-y-4">
              {TIPS.map((tip, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
                    <tip.icon className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-surface-800 dark:text-surface-200">
                      {tip.title}
                    </p>
                    <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5 leading-relaxed">
                      {tip.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 p-3 rounded-lg bg-primary-50 dark:bg-primary-950/30 border border-primary-100 dark:border-primary-900/50">
              <div className="flex items-center gap-2 mb-1">
                <Timer className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                  45 Minutes
                </span>
              </div>
              <p className="text-xs text-primary-600 dark:text-primary-400">
                You'll have 45 minutes to solve the problem, just like a real interview.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ===========================================================================
// Phase 2: Interview In-Progress
// ===========================================================================

function InterviewPhase({
  messages,
  inputMessage,
  setInputMessage,
  sending,
  code,
  setCode,
  language,
  setLanguage,
  submitting,
  ending,
  showEndConfirm,
  setShowEndConfirm,
  timeRemaining,
  formatTimer,
  problemTitle,
  messagesEndRef,
  inputRef,
  onSendMessage,
  onKeyDown,
  onSubmitCode,
  onEndInterview,
}) {
  const isTimeLow = timeRemaining <= 300; // 5 minutes
  const isTimeUp = timeRemaining <= 0;

  return (
    <div className="animate-fade-in -mx-4 sm:-mx-6 lg:-mx-8 -my-6 flex flex-col h-[calc(100vh-4rem)]">
      {/* ---- Top bar ------------------------------------------------ */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-surface-900 dark:text-white truncate">
              Mock Interview
              {problemTitle && (
                <span className="text-surface-500 dark:text-surface-400 font-normal">
                  {' '} -- {problemTitle}
                </span>
              )}
            </h1>
            <p className="text-2xs text-surface-400 dark:text-surface-500">
              AI Interviewer Session
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Timer */}
          <div
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-medium
              ${isTimeUp
                ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                : isTimeLow
                  ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 animate-pulse'
                  : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'
              }
            `}
          >
            <Clock className="w-4 h-4" />
            {formatTimer(timeRemaining)}
          </div>

          {/* End interview button */}
          <button
            onClick={() => setShowEndConfirm(true)}
            disabled={ending}
            className="btn-secondary text-xs gap-1.5 px-3 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            {ending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">End Interview</span>
          </button>
        </div>
      </div>

      {/* ---- Confirmation dialog ------------------------------------ */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="card p-6 max-w-md mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-surface-900 dark:text-white">
                  End Interview?
                </h3>
                <p className="text-sm text-surface-500 dark:text-surface-400">
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <p className="text-sm text-surface-600 dark:text-surface-400 mb-6">
              Are you sure you want to end this interview? You'll receive feedback
              on your performance so far.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="btn-secondary text-sm"
              >
                Continue Interview
              </button>
              <button
                onClick={onEndInterview}
                className="btn-primary text-sm bg-red-600 hover:bg-red-700 active:bg-red-800"
              >
                End Interview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Main split layout -------------------------------------- */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* ---- Left: Chat ------------------------------------------- */}
        <div className="flex flex-col lg:w-1/2 border-b lg:border-b-0 lg:border-r border-surface-200 dark:border-surface-700 min-h-0 h-1/2 lg:h-auto">
          {/* Chat messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg, idx) => (
              <ChatBubble key={idx} message={msg} />
            ))}

            {sending && <TypingIndicator />}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat input */}
          <div className="border-t border-surface-200 dark:border-surface-700 px-4 py-3 bg-white dark:bg-surface-900 flex-shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => {
                  setInputMessage(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 120) + 'px';
                }}
                onKeyDown={onKeyDown}
                placeholder="Type your response to the interviewer..."
                rows={1}
                disabled={sending}
                className="
                  flex-1 px-3 py-2.5
                  bg-surface-50 dark:bg-surface-800
                  border border-surface-200 dark:border-surface-700
                  rounded-xl text-sm text-surface-900 dark:text-surface-100
                  placeholder:text-surface-400 dark:placeholder:text-surface-500
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  disabled:opacity-50 disabled:cursor-not-allowed
                  resize-none max-h-[120px]
                "
              />
              <button
                onClick={onSendMessage}
                disabled={!inputMessage.trim() || sending}
                className="
                  flex-shrink-0 p-2.5 rounded-xl
                  bg-primary-600 hover:bg-primary-700 active:bg-primary-800
                  text-white transition-all duration-200
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ---- Right: Code Editor ----------------------------------- */}
        <div className="flex flex-col lg:w-1/2 min-h-0 h-1/2 lg:h-auto">
          {/* Language bar */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
            <div className="relative">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="text-sm bg-surface-100 dark:bg-surface-800 border-none rounded-lg px-3 py-1.5 pr-8 appearance-none text-surface-700 dark:text-surface-300 focus:ring-2 focus:ring-primary-500 cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-surface-400 pointer-events-none" />
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 min-h-0">
            <CodeEditor
              language={language}
              value={code}
              onChange={setCode}
            />
          </div>

          {/* Submit bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex-shrink-0">
            <p className="text-2xs text-surface-400 dark:text-surface-500 hidden sm:block">
              Write your solution and submit when ready
            </p>
            <button
              onClick={onSubmitCode}
              disabled={!code.trim() || submitting}
              className="btn-primary text-sm gap-1.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Code2 className="w-4 h-4" />
                  Submit Solution
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// ===========================================================================
// Phase 3: Feedback
// ===========================================================================

function FeedbackPhase({ feedback, onTryAgain, onDashboard }) {
  if (!feedback) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  const overallScore = feedback.overall_score || 0;
  const categoryScores = feedback.category_scores || {};
  const detailedFeedback = feedback.detailed_feedback || feedback.feedback || '';
  const durationSeconds = feedback.duration_seconds;

  // Derive performance label from score if not provided
  const performanceLabel = feedback.performance_label || (
    overallScore >= 8 ? 'Excellent' :
    overallScore >= 6 ? 'Good' :
    overallScore >= 4 ? 'Needs Improvement' :
    'Keep Practicing'
  );

  // Color based on score
  const getScoreColor = (score) => {
    if (score >= 8) return 'text-green-600 dark:text-green-400';
    if (score >= 6) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getBarColor = (score) => {
    if (score >= 8) return 'bg-green-500';
    if (score >= 6) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const getScoreBgColor = (score) => {
    if (score >= 8) return 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800/50';
    if (score >= 6) return 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50';
    return 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50';
  };

  const categories = [
    { key: 'approach', label: 'Problem Solving Approach', icon: Target },
    { key: 'code_quality', label: 'Code Quality', icon: Code2 },
    { key: 'communication', label: 'Communication', icon: MessageSquare },
    { key: 'problem_solving', label: 'Time Management', icon: Clock },
  ];

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
              Interview Feedback
            </h1>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              {performanceLabel}
              {durationSeconds && (
                <span className="ml-2 text-surface-400 dark:text-surface-500">
                  -- Duration: {formatDuration(durationSeconds)}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overall Score - Large display */}
        <div className="lg:col-span-1">
          <div className={`card p-6 text-center border ${getScoreBgColor(overallScore)}`}>
            <p className="text-sm font-medium text-surface-500 dark:text-surface-400 mb-2">
              Overall Score
            </p>
            <div className={`text-6xl font-bold mb-1 ${getScoreColor(overallScore)}`}>
              {overallScore}
            </div>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              out of 10
            </p>

            <div className="mt-4 flex items-center justify-center gap-2">
              {overallScore >= 7 ? (
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              ) : overallScore >= 5 ? (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500" />
              )}
              <span className={`text-sm font-medium ${getScoreColor(overallScore)}`}>
                {performanceLabel}
              </span>
            </div>

            {/* Stats */}
            <div className="mt-6 space-y-2 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="text-surface-500 dark:text-surface-400">Messages</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {feedback.message_count || 0}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-surface-500 dark:text-surface-400">Code Submitted</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {feedback.code_submitted ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-surface-500 dark:text-surface-400">Duration</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {formatDuration(durationSeconds)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Category Scores + Feedback */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Scores */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-surface-900 dark:text-white mb-5">
              Category Scores
            </h2>
            <div className="space-y-5">
              {categories.map(({ key, label, icon: Icon }) => {
                const score = categoryScores[key] || 0;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-surface-400 dark:text-surface-500" />
                        <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                          {label}
                        </span>
                      </div>
                      <span className={`text-sm font-bold ${getScoreColor(score)}`}>
                        {score}/10
                      </span>
                    </div>
                    <div className="h-2.5 bg-surface-100 dark:bg-surface-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${getBarColor(score)}`}
                        style={{ width: `${score * 10}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Feedback */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-surface-900 dark:text-white mb-4">
              Detailed Feedback
            </h2>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-line">
                {renderMarkdown(detailedFeedback)}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onTryAgain}
              className="btn-primary gap-2 flex-1 py-3"
            >
              <Play className="w-4 h-4" />
              Try Again
            </button>
            <button
              onClick={onDashboard}
              className="btn-secondary gap-2 flex-1 py-3"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// ===========================================================================
// Sub-components
// ===========================================================================

function ChatBubble({ message }) {
  const isInterviewer = message.role === 'interviewer';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center">
        <div
          className={`
            px-3 py-2 rounded-lg text-xs max-w-md text-center
            ${message.isError
              ? 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400'
            }
          `}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isInterviewer ? '' : 'flex-row-reverse'}`}>
      {/* Avatar */}
      <div
        className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
          ${isInterviewer
            ? 'bg-gradient-to-br from-primary-500 to-accent-500'
            : 'bg-surface-200 dark:bg-surface-700'
          }
        `}
      >
        {isInterviewer ? (
          <Bot className="w-4 h-4 text-white" />
        ) : (
          <User className="w-4 h-4 text-surface-600 dark:text-surface-300" />
        )}
      </div>

      {/* Message bubble */}
      <div
        className={`
          max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
          ${isInterviewer
            ? 'bg-surface-100 dark:bg-surface-800 text-surface-800 dark:text-surface-200 rounded-tl-md'
            : 'bg-primary-600 text-white rounded-tr-md'
          }
        `}
      >
        {message.isCode ? (
          <div>
            <p className="text-xs opacity-75 mb-1">{message.content}</p>
            <pre className="text-xs bg-black/10 dark:bg-white/10 rounded-lg p-2 overflow-x-auto mt-1">
              <code>{message.code}</code>
            </pre>
          </div>
        ) : (
          <div className="whitespace-pre-line">
            {isInterviewer ? renderMarkdown(message.content) : message.content}
          </div>
        )}
      </div>
    </div>
  );
}


function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
        <Bot className="w-4 h-4 text-white" />
      </div>
      <div className="bg-surface-100 dark:bg-surface-800 rounded-2xl rounded-tl-md px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-2 h-2 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-2 h-2 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}


// ===========================================================================
// Helpers
// ===========================================================================

/**
 * Simple markdown renderer for feedback text.
 * Handles **bold**, ## headings, - list items, and `code`.
 */
function renderMarkdown(text) {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="space-y-1 my-2">
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0" />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h2
          key={i}
          className="text-base font-bold text-surface-900 dark:text-white mt-4 mb-2"
        >
          {renderInline(trimmed.slice(3))}
        </h2>
      );
    } else if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h3
          key={i}
          className="text-sm font-semibold text-surface-800 dark:text-surface-200 mt-3 mb-1"
        >
          {renderInline(trimmed.slice(4))}
        </h3>
      );
    } else if (trimmed.startsWith('- ')) {
      listItems.push(trimmed.slice(2));
    } else if (trimmed === '') {
      flushList();
    } else {
      flushList();
      elements.push(
        <p key={i} className="my-1">
          {renderInline(trimmed)}
        </p>
      );
    }
  }

  flushList();
  return elements;
}

function renderInline(text) {
  if (!text) return null;

  // Split by **bold**, `code`, and ```blocks
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-surface-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-surface-200 dark:bg-surface-700 text-primary-600 dark:text-primary-400 text-xs font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}
