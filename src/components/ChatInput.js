import React, { useState, useRef, useEffect } from 'react';
import './ChatInput.css';

export function ChatInput({ onSendMessage, disabled, placeholder }) {
  const [message, setMessage] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && !disabled && !isComposing) {
      onSendMessage(message.trim());
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleInput = (e) => {
    setMessage(e.target.value);
    
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  };

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = () => {
    setIsComposing(false);
  };

  const insertSuggestion = (suggestion) => {
    setMessage(prev => prev + suggestion);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const suggestions = [
    "Explain this code",
    "Refactor this function",
    "Add error handling",
    "Write tests for this",
    "Optimize performance",
    "Add documentation"
  ];

  return (
    <div className="chat-input-container">
      <form onSubmit={handleSubmit} className="chat-input-form">
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            placeholder={placeholder || "Ask me anything about your code..."}
            disabled={disabled}
            className="chat-input"
            rows={1}
          />
          <button
            type="submit"
            disabled={!message.trim() || disabled}
            className="send-button"
          >
            {disabled ? (
              <i className="bx bx-loader-alt bx-spin"></i>
            ) : (
              <i className="bx bx-send"></i>
            )}
          </button>
        </div>
      </form>
      
      {message.length === 0 && (
        <div className="input-suggestions">
          <div className="suggestions-label">Quick suggestions:</div>
          <div className="suggestions-list">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                className="suggestion-chip"
                onClick={() => insertSuggestion(suggestion)}
                disabled={disabled}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
