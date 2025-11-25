import * as vscode from 'vscode';
import { AIAgentController } from './aiAgent';
import { ConfigurationManager } from './configurationManager';
import { ChatMessage, AgentAction } from './types';

export class FluxionChatProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'fluxionChat';
    private _view?: vscode.WebviewView;
    private chatHistory: ChatMessage[] = [];

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly aiAgent: AIAgentController,
        private readonly configManager: ConfigurationManager
    ) {
        this.loadChatHistory();
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.context.extensionUri]
        };

        webviewView.webview.html = this.getHtmlForWebview(webviewView.webview);

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'sendMessage':
                    await this.handleSendMessage(data.message);
                    break;
                case 'executeAction':
                    await this.handleExecuteAction(data.actionId);
                    break;
                case 'clearHistory':
                    this.clearHistory();
                    break;
                case 'openConfig':
                    this.configManager.openConfigurationUI();
                    break;
                case 'requestHistory':
                    this.sendChatHistory();
                    break;
            }
        });

        // Send initial chat history
        setTimeout(() => {
            this.sendChatHistory();
        }, 100);
    }

    private async handleSendMessage(message: string) {
        if (!message.trim()) return;

        // Check if API key is configured
        const apiKey = await this.configManager.getApiKey();
        if (!apiKey) {
            this.sendMessage({
                type: 'error',
                message: 'Please configure your OpenRouter API key first. Click the gear icon to open settings.'
            });
            return;
        }

        // Add user message to history
        const userMessage: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            content: message,
            timestamp: new Date()
        };

        this.chatHistory.push(userMessage);
        this.saveChatHistory();

        // Send user message to webview
        this.sendMessage({
            type: 'userMessage',
            message: userMessage
        });

        // Show typing indicator
        this.sendMessage({
            type: 'typing',
            isTyping: true
        });

        try {
            // Process message with AI agent
            const response = await this.aiAgent.processUserMessage(message);

            // Create assistant message
            const assistantMessage: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response.message,
                timestamp: new Date()
            };

            this.chatHistory.push(assistantMessage);
            this.saveChatHistory();

            // Send response to webview
            this.sendMessage({
                type: 'assistantMessage',
                message: assistantMessage,
                actions: response.actions,
                codeBlocks: response.codeBlocks
            });

        } catch (error) {
            console.error('Error processing message:', error);
            this.sendMessage({
                type: 'error',
                message: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`
            });
        } finally {
            // Hide typing indicator
            this.sendMessage({
                type: 'typing',
                isTyping: false
            });
        }
    }

    private async handleExecuteAction(actionId: string) {
        // Find the action in recent messages
        let targetAction: AgentAction | undefined;
        
        for (const message of this.chatHistory.slice().reverse()) {
            if (message.role === 'assistant') {
                // Actions would be stored in message metadata or we need to parse them
                // For now, we'll need to re-parse the message content
                break;
            }
        }

        if (!targetAction) {
            this.sendMessage({
                type: 'error',
                message: 'Action not found or expired'
            });
            return;
        }

        // Show confirmation dialog for destructive actions
        if (targetAction.requiresConfirmation) {
            const confirm = await vscode.window.showWarningMessage(
                `Execute action: ${targetAction.description}`,
                { modal: true },
                'Execute',
                'Cancel'
            );

            if (confirm !== 'Execute') {
                return;
            }
        }

        try {
            // Execute the action
            const result = await this.aiAgent.executeAction(targetAction);

            if (result.success) {
                this.sendMessage({
                    type: 'actionResult',
                    success: true,
                    message: result.message,
                    changes: result.changes
                });

                vscode.window.showInformationMessage(result.message);
            } else {
                this.sendMessage({
                    type: 'actionResult',
                    success: false,
                    message: result.error || result.message
                });

                vscode.window.showErrorMessage(result.error || result.message);
            }

        } catch (error) {
            const errorMessage = `Failed to execute action: ${error}`;
            this.sendMessage({
                type: 'error',
                message: errorMessage
            });
            vscode.window.showErrorMessage(errorMessage);
        }
    }

    private sendMessage(message: any) {
        if (this._view) {
            this._view.webview.postMessage(message);
        }
    }

    private sendChatHistory() {
        this.sendMessage({
            type: 'chatHistory',
            history: this.chatHistory
        });
    }

    public clearHistory() {
        this.chatHistory = [];
        this.saveChatHistory();
        this.sendMessage({
            type: 'clearHistory'
        });
    }

    private loadChatHistory() {
        try {
            const workspaceState = this.context.workspaceState;
            const history = workspaceState.get<ChatMessage[]>('fluxion.chatHistory', []);
            this.chatHistory = history;
        } catch (error) {
            console.warn('Failed to load chat history:', error);
            this.chatHistory = [];
        }
    }

    private saveChatHistory() {
        try {
            const workspaceState = this.context.workspaceState;
            // Keep only last 100 messages to prevent storage bloat
            const historyToSave = this.chatHistory.slice(-100);
            workspaceState.update('fluxion.chatHistory', historyToSave);
        } catch (error) {
            console.warn('Failed to save chat history:', error);
        }
    }

    private getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Fluxion AI Chat</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                    margin: 0;
                    padding: 0;
                    height: 100vh;
                    display: flex;
                    flex-direction: column;
                }

                .chat-container {
                    display: flex;
                    flex-direction: column;
                    height: 100%;
                }

                .chat-header {
                    padding: 10px;
                    border-bottom: 1px solid var(--vscode-panel-border);
                    background-color: var(--vscode-panel-background);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .chat-title {
                    font-weight: bold;
                    color: #4a9eff;
                }

                .header-buttons {
                    display: flex;
                    gap: 5px;
                }

                .header-btn {
                    background: none;
                    border: none;
                    color: var(--vscode-foreground);
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 3px;
                    font-size: 14px;
                }

                .header-btn:hover {
                    background-color: var(--vscode-toolbar-hoverBackground);
                }

                .messages-container {
                    flex: 1;
                    overflow-y: auto;
                    padding: 10px;
                }

                .message {
                    margin-bottom: 15px;
                    padding: 10px;
                    border-radius: 8px;
                    max-width: 90%;
                }

                .message.user {
                    background-color: #4a9eff;
                    color: white;
                    margin-left: auto;
                    text-align: right;
                }

                .message.assistant {
                    background-color: var(--vscode-input-background);
                    border: 1px solid var(--vscode-input-border);
                }

                .message.error {
                    background-color: var(--vscode-inputValidation-errorBackground);
                    border: 1px solid var(--vscode-inputValidation-errorBorder);
                    color: var(--vscode-inputValidation-errorForeground);
                }

                .message-content {
                    white-space: pre-wrap;
                    word-wrap: break-word;
                }

                .message-timestamp {
                    font-size: 11px;
                    opacity: 0.7;
                    margin-top: 5px;
                }

                .code-block {
                    background-color: var(--vscode-textCodeBlock-background);
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                    padding: 10px;
                    margin: 10px 0;
                    font-family: var(--vscode-editor-font-family);
                    font-size: var(--vscode-editor-font-size);
                    overflow-x: auto;
                }

                .actions-container {
                    margin-top: 10px;
                    padding: 10px;
                    background-color: var(--vscode-panel-background);
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                }

                .action-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 8px;
                    margin: 5px 0;
                    background-color: var(--vscode-input-background);
                    border-radius: 4px;
                }

                .action-btn {
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    padding: 6px 12px;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 12px;
                }

                .action-btn:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }

                .input-container {
                    padding: 10px;
                    border-top: 1px solid var(--vscode-panel-border);
                    background-color: var(--vscode-panel-background);
                }

                .input-row {
                    display: flex;
                    gap: 5px;
                }

                .message-input {
                    flex: 1;
                    padding: 8px;
                    border: 1px solid var(--vscode-input-border);
                    background-color: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border-radius: 3px;
                    resize: vertical;
                    min-height: 60px;
                    font-family: inherit;
                }

                .send-btn {
                    background-color: #4a9eff;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 3px;
                    cursor: pointer;
                    font-weight: bold;
                }

                .send-btn:hover {
                    background-color: #6bb0ff;
                }

                .send-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .typing-indicator {
                    display: none;
                    padding: 10px;
                    font-style: italic;
                    color: var(--vscode-descriptionForeground);
                }

                .typing-indicator.show {
                    display: block;
                }

                .empty-state {
                    text-align: center;
                    padding: 40px 20px;
                    color: var(--vscode-descriptionForeground);
                }

                .empty-state-icon {
                    font-size: 48px;
                    margin-bottom: 16px;
                }
            </style>
        </head>
        <body>
            <div class="chat-container">
                <div class="chat-header">
                    <div class="chat-title">⚡ Fluxion AI</div>
                    <div class="header-buttons">
                        <button class="header-btn" onclick="openConfig()" title="Configure AI">⚙️</button>
                        <button class="header-btn" onclick="clearHistory()" title="Clear History">🗑️</button>
                    </div>
                </div>

                <div class="messages-container" id="messagesContainer">
                    <div class="empty-state" id="emptyState">
                        <div class="empty-state-icon">🤖</div>
                        <div>Welcome to Fluxion AI!</div>
                        <div style="font-size: 12px; margin-top: 8px;">
                            Ask me anything about your code, and I can help with analysis, refactoring, and automation.
                        </div>
                    </div>
                </div>

                <div class="typing-indicator" id="typingIndicator">
                    AI is thinking...
                </div>

                <div class="input-container">
                    <div class="input-row">
                        <textarea 
                            class="message-input" 
                            id="messageInput" 
                            placeholder="Ask me anything about your code..."
                            rows="3"
                        ></textarea>
                        <button class="send-btn" id="sendBtn" onclick="sendMessage()">Send</button>
                    </div>
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                let pendingActions = new Map();

                // Request chat history on load
                window.addEventListener('load', () => {
                    vscode.postMessage({ type: 'requestHistory' });
                });

                // Handle messages from extension
                window.addEventListener('message', event => {
                    const message = event.data;
                    
                    switch (message.type) {
                        case 'chatHistory':
                            loadChatHistory(message.history);
                            break;
                        case 'userMessage':
                            addMessage(message.message, 'user');
                            break;
                        case 'assistantMessage':
                            addMessage(message.message, 'assistant', message.actions, message.codeBlocks);
                            break;
                        case 'error':
                            addErrorMessage(message.message);
                            break;
                        case 'typing':
                            showTypingIndicator(message.isTyping);
                            break;
                        case 'clearHistory':
                            clearMessages();
                            break;
                        case 'actionResult':
                            showActionResult(message);
                            break;
                    }
                });

                function loadChatHistory(history) {
                    clearMessages();
                    history.forEach(message => {
                        addMessage(message, message.role);
                    });
                }

                function addMessage(message, role, actions, codeBlocks) {
                    const container = document.getElementById('messagesContainer');
                    const emptyState = document.getElementById('emptyState');
                    
                    if (emptyState) {
                        emptyState.style.display = 'none';
                    }

                    const messageDiv = document.createElement('div');
                    messageDiv.className = \`message \${role}\`;

                    let content = \`<div class="message-content">\${escapeHtml(message.content)}</div>\`;
                    
                    if (message.timestamp) {
                        const time = new Date(message.timestamp).toLocaleTimeString();
                        content += \`<div class="message-timestamp">\${time}</div>\`;
                    }

                    // Add code blocks
                    if (codeBlocks && codeBlocks.length > 0) {
                        codeBlocks.forEach(block => {
                            content += \`<div class="code-block"><strong>\${block.language}:</strong><br><code>\${escapeHtml(block.code)}</code></div>\`;
                        });
                    }

                    // Add actions
                    if (actions && actions.length > 0) {
                        content += '<div class="actions-container"><strong>Available Actions:</strong>';
                        actions.forEach(action => {
                            const actionId = \`action_\${Date.now()}_\${Math.random().toString(36).substr(2, 9)}\`;
                            pendingActions.set(actionId, action);
                            content += \`
                                <div class="action-item">
                                    <span>\${escapeHtml(action.description)}</span>
                                    <button class="action-btn" onclick="executeAction('\${actionId}')">
                                        \${action.requiresConfirmation ? 'Confirm & Execute' : 'Execute'}
                                    </button>
                                </div>
                            \`;
                        });
                        content += '</div>';
                    }

                    messageDiv.innerHTML = content;
                    container.appendChild(messageDiv);
                    container.scrollTop = container.scrollHeight;
                }

                function addErrorMessage(errorText) {
                    const container = document.getElementById('messagesContainer');
                    const messageDiv = document.createElement('div');
                    messageDiv.className = 'message error';
                    messageDiv.innerHTML = \`<div class="message-content">\${escapeHtml(errorText)}</div>\`;
                    container.appendChild(messageDiv);
                    container.scrollTop = container.scrollHeight;
                }

                function showTypingIndicator(show) {
                    const indicator = document.getElementById('typingIndicator');
                    indicator.className = show ? 'typing-indicator show' : 'typing-indicator';
                }

                function clearMessages() {
                    const container = document.getElementById('messagesContainer');
                    container.innerHTML = \`
                        <div class="empty-state" id="emptyState">
                            <div class="empty-state-icon">🤖</div>
                            <div>Welcome to Fluxion AI!</div>
                            <div style="font-size: 12px; margin-top: 8px;">
                                Ask me anything about your code, and I can help with analysis, refactoring, and automation.
                            </div>
                        </div>
                    \`;
                    pendingActions.clear();
                }

                function sendMessage() {
                    const input = document.getElementById('messageInput');
                    const message = input.value.trim();
                    
                    if (!message) return;
                    
                    vscode.postMessage({
                        type: 'sendMessage',
                        message: message
                    });
                    
                    input.value = '';
                    input.focus();
                }

                function executeAction(actionId) {
                    vscode.postMessage({
                        type: 'executeAction',
                        actionId: actionId
                    });
                }

                function openConfig() {
                    vscode.postMessage({ type: 'openConfig' });
                }

                function clearHistory() {
                    vscode.postMessage({ type: 'clearHistory' });
                }

                function showActionResult(result) {
                    const message = result.success ? 
                        \`✅ \${result.message}\` : 
                        \`❌ \${result.message}\`;
                    addErrorMessage(message);
                }

                function escapeHtml(text) {
                    const div = document.createElement('div');
                    div.textContent = text;
                    return div.innerHTML;
                }

                // Handle Enter key in textarea
                document.getElementById('messageInput').addEventListener('keydown', function(e) {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                    }
                });

                // Focus input on load
                window.addEventListener('load', () => {
                    document.getElementById('messageInput').focus();
                });
            </script>
        </body>
        </html>`;
    }
}