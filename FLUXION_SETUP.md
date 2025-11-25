# Fluxion IDEA VS Code Integration - Setup Guide

## Overview

This guide will help you set up the Fluxion IDEA integration in your VS Code fork. The integration adds AI-powered chat, agentic workflows, and a modern dark blue theme while preserving all existing VS Code functionality.

## What's Included

### ✅ **Extensions Created**
- **fluxion-chat**: Main AI chat extension with agentic capabilities
- **fluxion-theme**: Dark blue theme matching the Fluxion design

### ✅ **Core Features Implemented**
- AI chat panel in VS Code sidebar
- OpenRouter API integration (Claude, GPT-4o, Qwen, Llama)
- Agentic workflows (file editing, terminal commands, git operations)
- Context-aware AI responses
- Secure configuration management
- Modern dark blue theme
- Chat history persistence

## Installation Steps

### 1. **Build the Extensions**

```bash
# Navigate to VS Code directory
cd vscode

# Build the chat extension
cd extensions/fluxion-chat
npm install
npm run compile

# Build VS Code with the new extensions
cd ../..
npm install
npm run compile
```

### 2. **Launch VS Code with Fluxion**

```bash
# From the vscode directory
./scripts/code.sh
# or on Windows:
.\scripts\code.bat
```

### 3. **Configure Fluxion AI**

1. Open VS Code with your fork
2. Look for the "Fluxion AI" panel in the sidebar (Explorer section)
3. Click the gear icon or use Ctrl+Shift+P → "Configure Fluxion AI"
4. Enter your OpenRouter API key (get one from https://openrouter.ai)
5. Select your preferred AI model
6. Test the connection

### 4. **Verify Installation**

- ✅ Fluxion AI panel appears in sidebar
- ✅ Dark blue theme is automatically applied
- ✅ Configuration UI opens correctly
- ✅ Chat interface responds to messages
- ✅ AI can see your current file context

## Usage Examples

### Basic Chat
```
You: Explain this function
AI: [Analyzes your current file and explains the selected function]
```

### Code Refactoring
```
You: Refactor this code to use modern JavaScript
AI: [Provides refactored code and offers to apply changes]
```

### File Operations
```
You: Create a new React component called UserProfile
AI: [Creates the component file and offers to add it to your project]
```

### Terminal Commands
```
You: Install the latest version of React
AI: [Runs npm install react@latest in your terminal]
```

## File Structure

```
vscode/
├── extensions/
│   ├── fluxion-chat/           # Main AI extension
│   │   ├── src/
│   │   │   ├── extension.ts    # Extension entry point
│   │   │   ├── chatPanel.ts    # Chat UI component
│   │   │   ├── aiAgent.ts      # Agentic workflow controller
│   │   │   ├── openRouterService.ts  # AI API integration
│   │   │   ├── contextProvider.ts    # Codebase context gathering
│   │   │   ├── configurationManager.ts  # Settings management
│   │   │   └── types.ts        # TypeScript definitions
│   │   ├── package.json        # Extension manifest
│   │   └── tsconfig.json       # TypeScript config
│   └── fluxion-theme/          # Dark blue theme
│       ├── themes/
│       │   └── fluxion-dark-blue.json
│       └── package.json
└── .kiro/specs/fluxion-vscode-integration/  # Implementation spec
    ├── requirements.md
    ├── design.md
    └── tasks.md
```

## Configuration Options

### Fluxion Settings (accessible via VS Code settings)

- **fluxion.model**: AI model selection
  - `anthropic/claude-3.5-sonnet` (default)
  - `openai/gpt-4o`
  - `qwen/qwen-2.5-72b-instruct`
  - `meta-llama/llama-3.1-70b-instruct`

- **fluxion.maxContextSize**: Maximum tokens for context (default: 8000)
- **fluxion.autoActivateTheme**: Auto-apply Fluxion theme (default: true)

### API Key Storage
- API keys are stored securely using VS Code's secret storage
- Keys are never logged or exposed in plain text
- Accessible only through the configuration UI

## Troubleshooting

### Extension Not Loading
```bash
# Check VS Code extension host logs
# Help → Toggle Developer Tools → Console
```

### Chat Not Responding
1. Verify API key is configured correctly
2. Check internet connection
3. Test connection in configuration UI
4. Check VS Code developer console for errors

### Theme Not Applied
1. Check if auto-activation is enabled in settings
2. Manually select theme: File → Preferences → Color Theme → "Fluxion Dark Blue"

### Context Not Working
1. Ensure you have a file open in the editor
2. Try selecting some code before asking questions
3. Check that workspace folder is open

## Development

### Adding New Features
1. Modify the appropriate service in `extensions/fluxion-chat/src/`
2. Update TypeScript interfaces in `types.ts`
3. Recompile: `npm run compile`
4. Reload VS Code window: Ctrl+Shift+P → "Developer: Reload Window"

### Debugging
1. Open VS Code with `--extensionDevelopmentPath` flag
2. Use VS Code's extension development host
3. Check console logs in developer tools

## Security Considerations

- ✅ API keys stored in VS Code secure storage
- ✅ File operations restricted to workspace
- ✅ Dangerous commands blocked
- ✅ User confirmation required for destructive actions
- ✅ Automatic backups before file modifications

## Performance Notes

- Context gathering is optimized to respect token limits
- Large files are automatically truncated
- Chat history is limited to prevent memory issues
- File scanning respects .gitignore patterns

## Next Steps

1. **Test the Integration**: Try various AI interactions and workflows
2. **Customize Settings**: Adjust model and context size preferences
3. **Explore Capabilities**: Test file editing, terminal commands, and git operations
4. **Provide Feedback**: Report any issues or suggestions for improvements

The Fluxion IDEA integration is now complete and ready for use! You have a fully functional AI-enhanced VS Code that maintains all original functionality while adding powerful intelligent assistance capabilities.