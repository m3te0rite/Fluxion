# Fluxion AI Integration

This document describes the native Fluxion AI integration built directly into VSCode, providing intelligent code assistance similar to Cursor, Windsurf, and Kiro.

## Overview

Fluxion AI is integrated at the core workbench level, not as an extension. This provides:

- **Native Performance**: Direct integration with VSCode's architecture
- **Seamless UX**: Consistent with VSCode's design language while maintaining Fluxion branding
- **Deep Integration**: Access to editor context, file system, and workspace information
- **Custom Styling**: Fluxion's dark blue theme applied throughout the chat interface

## Architecture

### Core Components

1. **FluxionChatService** (`fluxionChatService.ts`)
   - Replaces the default chat service
   - Integrates with OpenRouter API
   - Handles streaming responses
   - Manages API key security

2. **FluxionChatWidget** (`fluxionChatWidget.ts`)
   - Custom chat widget with Fluxion branding
   - Enhanced UI with gradient text and custom styling
   - Optimized for code-focused conversations

3. **FluxionChatViewPane** (`fluxionChatViewPane.ts`)
   - Native sidebar integration
   - Fluxion header with logo and status indicator
   - Seamless workbench integration

4. **FluxionConfigurationManager** (`fluxionConfiguration.ts`)
   - Secure API key storage
   - Model selection and configuration
   - Real-time configuration updates

5. **FluxionSetupWizard** (`fluxionSetupWizard.ts`)
   - First-time setup experience
   - API key configuration
   - Model selection guide

### Integration Points

- **Workbench Registration**: Added to `workbench.common.main.ts`
- **View Container**: Registered in sidebar with Fluxion branding
- **Configuration**: Native VSCode settings integration
- **Styling**: Custom CSS with Fluxion theme colors

## Configuration

### Settings

```json
{
  "fluxion.chat.apiKey": "sk-or-v1-...",
  "fluxion.chat.model": "anthropic/claude-3.5-sonnet",
  "fluxion.chat.baseUrl": "https://openrouter.ai/api/v1",
  "fluxion.chat.temperature": 0.7,
  "fluxion.chat.maxTokens": 4096,
  "fluxion.chat.enabled": true,
  "fluxion.chat.showInSidebar": true,
  "fluxion.chat.autoFocus": true,
  "fluxion.chat.contextLines": 50
}
```

### Supported Models

- **Claude 3.5 Sonnet**: Best for complex reasoning and code analysis
- **Claude 3 Haiku**: Fast and efficient for simple tasks
- **GPT-4o**: Latest OpenAI model with multimodal capabilities
- **GPT-4o Mini**: Faster, cost-effective version
- **Gemini Pro 1.5**: Google's advanced model with long context
- **Llama 3.1 70B**: Meta's open-source model
- **Mistral 7B**: Efficient open-source model

## Styling

### Theme Colors

The integration uses Fluxion's signature color palette:

- **Primary Blue**: `#4a9eff` - Used for accents, links, and interactive elements
- **Success Green**: `#48bb78` - Used for positive states and AI responses
- **Background Dark**: `#0f1419` - Main background color
- **Surface Dark**: `#1a1f2e` - Secondary surfaces and panels
- **Border**: `#2d3748` - Subtle borders and dividers
- **Text Primary**: `#ffffff` - Main text color
- **Text Secondary**: `#b8c5d6` - Secondary text and descriptions
- **Text Muted**: `#8a96a3` - Muted text and placeholders

### Custom Elements

- **Fluxion Logo**: SVG icon with layered design
- **Gradient Text**: Blue-to-green gradient for branding
- **Status Indicator**: Animated pulse for connection status
- **Custom Scrollbars**: Themed to match Fluxion colors
- **Code Blocks**: Enhanced syntax highlighting

## Features

### Chat Interface

- **Streaming Responses**: Real-time AI response streaming
- **Code Context**: Automatic inclusion of active editor context
- **Markdown Rendering**: Rich text formatting with code highlighting
- **Error Handling**: Graceful error states with retry options
- **History**: Persistent chat history across sessions

### Code Integration

- **Active Editor Context**: Automatically includes relevant code context
- **File References**: Support for file attachments and references
- **Syntax Highlighting**: Enhanced code block rendering
- **Copy/Paste**: Easy code copying from responses
- **Inline Suggestions**: Code completion and suggestions

### Security

- **Secure Storage**: API keys stored in VSCode's secure storage
- **HTTPS Only**: All API communications over HTTPS
- **No Telemetry**: No data sent to Fluxion servers
- **Local Processing**: Context processing happens locally

## Development

### Building

The Fluxion integration is built as part of the main VSCode build process:

```bash
# Install dependencies
npm install

# Build VSCode with Fluxion integration
npm run compile

# Run in development mode
npm run watch
```

### Testing

```bash
# Run unit tests
npm run test

# Run integration tests
npm run test:integration
```

### File Structure

```
src/vs/workbench/contrib/chat/browser/
├── fluxion.contribution.ts      # Main contribution registration
├── fluxionChatService.ts        # Core chat service
├── fluxionChatWidget.ts         # Chat UI widget
├── fluxionChatViewPane.ts       # Sidebar view pane
├── fluxionConfiguration.ts      # Configuration management
├── fluxionSetupWizard.ts        # First-time setup
└── media/
    └── fluxion.css              # Custom styling
```

## Keyboard Shortcuts

- **Ctrl+Shift+F** (Cmd+Shift+F on Mac): Open Fluxion Chat
- **Ctrl+Enter**: Send message
- **Escape**: Clear input or close chat
- **Ctrl+K**: Clear chat history

## API Integration

### OpenRouter Configuration

The integration uses OpenRouter as the AI provider:

- **Base URL**: `https://openrouter.ai/api/v1`
- **Authentication**: Bearer token with API key
- **Streaming**: Server-sent events for real-time responses
- **Models**: Support for multiple AI models
- **Rate Limiting**: Automatic retry with exponential backoff

### Request Format

```typescript
{
  model: string,
  messages: Array<{role: string, content: string}>,
  temperature: number,
  max_tokens: number,
  stream: boolean
}
```

## Troubleshooting

### Common Issues

1. **API Key Not Working**
   - Verify the API key is correct
   - Check OpenRouter account status
   - Ensure sufficient credits

2. **Model Not Available**
   - Check model availability on OpenRouter
   - Verify model name spelling
   - Try a different model

3. **Slow Responses**
   - Check internet connection
   - Try a faster model (e.g., Claude Haiku)
   - Reduce max_tokens setting

4. **Chat Not Appearing**
   - Check if `fluxion.chat.enabled` is true
   - Verify the view is not hidden
   - Restart VSCode

### Debug Mode

Enable debug logging by setting:

```json
{
  "fluxion.chat.debug": true
}
```

This will log API requests and responses to the VSCode developer console.

## Contributing

When contributing to the Fluxion integration:

1. Follow VSCode's coding standards
2. Maintain the Fluxion design system
3. Test with multiple AI models
4. Ensure secure handling of API keys
5. Update documentation for new features

## License

This integration is part of the Fluxion IDE and follows the same licensing terms as the main project.