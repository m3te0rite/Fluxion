# Fluxion AI Chat - Quick Start Guide

## Overview

Fluxion AI is an integrated AI chat assistant built directly into your IDE. It uses OpenRouter to provide access to multiple AI models including Claude, GPT-4, Gemini, and more.

## Setup

### 1. Get an OpenRouter API Key

1. Visit [openrouter.ai/keys](https://openrouter.ai/keys)
2. Sign up or log in
3. Create a new API key
4. Copy the key (starts with `sk-or-v1-...`)

### 2. Configure Fluxion

1. Open Settings: `File > Preferences > Settings` (or press `Ctrl+,`)
2. Search for "fluxion"
3. Enter your API key in **Fluxion Chat: Api Key**
4. (Optional) Choose a different model in **Fluxion Chat: Model**

## Usage

### Opening Fluxion AI

- Look for the sparkle icon (✨) in the right sidebar
- Click it to open the Fluxion AI chat panel
- Or use the keyboard shortcut: `Ctrl+Shift+F`

### Sending Messages

1. Type your message in the input box at the bottom
2. Press `Ctrl+Enter` or click the "📤 Send" button
3. Wait for the AI response

### Managing Conversations

- **Clear Chat**: Click the "🗑️ Clear Chat" button to start a new conversation
- **Conversation History**: Your messages are kept in memory during the session
- **Context**: The AI remembers previous messages in the current conversation

## Available Models

### Recommended Models

- **anthropic/claude-3.5-sonnet** (Default)
  - Best overall performance
  - Excellent for coding tasks
  - ~$3 per million tokens

- **google/gemini-2.0-flash-exp:free**
  - Completely free
  - Good performance
  - Rate limited

- **openai/gpt-4-turbo**
  - OpenAI's latest model
  - Great for general tasks
  - ~$10 per million tokens

- **meta-llama/llama-3.1-70b-instruct**
  - Open source
  - Good for coding
  - ~$0.50 per million tokens

### Changing Models

1. Open Settings (`Ctrl+,`)
2. Search for "fluxion.chat.model"
3. Enter the model identifier (e.g., `anthropic/claude-3.5-sonnet`)
4. Restart Fluxion or start a new conversation

## Configuration Options

### fluxion.chat.apiKey
- **Type**: String
- **Required**: Yes
- **Description**: Your OpenRouter API key

### fluxion.chat.model
- **Type**: String
- **Default**: `anthropic/claude-3.5-sonnet`
- **Description**: The AI model to use

### fluxion.chat.baseUrl
- **Type**: String
- **Default**: `https://openrouter.ai/api/v1`
- **Description**: OpenRouter API endpoint

### fluxion.chat.temperature
- **Type**: Number (0.0 - 1.0)
- **Default**: 0.7
- **Description**: Controls randomness (0 = focused, 1 = creative)

### fluxion.chat.maxTokens
- **Type**: Number
- **Default**: 4096
- **Description**: Maximum response length

### fluxion.chat.enabled
- **Type**: Boolean
- **Default**: true
- **Description**: Enable/disable Fluxion Chat

## Tips & Tricks

### Best Practices

1. **Be Specific**: Clear, detailed questions get better answers
2. **Provide Context**: Include relevant code or error messages
3. **Iterate**: Refine your questions based on responses
4. **Use Code Blocks**: Format code properly for better understanding

### Example Prompts

```
"Explain this error: [paste error message]"

"How can I optimize this function: [paste code]"

"Write a unit test for this class: [paste code]"

"What's the best way to implement [feature] in [language]?"

"Review this code for potential bugs: [paste code]"
```

### Keyboard Shortcuts

- `Ctrl+Shift+F` - Open Fluxion AI
- `Ctrl+Enter` - Send message
- `Ctrl+,` - Open Settings

## Troubleshooting

### "Please configure your OpenRouter API key"

**Solution**: Add your API key in Settings > Fluxion Chat: Api Key

### "OpenRouter API error: 401"

**Solution**: Your API key is invalid. Get a new one from openrouter.ai/keys

### "OpenRouter API error: 429"

**Solution**: Rate limit exceeded. Wait a moment or upgrade your OpenRouter plan

### "No response from OpenRouter API"

**Solution**: 
1. Check your internet connection
2. Verify the model name is correct
3. Try a different model

### Messages not appearing

**Solution**:
1. Check the browser console for errors (Help > Toggle Developer Tools)
2. Restart Fluxion
3. Clear the chat and try again

## Development

### Running in Development Mode

```powershell
# Terminal 1: Start watch mode
cd C:\git\FluxionMAIN\vscode
npm run watch

# Terminal 2: Launch Fluxion
cd C:\git\FluxionMAIN\vscode
.\scripts\code.bat
```

### Making Changes

1. Edit files in `vscode/src/vs/workbench/contrib/chat/browser/`
2. Watch mode will automatically recompile
3. Restart Fluxion to see changes

### Key Files

- `fluxionSimpleChatView.ts` - Main chat UI
- `fluxionOpenRouterService.ts` - API integration
- `fluxion.contribution.simple.ts` - View registration
- `media/fluxion.css` - Styling

## Support

For issues or questions:
- Check the logs: Help > Toggle Developer Tools > Console
- Review this guide
- Check OpenRouter status: status.openrouter.ai

## Credits

Fluxion AI is built on top of VS Code and uses OpenRouter for AI model access.

- VS Code: https://github.com/microsoft/vscode
- OpenRouter: https://openrouter.ai
