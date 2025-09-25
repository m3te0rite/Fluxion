import React from 'react';
import './WelcomeScreen.css';

export function WelcomeScreen({ onNewProject, onOpenFile, onShowConfig }) {
  return (
    <div className="welcome-screen">
      <div className="welcome-content">
        <div className="welcome-header">
          <h1 className="welcome-title">
            <i className="bx bx-code-alt welcome-logo"></i>
            Fluxion
          </h1>
          <p className="welcome-subtitle">Where code flows with intelligence</p>
        </div>

        <div className="welcome-actions">
          <button className="btn btn-primary welcome-action" onClick={onNewProject}>
            <i className="bx bx-folder-open"></i>
            Open Project Folder
          </button>
          
          <button className="btn btn-secondary welcome-action" onClick={onOpenFile}>
            <i className="bx bx-file"></i>
            Open File
          </button>
          
          <button className="btn btn-ghost welcome-action" onClick={onShowConfig}>
            <i className="bx bx-cog"></i>
            Configure AI Model
          </button>
        </div>

        <div className="welcome-features">
          <h3>Key Features</h3>
          <div className="feature-grid">
            <div className="feature-item">
              <i className="bx bx-brain feature-icon"></i>
              <div>
                <h4>AI-Powered Chat</h4>
                <p>Intelligent coding assistant with full codebase awareness</p>
              </div>
            </div>
            
            <div className="feature-item">
              <i className="bx bx-cog feature-icon"></i>
              <div>
                <h4>Agent Mode</h4>
                <p>Automated code refactoring, testing, and analysis</p>
              </div>
            </div>
            
            <div className="feature-item">
              <i className="bx bx-plug feature-icon"></i>
              <div>
                <h4>Model Flexibility</h4>
                <p>Choose your AI model and provider via OpenRouter</p>
              </div>
            </div>
            
            <div className="feature-item">
              <i className="bx bx-save feature-icon"></i>
              <div>
                <h4>Persistent History</h4>
                <p>Chat history and project context saved per project</p>
              </div>
            </div>
          </div>
        </div>

        <div className="welcome-footer">
          <p>Ready to start coding with AI assistance?</p>
        </div>
      </div>
    </div>
  );
}
