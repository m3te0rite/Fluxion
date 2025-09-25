import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { ChatSidebar } from './components/ChatSidebar';
import { FileTree } from './components/FileTree';
import { Editor } from './components/Editor';
import { StatusBar } from './components/StatusBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ConfigModal } from './components/ConfigModal';
import { Terminal } from './components/Terminal';
import { GitStatus } from './components/GitStatus';
import './App.css';

function App() {
  const [currentProject, setCurrentProject] = useState(null);
  const [openFiles, setOpenFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      if (window.electronAPI && window.electronAPI.api) {
        const configData = await window.electronAPI.api.getConfig();
        setConfig(configData);
        // Restore last opened project if available
        if (configData.lastProjectPath) {
          try {
            await openProject(configData.lastProjectPath);
          } catch (_) {
            // ignore if path is invalid
          }
        }
      } else {
        // Fallback for development mode
        setConfig({
          modelConfig: {
            model: 'qwen/qwen-2.5-72b-instruct',
            base_url: 'https://openrouter.ai/api/v1',
            api_key: '',
            provider: 'openai'
          }
        });
      }
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to load config:', error);
      setIsLoading(false);
    }
  };

  const openProject = async (projectPath) => {
    try {
      setCurrentProject({
        path: projectPath,
        name: projectPath.split('/').pop() || projectPath.split('\\').pop()
      });
      setOpenFiles([]);
      setActiveFile(null);
      // Persist last opened project
      if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.setConfig) {
        await window.electronAPI.api.setConfig('lastProjectPath', projectPath);
        // Add to recent projects list
        try {
          await window.electronAPI.api.createProject(projectPath.split('/').pop() || projectPath.split('\\').pop(), projectPath);
        } catch (_) {}
      }
    } catch (error) {
      console.error('Failed to open project:', error);
    }
  };

  const openFile = async (filePath) => {
    try {
      // Check if file is already open
      const existingFile = openFiles.find(file => file.path === filePath);
      if (existingFile) {
        setActiveFile(existingFile);
        return;
      }

      // Read file content
      if (window.electronAPI && window.electronAPI.api) {
        const response = await window.electronAPI.api.readFile(filePath);
        if (response.error) {
          console.error('Failed to read file:', response.error);
          return;
        }

        const newFile = {
          path: filePath,
          name: filePath.split('/').pop() || filePath.split('\\').pop(),
          content: response.content,
          modified: false
        };

        setOpenFiles(prev => [...prev, newFile]);
        setActiveFile(newFile);
      } else {
        // Fallback for development mode - create a mock file
        const newFile = {
          path: filePath,
          name: filePath.split('/').pop() || filePath.split('\\').pop(),
          content: `// Mock file content for development\n// File: ${filePath}\n\nconsole.log('Hello from ${filePath}');`,
          modified: false
        };

        setOpenFiles(prev => [...prev, newFile]);
        setActiveFile(newFile);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  };

  const saveFile = async (filePath, content) => {
    try {
      if (window.electronAPI && window.electronAPI.api) {
        const response = await window.electronAPI.api.writeFile(filePath, content);
        if (response.error) {
          console.error('Failed to save file:', response.error);
          return false;
        }
      } else {
        // Fallback for development mode
        console.log('Mock save file:', filePath);
      }

      // Update file in open files
      setOpenFiles(prev => prev.map(file => 
        file.path === filePath 
          ? { ...file, content, modified: false }
          : file
      ));

      return true;
    } catch (error) {
      console.error('Failed to save file:', error);
      return false;
    }
  };

  const saveAllFiles = async () => {
    const toSave = openFiles.filter(f => f.modified);
    for (const f of toSave) {
      await saveFile(f.path, f.content);
    }
  };

  const closeFile = (filePath) => {
    setOpenFiles(prev => prev.filter(file => file.path !== filePath));
    if (activeFile && activeFile.path === filePath) {
      const remainingFiles = openFiles.filter(file => file.path !== filePath);
      setActiveFile(remainingFiles.length > 0 ? remainingFiles[0] : null);
    }
  };

  const updateFileContent = (filePath, content) => {
    setOpenFiles(prev => prev.map(file => 
      file.path === filePath 
        ? { ...file, content, modified: true }
        : file
    ));
  };

  // Warn about unsaved changes when closing the window
  useEffect(() => {
    const handler = (e) => {
      const hasUnsaved = openFiles.some(f => f.modified);
      if (hasUnsaved) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [openFiles]);

  const handleNewProject = async () => {
    try {
      if (window.electronAPI && window.electronAPI.openFolderDialog) {
        const result = await window.electronAPI.openFolderDialog();
        if (!result.canceled && result.filePaths.length > 0) {
          const projectPath = result.filePaths[0];
          await openProject(projectPath);
        }
      } else {
        // Fallback for development mode
        const mockPath = '/mock/project/path';
        await openProject(mockPath);
      }
    } catch (error) {
      console.error('Failed to open new project:', error);
    }
  };

  const handleOpenFile = async () => {
    try {
      if (window.electronAPI && window.electronAPI.openFileDialog) {
        const result = await window.electronAPI.openFileDialog();
        if (!result.canceled && result.filePaths.length > 0) {
          const filePath = result.filePaths[0];
          await openFile(filePath);
        }
      } else {
        // Fallback for development mode
        const mockPath = '/mock/file.js';
        await openFile(mockPath);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="spinner"></div>
        <p>Loading Fluxion...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <Layout
        sidebar={
          <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
            <div style={{flex: '1 1 auto', minHeight: 0}}>
              <FileTree
                projectPath={currentProject?.path}
                onFileSelect={openFile}
                onNewProject={handleNewProject}
                onOpenFile={handleOpenFile}
              />
            </div>
            <div style={{flex: '0 0 auto'}}>
              <GitStatus currentProject={currentProject} />
            </div>
          </div>
        }
        chatSidebar={
          <ChatSidebar
            currentProject={currentProject}
            activeFile={activeFile}
            openFiles={openFiles}
            onFileSelect={openFile}
            onSaveFile={saveFile}
            config={config}
          />
        }
        main={
          currentProject ? (
            <Editor
              files={openFiles}
              activeFile={activeFile}
              onFileSelect={setActiveFile}
              onFileClose={closeFile}
              onFileSave={saveFile}
              onContentChange={updateFileContent}
              onSaveAll={saveAllFiles}
            />
          ) : (
            <WelcomeScreen
              onNewProject={handleNewProject}
              onOpenFile={handleOpenFile}
              onShowConfig={() => setShowConfig(true)}
            />
          )
        }
        statusBar={
          <StatusBar
            currentProject={currentProject}
            activeFile={activeFile}
            onShowConfig={() => setShowConfig(true)}
          />
        }
        terminal={
          <Terminal
            currentProject={currentProject}
          />
        }
      />

      {showConfig && (
        <ConfigModal
          config={config}
          onClose={() => setShowConfig(false)}
          onSave={async (newConfig) => {
            try {
              if (window.electronAPI && window.electronAPI.api) {
                for (const [key, value] of Object.entries(newConfig)) {
                  await window.electronAPI.api.setConfig(key, value);
                }
              } else {
                // Fallback for development mode
                console.log('Mock save config:', newConfig);
              }
              setConfig(newConfig);
              setShowConfig(false);
            } catch (error) {
              console.error('Failed to save config:', error);
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
