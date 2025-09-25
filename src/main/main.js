const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const express = require('express');
const { spawn } = require('child_process');
const fs = require('fs').promises;
const Store = require('electron-store');

// Disable GPU to avoid crashes on some Windows drivers
try { app.disableHardwareAcceleration(); } catch (_) {}

// Initialize electron store for settings
const store = new Store();

// Express server for backend API
const expressApp = express();
expressApp.use(express.json());
// Allow CORS so the React dev server or external browser can reach the backend during development
expressApp.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Copy path (file or folder) to destination
expressApp.post('/api/files/copy', async (req, res) => {
  try {
    const { source, dest } = req.body;
    const fsp = require('fs').promises;
    const fsn = require('fs');
    if (fsp.cp) {
      // Node 16+: has cp
      await fsp.cp(source, dest, { recursive: true, force: true });
    } else {
      // Fallback: simple recursive copy
      const stat = await fsp.stat(source);
      if (stat.isDirectory()) {
        await fsp.mkdir(dest, { recursive: true });
        const entries = await fsp.readdir(source);
        for (const entry of entries) {
          await expressApp.locals.copyFn(path.join(source, entry), path.join(dest, entry));
        }
      } else {
        await new Promise((resolve, reject) => {
          fsn.createReadStream(source).pipe(fsn.createWriteStream(dest)).on('finish', resolve).on('error', reject);
        });
      }
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// (moved generic file routes to bottom to avoid capturing '/api/files/tree/...')

let mainWindow;
let backendServer;

// Backend API routes
expressApp.post('/api/chat', async (req, res) => {
  try {
    const { message, context, model } = req.body;
    
    // Get model configuration from store
    const modelConfig = store.get('modelConfig', {
      model: 'qwen/qwen-2.5-72b-instruct',
      base_url: 'https://openrouter.ai/api/v1',
      api_key: '',
      provider: 'openai'
    });

    // Make request to OpenRouter
    const response = await fetch(`${modelConfig.base_url}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${modelConfig.api_key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://fluxion-ide.com',
        'X-Title': 'Fluxion IDE'
      },
      body: JSON.stringify({
        model: model || modelConfig.model,
        messages: [
          {
            role: 'system',
            content: `You are Fluxion, an intelligent coding assistant integrated into a desktop IDE. 
            You have access to the user's codebase and can read, write, and analyze files.
            Be helpful, precise, and focus on code quality and best practices.
            When suggesting code changes, be specific and provide complete, working solutions.`
          },
          ...context,
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`);
    }

    const data = await response.json();
    res.json({ 
      response: data.choices[0].message.content,
      usage: data.usage 
    });
  } catch (error) {
    console.error('Chat API error:', error);
    res.status(500).json({ error: error.message });
  }
});

// IMPORTANT: define the tree route BEFORE generic file routes to avoid capture

// Return a directory tree for a given path
expressApp.get('/api/files/tree/:path(*)', async (req, res) => {
  try {
    const dirPath = decodeURIComponent(req.params.path);
    const tree = await getDirectoryTree(dirPath);
    res.json({ files: tree });
  } catch (error) {
    console.error('File tree error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function getDirectoryTree(dirPath) {
  try {
    const dirents = await require('fs').promises.readdir(dirPath, { withFileTypes: true });
    const items = [];
    for (const d of dirents) {
      // Skip hidden/system-heavy folders
      if (d.name === 'node_modules' || d.name === '.git' || d.name === 'dist' || d.name.startsWith('.DS_')) continue;
      const full = path.join(dirPath, d.name);
      const node = {
        name: d.name,
        path: full,
        type: d.isDirectory() ? 'folder' : 'file'
      };
      if (d.isDirectory()) {
        try {
          node.children = await getDirectoryTree(full);
        } catch (_) {
          node.children = [];
        }
      }
      items.push(node);
    }
    // Folders first, then files; alphabetical within each
    return items.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1));
  } catch (e) {
    return [];
  }
}

expressApp.get('/api/projects', async (req, res) => {
  try {
    const projects = store.get('projects', []);
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

expressApp.post('/api/projects', async (req, res) => {
  try {
    const { name, path } = req.body;
    const projects = store.get('projects', []);
    projects.push({ id: Date.now(), name, path, createdAt: new Date().toISOString() });
    store.set('projects', projects);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

expressApp.get('/api/config', (req, res) => {
  res.json(store.store);
});

expressApp.post('/api/config', (req, res) => {
  try {
    store.set(req.body.key, req.body.value);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- File/Folder CRUD ---
// Create a file
expressApp.post('/api/files/create', async (req, res) => {
  try {
    const { path: targetPath, content } = req.body;
    const dir = path.dirname(targetPath);
    await require('fs').promises.mkdir(dir, { recursive: true });
    await fs.writeFile(targetPath, content ?? '', 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: `Failed to create file: ${error.message}` });
  }
});

// Create a folder
expressApp.post('/api/folders/create', async (req, res) => {
  try {
    const { path: targetPath } = req.body;
    await require('fs').promises.mkdir(targetPath, { recursive: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rename path
expressApp.post('/api/files/rename', async (req, res) => {
  try {
    const { oldPath, newPath } = req.body;
    await require('fs').promises.rename(oldPath, newPath);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete path (file or folder)
expressApp.post('/api/files/delete', async (req, res) => {
  try {
    const { path: targetPath } = req.body;
    const fsp = require('fs').promises;
    const stat = await fsp.stat(targetPath).catch(() => null);
    if (!stat) return res.status(404).json({ error: 'Path not found' });
    if (stat.isDirectory()) {
      await fsp.rm(targetPath, { recursive: true, force: true });
    } else {
      await fsp.unlink(targetPath);
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generic file read (after tree + CRUD routes to avoid collisions)
expressApp.get('/api/files/:path(*)', async (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.path);
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ content });
  } catch (error) {
    res.status(404).json({ error: 'File not found' });
  }
});

// Generic file write
expressApp.post('/api/files/:path(*)', async (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.path);
    const { content } = req.body;
    const dir = path.dirname(filePath);
    await require('fs').promises.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, content, 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start backend server
function startBackendServer() {
  const port = 3001;
  backendServer = expressApp.listen(port, () => {
    console.log(`Backend server running on port ${port}`);
  });
}

function createWindow() {
  // Ensure stable Windows AppUserModelID for taskbar pinning
  try {
    app.setAppUserModelId('com.fluxion.ide');
  } catch (e) {
    // noop
  }
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset',
    show: false
  });

  // Load the React app
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    // Dev tools are available via F12 or Ctrl+Shift+I, but don't open automatically
  } else {
    // When packaged using the CRA preset (entry at build/electron.js),
    // this file is located at src/main. The built index.html lives at ../../build/index.html
    const indexPath = path.resolve(__dirname, '../../build/index.html');
    mainWindow.loadFile(indexPath);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC handlers
ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'All Files', extensions: ['*'] },
      { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'h', 'css', 'html', 'xml', 'yaml', 'yml'] }
    ]
  });
  return result;
});

ipcMain.handle('open-folder-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result;
});

ipcMain.handle('save-file-dialog', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [
      { name: 'All Files', extensions: ['*'] },
      { name: 'Text Files', extensions: ['txt', 'md', 'json', 'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'h', 'css', 'html', 'xml', 'yaml', 'yml'] }
    ]
  });
  return result;
});

ipcMain.handle('reveal-in-folder', async (event, targetPath) => {
  try {
    shell.showItemInFolder(targetPath);
    return { success: true };
  } catch (e) {
    return { error: e.message };
  }
});

ipcMain.handle('open-external-terminal', async (event, cwd) => {
  try {
    const isWindows = process.platform === 'win32';
    if (isWindows) {
      spawn('cmd.exe', ['/K', 'cd', '/d', cwd], { cwd, detached: true, windowsHide: false });
    } else if (process.platform === 'darwin') {
      spawn('open', ['-a', 'Terminal', cwd], { detached: true });
    } else {
      spawn('x-terminal-emulator', ['--working-directory', cwd], { detached: true });
    }
    return { success: true };
  } catch (e) {
    return { error: e.message };
  }
});

ipcMain.handle('execute-command', async (event, command, cwd) => {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === 'win32';
    const shell = isWindows ? 'cmd.exe' : '/bin/bash';
    const shellArgs = isWindows ? ['/c'] : ['-c'];
    
    const child = spawn(shell, [...shellArgs, command], {
      cwd: cwd || process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      resolve({
        code,
        stdout,
        stderr
      });
    });

    child.on('error', (error) => {
      reject(error);
    });
  });
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// App event handlers
app.whenReady().then(() => {
  startBackendServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (backendServer) {
    backendServer.close();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});
