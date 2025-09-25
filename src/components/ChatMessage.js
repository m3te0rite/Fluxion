import React, { useState } from 'react';
import './ChatMessage.css';

export function ChatMessage({ message, onFileSelect, onSaveFile }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatContent = (content) => {
    // Simple markdown-like formatting
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/\n/g, '<br>');
  };

  const extractCodeBlocks = (content) => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const textContent = content.slice(lastIndex, match.index);
        if (textContent.trim()) {
          parts.push({
            type: 'text',
            content: textContent
          });
        }
      }

      // Add code block
      parts.push({
        type: 'code',
        language: match[1] || 'text',
        content: match[2].trim()
      });

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      const textContent = content.slice(lastIndex);
      if (textContent.trim()) {
        parts.push({
          type: 'text',
          content: textContent
        });
      }
    }

    return parts.length > 0 ? parts : [{ type: 'text', content }];
  };

  const handleCodeAction = async (action, code, language) => {
    if (action === 'copy') {
      await navigator.clipboard.writeText(code);
    } else if (action === 'save' && onSaveFile) {
      // Suggest a filename based on language
      const extensions = {
        'javascript': 'js',
        'typescript': 'ts',
        'python': 'py',
        'java': 'java',
        'cpp': 'cpp',
        'c': 'c',
        'css': 'css',
        'html': 'html',
        'json': 'json'
      };
      
      const ext = extensions[language] || 'txt';
      const filename = `code_${Date.now()}.${ext}`;
      
      try {
        const result = await window.electronAPI.saveFileDialog();
        if (!result.canceled) {
          const filePath = result.filePath;
          await onSaveFile(filePath, code);
        }
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    }
  };

  const renderContent = (content) => {
    const parts = extractCodeBlocks(content);
    
    return parts.map((part, index) => {
      if (part.type === 'code') {
        return (
          <div key={index} className="code-block">
            <div className="code-header">
              <span className="code-language">{part.language}</span>
              <div className="code-actions">
                <button
                  className="code-action"
                  onClick={() => handleCodeAction('copy', part.content, part.language)}
                  title="Copy code"
                >
                  <i className="bx bx-copy"></i>
                </button>
                <button
                  className="code-action"
                  onClick={() => handleCodeAction('save', part.content, part.language)}
                  title="Save as file"
                >
                  <i className="bx bx-save"></i>
                </button>
              </div>
            </div>
            <pre className="code-content">
              <code>{part.content}</code>
            </pre>
          </div>
        );
      } else {
        return (
          <div
            key={index}
            className="text-content"
            dangerouslySetInnerHTML={{ __html: formatContent(part.content) }}
          />
        );
      }
    });
  };

  const isUser = message.role === 'user';
  const isError = message.isError;

  return (
    <div className={`chat-message ${isUser ? 'user' : 'assistant'} ${isError ? 'error' : ''}`}>
      <div className="message-header">
        <div className="message-avatar">
          <i className={`bx ${isUser ? 'bx-user' : 'bx-brain'}`}></i>
        </div>
        <div className="message-info">
          <span className="message-role">
            {isUser ? 'You' : 'Fluxion AI'}
          </span>
          <span className="message-time">
            {formatTimestamp(message.timestamp)}
          </span>
        </div>
        {message.usage && (
          <div className="message-usage">
            <span title="Token usage">
              {message.usage.total_tokens} tokens
            </span>
          </div>
        )}
      </div>
      
      <div className="message-content">
        {renderContent(message.content)}
      </div>
      
      {message.content.length > 500 && (
        <button
          className="expand-button"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
}
