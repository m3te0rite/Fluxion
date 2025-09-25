import React, { useState, useEffect, useRef } from 'react';
import './Terminal.css';

export function Terminal({ currentProject }) {
  const [terminals, setTerminals] = useState([{
    id: 1,
    name: 'Terminal 1',
    output: [],
    currentCommand: '',
    isExecuting: false,
    commandHistory: [],
    historyIndex: -1,
    cwd: null
  }]);
  const [activeTerminalId, setActiveTerminalId] = useState(1);
  const [nextTerminalId, setNextTerminalId] = useState(2);
  const inputRef = useRef(null);
  const outputRef = useRef(null);

  const activeTerminal = terminals.find(t => t.id === activeTerminalId) || terminals[0];

  useEffect(() => {
    if (currentProject) {
      addOutput(`Project: ${currentProject.name}`, 'info');
      addOutput(`Path: ${currentProject.path}`, 'info');
      addOutput('', 'info');
      // Update current working directory for all terminals
      setTerminals(prev => prev.map(terminal => ({
        ...terminal,
        cwd: currentProject.path
      })));
    }
  }, [currentProject]);

  useEffect(() => {
    // Auto-scroll to bottom when new output is added
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [activeTerminal?.output]);

  const addOutput = (text, type = 'normal', terminalId = activeTerminalId) => {
    const timestamp = new Date().toLocaleTimeString();
    setTerminals(prev => prev.map(terminal => 
      terminal.id === terminalId 
        ? { ...terminal, output: [...terminal.output, { text, type, timestamp }] }
        : terminal
    ));
  };

  const updateTerminal = (terminalId, updates) => {
    setTerminals(prev => prev.map(terminal => 
      terminal.id === terminalId 
        ? { ...terminal, ...updates }
        : terminal
    ));
  };

  const executeCommand = async (command, terminalId = activeTerminalId) => {
    if (!command.trim()) return;

    const terminal = terminals.find(t => t.id === terminalId);
    if (!terminal) return;

    updateTerminal(terminalId, { isExecuting: true });
    addOutput(`$ ${command}`, 'command', terminalId);
    
    // Add to history
    const newHistory = [...terminal.commandHistory, command];
    updateTerminal(terminalId, { 
      commandHistory: newHistory,
      historyIndex: -1
    });

    try {
      if (window.electronAPI && window.electronAPI.executeCommand) {
        const workingDir = terminal.cwd || currentProject?.path;
        const result = await window.electronAPI.executeCommand(command, workingDir);
        
        if (result.stdout) {
          addOutput(result.stdout, 'stdout', terminalId);
        }
        
        if (result.stderr) {
          addOutput(result.stderr, 'stderr', terminalId);
        }
        
        if (result.code !== 0) {
          addOutput(`Command exited with code ${result.code}`, 'error', terminalId);
        }
        
        // Handle directory changes
        if (command.startsWith('cd ')) {
          const newPath = command.substring(3).trim();
          if (newPath && result.code === 0) {
            // Update terminal's current working directory
            // Note: This is a simplified approach - in a real implementation,
            // you'd want to resolve the path properly
            updateTerminal(terminalId, { cwd: newPath });
          }
        }
      } else {
        // Fallback for development mode
        addOutput(`[Development Mode] Mock execution of: ${command}`, 'stdout', terminalId);
        addOutput('Command completed successfully (mock)', 'stdout', terminalId);
      }
    } catch (error) {
      addOutput(`Error: ${error.message}`, 'error', terminalId);
    } finally {
      updateTerminal(terminalId, { isExecuting: false });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (activeTerminal.currentCommand.trim() && !activeTerminal.isExecuting) {
      executeCommand(activeTerminal.currentCommand);
      updateTerminal(activeTerminalId, { currentCommand: '' });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeTerminal.commandHistory.length > 0) {
        const newIndex = activeTerminal.historyIndex === -1 
          ? activeTerminal.commandHistory.length - 1 
          : Math.max(0, activeTerminal.historyIndex - 1);
        updateTerminal(activeTerminalId, {
          historyIndex: newIndex,
          currentCommand: activeTerminal.commandHistory[newIndex]
        });
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeTerminal.historyIndex !== -1) {
        const newIndex = activeTerminal.historyIndex + 1;
        if (newIndex >= activeTerminal.commandHistory.length) {
          updateTerminal(activeTerminalId, {
            historyIndex: -1,
            currentCommand: ''
          });
        } else {
          updateTerminal(activeTerminalId, {
            historyIndex: newIndex,
            currentCommand: activeTerminal.commandHistory[newIndex]
          });
        }
      }
    }
  };

  const clearTerminal = (terminalId = activeTerminalId) => {
    updateTerminal(terminalId, { output: [] });
  };

  const addNewTerminal = () => {
    const newTerminal = {
      id: nextTerminalId,
      name: `Terminal ${nextTerminalId}`,
      output: [],
      currentCommand: '',
      isExecuting: false,
      commandHistory: [],
      historyIndex: -1,
      cwd: currentProject?.path || null
    };
    setTerminals(prev => [...prev, newTerminal]);
    setActiveTerminalId(nextTerminalId);
    setNextTerminalId(prev => prev + 1);
    
    if (currentProject) {
      addOutput(`Project: ${currentProject.name}`, 'info', nextTerminalId - 1);
      addOutput(`Path: ${currentProject.path}`, 'info', nextTerminalId - 1);
      addOutput('', 'info', nextTerminalId - 1);
    }
  };

  const closeTerminal = (terminalId) => {
    if (terminals.length <= 1) return; // Don't close the last terminal
    
    setTerminals(prev => prev.filter(t => t.id !== terminalId));
    
    if (activeTerminalId === terminalId) {
      const remainingTerminals = terminals.filter(t => t.id !== terminalId);
      setActiveTerminalId(remainingTerminals[0]?.id || terminals[0]?.id);
    }
  };

  const renameTerminal = (terminalId, newName) => {
    updateTerminal(terminalId, { name: newName });
  };

  const isWindows = typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent || '');
  const quickCommands = [
    { label: 'npm install', command: 'npm install', icon: 'bx-package' },
    { label: 'npm start', command: 'npm start', icon: 'bx-play' },
    { label: 'npm test', command: 'npm test', icon: 'bx-test-tube' },
    { label: 'npm run build', command: 'npm run build', icon: 'bx-cog' },
    { label: 'git status', command: 'git status', icon: 'bx-git-branch' },
    { label: 'git add .', command: 'git add .', icon: 'bx-plus' },
    { label: 'git commit', command: 'git commit -m ""', icon: 'bx-check' },
    { label: 'git push', command: 'git push', icon: 'bx-upload' },
    { label: isWindows ? 'dir' : 'ls', command: isWindows ? 'dir' : 'ls', icon: 'bx-list-ul' },
    { label: isWindows ? 'cd' : 'pwd', command: isWindows ? 'cd' : 'pwd', icon: 'bx-current-location' }
  ];

  const runQuickCommand = (command) => {
    updateTerminal(activeTerminalId, { currentCommand: command });
    executeCommand(command);
    updateTerminal(activeTerminalId, { currentCommand: '' });
  };

  return (
    <div className="terminal">
      <div className="terminal-header">
        <div className="terminal-tabs">
          {terminals.map(terminal => (
            <div
              key={terminal.id}
              className={`terminal-tab ${terminal.id === activeTerminalId ? 'active' : ''}`}
              onClick={() => setActiveTerminalId(terminal.id)}
            >
              <span className="tab-name">{terminal.name}</span>
              {terminals.length > 1 && (
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTerminal(terminal.id);
                  }}
                  title="Close Terminal"
                >
                  <i className="bx bx-x"></i>
                </button>
              )}
            </div>
          ))}
          <button
            className="terminal-add-tab"
            onClick={addNewTerminal}
            title="New Terminal"
          >
            <i className="bx bx-plus"></i>
          </button>
        </div>
        <div className="terminal-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => clearTerminal()}
            title="Clear Terminal"
          >
            <i className="bx bx-trash"></i>
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const newName = prompt('Enter terminal name:', activeTerminal.name);
              if (newName && newName.trim()) {
                renameTerminal(activeTerminalId, newName.trim());
              }
            }}
            title="Rename Terminal"
          >
            <i className="bx bx-edit"></i>
          </button>
        </div>
      </div>

      <div className="terminal-output" ref={outputRef}>
        {activeTerminal.output.map((line, index) => (
          <div key={index} className={`terminal-line ${line.type}`}>
            {line.type === 'command' && <span className="prompt">$ </span>}
            <span className="content">{line.text}</span>
            {line.type === 'command' && (
              <span className="timestamp">{line.timestamp}</span>
            )}
          </div>
        ))}
        {activeTerminal.isExecuting && (
          <div className="terminal-line executing">
            <span className="prompt">$ </span>
            <span className="content">{activeTerminal.currentCommand}</span>
            <span className="cursor">█</span>
          </div>
        )}
      </div>

      <div className="terminal-input-area">
        <div className="quick-commands">
          {quickCommands.map((cmd, index) => (
            <button
              key={index}
              className="quick-command"
              onClick={() => runQuickCommand(cmd.command)}
              disabled={activeTerminal.isExecuting}
              title={cmd.label}
            >
              <i className={`bx ${cmd.icon}`}></i>
              <span>{cmd.label}</span>
            </button>
          ))}
        </div>
        
        <form onSubmit={handleSubmit} className="terminal-form">
          <div className="input-line">
            <span className="prompt">$ </span>
            <span className="cwd">{activeTerminal.cwd ? `${activeTerminal.cwd.split(/[\/\\]/).pop()} ` : ''}</span>
            <input
              ref={inputRef}
              type="text"
              value={activeTerminal.currentCommand}
              onChange={(e) => updateTerminal(activeTerminalId, { currentCommand: e.target.value })}
              onKeyDown={handleKeyDown}
              placeholder="Enter command..."
              className="terminal-input"
              disabled={activeTerminal.isExecuting}
              autoComplete="off"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
