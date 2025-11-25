# Fluxion AI Agent System

## Overview

The Fluxion AI Agent System is a fully autonomous coding assistant that can read, edit, and create files in your workspace. Unlike simple chat interfaces, this is a true agentic system that can:

- **Understand Context**: Automatically gathers information about your workspace, open files, and current selection
- **Use Tools**: Has access to file system operations, search, and code editing capabilities
- **Think Step-by-Step**: Plans and executes multi-step workflows to accomplish complex tasks
- **Learn and Adapt**: Uses conversation history to maintain context across interactions

## Architecture

### Core Components

#### 1. FluxionAgentService (`fluxionAgentService.ts`)

The agent service provides the foundational tools that the AI can use:

**Available Tools:**
- `read_file` - Read file contents
- `write_file` - Write/overwrite file contents
- `edit_file` - Edit specific lines in a file
- `create_file` - Create a new file
- `delete_file` - Delete a file
- `list_files` - List files in a directory
- `search_files` - Search for text across files

**Context Gathering:**
- Workspace root directory
- Currently open files
- Active file and cursor position
- Current text selection

**Permission System:**
- Read operations: Auto-approved
- Write operations: Require user confirmation (configurable)
- Permission caching for repeated operations

#### 2. FluxionAgentOrchestrator (`fluxionAgentOrchestrator.ts`)

The orchestrator manages the agentic workflow loop:

**Workflow Process:**
1. Receives user message
2. Gathers workspace context
3. Calls AI model with available tools
4. If AI requests tool use:
   - Executes tools
   - Adds results to conversation
   - Calls AI again with results
5. Repeats until AI provides final response
6. Returns response to user

**Features:**
- Multi-turn conversations with tool use
- Workflow tracking and visualization
- Error handling and recovery
- Maximum iteration limits to prevent infinite loops

#### 3. FluxionChatService (`fluxionChatService.ts`)

The chat service manages sessions and integrates with the orchestrator:

**Session Management:**
- Create and manage chat sessions
- Persist conversation history
- Track message timestamps
- Session storage and retrieval

**Integration:**
- Connects user input to orchestrator
- Manages progress updates
- Handles streaming responses
- Error reporting

### Data Flow

```
User Input
    ↓
FluxionChatService
    ↓
FluxionAgentOrchestrator
    ↓
[Gather Context] → FluxionAgentService.getContext()
    ↓
[Call AI Model] → OpenRouter API
    ↓
[Tool Calls?]
    ├─ Yes → Execute Tools → Add Results → Loop Back
    └─ No → Return Response
    ↓
User Receives Response
```

## Tool System

### Tool Definition Format

Each tool is defined with:
- **Name**: Unique identifier
- **Description**: What the tool does
- **Parameters**: JSON Schema for parameters
- **Execute Function**: Implementation

Example:
```typescript
{
  name: 'read_file',
  description: 'Read the contents of a file',
  parameters: {
    type: 'object',
    properties: {
      path: { 
        type: 'string', 
        description: 'File path relative to workspace root' 
      }
    },
    required: ['path']
  },
  execute: async (params) => this.readFile(params.path)
}
```

### Tool Execution

When the AI decides to use a tool:

1. **AI Response**: Includes `tool_calls` array with function name and arguments
2. **Validation**: Parameters are validated against schema
3. **Permission Check**: User is prompted if needed
4. **Execution**: Tool function is called with parameters
5. **Result**: Returned to AI in next message

### Adding New Tools

To add a new tool:

1. Define the tool in `FluxionAgentService.registerTools()`
2. Implement the tool function
3. Add permission logic if needed
4. Update system prompt to describe the tool

## AI Model Integration

### OpenRouter API

The system uses OpenRouter to access multiple AI models:

