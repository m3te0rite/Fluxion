# Fluxion Quick Start Guide

## 🚀 Get Testing in 5 Minutes

### Step 1: Test the API Connection (1 minute)

First, verify your OpenRouter API works:

```bash
cd C:\git\FluxionMAIN\vscode

# Set your API key (Windows CMD)
set OPENROUTER_API_KEY=sk-or-v1-YOUR-KEY-HERE

# Or PowerShell
$env:OPENROUTER_API_KEY="sk-or-v1-YOUR-KEY-HERE"

# Run the test
node test-fluxion-agent.js
```

**Expected Output:**
```
🚀 Starting Fluxion Agent Tests

Configuration:
  API Key: sk-or-v1-...
  Model: anthropic/claude-3-haiku
  Base URL: https://openrouter.ai/api/v1

📋 Test 1/3: Simple Read
🤖 FLUXION AGENT TEST
📝 User Message: "Read the index.js file"

🔄 Iteration 1/5
📡 Calling AI model...
✅ Received response

🛠️  AI wants to use 1 tool(s):
🔧 Executing tool: read_file
   ✓ Result: Content of index.js...

💬 Final Response:
The index.js file contains a simple hello function...

✅ TEST COMPLETE
```

If this works, your API is configured correctly! ✅

### Step 2: Run VSCode in Development Mode (2 minutes)

```bash
# Still in vscode directory
npm run watch
```

This starts the TypeScript compiler in watch mode. Leave it running.

**In a new terminal:**

```bash
cd C:\git\FluxionMAIN\vscode

# Windows
.\scripts\code.bat

# Or use the batch file
.\scripts\code-cli.bat
```

This launches VSCode with your Fluxion integration loaded.

### Step 3: Configure Fluxion (1 minute)

In the new VSCode window:

1. Press `Ctrl+,` to open Settings
2. Click the `{}` icon (top right) to open JSON settings
3. Add:

```json
{
  "fluxion.chat.apiKey": "sk-or-v1-YOUR-KEY-HERE",
  "fluxion.chat.model": "anthropic/claude-3-haiku",
  "fluxion.chat.enabled": true
}
```

4. Save the file

### Step 4: Test Fluxion Chat (1 minute)

1. **Open a test folder:**
   - Create: `C:\test-fluxion`
   - Add a file: `test.js` with content: `console.log('hello');`
   - Open this folder in VSCode

2. **Open Fluxion Chat:**
   - Press `Ctrl+Shift+P`
   - Type "Fluxion"
   - Look for Fluxion commands

3. **Try a simple command:**
   ```
   Read the test.js file and explain what it does
   ```

## Alternative: Test the Extension Version

If the native integration has issues, test the extension version:

```bash
cd C:\git\FluxionMAIN\vscode\extensions\fluxion-chat

# Install dependencies
npm install

# Compile
npm run compile

# Open in VSCode
code .
```

Then press `F5` to launch the Extension Development Host.

## Troubleshooting

### Issue: "Cannot find module"

```bash
cd C:\git\FluxionMAIN\vscode
npm install --ignore-scripts
```

### Issue: "API key not configured"

Make sure you set it in settings (Step 3) or environment variable.

### Issue: "Port already in use"

Kill any running VSCode instances:

```bash
# Windows
taskkill /F /IM code.exe
```

### Issue: TypeScript errors

These are expected. The watch mode will still work. We'll fix them later.

### Issue: "Command not found"

The Fluxion commands might not be registered yet. Try:
1. Reload window: `Ctrl+Shift+P` → "Developer: Reload Window"
2. Check the console: `Ctrl+Shift+I` → Console tab
3. Look for "Fluxion" messages

## What to Test

### ✅ Basic Tests

1. **API Connection**
   - Run `node test-fluxion-agent.js`
   - Should complete without errors

2. **Settings**
   - Open settings
   - Search "Fluxion"
   - Verify settings appear

3. **Console Logging**
   - Open DevTools (`Ctrl+Shift+I`)
   - Look for "Fluxion" messages
   - Should see initialization logs

### ✅ Agent Tests

Once the chat is working:

1. **Read File**
   ```
   Read test.js
   ```

2. **List Files**
   ```
   List all files in this folder
   ```

3. **Create File**
   ```
   Create a new file called hello.txt with "Hello World"
   ```

4. **Edit File**
   ```
   Add a comment to test.js explaining what it does
   ```

## Expected Behavior

### ✅ Working Correctly

- API test completes successfully
- VSCode launches without crashes
- Settings show Fluxion options
- Console shows "Fluxion: Services registered"
- Chat responds to messages
- Tools execute and show results

### ❌ Known Issues (OK for now)

- TypeScript compilation errors (we'll fix these)
- node-pty build failures (not needed for testing)
- Some UI elements not styled yet
- Permission dialogs not showing (auto-approved for now)

## Next Steps

Once basic testing works:

1. **Fix TypeScript Errors**
   - Update interfaces to match VSCode APIs
   - Fix type mismatches

2. **Polish UI**
   - Add Fluxion branding
   - Improve chat interface
   - Add workflow visualization

3. **Add Features**
   - Terminal integration
   - Git operations
   - More tools

4. **Build for Production**
   - Resolve node-pty issues
   - Create installer
   - Package for distribution

## Getting Help

If you're stuck:

1. **Check the logs:**
   - Console: `Ctrl+Shift+I`
   - Output panel: View → Output → Fluxion

2. **Try simpler tests:**
   - Start with API test
   - Then extension version
   - Finally native integration

3. **Verify environment:**
   - Node.js version: `node --version` (should be 24.x)
   - npm version: `npm --version`
   - VSCode version: Help → About

4. **Common fixes:**
   - Restart VSCode
   - Clear cache: Delete `vscode/out` folder
   - Reinstall: `npm install --ignore-scripts`

## Success Checklist

- [ ] API test passes
- [ ] VSCode launches in dev mode
- [ ] Settings show Fluxion options
- [ ] Console shows initialization
- [ ] Can send chat messages
- [ ] AI responds to messages
- [ ] Tools execute successfully
- [ ] Files can be read
- [ ] Files can be created/edited

Once all these work, you have a functioning Fluxion AI system! 🎉

## Time Estimate

- API Test: 1 minute
- VSCode Setup: 2 minutes
- Configuration: 1 minute
- First Test: 1 minute
- **Total: ~5 minutes**

## Support

For issues or questions:
- Check FLUXION_TESTING_GUIDE.md for detailed testing
- Review FLUXION_AGENT_SYSTEM.md for architecture
- Look at console logs for errors
- Try the extension version first if native integration fails
