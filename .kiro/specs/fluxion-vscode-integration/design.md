# Fluxion IDEA VS Code Integration - Design Document

## Overview

This design document outlines the architecture for integrating Fluxion IDEA's AI capabilities into the existing VS Code fork. The integration will add AI-powered chat, agentic workflows, and a modern dark blue theme while preserving all existing VS Code functionality.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    VS Code Core                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Editor Pane   │  │   Sidebar       │  │   Terminal  │ │
│  │                 │  │                 │  │             │ │
│  │                 │  │  ┌───────────┐  │  │             │ │
│  │                 │  │  │ Explorer  │  │  │             │ │
│  │                 │  │  ├───────────┤  │  │             │ │
│  │                 │  │  │ Fluxion   │  │  │             │ │
│  │                 │  │  │ Chat      │  │  │             │ │
│  │                 │  │  │ Panel     │  │  │             │ │
│  │                 │  │  └───────────┘  │  │             │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 Fluxion Extension Layer                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ Chat Panel  │  │ AI Agent    │  │ OpenRouter Service  │ │
│  │ Component   │  │ Controller  │  │                     │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ Context     │  │ Theme       │  │ Configuration       │ │
│  │ Provider    │  │ Engine      │  │ Manager             │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    External Services                        │
│              OpenRouter API (Multiple Models)              │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Fluxion Chat Panel Component

**Location:** `extensions/fluxion-chat/src/chatPanel.ts`

**Responsibilities:**
- Render chat interface in VS Code sidebar
- Handle user input and message display
- Show typing indicators and loading states
- Display action previews and confirmations

**Key Methods:**
```typescript
interface IFluxionChatPanel {
  sendMessage(message: string): Promise<void>;
  displayResponse(response: AIResponse): void;
  showActionPreview(actions: AgentAction[]): void;
  requestUserConfirmation(action: AgentAction): Promise<boolean>;
}
```

### 2. AI Agent Controller

**Location:** `extensions/fluxion-chat/src/aiAgent.ts`

**Responsibilities:**
- Coordinate between chat panel and AI service
- Execute approved actions (file changes, terminal commands)
- Manage action queues and user confirmations
- Provide safety checks and validation

**Key Methods:**
```typescript
interface IAIAgentController {
  processUserMessage(message: string, context: CodeContext): Promise<AIResponse>;
  executeAction(action: AgentAction): Promise<ActionResult>;
  createFileBackup(filePath: string): Promise<string>;
  validateAction(action: AgentAction): Promise<ValidationResult>;
}
```

### 3. OpenRouter Service

**Location:** `extensions/fluxion-chat/src/openRouterService.ts`

**Responsibilities:**
- Handle API communication with OpenRouter
- Manage model selection and switching
- Implement retry logic and error handling
- Format requests with proper context

**Key Methods:**
```typescript
interface IOpenRouterService {
  sendChatRequest(messages: ChatMessage[], model: string): Promise<AIResponse>;
  validateApiKey(apiKey: string): Promise<boolean>;
  getAvailableModels(): Promise<ModelInfo[]>;
  testConnection(): Promise<ConnectionStatus>;
}
```

### 4. Context Provider

**Location:** `extensions/fluxion-chat/src/contextProvider.ts`

**Responsibilities:**
- Gather relevant codebase context
- Include current file content and selections
- Scan project structure when needed
- Respect token limits and .gitignore patterns

**Key Methods:**
```typescript
interface IContextProvider {
  getCurrentContext(): Promise<CodeContext>;
  getFileContent(filePath: string): Promise<string>;
  getProjectStructure(maxDepth: number): Promise<FileTree>;
  getSelectedText(): string | undefined;
}
```

### 5. Theme Engine

**Location:** `extensions/fluxion-theme/src/themeEngine.ts`

**Responsibilities:**
- Apply Fluxion dark blue color scheme
- Integrate with VS Code's theme system
- Provide theme switching capabilities
- Maintain theme consistency across components

**Key Methods:**
```typescript
interface IThemeEngine {
  applyFluxionTheme(): void;
  revertToDefaultTheme(): void;
  updateThemeColors(colors: ThemeColors): void;
  isFluxionThemeActive(): boolean;
}
```

