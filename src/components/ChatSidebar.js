import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { ChatHistory } from './ChatHistory';
import { AgentEngine } from './AgentEngine';
import './ChatSidebar.css';

export function ChatSidebar({ currentProject, activeFile, openFiles, onFileSelect, onSaveFile, config }) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showAgent, setShowAgent] = useState(false);
  const [autoApply, setAutoApply] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewItems, setPreviewItems] = useState([]); // [{id, type, targetPath, description, oldContent, newContent, selected, meta}]
  const [lastOpsCount, setLastOpsCount] = useState(0);
  const [lastParsedOps, setLastParsedOps] = useState([]);
  const [toast, setToast] = useState({ visible: false, text: '', timeoutId: null });
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (currentProject) {
      loadChatHistory();
    }
  }, [currentProject]);

  // Load Auto-apply preference from config store
  useEffect(() => {
    (async () => {
      try {
        if (window.electronAPI?.api?.getConfig) {
          const cfg = await window.electronAPI.api.getConfig();
          if (cfg && typeof cfg.ai_auto_apply !== 'undefined') {
            setAutoApply(!!cfg.ai_auto_apply);
          }
        }
      } catch (e) {
        console.warn('Failed to load auto-apply preference', e);
      }
    })();
  }, []);

  // Global keyboard shortcut: Ctrl+Alt+P opens Preview modal (if there are ops)
  useEffect(() => {
    const onKey = async (e) => {
      if (e.ctrlKey && e.altKey && (e.key === 'p' || e.key === 'P')) {
        if (lastParsedOps && lastParsedOps.length) {
          e.preventDefault();
          await openPreviewForOps(lastParsedOps);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lastParsedOps]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // --- Toast helpers ---
  const hideToast = () => {
    setToast(prev => {
      if (prev.timeoutId) clearTimeout(prev.timeoutId);
      return { visible: false, text: '', timeoutId: null };
    });
  };

  const autoHideToast = (ms = 5000) => {
    setToast(prev => {
      if (prev.timeoutId) clearTimeout(prev.timeoutId);
      const id = setTimeout(() => {
        setToast({ visible: false, text: '', timeoutId: null });
      }, ms);
      return { ...prev, timeoutId: id };
    });
  };

  const showPreviewToast = (count) => {
    setToast(prev => ({ ...prev, visible: true, text: `Parsed ${count} change(s).`, timeoutId: prev.timeoutId }));
    autoHideToast(6000);
  };

  const showWriteToast = (paths) => {
    if (!paths || !paths.length) return;
    const uniq = Array.from(new Set(paths.map(p => p.toString())));
    const names = uniq.map(p => p.split(/[/\\]/).pop());
    const preview = names.slice(0, 3).join(', ');
    const extra = names.length > 3 ? ` +${names.length - 3} more` : '';
    const text = `Applied changes to: ${preview}${extra}`;
    setToast(prev => ({ ...prev, visible: true, text, timeoutId: prev.timeoutId }));
    autoHideToast(6000);
  };

  // --- Preview & Apply modal flow ---
  const openPreviewForOps = async (ops) => {
    if (!ops || !Array.isArray(ops) || ops.length === 0) return;
    const items = [];
    for (let idx = 0; idx < ops.length; idx++) {
      const op = ops[idx];
      const type = (op.type || op.action || '').toLowerCase();
      try {
        if (type === 'write' || type === 'create') {
          const p = joinPath(currentProject?.path || '', op.path);
          const existing = await window.electronAPI.api.readFile(p).catch(() => ({}));
          items.push({
            id: idx,
            type,
            targetPath: p,
            description: `Write ${p}`,
            oldContent: existing?.content ?? '',
            newContent: op.content ?? '',
            selected: true,
            meta: { op }
          });
        } else if (type === 'append') {
          const p = joinPath(currentProject?.path || '', op.path);
          const existing = await window.electronAPI.api.readFile(p).catch(() => ({ content: '' }));
          const newContent = (existing.content || '') + (op.content ?? '');
          items.push({
            id: idx,
            type,
            targetPath: p,
            description: `Append to ${p}`,
            oldContent: existing.content || '',
            newContent,
            selected: true,
            meta: { op }
          });
        } else if (type === 'delete') {
          const p = joinPath(currentProject?.path || '', op.path);
          items.push({
            id: idx,
            type,
            targetPath: p,
            description: `Delete ${p}`,
            oldContent: '',
            newContent: '',
            selected: true,
            meta: { op }
          });
        } else if (type === 'rename' || type === 'move') {
          const from = joinPath(currentProject?.path || '', op.oldPath || op.from);
          const to = joinPath(currentProject?.path || '', op.newPath || op.to);
          items.push({
            id: idx,
            type,
            targetPath: to,
            description: `Rename ${from} → ${to}`,
            oldContent: '',
            newContent: '',
            selected: true,
            meta: { op }
          });
        } else if (type === 'mkdir' || type === 'create_folder') {
          const p = joinPath(currentProject?.path || '', op.path);
          items.push({
            id: idx,
            type,
            targetPath: p,
            description: `Create folder ${p}`,
            oldContent: '',
            newContent: '',
            selected: true,
            meta: { op }
          });
        }
      } catch (e) {
        console.error('Preview build failed for op', op, e);
      }
    }
    setPreviewItems(items);
    setPreviewOpen(true);
  };

  const applySelectedPreview = async () => {
    const ops = previewItems.filter(i => i.selected).map(i => i.meta.op);
    setPreviewOpen(false);
    if (ops.length) {
      await applyOps(ops);
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', content: `Applied ${ops.length} change(s) to your workspace.`, timestamp: new Date().toISOString(), isSystem: true }]);
    }
  };

  const loadChatHistory = async () => {
    try {
      // In a real implementation, this would load from a database
      // For now, we'll use localStorage as a simple storage
      const history = localStorage.getItem(`chat_history_${currentProject.path}`);
      if (history) {
        setChatHistory(JSON.parse(history));
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const saveChatHistory = async (newMessage) => {
    try {
      const updatedHistory = [...chatHistory, newMessage];
      setChatHistory(updatedHistory);
      localStorage.setItem(`chat_history_${currentProject.path}`, JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Failed to save chat history:', error);
    }
  };

  const buildContext = () => {
    const context = [];
    
    // Add project context
    if (currentProject) {
      context.push({
        role: 'system',
        content: `Current project: ${currentProject.name} (${currentProject.path})`
      });
    }

    // Add active file context
    if (activeFile) {
      context.push({
        role: 'system',
        content: `Currently open file: ${activeFile.name}\nContent:\n${activeFile.content.substring(0, 2000)}${activeFile.content.length > 2000 ? '...' : ''}`
      });
    }

    // Add open files context
    if (openFiles.length > 0) {
      const openFileNames = openFiles.map(file => file.name).join(', ');
      context.push({
        role: 'system',
        content: `Open files: ${openFileNames}`
      });
    }

    return context;
  };

  // --- Agentic apply: parse ops JSON from model response and apply to disk ---
  const parseOpsFromText = (text) => {
    try {
      // Prefer fenced code blocks; accept json/JSON or no language
      const fenced = Array.from(text.matchAll(/```(?:json)?\n([\s\S]*?)```/gi));
      for (const m of fenced) {
        const inner = (m[1] || '').trim();
        try {
          const obj = JSON.parse(inner);
          if (Array.isArray(obj)) return obj; // top-level ops array
          if (obj && (obj.ops || obj.changes)) return obj.ops || obj.changes;
        } catch (_) { /* try next block */ }
      }
      // Fallback: any fenced block regardless of language
      const anyFenced = Array.from(text.matchAll(/```[a-zA-Z0-9]*\n([\s\S]*?)```/g));
      for (const m of anyFenced) {
        const inner = (m[1] || '').trim();
        try {
          const obj = JSON.parse(inner);
          if (Array.isArray(obj)) return obj;
          if (obj && (obj.ops || obj.changes)) return obj.ops || obj.changes;
        } catch (_) {}
      }
      // Naked top-level array anywhere in the text
      const arrayMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (arrayMatch) {
        try {
          const arr = JSON.parse(arrayMatch[0]);
          if (Array.isArray(arr)) return arr;
        } catch (_) {}
      }
      // Last resort: brace-balanced object containing "ops"
      const opsIdx = text.indexOf('"ops"');
      if (opsIdx !== -1) {
        let start = text.lastIndexOf('{', opsIdx);
        if (start !== -1) {
          let depth = 0;
          for (let i = start; i < text.length; i++) {
            const ch = text[i];
            if (ch === '{') depth++;
            else if (ch === '}') {
              depth--;
              if (depth === 0) {
                const candidate = text.slice(start, i + 1);
                try {
                  const obj = JSON.parse(candidate);
                  if (obj && (obj.ops || obj.changes)) return obj.ops || obj.changes;
                } catch (_) {}
                break;
              }
            }
          }
        }
      }
    } catch (_) {}
    return null;
  };

  const ensureDirname = (p) => {
    if (!p) return '';
    const parts = p.split(/[/\\]/);
    parts.pop();
    const sep = p.includes('\\') ? '\\' : '/';
    return parts.join(sep);
  };

  const isAbsolutePath = (p) => /^(?:[a-zA-Z]:\\|\\\\|\/)/.test(p);
  const joinPath = (base, sub) => {
    const isWin = base.includes('\\') || /[a-zA-Z]:\\/.test(base);
    const sep = isWin ? '\\' : '/';
    const clean = (s) => s.replace(/[\\/]+/g, sep);
    if (isAbsolutePath(sub)) {
      // If absolute but outside workspace, remap into workspace root using basename
      const baseLower = (base || '').toLowerCase();
      const subClean = clean(sub);
      const subLower = subClean.toLowerCase();
      if (base && subLower.startsWith(baseLower)) return subClean;
      const baseName = subClean.split(sep).pop();
      return clean(base.replace(/[\\/]+$/, '') + sep + baseName);
    }
    const trimmed = sub.replace(/^([\\/]+)/, '');
    return clean(base.replace(/[\\/]+$/, '') + sep + trimmed);
  };

  const applyOps = async (ops) => {
    if (!ops || !Array.isArray(ops)) return;
    const touched = [];
    for (const op of ops) {
      const type = (op.type || op.action || '').toLowerCase();
      try {
        const targetPath = op.path ? joinPath(currentProject?.path || '', op.path) : null;
        if (type === 'write' || type === 'create') {
          if (!targetPath) continue;
          await window.electronAPI.api.writeFile(targetPath, op.content ?? '');
          // Open the file in editor if available
          onFileSelect && onFileSelect(targetPath);
          touched.push(targetPath);
        } else if (type === 'append') {
          if (!targetPath) continue;
          const existing = await window.electronAPI.api.readFile(targetPath);
          const newContent = (existing.content || '') + (op.content ?? '');
          await window.electronAPI.api.writeFile(targetPath, newContent);
          touched.push(targetPath);
        } else if (type === 'delete') {
          if (!targetPath) continue;
          await window.electronAPI.api.deletePath(targetPath);
          touched.push(targetPath);
        } else if (type === 'rename' || type === 'move') {
          const from = op.oldPath || op.from;
          const to = op.newPath || op.to;
          if (!from || !to) continue;
          const fromAbs = joinPath(currentProject?.path || '', from);
          const toAbs = joinPath(currentProject?.path || '', to);
          await window.electronAPI.api.renamePath(fromAbs, toAbs);
          touched.push(fromAbs);
          touched.push(toAbs);
        } else if (type === 'mkdir' || type === 'create_folder') {
          if (!targetPath) continue;
          await window.electronAPI.api.createFolder(targetPath);
          touched.push(targetPath);
        }
      } catch (e) {
        console.error('Failed to apply op', op, e);
      }
    }
    try {
      window.dispatchEvent(new CustomEvent('fluxion:fs-changed', { detail: { paths: touched } }));
    } catch (_) {}
    // Notify user with a write-complete toast
    showWriteToast(touched);
  };

  const sendMessage = async (message) => {
    if (!message.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      if (window.electronAPI && window.electronAPI.api) {
        const context = buildContext();
        // Nudge model to return JSON ops we can apply automatically
        const instruct = `${message}\n\nIf you want to modify files, include a JSON block in a fenced code block marked as json with an array 'ops'. Each op: {type: 'write'|'append'|'delete'|'rename'|'mkdir', path: string, content?: string, oldPath?: string, newPath?: string}. Provide your explanation above; put only the JSON in the code block.\nIMPORTANT: Use paths RELATIVE to the project root (${currentProject?.path || 'PROJECT_ROOT'}) unless a file already exists with an absolute path in the context.`;
        const response = await window.electronAPI.api.chat(instruct, context, config.modelConfig?.model);

        if (response.error) {
          throw new Error(response.error);
        }

        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: response.response,
          timestamp: new Date().toISOString(),
          usage: response.usage
        };

        setMessages(prev => [...prev, assistantMessage]);
        const ops = parseOpsFromText(assistantMessage.content);
        const count = Array.isArray(ops) ? ops.length : 0;
        setLastOpsCount(count);
        setLastParsedOps(ops || []);
        if (count) showPreviewToast(count);
        if (ops && ops.length) {
          if (autoApply) {
            await applyOps(ops);
            setMessages(prev => [...prev, { id: Date.now() + 2, role: 'assistant', content: `Applied ${ops.length} change(s) to your workspace.`, timestamp: new Date().toISOString(), isSystem: true }]);
          } else {
            await openPreviewForOps(ops);
          }
        }
        await saveChatHistory({ user: userMessage, assistant: assistantMessage });
      } else {
        // Fallback for development mode
        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: `[Development Mode] I received your message: "${message}". In the full Electron app, I would process this with the configured AI model.`,
          timestamp: new Date().toISOString(),
          usage: { total_tokens: 50 }
        };

        setMessages(prev => [...prev, assistantMessage]);
        await saveChatHistory({ user: userMessage, assistant: assistantMessage });
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error.message}. Please check your API configuration.`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  const loadHistoryItem = (historyItem) => {
    setMessages([historyItem.user, historyItem.assistant]);
    setShowHistory(false);
  };

  const executeAgent = async (agentType, prompt) => {
    if (!activeFile) {
      alert('Please open a file to use agent mode');
      return;
    }

    setIsLoading(true);
    try {
      if (window.electronAPI && window.electronAPI.api) {
        const context = buildContext();
        const agentPrompt = `${prompt}\n\nFile: ${activeFile.name}\nContent:\n${activeFile.content}\n\nIf you want to modify files, include a JSON fenced code block (json) with an array 'ops' as described earlier. Use paths RELATIVE to the project root (${currentProject?.path || 'PROJECT_ROOT'}) unless the path must be absolute.`;
        
        const response = await window.electronAPI.api.chat(agentPrompt, context, config.modelConfig?.model);

        if (response.error) {
          throw new Error(response.error);
        }

        const assistantMessage = {
          id: Date.now(),
          role: 'assistant',
          content: response.response,
          timestamp: new Date().toISOString(),
          usage: response.usage,
          isAgent: true
        };

        setMessages(prev => [...prev, assistantMessage]);
        if (autoApply) {
          const ops = parseOpsFromText(assistantMessage.content);
          await applyOps(ops);
        }
        setShowAgent(false);
      } else {
        // Fallback for development mode
        const assistantMessage = {
          id: Date.now(),
          role: 'assistant',
          content: `[Development Mode] Agent executed: ${agentType}\n\nPrompt: ${prompt}\n\nFile: ${activeFile.name}\n\nIn the full Electron app, this would process the file with the configured AI model.`,
          timestamp: new Date().toISOString(),
          usage: { total_tokens: 100 },
          isAgent: true
        };

        setMessages(prev => [...prev, assistantMessage]);
        setShowAgent(false);
      }
    } catch (error) {
      console.error('Agent execution error:', error);
      const errorMessage = {
        id: Date.now(),
        role: 'assistant',
        content: `Agent execution failed: ${error.message}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const getProjectName = () => {
    return currentProject ? currentProject.name : 'No Project';
  };

  return (
    <div className="chat-sidebar">
      <div className="chat-header">
        <div className="chat-title">
          <h3><i className="bx bx-brain"></i> Fluxion AI</h3>
          <span className="project-name">{getProjectName()}</span>
        </div>
        <div className="chat-actions">
          <label className="toggle-label" title="Auto-apply AI file changes">
            <input type="checkbox" checked={autoApply} onChange={async (e) => {
              const v = e.target.checked;
              setAutoApply(v);
              try {
                if (window.electronAPI?.api?.setConfig) {
                  await window.electronAPI.api.setConfig('ai_auto_apply', v);
                }
              } catch (err) {
                console.warn('Failed to persist auto-apply preference', err);
              }
            }} />
            <span style={{ marginLeft: 6 }}>Auto-apply</span>
          </label>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setPreviewOpen(true)}
            title={lastOpsCount ? `Preview last ${lastOpsCount} change(s)` : 'Preview changes (no recent changes)'}
            disabled={!lastOpsCount}
          >
            <i className="bx bx-diff"></i>
            {lastOpsCount > 0 && (
              <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.85 }}>{lastOpsCount}</span>
            )}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowAgent(!showAgent)}
            title="Agent Mode"
          >
            <i className="bx bx-bot"></i>
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowHistory(!showHistory)}
            title="Chat History"
          >
            <i className="bx bx-history"></i>
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={clearChat}
            title="Clear Chat"
          >
            <i className="bx bx-trash"></i>
          </button>
        </div>
      </div>

      {showHistory ? (
        <ChatHistory
          history={chatHistory}
          onLoadItem={loadHistoryItem}
          onClose={() => setShowHistory(false)}
        />
      ) : showAgent ? (
        <AgentEngine
          onExecuteAgent={executeAgent}
          isLoading={isLoading}
        />
      ) : (
        <>
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <div className="welcome-content">
                  <h4>Welcome to Fluxion AI!</h4>
                  <p>I'm your intelligent coding assistant. I can help you with:</p>
                  <ul>
                    <li>Code analysis and explanation</li>
                    <li>Refactoring and optimization</li>
                    <li>Writing tests and documentation</li>
                    <li>Debugging and problem solving</li>
                    <li>Project structure and best practices</li>
                  </ul>
                  <p>What would you like to work on today?</p>
                </div>
              </div>
            ) : (
              messages.map(message => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  onFileSelect={onFileSelect}
                  onSaveFile={onSaveFile}
                />
              ))
            )}
            {isLoading && (
              <div className="chat-loading">
                <i className="bx bx-loader-alt bx-spin"></i>
                <span>Fluxion is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <ChatInput
            onSendMessage={sendMessage}
            disabled={isLoading}
            placeholder="Ask me anything about your code..."
          />
        </>
      )}

      {toast.visible && (
        <div
          className="toast"
          style={{ position: 'fixed', bottom: 24, right: 24, background: '#1e1e1e', color: '#fff', border: '1px solid #333', borderRadius: 8, padding: '10px 14px', zIndex: 3500, boxShadow: '0 6px 20px rgba(0,0,0,0.35)' }}
          onMouseEnter={() => { if (toast.timeoutId) { clearTimeout(toast.timeoutId); } }}
          onMouseLeave={() => autoHideToast(4000)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <i className="bx bx-info-circle" style={{ color: '#61dafb' }}></i>
            <span>{toast.text}</span>
            <div style={{ marginLeft: 12 }}>
              <button className="btn btn-primary btn-sm" onClick={async () => { hideToast(); if (lastParsedOps?.length) await openPreviewForOps(lastParsedOps); }}>Open Preview</button>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={hideToast} title="Dismiss" style={{ marginLeft: 8 }}>
              <i className="bx bx-x"></i>
            </button>
          </div>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 6 }}>Tip: Press Ctrl+Alt+P to open Preview.</div>
        </div>
      )}
    </div>
  );
}
