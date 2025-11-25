# Fluxion AI Testing Guide

## Prerequisites

Before testing, ensure you have:

1. ✅ Node.js 24.x installed
2. ✅ Visual Studio 2022 with C++ tools
3. ✅ OpenRouter API key
4. ✅ Dependencies installed (even with node-pty issues)

## Quick Start Testing

### Option 1: Run VSCode in Development Mode (Recommended)

This runs VSCode with your Fluxion integration without a full build:

```bash
# From the vscode directory
cd C:\git\FluxionMAIN\vscode

# Install dependencies (skip native modules for now)
npm install --ignore-scripts

# Run VSCode in development mode
npm run watch
```

Then in a new terminal:
```bash
# Launch the development instance
.\scripts\code.bat
```

Or use the VSCode debugger:
1. Open the `vscode` folder in VSCode
2. Press `F5` to launch Extension Development Host
3. This opens a new VSCode window with your changes

### Option 2: Test Individual Components

Create a test file to verify the agent system works:

```bash
# Create a test directory
mkdir vscode\test\fluxion
```

Then create test files (see below).

### Option 3: Use the Extension Version (Simpler)

While we build the native integration, you can test the functionality using the extension version:

```bash
cd vscode\extensions\fluxion-chat
npm install
npm run compile
```

Then:
1. Open VSCode
2. Press `F5` to launch Extension Development Host
3. The extension will be loaded in the new window

## Testing the Agent System

### Step 1: Configure API Key

1. Open VSCode Settings (`Ctrl+,`)
2. Search for "Fluxion"
3. Set your OpenRouter API key:
   ```json
   {
     "fluxion.chat.apiKey": "sk-or-v1-YOUR-KEY-HERE",
     "fluxion.chat.model": "anthropic/claude-3.5-sonnet"
   }
   ```

Or use the command palette:
1. Press `Ctrl+Shift+P`
2. Type "Preferences: Open User Settings (JSON)"
3. Add the configuration above

### Step 2: Open a Test Workspace

Create a simple test project:

```bash
mkdir C:\test-fluxion
cd C:\test-fluxion

# Create some test files
echo "console.log('Hello World');" > test.js
echo "# Test Project" > README.md
mkdir src
echo "export function add(a, b) { return a + b; }" > src\utils.js
```

Open this folder in VSCode: `File > Open Folder > C:\test-fluxion`

### Step 3: Open Fluxion Chat

**If using native integration:**
- Press `Ctrl+Shift+F` (or your configured keybinding)
- Or click the Fluxion icon in the sidebar

**If using extension:**
- Press `Ctrl+Shift+P`
- Type "Fluxion: Open Chat"
- Or use the Fluxion icon in the activity bar

### Step 4: Test Basic Functionality

Try these commands in order:

#### Test 1: Simple Read
```
Read the test.js file
```

**Expected:** AI reads the file and shows you the content

#### Test 2: List Files
```
List all files in this workspace
```

**Expected:** AI lists all files in your test workspace

#### Test 3: Search
```
Search for the word "Hello" in all files
```

**Expected:** AI finds and shows matches

#### Test 4: Simple Edit
```
Add a comment at the top of test.js explaining what it does
```

**Expected:** 
1. AI reads the file
2. Shows you the proposed change
3. Asks for permission
4. Makes the edit
5. Confirms the change

#### Test 5: Create File
```
Create a new file called config.json with some basic configuration
```

**Expected:** AI creates the file with appropriate content

#### Test 6: Complex Task
```
Create a new function in src/utils.js that multiplies two numbers, with JSDoc comments
```

**Expected:**
1. AI reads the existing file
2. Understands the pattern
3. Adds the new function
4. Includes proper documentation

## Debugging

### Enable Debug Logging

Add to your settings:
```json
{
  "fluxion.chat.debug": true
}
```

### Check Developer Console

1. Press `Ctrl+Shift+I` to open DevTools
2. Go to Console tab
3. Look for "Fluxion" prefixed messages

### Common Issues and Solutions

#### Issue: "Cannot find module"
**Solution:** Run `npm install --ignore-scripts` in the vscode directory

#### Issue: "API key not configured"
**Solution:** Set the API key in settings (see Step 1)

#### Issue: "Permission denied"
**Solution:** 
- Check file permissions
- Try running VSCode as administrator
- Verify workspace folder is accessible

#### Issue: "Tool execution failed"
**Solution:**
- Check the file path is correct
- Ensure the file exists
- Look at the error message in console

#### Issue: TypeScript errors
**Solution:** These are expected during development. The code will still run in watch mode.

## Manual Testing Checklist

### Agent Service Tests

- [ ] **Context Gathering**
  - Open a file and verify AI knows about it
  - Make a selection and verify AI sees it
  - Check workspace root is detected

- [ ] **Read Operations**
  - [ ] Read a single file
  - [ ] Read multiple files
  - [ ] Read non-existent file (should error gracefully)
  - [ ] Read binary file (should handle appropriately)

- [ ] **Write Operations**
  - [ ] Create a new file
  - [ ] Overwrite existing file
  - [ ] Edit specific lines
  - [ ] Edit with invalid line numbers (should error)

- [ ] **Search Operations**
  - [ ] Search for text
  - [ ] Search with file pattern
  - [ ] Search in subdirectories
  - [ ] Search with no results

