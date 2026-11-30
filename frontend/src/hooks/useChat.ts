import { useState, useCallback, useRef, useEffect } from 'react';
import { streamMessage, generateSessionId } from '../services/api';
import type { ChatMessage } from '../services/api';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

const STORAGE_KEY = 'citizen_agent_session';

interface PersistedSession {
  sessionId: string;
  messages: Array<Omit<Message, 'timestamp'> & { timestamp: string }>;
}

function loadSession(): { sessionId: string | null; messages: Message[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sessionId: null, messages: [] };
    const parsed: PersistedSession = JSON.parse(raw);
    return {
      sessionId: parsed.sessionId,
      messages: parsed.messages.map((m) => ({
        ...m,
        timestamp: new Date(m.timestamp),
      })),
    };
  } catch {
    return { sessionId: null, messages: [] };
  }
}

function saveSession(sessionId: string, messages: Message[]) {
  try {
    const data: PersistedSession = {
      sessionId,
      messages: messages.map((m) => ({
        ...m,
        timestamp: m.timestamp.toISOString(),
        isStreaming: false,
      })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage quota exceeded or unavailable — fail silently
  }
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function useChat() {
  const restored = loadSession();
  const [messages, setMessages] = useState<Message[]>(restored.messages);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const sessionIdRef = useRef<string>(restored.sessionId ?? generateSessionId());
  const streamAbortRef = useRef<AbortController | null>(null);

  // Persist to localStorage whenever messages change (skip streaming messages)
  useEffect(() => {
    const stable = messages.filter((m) => !m.isStreaming);
    if (stable.length > 0) {
      saveSession(sessionIdRef.current, stable);
    }
  }, [messages]);

  const addMessage = useCallback((role: 'user' | 'assistant', content: string, streaming = false): string => {
    const id = `${Date.now()}-${Math.random()}`;
    const msg: Message = {
      id,
      role,
      content,
      timestamp: new Date(),
      isStreaming: streaming,
    };
    setMessages((prev) => [...prev, msg]);
    return id;
  }, []);

  const updateMessage = useCallback((id: string, content: string, streaming: boolean) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, content, isStreaming: streaming } : m))
    );
  }, []);

  const send = useCallback(
    (userInput: string) => {
      if (!userInput.trim() || isLoading) return;
      setError(null);
      setSuggestedActions([]);

      addMessage('user', userInput);
      setIsLoading(true);

      // Build history from current messages
      const history: ChatMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Add a placeholder assistant message that will stream into
      const assistantId = addMessage('assistant', '', true);

      streamAbortRef.current = streamMessage(
        userInput,
        sessionIdRef.current,
        history,
        {
          onToken(token) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + token, isStreaming: true }
                  : m
              )
            );
          },
          onActions(actions) {
            setSuggestedActions(actions);
          },
          onDone(newSessionId) {
            if (newSessionId) sessionIdRef.current = newSessionId;
            updateMessage(assistantId, '', false);
            // updateMessage with false marks streaming done; actual content is already in state
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, isStreaming: false } : m
              )
            );
            setIsLoading(false);
          },
          onError(message) {
            const friendlyMsg = `⚠️ ${message}`;
            setError(message);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: friendlyMsg, isStreaming: false }
                  : m
              )
            );
            setIsLoading(false);
          },
        }
      );
    },
    [messages, isLoading, addMessage, updateMessage]
  );

  const reset = useCallback(() => {
    // Cancel any in-flight stream
    streamAbortRef.current?.abort();
    setMessages([]);
    setSuggestedActions([]);
    setError(null);
    setIsLoading(false);
    sessionIdRef.current = generateSessionId();
    clearSession();
  }, []);

  return { messages, isLoading, suggestedActions, error, send, reset };
}
