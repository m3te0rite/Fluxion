import React, { useState, useEffect } from 'react';
import './StatusBar.css';

export function StatusBar({ currentProject, activeFile, onShowConfig }) {
  const [appVersion, setAppVersion] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    // Get app version
    if (window.electronAPI && window.electronAPI.getAppVersion) {
      window.electronAPI.getAppVersion().then(version => {
        setAppVersion(version);
      });
    } else {
      // Fallback for development mode
      setAppVersion('1.0.0-dev');
    }

    // Update time every second
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getProjectInfo = () => {
    if (!currentProject) return 'No project';
    return `${currentProject.name}`;
  };

  const getFileInfo = () => {
    if (!activeFile) return '';
    return ` • ${activeFile.name}${activeFile.modified ? ' (modified)' : ''}`;
  };

  return (
    <div className="status-bar">
      <div className="status-left">
        <span className="status-item">
          <i className="bx bx-code-alt status-icon"></i>
          Fluxion v{appVersion}
        </span>
        <span className="status-divider">|</span>
        <span className="status-item">
          <i className="bx bx-folder status-icon"></i>
          {getProjectInfo()}{getFileInfo()}
        </span>
      </div>
      
      <div className="status-right">
        <button
          className="status-button"
          onClick={() => {
            const evt = new Event('fluxion-reset-layout');
            window.dispatchEvent(evt);
          }}
          title="Reset panel sizes"
        >
          <i className="bx bx-revision status-icon"></i>
          Reset Layout
        </button>
        <span className="status-divider">|</span>
        <span className="status-item">
          <i className="bx bx-time status-icon"></i>
          {formatTime(currentTime)}
        </span>
        <span className="status-divider">|</span>
        <button
          className="status-button"
          onClick={onShowConfig}
          title="Configure AI Model"
        >
          <i className="bx bx-cog status-icon"></i>
          AI Config
        </button>
      </div>
    </div>
  );
}
