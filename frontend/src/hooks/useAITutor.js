import { useState, useCallback, useRef } from 'react';
import api from '@/config/api';

/**
 * Hook for managing AI Tutor chat state, sessions, and messaging.
 *
 * Provides methods to send messages, load/list sessions, and start
 * new conversations.
 */
export default function useAITutor() {
  // ---------- state ----------
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [messagesRemaining, setMessagesRemaining] = useState(null);

  // Abort controller ref for cancelling in-flight requests
  const abortRef = useRef(null);

  // ---------- send message ----------

  /**
   * Send a message to the AI tutor.
   *
   * @param {string} message - The user's message text.
   * @param {string} [contextType='general'] - Context type for the prompt.
   * @param {string|null} [contextId=null] - Optional context identifier (e.g. problem slug).
   * @param {object|null} [contextData=null] - Optional extra context data for specialised prompts.
   */
  const sendMessage = useCallback(async (message, contextType = 'general', contextId = null, contextData = null) => {
    if (!message.trim()) return;

    setSending(true);
    setError(null);

    // Optimistically add user message to the list
    const userMessage = { role: 'user', content: message };
    setMessages((prev) => [...prev, userMessage]);

    try {
      // Cancel any previous in-flight request
      if (abortRef.current) {
        abortRef.current.abort();
      }
      abortRef.current = new AbortController();

      const payload = {
        message,
        context_type: contextType,
      };

      if (currentSession?.id) {
        payload.session_id = currentSession.id;
      }
      if (contextId) {
        payload.context_id = contextId;
      }
      if (contextData) {
        payload.context_data = contextData;
      }

      const response = await api.post('/ai/chat', payload, {
        signal: abortRef.current.signal,
      });

      const data = response.data;

      // Append assistant response
      const assistantMessage = { role: 'assistant', content: data.response };
      setMessages((prev) => [...prev, assistantMessage]);

      // Track session
      if (data.session_id) {
        setCurrentSession((prev) => ({
          ...prev,
          id: data.session_id,
        }));
      }

      // Track remaining messages
      if (data.messages_remaining !== undefined && data.messages_remaining !== null) {
        setMessagesRemaining(data.messages_remaining);
      }

      return data;
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        return;
      }

      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to send message. Please try again.';

      setError(errorMessage);

      // Remove the optimistic user message on failure
      setMessages((prev) => prev.slice(0, -1));

      throw err;
    } finally {
      setSending(false);
    }
  }, [currentSession]);

  // ---------- load sessions list ----------

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setError(null);

    try {
      const response = await api.get('/ai/sessions');
      const data = response.data;
      setSessions(Array.isArray(data) ? data : []);
      return data;
    } catch (err) {
      console.error('Failed to load sessions:', err);
      setError('Failed to load chat sessions.');
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  // ---------- load a single session ----------

  const loadSession = useCallback(async (sessionId) => {
    if (!sessionId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/ai/sessions/${sessionId}`);
      const data = response.data;

      setCurrentSession({
        id: data.id,
        context_type: data.context_type,
        context_id: data.context_id,
        created_at: data.created_at,
      });

      // Convert messages to the format we use in state
      const sessionMessages = (data.messages || []).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      setMessages(sessionMessages);

      return data;
    } catch (err) {
      console.error('Failed to load session:', err);
      setError('Failed to load chat session.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------- start new session ----------

  const startNewSession = useCallback(() => {
    // Cancel any in-flight request
    if (abortRef.current) {
      abortRef.current.abort();
    }

    setCurrentSession(null);
    setMessages([]);
    setError(null);
    setSending(false);
    setMessagesRemaining(null);
  }, []);

  // ---------- clear error ----------

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // state
    sessions,
    currentSession,
    messages,
    loading,
    sessionsLoading,
    sending,
    error,
    messagesRemaining,

    // actions
    sendMessage,
    loadSessions,
    loadSession,
    startNewSession,
    clearError,
  };
}
