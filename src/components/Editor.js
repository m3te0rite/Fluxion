import React, { useState, useEffect } from 'react';
import MonacoEditor from '@monaco-editor/react';
import './Editor.css';

export function Editor({ files, activeFile, onFileSelect, onFileClose, onFileSave, onContentChange, onSaveAll }) {
  const [editorValue, setEditorValue] = useState('');
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    if (activeFile) {
      setEditorValue(activeFile.content || '');
      setIsModified(activeFile.modified || false);
    } else {
      setEditorValue('');
      setIsModified(false);
    }
  }, [activeFile]);

  useEffect(() => {
    const handler = (e) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      if (isCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey) {
          onSaveAll && onSaveAll();
        } else {
          handleSave();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeFile, editorValue, isModified, files]);

  const handleEditorChange = (value) => {
    setEditorValue(value);
    setIsModified(true);
    if (activeFile) {
      onContentChange(activeFile.path, value);
    }
  };

  const handleSave = async () => {
    if (activeFile && isModified) {
      const success = await onFileSave(activeFile.path, editorValue);
      if (success) {
        setIsModified(false);
      }
    }
  };

  const getLanguageFromPath = (filePath) => {
    const ext = filePath.split('.').pop()?.toLowerCase();
    const languageMap = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'h': 'c',
      'css': 'css',
      'html': 'html',
      'json': 'json',
      'md': 'markdown',
      'yml': 'yaml',
      'yaml': 'yaml',
      'xml': 'xml',
      'txt': 'plaintext'
    };
    return languageMap[ext] || 'plaintext';
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const iconMap = {
      'js': 'bx-file-blank',
      'jsx': 'bx-file-blank',
      'ts': 'bx-file-blank',
      'tsx': 'bx-file-blank',
      'py': 'bx-file-blank',
      'java': 'bx-file-blank',
      'cpp': 'bx-file-blank',
      'c': 'bx-file-blank',
      'h': 'bx-file-blank',
      'css': 'bx-file-blank',
      'html': 'bx-file-blank',
      'json': 'bx-file-blank',
      'md': 'bx-file-blank',
      'yml': 'bx-file-blank',
      'yaml': 'bx-file-blank',
      'xml': 'bx-file-blank',
      'txt': 'bx-file-blank'
    };
    return iconMap[ext] || 'bx-file-blank';
  };

  if (!activeFile) {
    return (
      <div className="editor-container">
        <div className="editor-empty">
          <div className="empty-content">
            <h2>No file selected</h2>
            <p>Open a file from the explorer to start editing</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <div className="editor-tabs">
        {files.map(file => (
          <div
            key={file.path}
            className={`editor-tab ${file === activeFile ? 'active' : ''} ${file.modified ? 'modified' : ''}`}
            onClick={() => onFileSelect(file)}
          >
            <i className={`bx ${getFileIcon(file.name)} tab-icon`}></i>
            <span className="tab-name">{file.name}</span>
            <button
              className="tab-close"
              onClick={(e) => {
                e.stopPropagation();
                onFileClose(file.path);
              }}
            >
              <i className="bx bx-x"></i>
            </button>
          </div>
        ))}
      </div>
      
      <div className="editor-toolbar">
        <div className="toolbar-left">
          <span className="file-info">
            <i className={`bx ${getFileIcon(activeFile.name)}`}></i> {activeFile.name}
            {isModified && <i className="bx bx-circle modified-indicator"></i>}
          </span>
        </div>
        <div className="toolbar-right">
          <button
            className="btn btn-primary btn-sm"
            onClick={handleSave}
            disabled={!isModified}
          >
            <i className="bx bx-save"></i>
            Save
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onSaveAll && onSaveAll()}
            disabled={!files.some(f => f.modified)}
            title="Save All (Ctrl+Shift+S)"
            style={{ marginLeft: 8 }}
          >
            <i className="bx bx-save"></i>
            Save All
          </button>
        </div>
      </div>
      
      <div className="editor-content">
        <MonacoEditor
          height="100%"
          language={getLanguageFromPath(activeFile.path)}
          value={editorValue}
          onChange={handleEditorChange}
          theme="vs-dark"
          options={{
            fontSize: 14,
            lineNumbers: 'on',
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: 'on',
            tabSize: 2,
            insertSpaces: true,
            renderWhitespace: 'selection',
            bracketPairColorization: { enabled: true },
            guides: {
              bracketPairs: true,
              indentation: true
            }
          }}
        />
      </div>
    </div>
  );
}
