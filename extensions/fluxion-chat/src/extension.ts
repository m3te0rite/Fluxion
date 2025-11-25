import * as vscode from 'vscode';
import { FluxionChatProvider } from './chatPanel';
import { ConfigurationManager } from './configurationManager';
import { OpenRouterService } from './openRouterService';
import { ContextProvider } from './contextProvider';
import { AIAgentController } from './aiAgent';

export function activate(context: vscode.ExtensionContext) {
    console.log('Fluxion AI extension is now active!');

    // Initialize services
    const configManager = new ConfigurationManager(context);
    const openRouterService = new OpenRouterService(configManager);
    const contextProvider = new ContextProvider();
    const aiAgent = new AIAgentController(openRouterService, contextProvider, configManager);

    // Create chat provider
    const chatProvider = new FluxionChatProvider(context, aiAgent, configManager);

    // Register chat panel
    vscode.window.registerWebviewViewProvider('fluxionChat', chatProvider);

    // Register commands
    const openChatCommand = vscode.commands.registerCommand('fluxion.openChat', () => {
        vscode.commands.executeCommand('fluxionChat.focus');
    });

    const configureCommand = vscode.commands.registerCommand('fluxion.configure', () => {
        configManager.openConfigurationUI();
    });

    const clearHistoryCommand = vscode.commands.registerCommand('fluxion.clearHistory', () => {
        chatProvider.clearHistory();
        vscode.window.showInformationMessage('Chat history cleared');
    });

    // Add to subscriptions
    context.subscriptions.push(
        openChatCommand,
        configureCommand,
        clearHistoryCommand
    );

    // Auto-activate theme if configured
    const config = vscode.workspace.getConfiguration('fluxion');
    if (config.get('autoActivateTheme', true)) {
        // Set the Fluxion theme as active
        vscode.workspace.getConfiguration('workbench').update(
            'colorTheme',
            'Fluxion Dark Blue',
            vscode.ConfigurationTarget.Global
        );
    }
}

export function deactivate() {
    console.log('Fluxion AI extension deactivated');
}