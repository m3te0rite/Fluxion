import React, { useState, useEffect } from 'react';
import './GitStatus.css';

export function GitStatus({ currentProject }) {
  const [gitStatus, setGitStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [branch, setBranch] = useState('main');
  const [changes, setChanges] = useState([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (currentProject) {
      checkGitStatus();
    }
  }, [currentProject]);

  const checkGitStatus = async () => {
    setLoading(true);
    try {
      if (window.electronAPI && window.electronAPI.executeCommand) {
        // Check if it's a git repository
        const gitCheck = await window.electronAPI.executeCommand('git rev-parse --is-inside-work-tree', currentProject.path);
        
        if (gitCheck.code === 0) {
          // Get current branch
          const branchResult = await window.electronAPI.executeCommand('git branch --show-current', currentProject.path);
          if (branchResult.code === 0 && branchResult.stdout.trim()) {
            setBranch(branchResult.stdout.trim());
          }

          // Get git status
          const statusResult = await window.electronAPI.executeCommand('git status --porcelain', currentProject.path);
          if (statusResult.code === 0) {
            const statusLines = statusResult.stdout.trim().split('\n').filter(line => line);
            const parsedChanges = statusLines.map(line => {
              const status = line.substring(0, 2);
              const file = line.substring(3);
              return {
                file,
                status: getGitStatusType(status),
                statusCode: status
              };
            });
            setChanges(parsedChanges);
            setGitStatus('clean');
          }
        } else {
          setGitStatus('not-git');
        }
      } else {
        // Mock git status for development
        setGitStatus('clean');
        setBranch('main');
        setChanges([
          { file: 'src/components/Terminal.js', status: 'modified', statusCode: ' M' },
          { file: 'src/components/FileTree.js', status: 'modified', statusCode: ' M' },
          { file: 'src/components/GitStatus.js', status: 'added', statusCode: 'A ' }
        ]);
      }
    } catch (error) {
      console.error('Failed to check git status:', error);
      setGitStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const getGitStatusType = (statusCode) => {
    const firstChar = statusCode[0];
    const secondChar = statusCode[1];

    if (firstChar === 'A' || secondChar === 'A') return 'added';
    if (firstChar === 'M' || secondChar === 'M') return 'modified';
    if (firstChar === 'D' || secondChar === 'D') return 'deleted';
    if (firstChar === 'R') return 'renamed';
    if (firstChar === '?' && secondChar === '?') return 'untracked';
    return 'unknown';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'added': return 'bx-plus';
      case 'modified': return 'bx-edit';
      case 'deleted': return 'bx-minus';
      case 'renamed': return 'bx-rename';
      case 'untracked': return 'bx-question-mark';
      default: return 'bx-file';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'added': return '#4caf50';
      case 'modified': return '#ff9800';
      case 'deleted': return '#f44747';
      case 'renamed': return '#2196f3';
      case 'untracked': return '#9c27b0';
      default: return '#8c8c8c';
    }
  };

  const handleGitCommand = async (command) => {
    try {
      if (window.electronAPI && window.electronAPI.executeCommand) {
        const result = await window.electronAPI.executeCommand(command, currentProject.path);
        if (result.code === 0) {
          await checkGitStatus(); // Refresh status
        } else {
          console.error('Git command failed:', result.stderr);
        }
      } else {
        console.log(`Mock git command: ${command}`);
        // Mock success
        await checkGitStatus();
      }
    } catch (error) {
      console.error('Git command error:', error);
    }
  };

  const stageFile = (file) => {
    handleGitCommand(`git add "${file}"`);
  };

  const unstageFile = (file) => {
    handleGitCommand(`git reset HEAD "${file}"`);
  };

  const stageAllChanges = () => {
    handleGitCommand('git add .');
  };

  const commitChanges = () => {
    const message = prompt('Enter commit message:');
    if (message && message.trim()) {
      handleGitCommand(`git commit -m "${message.trim()}"`);
    }
  };

  const pushChanges = () => {
    handleGitCommand('git push');
  };

  const pullChanges = () => {
    handleGitCommand('git pull');
  };

  if (!currentProject || gitStatus === 'not-git') {
    return null;
  }

  if (gitStatus === 'error') {
    return (
      <div className="git-status error">
        <div className="git-header">
          <i className="bx bx-error-circle"></i>
          <span>Git Error</span>
        </div>
      </div>
    );
  }

  return (
    <div className="git-status">
      <div className="git-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="git-info">
          <i className="bx bx-git-branch"></i>
          <span className="branch-name">{branch}</span>
          {changes.length > 0 && (
            <span className="changes-count">{changes.length}</span>
          )}
        </div>
        <div className="git-actions">
          {!loading && (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  checkGitStatus();
                }}
                title="Refresh Git Status"
              >
                <i className="bx bx-refresh"></i>
              </button>
              <button
                className="expand-toggle"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                <i className={`bx ${isExpanded ? 'bx-chevron-up' : 'bx-chevron-down'}`}></i>
              </button>
            </>
          )}
          {loading && <i className="bx bx-loader-alt bx-spin"></i>}
        </div>
      </div>

      {isExpanded && (
        <div className="git-content">
          {changes.length > 0 && (
            <>
              <div className="git-toolbar">
                <button
                  className="btn btn-sm btn-primary"
                  onClick={stageAllChanges}
                  title="Stage All Changes"
                >
                  <i className="bx bx-plus"></i>
                  Stage All
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={commitChanges}
                  title="Commit Changes"
                >
                  <i className="bx bx-check"></i>
                  Commit
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={pushChanges}
                  title="Push Changes"
                >
                  <i className="bx bx-upload"></i>
                  Push
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={pullChanges}
                  title="Pull Changes"
                >
                  <i className="bx bx-download"></i>
                  Pull
                </button>
              </div>

              <div className="changes-list">
                <h4>Changes ({changes.length})</h4>
                {changes.map((change, index) => (
                  <div key={index} className="change-item">
                    <div className="change-info">
                      <i 
                        className={`bx ${getStatusIcon(change.status)} change-icon`}
                        style={{ color: getStatusColor(change.status) }}
                      ></i>
                      <span className="change-file">{change.file}</span>
                      <span className="change-status">{change.status}</span>
                    </div>
                    <div className="change-actions">
                      {change.statusCode[0] === ' ' ? (
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => stageFile(change.file)}
                          title="Stage File"
                        >
                          <i className="bx bx-plus"></i>
                        </button>
                      ) : (
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => unstageFile(change.file)}
                          title="Unstage File"
                        >
                          <i className="bx bx-minus"></i>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {changes.length === 0 && (
            <div className="no-changes">
              <i className="bx bx-check-circle"></i>
              <p>Working tree clean</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
