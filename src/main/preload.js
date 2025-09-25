const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  openFolderDialog: () => ipcRenderer.invoke('open-folder-dialog'),
  saveFileDialog: () => ipcRenderer.invoke('save-file-dialog'),
  
  // Command execution
  executeCommand: (command, cwd) => ipcRenderer.invoke('execute-command', command, cwd),
  revealInFolder: (targetPath) => ipcRenderer.invoke('reveal-in-folder', targetPath),
  openExternalTerminal: (cwd) => ipcRenderer.invoke('open-external-terminal', cwd),
  
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // Backend API calls
  api: {
    chat: async (message, context, model) => {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context, model })
      });
      return response.json();
    },
    
    readFile: async (filePath) => {
      const response = await fetch(`http://localhost:3001/api/files/${encodeURIComponent(filePath)}`);
      return response.json();
    },
    
    writeFile: async (filePath, content) => {
      const response = await fetch(`http://localhost:3001/api/files/${encodeURIComponent(filePath)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      return response.json();
    },
    
    getProjects: async () => {
      const response = await fetch('http://localhost:3001/api/projects');
      return response.json();
    },
    
    createProject: async (name, path) => {
      const response = await fetch('http://localhost:3001/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, path })
      });
      return response.json();
    },
    
    getConfig: async () => {
      const response = await fetch('http://localhost:3001/api/config');
      return response.json();
    },
    
    setConfig: async (key, value) => {
      const response = await fetch('http://localhost:3001/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value })
      });
      return response.json();
    }
    ,
    getFileTree: async (dirPath) => {
      const response = await fetch(`http://localhost:3001/api/files/tree/${encodeURIComponent(dirPath)}`);
      return response.json();
    }
    ,
    createFile: async (targetPath, content = '') => {
      const response = await fetch('http://localhost:3001/api/files/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath, content })
      });
      return response.json();
    }
    ,
    createFolder: async (targetPath) => {
      const response = await fetch('http://localhost:3001/api/folders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath })
      });
      return response.json();
    }
    ,
    copyPath: async (source, dest) => {
      const response = await fetch('http://localhost:3001/api/files/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, dest })
      });
      return response.json();
    }
    ,
    renamePath: async (oldPath, newPath) => {
      const response = await fetch('http://localhost:3001/api/files/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPath, newPath })
      });
      return response.json();
    }
    ,
    deletePath: async (targetPath) => {
      const response = await fetch('http://localhost:3001/api/files/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath })
      });
      return response.json();
    }
  }
});