**Supported Models:**
- Claude 3.5 Sonnet (Recommended for coding)
- Claude 3 Haiku (Fast, cost-effective)
- GPT-4o (OpenAI's latest)
- GPT-4o Mini (Faster, cheaper)
- Gemini Pro 1.5 (Long context)
- Llama 3.1 70B (Open source)
- Mistral 7B (Efficient)

### Function Calling

The system uses OpenAI's function calling format:

```json
{
  "model": "anthropic/claude-3.5-sonnet",
  "messages": [...],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "read_file",
        "description": "Read the contents of a file",
        "parameters": { ... }
      }
    }
  ],
  "tool_choice": "auto"
}
```

The AI can then respond with:
```json
{
  "tool_calls": [
    {
      "id": "call_123",
      "type": "function",
      "function": {
        "name": "read_file",
        "arguments": "{\"path\": \"src/main.ts\"}"
      }
    }
  ]
}
```

## System Prompt

The system prompt instructs the AI on how to behave:

**Key Instructions:**
- Think step-by-step before taking actions
- Read files before making changes
- Be precise with edits
- Explain reasoning
- Ask for clarification when needed
- Suggest improvements proactively
- Verify changes after editing

**Context Provided:**
- Available tools and their parameters
- Current workspace information
- Open files and active file
- Current selection (if any)

## Usage Examples

### Example 1: Simple File Read

**User:** "What's in the main.ts file?"

**Agent Workflow:**
1. Receives request
2. Calls `read_file` tool with path "src/main.ts"
3. Receives file contents
4. Summarizes and explains the code

### Example 2: Multi-Step Edit

**User:** "Add error handling to the fetchData function"

**Agent Workflow:**
1. Searches for fetchData function
2. Reads the file containing it
3. Analyzes the current implementation
4. Plans the changes needed
5. Uses `edit_file` to add try-catch block
6. Verifies the changes by reading again
7. Explains what was changed and why

### Example 3: Complex Task

**User:** "Create a new API endpoint for user authentication"

**Agent Workflow:**
1. Lists existing API files to understand structure
2. Reads example endpoints for patterns
3. Creates new route file
4. Adds authentication logic
5. Updates route registration
6. Creates test file
7. Explains the implementation

## Configuration

### Settings

```json
{
  "fluxion.chat.apiKey": "sk-or-v1-...",
  "fluxion.chat.model": "anthropic/claude-3.5-sonnet",
  "fluxion.chat.temperature": 0.7,
  "fluxion.chat.maxTokens": 4096,
  "fluxion.chat.contextLines": 50
}
```

### Permission Modes

- **Auto-Approve Reads**: Read operations don't require confirmation
- **Confirm Writes**: Write operations show permission dialog
- **Remember Choice**: Cache permission decisions per session
- **Batch Approval**: Approve multiple operations at once

## Security Considerations

### File Access

- **Workspace Scoped**: Can only access files in the open workspace
- **No System Files**: Cannot access files outside workspace
- **Permission Required**: Write operations require user approval
- **Audit Trail**: All operations are logged

### API Security

- **API Key Storage**: Stored securely in VSCode's storage
- **HTTPS Only**: All API calls use HTTPS
- **No Data Retention**: OpenRouter doesn't store conversations
- **Local Processing**: Context gathering happens locally

### Best Practices

1. **Review Changes**: Always review AI-generated code before committing
2. **Use Version Control**: Keep your code in git to easily revert changes
3. **Start Small**: Test with simple tasks before complex operations
4. **Monitor Actions**: Watch the workflow steps to understand what's happening
5. **Set Boundaries**: Use permission system to control what AI can do

## Troubleshooting

### Common Issues

**AI Not Using Tools:**
- Check that the model supports function calling
- Verify API key is configured
- Ensure workspace is open

**Permission Denied:**
- Check file permissions
- Verify workspace folder is accessible
- Review permission settings

**Slow Responses:**
- Try a faster model (Claude Haiku, GPT-4o Mini)
- Reduce max_tokens setting
- Check internet connection

**Tool Execution Errors:**
- Verify file paths are correct
- Check file exists before editing
- Ensure workspace is saved

### Debug Mode

Enable debug logging:
```json
{
  "fluxion.chat.debug": true
}
```

This logs:
- All tool calls and results
- AI model requests and responses
- Permission checks
- Error details

## Future Enhancements

### Planned Features

1. **Terminal Integration**: Execute shell commands
2. **Git Operations**: Commit, branch, merge
3. **Refactoring Tools**: Rename, extract, inline
4. **Test Generation**: Automatic test creation
5. **Documentation**: Generate docs from code
6. **Code Review**: Analyze and suggest improvements
7. **Multi-File Edits**: Coordinated changes across files
8. **Undo/Redo**: Revert AI changes easily

### Extensibility

The tool system is designed to be extensible:

- Add custom tools for your workflow
- Integrate with external APIs
- Create domain-specific agents
- Build specialized workflows

## Contributing

To contribute to the agent system:

1. Follow VSCode's coding standards
2. Add tests for new tools
3. Update documentation
4. Consider security implications
5. Test with multiple AI models

## License

This agent system is part of the Fluxion IDE and follows the same licensing terms as the main project.
