# Fluxion IDE

A sleek, modern desktop IDE that combines the power of AI with full control over your development environment. Fluxion is designed for developers who want agentic workflows, file-aware chat, and model flexibility—without vendor lock-in.

## Core Features

- **AI-Powered Chat**: Intelligent coding assistant with full codebase awareness
- **Agent Mode**: Automated code refactoring, testing, and analysis
- **Model Flexibility**: Choose your AI model and provider via OpenRouter
- **Persistent History**: Chat history and project context saved per project
- **Desktop Native**: Built with Electron for a native desktop experience
- **File Management**: Full file tree navigation and editing capabilities
- **Monaco Editor**: VS Code-level editing experience with syntax highlighting
- **Built-in Terminal**: Multi-tab terminal with command history and quick actions
- **Git Integration**: Status panel with stage/unstage, commit, push/pull

## Getting Started

For setup, running in development, and building installers, see `STARTUP.md`.

## Configuration

1. Open Fluxion IDE
2. Click the "Configure AI Model" button in the welcome screen or status bar
3. Enter your OpenRouter API key
4. Select your preferred model (Qwen 2.5 72B, Claude 3.5 Sonnet, GPT-4o, etc.)
5. Test the configuration to ensure it's working

## Architecture

| Layer | Technology | Purpose |
|-------|------------|---------|
| UI | Electron + React | Desktop app with chat sidebar, file tree, editor |
| Editor | Monaco | VS Code-level editing experience |
| Backend | Node.js + Express | Handles model routing, file I/O, shell commands, file tree API |
| AI Integration | OpenRouter API | Connects to any model via OpenAI-compatible endpoints |
| Storage | Electron Store | Stores chat history, project metadata |

## Usage Examples

### Basic Chat
```
You: Explain this React component
Fluxion: [Analyzes the currently open file and provides detailed explanation]
```

### Code Refactoring
```
You: Refactor this function to use async/await
Fluxion: [Provides refactored code with explanations]
```

### Testing
```
You: Write unit tests for this module
Fluxion: [Generates comprehensive test suite]
```

### Documentation
```
You: Add JSDoc comments to all functions
Fluxion: [Adds detailed documentation to your code]
```

## Project Structure
```
fluxion/
├── src/
│   ├── main/           # Electron main process
│   ├── components/     # React components
│   └── App.js         # Main React app
├── public/            # Static assets
└── package.json       # Dependencies and scripts
```

## Adding New Features

1. Create new components in `src/components/`
2. Add API routes in `src/main/main.js`
3. Update the preload script for new IPC handlers
4. Test thoroughly across different platforms

## Built-in Terminal

Fluxion includes a terminal embedded in the main layout, toggled from the status bar. Key capabilities:

- Multi-tab terminals with add/close/rename
- Per-tab command history (Arrow Up/Down)
- Quick command buttons (npm, git, ls/dir, pwd/cd)
- Current working directory indicator per terminal
- Auto-scroll on new output

Notes:
- On Windows, commands run under `cmd.exe /c`. On macOS/Linux, under `/bin/bash -c`.
- The terminal runs in the current project directory by default.

## Explorer Enhancements

The Explorer now supports:

- Search-as-you-type filtering
- Context menu: New File, New Folder, Rename, Copy Path, Delete
- Visual file-type icons and colors
- Backend-powered file tree (skips heavy folders like `node_modules`, `.git`, `dist`)

The file tree is served from the internal Express API at `GET /api/files/tree/:path` and exposed to the renderer via `window.electronAPI.api.getFileTree(dirPath)`.

Note: Destructive operations (rename/delete) are scaffolded in the UI and logged for now. Hook them up to backend routes as needed.

## Git Integration

A compact Git Status panel appears under the Explorer when a project is a Git repository:

- Shows current branch and a count of changes
- Lists changes (added/modified/deleted/renamed/untracked)
- Actions: Stage/Unstage file, Stage All, Commit, Push, Pull

Requirements:
- Git CLI must be installed and available on PATH

Security:
- Commands execute only in the active project directory


## Customization

### Themes
Fluxion uses a dark theme by default. You can customize colors by modifying the CSS variables in the component files.

### Models
Support for any OpenAI-compatible model via OpenRouter:
- Qwen 2.5 72B Instruct
- Claude 3.5 Sonnet
- GPT-4o
- Llama 3.1 70B Instruct
- Gemini Pro 1.5
- And many more...

### Extensions
The modular architecture makes it easy to add:
- Custom file type support
- Additional AI providers
- Plugin system
- Git integration

## Troubleshooting

### Common Issues

**API Key Not Working**
- Verify your OpenRouter API key is correct
- Check that you have sufficient credits
- Ensure the model you selected is available

**Files Not Loading**
- Check file permissions
- Verify the project path is accessible
- Try refreshing the file tree
 - Ensure the backend (internal Express) started; Electron boots it automatically on app launch

**Chat Not Responding**
- Check your internet connection
- Verify API configuration
- Look at the console for error messages
 
**Git Status Not Showing**
- Verify Git is installed and reachable from your shell
- Ensure the open folder is a Git repository (contains a `.git` folder)

### Getting Help

- Check the [Issues](https://github.com/your-username/fluxion/issues) page
- Join our [Discord community](https://discord.gg/fluxion)
- Read the [Documentation](https://docs.fluxion-ide.com)

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Acknowledgments

- [Monaco Editor](https://microsoft.github.io/monaco-editor/) for the excellent code editor
- [OpenRouter](https://openrouter.ai/) for AI model access
- [Electron](https://electronjs.org/) for the desktop framework
- [React](https://reactjs.org/) for the UI framework
