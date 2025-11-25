import * as vscode from 'vscode';

export class ConfigurationManager {
    private readonly secretStorage: vscode.SecretStorage;
    private readonly API_KEY_SECRET = 'fluxion.apiKey';

    constructor(private context: vscode.ExtensionContext) {
        this.secretStorage = context.secrets;
    }

    async getApiKey(): Promise<string | undefined> {
        return await this.secretStorage.get(this.API_KEY_SECRET);
    }

    async setApiKey(apiKey: string): Promise<void> {
        if (apiKey.trim()) {
            await this.secretStorage.store(this.API_KEY_SECRET, apiKey.trim());
        } else {
            await this.secretStorage.delete(this.API_KEY_SECRET);
        }
    }

    getCurrentModel(): string {
        const config = vscode.workspace.getConfiguration('fluxion');
        return config.get('model', 'anthropic/claude-3.5-sonnet');
    }

    async setCurrentModel(model: string): Promise<void> {
        const config = vscode.workspace.getConfiguration('fluxion');
        await config.update('model', model, vscode.ConfigurationTarget.Global);
    }

    getMaxContextSize(): number {
        const config = vscode.workspace.getConfiguration('fluxion');
        return config.get('maxContextSize', 8000);
    }

    async setMaxContextSize(size: number): Promise<void> {
        const config = vscode.workspace.getConfiguration('fluxion');
        await config.update('maxContextSize', size, vscode.ConfigurationTarget.Global);
    }

    getAutoActivateTheme(): boolean {
        const config = vscode.workspace.getConfiguration('fluxion');
        return config.get('autoActivateTheme', true);
    }

    async setAutoActivateTheme(activate: boolean): Promise<void> {
        const config = vscode.workspace.getConfiguration('fluxion');
        await config.update('autoActivateTheme', activate, vscode.ConfigurationTarget.Global);
    }

