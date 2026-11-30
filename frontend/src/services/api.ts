import { v4 as uuidv4 } from 'uuid';

const API_BASE = process.env.REACT_APP_API_URL || '/api';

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
    body: JSON.stringify({
      message,
      session_id: sessionId,
      history,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export function generateSessionId(): string {
  return uuidv4();
}
