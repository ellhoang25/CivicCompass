import { useState, useCallback, useRef } from 'react';
import { sendMessage, generateSessionId } from '../services/api';
import type { ChatMessage } from '../services/api';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const addMessage = useCallback((role: 'user' | 'assistant', content: string): Message => {
    const msg: Message = {
      id: `${Date.now()}-${Math.random()}`,
      role,
      content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, msg]);
    return msg;
  }, []);

  const send = useCallback(
    async (userInput: string) => {
      if (!userInput.trim() || isLoading) return;
      setError(null);

      addMessage('user', userInput);
      setIsLoading(true);
      setSuggestedActions([]);

      // Build history from current messages (excluding the one just added)
      const history: ChatMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const data = await sendMessage(userInput, sessionIdRef.current, history);
        sessionIdRef.current = data.session_id;
        addMessage('assistant', data.reply);
        setSuggestedActions(data.suggested_actions || []);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Something went wrong.';
        setError(msg);
        addMessage('assistant', `⚠️ Sorry, I encountered an issue: ${msg}. Please try again.`);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading, addMessage]
  );

  const reset = useCallback(() => {
    setMessages([]);
    setSuggestedActions([]);
    setError(null);
    setIsLoading(false);
    sessionIdRef.current = generateSessionId();
  }, []);

  return { messages, isLoading, suggestedActions, error, send, reset };
}
