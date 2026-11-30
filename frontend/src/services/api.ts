import { v4 as uuidv4 } from 'uuid';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatApiResponse {
  reply: string;
  session_id: string;
  suggested_actions: string[];
}

export async function sendMessage(
  message: string,
  sessionId: string | null,
  history: ChatMessage[]
): Promise<ChatApiResponse> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, session_id: sessionId, history }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onActions: (actions: string[]) => void;
  onDone: (sessionId: string) => void;
  onError: (message: string) => void;
}

/**
 * Stream a message via POST /api/chat/stream (SSE).
 * Returns an AbortController so the caller can cancel mid-stream.
 */
export function streamMessage(
  message: string,
  sessionId: string | null,
  history: ChatMessage[],
  callbacks: StreamCallbacks
): AbortController {
  const controller = new AbortController();
  let capturedSessionId = sessionId ?? '';

  (async () => {
    try {
      const response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, session_id: sessionId, history }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const error = await response.json().catch(() => ({ detail: 'Stream failed' }));
        callbacks.onError(error.detail || `HTTP ${response.status}`);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') {
            callbacks.onDone(capturedSessionId);
            return;
          }
          try {
            const parsed = JSON.parse(payload);
            if (parsed.session_id) {
              capturedSessionId = parsed.session_id;
            } else if (parsed.token !== undefined) {
              callbacks.onToken(parsed.token);
            } else if (parsed.actions) {
              callbacks.onActions(parsed.actions);
            } else if (parsed.error) {
              callbacks.onError(parsed.error);
            }
          } catch {
            // ignore malformed chunks
          }
        }
      }

      callbacks.onDone(capturedSessionId);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        callbacks.onError(err instanceof Error ? err.message : 'Connection error');
      }
    }
  })();

  return controller;
}

export function generateSessionId(): string {
  return uuidv4();
}
