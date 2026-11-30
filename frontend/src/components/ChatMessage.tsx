import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { Message } from '../hooks/useChat';
import './ChatMessage.css';

interface Props {
  message: Message;
}

export const ChatMessageBubble: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  const isStreaming = message.isStreaming ?? false;

  return (
    <div className={`message-row ${isUser ? 'message-row--user' : 'message-row--assistant'}`}>
      {!isUser && (
        <div className="message-avatar" aria-label="Agent">
          <span>🏛️</span>
        </div>
      )}
      <div className={`message-bubble ${isUser ? 'message-bubble--user' : 'message-bubble--assistant'}`}>
        {isUser ? (
          <p className="message-text">{message.content}</p>
        ) : (
          <div className="message-markdown-wrapper">
            {message.content ? (
              <ReactMarkdown className="message-markdown">{message.content}</ReactMarkdown>
            ) : null}
            {isStreaming && <span className="streaming-cursor" aria-hidden="true" />}
          </div>
        )}
        {!isStreaming && (
          <span className="message-time">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
      {isUser && (
        <div className="message-avatar message-avatar--user" aria-label="You">
          <span>👤</span>
        </div>
      )}
    </div>
  );
};
