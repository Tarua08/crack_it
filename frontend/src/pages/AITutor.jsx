import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bot,
  Send,
  Plus,
  MessageSquare,
  PanelLeftOpen,
  PanelLeftClose,
  Loader2,
  AlertCircle,
  X,
  Sparkles,
} from 'lucide-react';
import useAITutor from '@/hooks/useAITutor';
import ChatMessage from '@/components/tutor/ChatMessage';
import QuickActions from '@/components/tutor/QuickActions';

export default function AITutor() {
  const {
    sessions,
    currentSession,
    messages,
    loading,
    sessionsLoading,
    sending,
    error,
    messagesRemaining,
    sendMessage,
    loadSessions,
    loadSession,
    startNewSession,
    clearError,
  } = useAITutor();

  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending]);

  // Auto-focus input after sending
  useEffect(() => {
    if (!sending && inputRef.current) {
      inputRef.current.focus();
    }
  }, [sending]);

  // ---------- handlers ----------

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending) return;

    const message = input.trim();
    setInput('');

    try {
      await sendMessage(message);
      // Refresh sessions list after a new message
      loadSessions();
    } catch {
      // Error is already handled in the hook
    }
  }, [input, sending, sendMessage, loadSessions]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleQuickAction = useCallback(
    (message, contextType) => {
      if (sending) return;
      sendMessage(message, contextType).then(() => loadSessions());
    },
    [sending, sendMessage, loadSessions]
  );

  const handleSelectSession = useCallback(
    (sessionId) => {
      loadSession(sessionId);
      setSidebarOpen(false);
    },
    [loadSession]
  );

  const handleNewChat = useCallback(() => {
    startNewSession();
    setSidebarOpen(false);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [startNewSession]);

  // Auto-grow textarea
  const handleInputChange = useCallback((e) => {
    setInput(e.target.value);

    // Reset height to auto to get correct scrollHeight
    e.target.style.height = 'auto';
    const maxHeight = 160; // ~6 lines
    e.target.style.height = Math.min(e.target.scrollHeight, maxHeight) + 'px';
  }, []);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-[calc(100vh-7rem)] -mx-4 -my-6 sm:-mx-6 lg:-mx-8">
      {/* ---------------------------------------------------------------- */}
      {/* Sidebar overlay (mobile) */}
      {/* ---------------------------------------------------------------- */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Sidebar */}
      {/* ---------------------------------------------------------------- */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-72 flex flex-col
          bg-white dark:bg-surface-900
          border-r border-surface-200 dark:border-surface-700
          transition-transform duration-300 ease-in-out
          lg:static lg:z-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-surface-200 dark:border-surface-700">
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Chat History
          </h2>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New chat button */}
        <div className="px-3 py-3">
          <button
            onClick={handleNewChat}
            className="
              w-full flex items-center gap-2 px-3 py-2.5 rounded-lg
              border border-dashed border-surface-300 dark:border-surface-600
              text-sm font-medium text-surface-600 dark:text-surface-400
              hover:bg-surface-50 dark:hover:bg-surface-800
              hover:border-primary-400 dark:hover:border-primary-600
              hover:text-primary-600 dark:hover:text-primary-400
              transition-all duration-200
            "
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {sessionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-8 h-8 mx-auto text-surface-300 dark:text-surface-600 mb-2" />
              <p className="text-xs text-surface-400 dark:text-surface-500">
                No conversations yet
              </p>
            </div>
          ) : (
            sessions.map((session) => {
              const isActive = currentSession?.id === session.id;
              return (
                <button
                  key={session.id}
                  onClick={() => handleSelectSession(session.id)}
                  className={`
                    w-full text-left px-3 py-2.5 rounded-lg
                    transition-all duration-200 group
                    ${isActive
                      ? 'bg-primary-50 dark:bg-primary-950/50 border border-primary-200 dark:border-primary-800'
                      : 'hover:bg-surface-50 dark:hover:bg-surface-800 border border-transparent'
                    }
                  `}
                >
                  <div className="flex items-start gap-2">
                    <MessageSquare
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        isActive
                          ? 'text-primary-600 dark:text-primary-400'
                          : 'text-surface-400 dark:text-surface-500'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs font-medium truncate ${
                          isActive
                            ? 'text-primary-700 dark:text-primary-300'
                            : 'text-surface-700 dark:text-surface-300'
                        }`}
                      >
                        {session.first_message || 'New conversation'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-2xs text-surface-400 dark:text-surface-500">
                          {formatRelativeTime(session.updated_at)}
                        </span>
                        <span className="text-2xs text-surface-300 dark:text-surface-600">
                          {session.message_count} msgs
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* ---------------------------------------------------------------- */}
      {/* Main chat area */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Context bar / header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 lg:hidden"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-5 h-5" />
            ) : (
              <PanelLeftOpen className="w-5 h-5" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                CrackIt AI Tutor
              </h1>
              <p className="text-2xs text-surface-400 dark:text-surface-500">
                {currentSession
                  ? `Session: ${formatContextType(currentSession.context_type)}`
                  : 'Your personal coding interview coach'}
              </p>
            </div>
          </div>

          {/* Messages remaining badge */}
          {messagesRemaining !== null && messagesRemaining !== undefined && (
            <div className="ml-auto">
              <span
                className={`
                  text-2xs font-medium px-2 py-1 rounded-full
                  ${messagesRemaining <= 5
                    ? 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400'
                    : 'bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400'
                  }
                `}
              >
                {messagesRemaining} messages left today
              </span>
            </div>
          )}
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                <p className="text-sm text-surface-500 dark:text-surface-400">
                  Loading conversation...
                </p>
              </div>
            </div>
          ) : isEmpty ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mb-6 shadow-lg shadow-primary-500/20">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100 mb-2">
                How can I help you today?
              </h2>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-8 leading-relaxed">
                I can help you with coding interview preparation -- from hints on
                specific problems to code reviews and concept explanations.
              </p>

              {/* Quick actions for empty state */}
              <QuickActions onAction={handleQuickAction} disabled={sending} />
            </div>
          ) : (
            /* Message list */
            <div className="max-w-3xl mx-auto">
              {messages.map((msg, idx) => (
                <ChatMessage key={idx} message={msg} />
              ))}

              {/* Typing indicator */}
              {sending && <TypingIndicator />}

              {/* Error display */}
              {error && (
                <div className="flex items-start gap-2 mb-4 mx-auto max-w-md">
                  <div className="flex-1 flex items-start gap-2 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50">
                    <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-red-700 dark:text-red-300">
                        {error}
                      </p>
                    </div>
                    <button
                      onClick={clearError}
                      className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 px-4 py-3">
          <div className="max-w-3xl mx-auto">
            {/* Quick actions (shown when there are messages) */}
            {!isEmpty && (
              <div className="mb-3">
                <QuickActions onAction={handleQuickAction} disabled={sending} />
              </div>
            )}

            {/* Input row */}
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask me anything about coding interviews..."
                  rows={1}
                  disabled={sending}
                  className="
                    w-full px-4 py-3 pr-12
                    bg-surface-50 dark:bg-surface-800
                    border border-surface-200 dark:border-surface-700
                    rounded-xl text-sm text-surface-900 dark:text-surface-100
                    placeholder:text-surface-400 dark:placeholder:text-surface-500
                    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                    disabled:opacity-50 disabled:cursor-not-allowed
                    resize-none transition-all duration-200
                    max-h-40
                  "
                />
              </div>
              <button
                onClick={handleSend}
                disabled={!input.trim() || sending}
                className="
                  flex-shrink-0 p-3 rounded-xl
                  bg-primary-600 hover:bg-primary-700 active:bg-primary-800
                  text-white transition-all duration-200
                  disabled:opacity-50 disabled:cursor-not-allowed
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
                  dark:focus:ring-offset-surface-900
                "
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Footer hint */}
            <p className="mt-2 text-center text-2xs text-surface-400 dark:text-surface-500">
              CrackIt AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4">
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


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';

  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatContextType(type) {
  const labels = {
    general: 'General',
    hint: 'Hints',
    code_review: 'Code Review',
    explain: 'Concept Explanation',
    problem_help: 'Problem Help',
    mock_interview: 'Mock Interview',
  };
  return labels[type] || 'General';
}
