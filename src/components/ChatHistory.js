import React from 'react';
import './ChatHistory.css';

export function ChatHistory({ history, onLoadItem, onClose }) {
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      return 'Today';
    } else if (diffDays === 2) {
      return 'Yesterday';
    } else if (diffDays <= 7) {
      return `${diffDays - 1} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const truncateMessage = (message, maxLength = 100) => {
    if (message.length <= maxLength) return message;
    return message.substring(0, maxLength) + '...';
  };

  if (history.length === 0) {
    return (
      <div className="chat-history">
        <div className="history-header">
          <h3>Chat History</h3>
          <button className="close-button" onClick={onClose}>
            <i className="bx bx-x"></i>
          </button>
        </div>
        <div className="history-empty">
          <div className="empty-content">
            <i className="bx bx-history empty-icon"></i>
            <h4>No chat history yet</h4>
            <p>Start a conversation to see your chat history here</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-history">
      <div className="history-header">
        <h3>Chat History</h3>
        <button className="close-button" onClick={onClose}>×</button>
      </div>
      
      <div className="history-content">
        {history.map((item, index) => (
          <div
            key={index}
            className="history-item"
            onClick={() => onLoadItem(item)}
          >
            <div className="history-meta">
              <span className="history-date">{formatDate(item.user.timestamp)}</span>
              <span className="history-time">{formatTime(item.user.timestamp)}</span>
            </div>
            <div className="history-preview">
              <div className="history-user">
                <i className="bx bx-user user-icon"></i>
                <span className="user-message">
                  {truncateMessage(item.user.content)}
                </span>
              </div>
              <div className="history-assistant">
                <i className="bx bx-brain assistant-icon"></i>
                <span className="assistant-message">
                  {truncateMessage(item.assistant.content)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