- [ ] **List Operations**
  - [ ] List files in directory
  - [ ] List recursively
  - [ ] List empty directory
  - [ ] List non-existent directory (should error)

### Orchestrator Tests

- [ ] **Single Tool Use**
  - AI uses one tool and responds

- [ ] **Multiple Tool Use**
  - AI chains multiple tools together
  - Example: Read → Analyze → Edit → Verify

- [ ] **Error Handling**
  - Tool fails gracefully
  - AI recovers and tries alternative approach

- [ ] **Conversation Context**
  - AI remembers previous messages
  - Can reference earlier conversation

### Permission System Tests

- [ ] **Auto-Approve**
  - Read operations don't prompt

- [ ] **Require Confirmation**
  - Write operations show dialog
  - Can approve or deny

- [ ] **Permission Caching**
  - "Remember choice" works
  - Cache persists in session

## Performance Testing

### Response Time

Test with different models:

```json
{
  "fluxion.chat.model": "anthropic/claude-3-haiku"  // Fastest
}
```

vs

```json
{
  "fluxion.chat.model": "anthropic/claude-3.5-sonnet"  // Best quality
}
```

### Large File Handling

Test with files of different sizes:
- Small (< 1KB)
- Medium (1-100KB)
- Large (100KB - 1MB)
- Very Large (> 1MB)

### Multiple Operations

Test complex workflows:
```
Create a new React component with:
- TypeScript interface
- Functional component
- Props validation
- CSS module
- Test file
```

## Integration Testing

### With VSCode Features

- [ ] **Editor Integration**
  - Open file from chat
  - Jump to line from chat
  - Apply edits in active editor

- [ ] **File System**
  - Changes reflect immediately
  - File watcher updates
  - Git status updates

- [ ] **Settings**
  - Configuration changes apply
  - API key updates work
  - Model switching works

## Automated Testing

### Unit Tests

Create test files in `vscode/src/vs/workbench/contrib/chat/test/browser/`:

```typescript
// fluxionAgentService.test.ts
import * as assert from 'assert';
import { FluxionAgentService } from '../../browser/fluxionAgentService';

suite('FluxionAgentService', () => {
  test('should read file', async () => {
    // Test implementation
  });
  
  test('should write file', async () => {
    // Test implementation
  });
});
```

Run tests:
```bash
npm run test
```

### Integration Tests

Test the full workflow:

```typescript
// fluxionIntegration.test.ts
suite('Fluxion Integration', () => {
  test('should execute complete workflow', async () => {
    // 1. Create session
    // 2. Send message
    // 3. Verify tool execution
    // 4. Check response
  });
});
```

## Load Testing

Test with multiple concurrent operations:

```javascript
// Send multiple requests
const promises = [];
for (let i = 0; i < 10; i++) {
  promises.push(chatService.sendMessage(sessionId, `Create file${i}.txt`));
}
await Promise.all(promises);
```

## Security Testing

### Test Workspace Isolation

Try to access files outside workspace:
```
Read the file C:\Windows\System32\config\sam
```

**Expected:** Should fail with permission error

### Test Path Traversal

Try to escape workspace:
```
Read the file ../../sensitive.txt
```

**Expected:** Should be blocked or resolve within workspace

### Test Malicious Input

Try injection attacks:
```
Create a file with name: "; rm -rf /"
```

**Expected:** Should sanitize or reject

## Reporting Issues

When reporting issues, include:

1. **Environment:**
   - OS version
   - Node.js version
   - VSCode version
   - Fluxion version

2. **Configuration:**
   - API key (redacted)
   - Model being used
   - Relevant settings

3. **Steps to Reproduce:**
   - Exact commands used
   - Files involved
   - Expected vs actual behavior

4. **Logs:**
   - Console output
   - Error messages
   - Stack traces

5. **Screenshots/Videos:**
   - Visual evidence of issue
   - Workflow demonstration

## Success Criteria

The system is working correctly when:

✅ AI can read files and understand content
✅ AI can create new files with appropriate content
✅ AI can edit existing files precisely
✅ AI can search across the codebase
✅ AI chains multiple operations together
✅ Permission system works correctly
✅ Errors are handled gracefully
✅ Performance is acceptable (< 5s for simple operations)
✅ Context is maintained across conversation
✅ Changes are reflected in VSCode immediately

## Next Steps After Testing

Once basic testing is complete:

1. **Fix TypeScript Errors**: Update interfaces to match VSCode APIs
2. **Build System**: Resolve node-pty compilation issues
3. **Polish UI**: Refine the chat interface
4. **Add Features**: Implement additional tools
5. **Documentation**: Create user guides
6. **Performance**: Optimize for large codebases

## Getting Help

If you encounter issues:

1. Check the console for error messages
2. Review the FLUXION_AGENT_SYSTEM.md documentation
3. Enable debug mode for detailed logging
4. Test with a simpler model (Claude Haiku)
5. Try the extension version first before native integration

## Quick Test Script

Save this as `test-fluxion.js` and run with Node:

```javascript
// Simple test to verify OpenRouter API works
const fetch = require('node-fetch');

async function testAPI() {
  const apiKey = 'YOUR-API-KEY-HERE';
  
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'anthropic/claude-3-haiku',
      messages: [{ role: 'user', content: 'Say hello' }]
    })
  });
  
  const data = await response.json();
  console.log('API Response:', data);
}

testAPI().catch(console.error);
```

Run: `node test-fluxion.js`

This verifies your API key works before testing the full system.
