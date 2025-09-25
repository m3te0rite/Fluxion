import React, { useState, useEffect, useRef } from 'react';
import './FileTree.css';

export function FileTree({ projectPath, onFileSelect, onNewProject, onOpenFile }) {
  const [files, setFiles] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState(null);
  const [clipboard, setClipboard] = useState(null); // { type: 'copy'|'cut', path, name, isDir }
  const contextMenuRef = useRef(null);
  const [namePrompt, setNamePrompt] = useState({ open: false, title: '', defaultValue: '', value: '', resolve: null, reject: null });

  const askName = (title, defaultValue) => {
    return new Promise((resolve, reject) => {
      setNamePrompt({ open: true, title, defaultValue, value: defaultValue || '', resolve, reject });
    });
  };

  const closeNamePrompt = () => setNamePrompt(prev => ({ ...prev, open: false }));

  const submitNamePrompt = () => {
    const val = (namePrompt.value || '').trim();
    if (namePrompt.resolve) namePrompt.resolve(val);
    closeNamePrompt();
  };

  const openBlankContextMenu = (event) => {
    if (!projectPath) return;
    // Only if the click wasn't on a file item
    const inItem = event.target.closest && event.target.closest('.file-item');
    if (inItem) return; // item handler will open its own menu
    event.preventDefault();
    event.stopPropagation();
    const rootName = projectPath.split('/').pop() || projectPath.split('\\').pop();
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      file: { path: projectPath, type: 'folder', name: rootName }
    });
  };

  useEffect(() => {
    if (projectPath) {
      loadProjectFiles();
    }
  }, [projectPath]);

  useEffect(() => {
    // Filter files based on search term
    if (searchTerm) {
      const filtered = filterFiles(files, searchTerm.toLowerCase());
      setFilteredFiles(filtered);
    } else {
      setFilteredFiles(files);
    }
  }, [files, searchTerm]);

  useEffect(() => {
    // Close context menu when clicking outside
    const handleClickOutside = (event) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target)) {
        setContextMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    const onFsChanged = () => {
      if (projectPath) {
        loadProjectFiles();
      }
    };
    window.addEventListener('fluxion:fs-changed', onFsChanged);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('fluxion:fs-changed', onFsChanged);
    };
  }, []);

  const loadProjectFiles = async () => {
    setLoading(true);
    try {
      setError(null);
      if (!window.electronAPI || !window.electronAPI.api || !window.electronAPI.api.getFileTree) {
        throw new Error('Backend API is unavailable.');
      }
      const response = await window.electronAPI.api.getFileTree(projectPath);
      if (response.error) throw new Error(response.error);
      setFiles(response.files || []);
    } catch (error) {
      console.error('Failed to load project files:', error);
      setError(error.message || 'Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const filterFiles = (fileList, searchTerm) => {
    const filtered = [];
    
    for (const file of fileList) {
      if (file.name.toLowerCase().includes(searchTerm)) {
        filtered.push(file);
      } else if (file.type === 'folder' && file.children) {
        const filteredChildren = filterFiles(file.children, searchTerm);
        if (filteredChildren.length > 0) {
          filtered.push({
            ...file,
            children: filteredChildren
          });
        }
      }
    }
    
    return filtered;
  };

  const toggleFolder = (folderPath) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderPath)) {
        newSet.delete(folderPath);
      } else {
        newSet.add(folderPath);
      }
      return newSet;
    });
  };

  const handleContextMenu = (event, file) => {
    event.preventDefault();
    event.stopPropagation();
    
    setSelectedFile(file);
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      file
    });
  };

  const handleFileOperation = async (operation, file) => {
    setContextMenu(null);
    
    try {
      switch (operation) {
        case 'copy':
          setClipboard({ type: 'copy', path: file.path, name: file.name, isDir: file.type === 'folder' });
          break;
        case 'cut':
          setClipboard({ type: 'cut', path: file.path, name: file.name, isDir: file.type === 'folder' });
          break;
        case 'paste': {
          if (!clipboard) return;
          // Determine destination base
          const base = file.type === 'folder' ? file.path : (file.path.split(/[/\\]/).slice(0, -1).join(file.path.includes('\\') ? '\\' : '/'));
          const sep = base.includes('\\') ? '\\' : '/';
          // Resolve a non-colliding name
          const destName = await resolvePasteName(base, clipboard.name, sep);
          const destPath = `${base}${sep}${destName}`;
          if (clipboard.type === 'copy') {
            if (window.electronAPI?.api?.copyPath) {
              const res = await window.electronAPI.api.copyPath(clipboard.path, destPath);
              if (res.error) throw new Error(res.error);
            }
          } else if (clipboard.type === 'cut') {
            if (window.electronAPI?.api?.renamePath) {
              const res = await window.electronAPI.api.renamePath(clipboard.path, destPath);
              if (res.error) throw new Error(res.error);
            }
            setClipboard(null);
          }
          await loadProjectFiles();
          break;
        }
        case 'rename':
          {
          const newName = await askName('Enter new name', file.name);
          if (newName && newName !== file.name) {
            const sep = file.path.includes('\\') ? '\\' : '/';
            const parts = file.path.split(/[/\\]/);
            parts.pop();
            const newPath = `${parts.join(sep)}${sep}${newName}`;
            if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.renamePath) {
              const res = await window.electronAPI.api.renamePath(file.path, newPath);
              if (res.error) throw new Error(res.error);
            }
            await loadProjectFiles();
          }
          break;
          }
          
        case 'delete':
          if (confirm(`Are you sure you want to delete ${file.name}?`)) {
            if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.deletePath) {
              const res = await window.electronAPI.api.deletePath(file.path);
              if (res.error) throw new Error(res.error);
            }
            await loadProjectFiles();
          }
          break;
          
        case 'reveal':
          if (window.electronAPI?.revealInFolder) {
            await window.electronAPI.revealInFolder(file.path);
          }
          break;
        
        case 'openTerminal': {
          const cwd = file.type === 'folder' ? file.path : (file.path.split(/[/\\]/).slice(0, -1).join(file.path.includes('\\') ? '\\' : '/'));
          if (window.electronAPI?.openExternalTerminal) {
            await window.electronAPI.openExternalTerminal(cwd);
          }
          break;
        }
        
        case 'copyPath': {
          if (navigator.clipboard) await navigator.clipboard.writeText(file.path);
          break;
        }
        case 'copyRelative': {
          const rel = getRelativePath(projectPath, file.path);
          if (navigator.clipboard) await navigator.clipboard.writeText(rel);
          break;
        }
        case 'findInFolder': {
          // Scope search by folder name as a hint
          setSearchTerm('');
          if (file.type === 'folder') {
            expandedFolders.add(file.path);
            setExpandedFolders(new Set(expandedFolders));
          }
          break;
        }
        case 'copy':
          // Copy file path to clipboard
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(file.path);
          }
          break;
          
        case 'newFile': {
          let fileName = await askName('Enter file name', 'untitled.txt');
          fileName = (fileName || 'untitled.txt').trim();
          if (!fileName) fileName = 'untitled.txt';
          const base = file.type === 'folder' ? file.path : (file.path.split(/[/\\]/).slice(0, -1).join(file.path.includes('\\') ? '\\' : '/'));
          const sep = base.includes('\\') ? '\\' : '/';
          const target = `${base}${sep}${fileName}`;
          if (window.electronAPI?.api?.createFile) {
            const res = await window.electronAPI.api.createFile(target, '');
            if (res.error) throw new Error(res.error);
          }
          await loadProjectFiles();
          // Auto-select and open the newly created file
          setSelectedFile({ path: target, name: fileName, type: 'file' });
          onFileSelect && onFileSelect(target);
          break;
        }
          
        case 'newFolder': {
          let folderName = await askName('Enter folder name', 'New Folder');
          folderName = (folderName || 'New Folder').trim();
          if (!folderName) folderName = 'New Folder';
          const base = file.type === 'folder' ? file.path : (file.path.split(/[/\\]/).slice(0, -1).join(file.path.includes('\\') ? '\\' : '/'));
          const sep = base.includes('\\') ? '\\' : '/';
          const target = `${base}${sep}${folderName}`;
          if (window.electronAPI?.api?.createFolder) {
            const res = await window.electronAPI.api.createFolder(target);
            if (res.error) throw new Error(res.error);
          }
          await loadProjectFiles();
          // Expand the parent folder so the new folder is visible
          const newSet = new Set(expandedFolders);
          newSet.add(base);
          setExpandedFolders(newSet);
          break;
        }
          
        default:
          break;
      }
    } catch (error) {
      console.error('File operation failed:', error);
      alert(`Operation failed: ${error.message || error}`);
    }
  };

  const getRelativePath = (root, target) => {
    if (!root) return target;
    const isWin = root.includes('\\') || target.includes('\\');
    const sep = isWin ? '\\' : '/';
    const rootParts = root.split(/[/\\]/).filter(Boolean);
    const targetParts = target.split(/[/\\]/).filter(Boolean);
    let i = 0;
    while (i < rootParts.length && i < targetParts.length && rootParts[i].toLowerCase() === targetParts[i].toLowerCase()) i++;
    const up = new Array(rootParts.length - i).fill('..');
    const down = targetParts.slice(i);
    const rel = [...up, ...down].join(sep) || '.';
    return rel;
  };

  const pathJoin = (base, name, sep) => (base.endsWith(sep) ? base + name : base + sep + name);

  const resolvePasteName = async (base, name, sep) => {
    // If no conflict, use name; otherwise append ' - Copy', ' - Copy (n)'
    const exists = async (p) => {
      try {
        const res = await window.electronAPI.api.readFile(p); // works only for files; try tree lookup fallback
        return !res.error;
      } catch (_) {
        // try to see if directory exists by asking tree for parent and checking children
        try {
          const t = await window.electronAPI.api.getFileTree(base);
          return (t.files || []).some(f => f.path === p);
        } catch (_) { return false; }
      }
    };
    const extMatch = name.match(/^(.*?)(\.[^.]*)?$/);
    const stem = extMatch?.[1] ?? name;
    const ext = extMatch?.[2] ?? '';
    let candidate = name;
    let idx = 0;
    while (await exists(pathJoin(base, candidate, sep))) {
      idx++;
      candidate = idx === 1 ? `${stem} - Copy${ext}` : `${stem} - Copy (${idx})${ext}`;
      if (idx > 50) break; // avoid infinite
    }
    return candidate;
  };

  const getFileIcon = (fileName, type) => {
    if (type === 'folder') {
      return 'bx-folder';
    }
    
    const ext = fileName.split('.').pop()?.toLowerCase();
    const iconMap = {
      'js': 'bx-code-alt',
      'jsx': 'bx-code-alt',
      'ts': 'bx-code-alt',
      'tsx': 'bx-code-alt',
      'py': 'bx-code-alt',
      'java': 'bx-code-alt',
      'cpp': 'bx-code-alt',
      'c': 'bx-code-alt',
      'h': 'bx-code-alt',
      'css': 'bx-code-alt',
      'scss': 'bx-code-alt',
      'sass': 'bx-code-alt',
      'html': 'bx-code-alt',
      'json': 'bx-data',
      'md': 'bx-file-doc',
      'yml': 'bx-data',
      'yaml': 'bx-data',
      'xml': 'bx-data',
      'txt': 'bx-file-doc',
      'pdf': 'bx-file-pdf',
      'png': 'bx-image',
      'jpg': 'bx-image',
      'jpeg': 'bx-image',
      'gif': 'bx-image',
      'svg': 'bx-image',
      'ico': 'bx-image',
      'zip': 'bx-archive',
      'tar': 'bx-archive',
      'gz': 'bx-archive'
    };
    return iconMap[ext] || 'bx-file';
  };

  const getFileColor = (fileName, type) => {
    if (type === 'folder') return '#dcb67a';
    
    const ext = fileName.split('.').pop()?.toLowerCase();
    const colorMap = {
      'js': '#f7df1e',
      'jsx': '#61dafb',
      'ts': '#3178c6',
      'tsx': '#61dafb',
      'py': '#3776ab',
      'java': '#ed8b00',
      'cpp': '#00599c',
      'c': '#a8b9cc',
      'h': '#a8b9cc',
      'css': '#1572b6',
      'scss': '#cf649a',
      'sass': '#cf649a',
      'html': '#e34f26',
      'json': '#000000',
      'md': '#083fa1',
      'yml': '#cb171e',
      'yaml': '#cb171e',
      'xml': '#e34f26',
      'pdf': '#dc143c',
      'png': '#4caf50',
      'jpg': '#4caf50',
      'jpeg': '#4caf50',
      'gif': '#4caf50',
      'svg': '#4caf50',
      'zip': '#ff9800',
      'tar': '#ff9800',
      'gz': '#ff9800'
    };
    return colorMap[ext] || '#d4d4d4';
  };

  const renderFileItem = (file, depth = 0) => {
    const isExpanded = expandedFolders.has(file.path);
    const isFolder = file.type === 'folder';
    const isSelected = selectedFile?.path === file.path;
    
    return (
      <div key={file.path}>
        <div
          className={`file-item ${isFolder ? 'folder' : 'file'} ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            setSelectedFile(file);
            if (isFolder) {
              toggleFolder(file.path);
            } else {
              onFileSelect(file.path);
            }
          }}
          onContextMenu={(e) => handleContextMenu(e, file)}
        >
          <i 
            className={`bx ${isFolder ? (isExpanded ? 'bx-folder-open' : 'bx-folder') : getFileIcon(file.name, file.type)} file-icon`}
            style={{ color: getFileColor(file.name, file.type) }}
          ></i>
          <span className="file-name">{file.name}</span>
          {isFolder && (
            <span className="folder-arrow">
              <i className={`bx ${isExpanded ? 'bx-chevron-down' : 'bx-chevron-right'}`}></i>
            </span>
          )}
        </div>
        
        {isFolder && isExpanded && file.children && (
          <div>
            {file.children.map(child => renderFileItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (!projectPath) {
    return (
      <div className="file-tree">
        <div className="file-tree-header">
          <h3>Explorer</h3>
        </div>
        <div className="file-tree-content">
          <div className="no-project">
            <i className="bx bx-folder-open no-project-icon"></i>
            <p>No project open</p>
            <div className="project-actions">
              <button className="btn btn-primary" onClick={onNewProject}>
                <i className="bx bx-folder-plus"></i>
                Open Folder
              </button>
              <button className="btn btn-secondary" onClick={onOpenFile}>
                <i className="bx bx-file-plus"></i>
                Open File
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="file-tree">
      <div className="file-tree-header">
        <h3>Explorer</h3>
        <div className="file-tree-actions">
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={onNewProject}
            title="Switch/Open Folder..."
          >
            <i className="bx bx-folder-open"></i>
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={() => handleFileOperation('newFile', { path: projectPath, type: 'folder' })}
            title="New File"
          >
            <i className="bx bx-file-plus"></i>
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={() => handleFileOperation('newFolder', { path: projectPath, type: 'folder' })}
            title="New Folder"
          >
            <i className="bx bx-folder-plus"></i>
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            onClick={loadProjectFiles}
            disabled={loading}
            title="Refresh"
          >
            <i className={`bx ${loading ? 'bx-loader-alt bx-spin' : 'bx-refresh'}`}></i>
          </button>
        </div>
      </div>
      
      <div className="file-tree-search">
        <div className="search-input-wrapper">
          <i className="bx bx-search search-icon"></i>
          <input
            type="text"
            placeholder="Search files..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          {searchTerm && (
            <button
              className="clear-search"
              onClick={() => setSearchTerm('')}
              title="Clear search"
            >
              <i className="bx bx-x"></i>
            </button>
          )}
        </div>
      </div>
      
      <div className="file-tree-content" onContextMenu={openBlankContextMenu}>
        {loading ? (
          <div className="loading">
            <i className="bx bx-loader-alt bx-spin"></i>
            <p>Loading files...</p>
          </div>
        ) : error ? (
          <div className="no-results">
            <i className="bx bx-error"></i>
            <p>{error}</p>
            <button className="btn btn-secondary btn-sm" onClick={loadProjectFiles}>Retry</button>
          </div>
        ) : (
          <div className="file-list">
            {(searchTerm ? filteredFiles : files).map(file => renderFileItem(file))}
            {searchTerm && filteredFiles.length === 0 && (
              <div className="no-results">
                <i className="bx bx-search-alt"></i>
                <p>No files found matching "{searchTerm}"</p>
              </div>
            )}
          </div>
        )}
      </div>
      
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="context-menu"
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            zIndex: 1000
          }}
        >
          {contextMenu.file.type === 'folder' && (
            <>
              <button onClick={() => handleFileOperation('newFile', contextMenu.file)}>
                <i className="bx bx-file-plus"></i>
                New File
              </button>
              <button onClick={() => handleFileOperation('newFolder', contextMenu.file)}>
                <i className="bx bx-folder-plus"></i>
                New Folder
              </button>
              <button onClick={() => handleFileOperation('paste', contextMenu.file)} disabled={!clipboard}>
                <i className="bx bx-clipboard"></i>
                Paste
              </button>
              <div className="context-menu-separator"></div>
            </>
          )}
          <button onClick={() => handleFileOperation('copy', contextMenu.file)}>
            <i className="bx bx-copy"></i>
            Copy
          </button>
          <button onClick={() => handleFileOperation('cut', contextMenu.file)}>
            <i className="bx bx-cut"></i>
            Cut
          </button>
          <button onClick={() => handleFileOperation('rename', contextMenu.file)}>
            <i className="bx bx-edit"></i>
            Rename
          </button>
          <button onClick={() => handleFileOperation('copy', contextMenu.file)}>
            <i className="bx bx-copy"></i>
            Copy Path
          </button>
          <button onClick={() => handleFileOperation('copyRelative', contextMenu.file)}>
            <i className="bx bx-link"></i>
            Copy Relative Path
          </button>
          <button onClick={() => handleFileOperation('reveal', contextMenu.file)}>
            <i className="bx bx-folder-open"></i>
            Reveal in File Explorer
          </button>
          <button onClick={() => handleFileOperation('openTerminal', contextMenu.file)}>
            <i className="bx bx-terminal"></i>
            Open in Integrated Terminal
          </button>
          {contextMenu.file.type === 'folder' && (
            <>
              <div className="context-menu-separator"></div>
              <button onClick={() => handleFileOperation('findInFolder', contextMenu.file)}>
                <i className="bx bx-search"></i>
                Find in Folder
              </button>
            </>
          )}
          <div className="context-menu-separator"></div>
          <button 
            onClick={() => handleFileOperation('delete', contextMenu.file)}
            className="context-menu-danger"
          >
            <i className="bx bx-trash"></i>
            Delete
          </button>
        </div>
      )}
      {namePrompt.open && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000
          }}
          onClick={closeNamePrompt}
        >
          <div
            className="modal"
            style={{ background: '#1e1e1e', border: '1px solid #333', borderRadius: 8, padding: 16, minWidth: 360 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h4 style={{ marginTop: 0, marginBottom: 8 }}>{namePrompt.title}</h4>
            <input
              autoFocus
              type="text"
              className="input"
              value={namePrompt.value}
              onChange={(e) => setNamePrompt(prev => ({ ...prev, value: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNamePrompt();
                if (e.key === 'Escape') closeNamePrompt();
              }}
              style={{ width: '100%', marginBottom: 12 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn btn-secondary" onClick={closeNamePrompt}>Cancel</button>
              <button className="btn btn-primary" onClick={submitNamePrompt}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
