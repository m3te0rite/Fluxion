# Fluxion AI Chat Extension

This extension integrates AI-powered chat capabilities into VS Code, transforming it into Fluxion IDEA.

## Features

- **AI Chat Panel**: Intelligent coding assistant in the sidebar
- **Multiple AI Models**: Support for Claude 3.5 Sonnet, GPT-4o, Qwen 2.5 72B, and Llama 3.1 70B
- **Agentic Workflows**: AI can modify files, run commands, and create commits
- **Context Awareness**: AI understands your current codebase and selections
- **Dark Blue Theme**: Modern Fluxion color scheme
- **Secure Configuration**: API keys stored securely using VS Code's secret storage

## Setup

1. Install the extension
2. Open the command palette (Ctrl+Shift+P) and run "Configure Fluxion AI"
3. Enter your OpenRouter API key (get one from https://openrouter.ai)
4. Select your preferred AI model
5. Start chatting with the AI in the sidebar!

## Usage

- **Open Chat**: Click the Fluxion AI panel in the sidebar or use Ctrl+Shift+P → "Open Fluxion Chat"
- **Configure**: Click the gear icon in the chat panel or use Ctrl+Shift+P → "Configure Fluxion AI"
- **Clear History**: Click the trash icon in the chat panel

## AI Capabilities

The AI can help you with:
- Code analysis and explanation
- Refactoring and optimization
- Bug fixing and debugging
- Writing new code and features
- Running terminal commands
- Creating and modifying files
- Git operations

## Safety Features

- All destructive actions require user confirmation
- File backups are created automatically
- Operations are restricted to the workspace directory
- Dangerous commands are blocked

## Requirements

- VS Code 1.74.0 or higher
- OpenRouter API key
- Internet connection for AI requests

## Extension Settings

- `fluxion.model`: AI model to use for chat
- `fluxion.maxContextSize`: Maximum context size in tokens
- `fluxion.autoActivateTheme`: Automatically activate Fluxion theme

## Known Issues

- Large files may be truncated in context to respect token limits
- Some terminal commands may require manual confirmation

## Release Notes

### 1.0.0

Initial release of Fluxion AI Chat extension with full agentic capabilities.