    async openConfigurationUI(): Promise<void> {
        const panel = vscode.window.createWebviewPanel(
            'fluxionConfig',
            'Fluxion AI Configuration',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = await this.getConfigurationHTML();

        // Handle messages from the webview
        panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'saveConfig':
                    await this.saveConfiguration(message.config);
                    vscode.window.showInformationMessage('Configuration saved successfully!');
                    panel.dispose();
                    break;
                case 'testConnection':
                    const result = await this.testApiConnection(message.apiKey);
                    panel.webview.postMessage({
                        command: 'connectionTestResult',
                        result
                    });
                    break;
                case 'loadConfig':
                    const currentConfig = await this.getCurrentConfiguration();
                    panel.webview.postMessage({
                        command: 'configLoaded',
                        config: currentConfig
                    });
                    break;
            }
        });

        // Load current configuration when panel opens
        setTimeout(() => {
            panel.webview.postMessage({ command: 'requestConfig' });
        }, 100);
    }

    private async getCurrentConfiguration() {
        const apiKey = await this.getApiKey();
        return {
            apiKey: apiKey ? '••••••••' + apiKey.slice(-4) : '',
            apiKeyMasked: !!apiKey,
            model: this.getCurrentModel(),
            maxContextSize: this.getMaxContextSize(),
            autoActivateTheme: this.getAutoActivateTheme()
        };
    }

    private async saveConfiguration(config: any): Promise<void> {
        if (config.apiKey && !config.apiKey.includes('••••')) {
            await this.setApiKey(config.apiKey);
        }
        await this.setCurrentModel(config.model);
        await this.setMaxContextSize(config.maxContextSize);
        await this.setAutoActivateTheme(config.autoActivateTheme);
    }

    private async testApiConnection(apiKey: string): Promise<any> {
        try {
            // Import OpenRouterService dynamically to avoid circular dependency
            const { OpenRouterService } = await import('./openRouterService');
            
            // Create temporary service for testing
            const tempConfigManager = {
                getApiKey: () => Promise.resolve(apiKey),
                getCurrentModel: () => 'anthropic/claude-3.5-sonnet'
            } as any;
            
            const service = new OpenRouterService(tempConfigManager);
            const result = await service.testConnection();
            
            return {
                success: result.connected,
                message: result.connected ? 
                    `Connection successful! Latency: ${result.latency}ms` : 
                    result.error,
                latency: result.latency
            };
        } catch (error) {
            return {
                success: false,
                message: `Connection test failed: ${error}`,
                latency: 0
            };
        }
    }

    private async getConfigurationHTML(): Promise<string> {
        return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Fluxion AI Configuration</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    padding: 20px;
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                }
                .form-group {
                    margin-bottom: 20px;
                }
                label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: bold;
                }
                input, select {
                    width: 100%;
                    padding: 8px;
                    border: 1px solid var(--vscode-input-border);
                    background-color: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border-radius: 3px;
                }
                button {
                    padding: 8px 16px;
                    margin-right: 10px;
                    border: none;
                    border-radius: 3px;
                    cursor: pointer;
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                }
                button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                .test-result {
                    margin-top: 10px;
                    padding: 10px;
                    border-radius: 3px;
                    display: none;
                }
                .test-result.success {
                    background-color: var(--vscode-testing-iconPassed);
                    color: white;
                }
                .test-result.error {
                    background-color: var(--vscode-testing-iconFailed);
                    color: white;
                }
                .description {
                    font-size: 12px;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 5px;
                }
            </style>
        </head>
        <body>
            <h1>Fluxion AI Configuration</h1>
            
            <div class="form-group">
                <label for="apiKey">OpenRouter API Key:</label>
                <input type="password" id="apiKey" placeholder="Enter your OpenRouter API key">
                <div class="description">
                    Get your API key from <a href="https://openrouter.ai">openrouter.ai</a>
                </div>
                <button onclick="testConnection()">Test Connection</button>
                <div id="testResult" class="test-result"></div>
            </div>

            <div class="form-group">
                <label for="model">AI Model:</label>
                <select id="model">
                    <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                    <option value="openai/gpt-4o">GPT-4o</option>
                    <option value="qwen/qwen-2.5-72b-instruct">Qwen 2.5 72B Instruct</option>
                    <option value="meta-llama/llama-3.1-70b-instruct">Llama 3.1 70B Instruct</option>
                </select>
                <div class="description">
                    Choose the AI model for chat responses
                </div>
            </div>

            <div class="form-group">
                <label for="maxContextSize">Max Context Size (tokens):</label>
                <input type="number" id="maxContextSize" min="1000" max="200000" step="1000">
                <div class="description">
                    Maximum number of tokens to include in context
                </div>
            </div>

            <div class="form-group">
                <label>
                    <input type="checkbox" id="autoActivateTheme"> Auto-activate Fluxion theme
                </label>
                <div class="description">
                    Automatically apply the Fluxion dark blue theme when the extension loads
                </div>
            </div>

            <button onclick="saveConfiguration()">Save Configuration</button>
            <button onclick="window.close()">Cancel</button>

            <script>
                const vscode = acquireVsCodeApi();
                
                // Request current configuration when page loads
                window.addEventListener('load', () => {
                    vscode.postMessage({ command: 'loadConfig' });
                });

                // Handle messages from extension
                window.addEventListener('message', event => {
                    const message = event.data;
                    
                    switch (message.command) {
                        case 'requestConfig':
                            vscode.postMessage({ command: 'loadConfig' });
                            break;
                        case 'configLoaded':
                            loadConfiguration(message.config);
                            break;
                        case 'connectionTestResult':
                            showTestResult(message.result);
                            break;
                    }
                });

                function loadConfiguration(config) {
                    if (!config.apiKeyMasked) {
                        document.getElementById('apiKey').value = config.apiKey || '';
                    } else {
                        document.getElementById('apiKey').placeholder = 'API key is configured (masked for security)';
                    }
                    document.getElementById('model').value = config.model;
                    document.getElementById('maxContextSize').value = config.maxContextSize;
                    document.getElementById('autoActivateTheme').checked = config.autoActivateTheme;
                }

                function testConnection() {
                    const apiKey = document.getElementById('apiKey').value;
                    if (!apiKey) {
                        showTestResult({ success: false, message: 'Please enter an API key first' });
                        return;
                    }
                    
                    const testResult = document.getElementById('testResult');
                    testResult.textContent = 'Testing connection...';
                    testResult.className = 'test-result';
                    testResult.style.display = 'block';
                    
                    vscode.postMessage({ 
                        command: 'testConnection', 
                        apiKey: apiKey 
                    });
                }

                function showTestResult(result) {
                    const testResult = document.getElementById('testResult');
                    testResult.textContent = result.message;
                    testResult.className = 'test-result ' + (result.success ? 'success' : 'error');
                    testResult.style.display = 'block';
                }

                function saveConfiguration() {
                    const config = {
                        apiKey: document.getElementById('apiKey').value,
                        model: document.getElementById('model').value,
                        maxContextSize: parseInt(document.getElementById('maxContextSize').value),
                        autoActivateTheme: document.getElementById('autoActivateTheme').checked
                    };
                    
                    vscode.postMessage({ 
                        command: 'saveConfig', 
                        config: config 
                    });
                }
            </script>
        </body>
        </html>
        `;
    }
}