### 6. Configuration Manager

**Location:** `extensions/fluxion-chat/src/configurationManager.ts`

**Responsibilities:**
- Manage user settings and preferences
- Handle API key storage and validation
- Provide configuration UI
- Sync settings across VS Code instances

**Key Methods:**
```typescript
interface IConfigurationManager {
  getApiKey(): Promise<string | undefined>;
  setApiKey(apiKey: string): Promise<void>;
  getCurrentModel(): string;
  setCurrentModel(model: string): Promise<void>;
  openConfigurationUI(): void;
}
```

## Data Models

### Chat Message
```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  context?: CodeContext;
}
```

### Agent Action
```typescript
interface AgentAction {
  id: string;
  type: 'file_edit' | 'terminal_command' | 'file_create' | 'file_delete';
  description: string;
  target: string; // file path or command
  content?: string; // new file content or command args
  requiresConfirmation: boolean;
  isDestructive: boolean;
}
```

### Code Context
```typescript
interface CodeContext {
  currentFile?: {
    path: string;
    content: string;
    language: string;
  };
  selectedText?: string;
  workspaceRoot: string;
  openFiles: string[];
  projectStructure?: FileTree;
}
```

### AI Response
```typescript
interface AIResponse {
  message: string;
  actions?: AgentAction[];
  codeBlocks?: CodeBlock[];
  suggestions?: string[];
}
```

## Error Handling

### API Error Handling
- **Network Errors:** Implement exponential backoff retry logic
- **Rate Limiting:** Queue requests and respect API limits
- **Invalid API Key:** Show clear configuration instructions
- **Model Unavailable:** Fallback to alternative models

### Agent Action Error Handling
- **File Permission Errors:** Show clear error messages and suggest fixes
- **Command Execution Failures:** Capture stderr and provide debugging info
- **Workspace Validation:** Prevent actions outside workspace boundaries
- **Backup Failures:** Warn user and request confirmation to proceed

### UI Error Handling
- **Chat Panel Errors:** Show inline error messages with retry options
- **Theme Application Errors:** Gracefully fallback to default theme
- **Configuration Errors:** Provide step-by-step resolution guidance

## Testing Strategy

### Unit Tests
- **Service Layer Tests:** Mock external API calls and test business logic
- **Context Provider Tests:** Test file scanning and context gathering
- **Agent Controller Tests:** Test action validation and execution logic
- **Configuration Tests:** Test settings persistence and validation

### Integration Tests
- **VS Code Extension Tests:** Test panel registration and command integration
- **API Integration Tests:** Test OpenRouter service with real API calls
- **Theme Integration Tests:** Test theme application across VS Code components
- **File System Tests:** Test agent file operations with temporary directories

### End-to-End Tests
- **Chat Workflow Tests:** Test complete user conversation flows
- **Agent Action Tests:** Test file editing and command execution workflows
- **Configuration Tests:** Test API key setup and model switching
- **Error Recovery Tests:** Test error handling and recovery scenarios

## Security Considerations

### API Key Security
- Store API keys using VS Code's secure storage API
- Never log or expose API keys in plain text
- Validate API keys before storage
- Provide clear instructions for key rotation

### Agent Action Security
- Restrict agent operations to workspace directory only
- Implement command whitelist for terminal operations
- Require user confirmation for destructive actions
- Create automatic backups before significant changes

### Data Privacy
- Never send sensitive data to AI models without user consent
- Respect .gitignore patterns when gathering context
- Provide options to exclude specific files or directories
- Clear chat history on user request

## Performance Considerations

### Chat Response Performance
- Stream AI responses for better perceived performance
- Implement request queuing to prevent API overload
- Cache frequently used context data
- Optimize context size to balance relevance and speed

### VS Code Integration Performance
- Use VS Code's extension host for heavy operations
- Implement lazy loading for chat panel components
- Debounce context gathering operations
- Use web workers for file scanning when possible

### Memory Management
- Limit chat history size to prevent memory leaks
- Clean up event listeners on extension deactivation
- Implement proper disposal patterns for all components
- Monitor and optimize context data structures