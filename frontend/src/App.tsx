import React, { useEffect, useRef, useState } from 'react';
import { ChatMessageBubble } from './components/ChatMessage';
import { useChat } from './hooks/useChat';
import './App.css';

const QUICK_STARTERS = [
  'I lost my job. Can I get unemployment benefits?',
  'How do I apply for food assistance (SNAP)?',
  'I need help with affordable housing. What can I do?',
  'What documents do I need to apply for benefits?',
];

function App() {
  const { messages, isLoading, suggestedActions, send, reset } = useChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    send(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (action: string) => {
    send(action);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__brand">
            <span className="app-header__icon">🏛️</span>
            <div>
              <h1 className="app-header__title">Smart Citizen Service Agent</h1>
              <p className="app-header__subtitle">Benefits &amp; Welfare Assistance</p>
            </div>
          </div>
          <button className="btn-reset" onClick={reset} title="Start new conversation">
            ↩ New Chat
          </button>
        </div>
      </header>

      {/* Chat area */}
      <main className="chat-area">
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="welcome-icon">🏛️</div>
            <h2 className="welcome-title">How can I help you today?</h2>
            <p className="welcome-desc">
              I can help you understand and apply for government benefits including
              food assistance (SNAP), unemployment insurance, and housing vouchers.
            </p>
            <div className="quick-starters">
              {QUICK_STARTERS.map((q) => (
                <button
                  key={q}
                  className="quick-starter-btn"
                  onClick={() => handleSuggestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
            {isLoading && (
              <div className="typing-indicator">
                <div className="message-avatar"><span>🏛️</span></div>
                <div className="typing-dots">
                  <span /><span /><span />
                </div>
              </div>
            )}
            {suggestedActions.length > 0 && !isLoading && (
              <div className="suggested-actions">
                <p className="suggested-actions__label">Suggested follow-ups:</p>
                <div className="suggested-actions__buttons">
                  {suggestedActions.map((action) => (
                    <button
                      key={action}
                      className="suggestion-chip"
                      onClick={() => handleSuggestion(action)}
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Input area */}
      <footer className="input-area">
        <div className="input-area__inner">
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your situation or ask a question…"
            rows={2}
            disabled={isLoading}
            aria-label="Chat input"
          />
          <button
            className="send-btn"
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
          >
            ➤
          </button>
        </div>
        <p className="input-disclaimer">
          This assistant provides guidance only — not legal advice. For official determinations, contact your local agency.
        </p>
      </footer>
    </div>
  );
}

export default App;
