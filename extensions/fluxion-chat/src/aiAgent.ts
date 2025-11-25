import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { OpenRouterService } from './openRouterService';
import { ContextProvider } from './contextProvider';
import { ConfigurationManager } from './configurationManager';
import { ChatMessage, AIResponse, AgentAction, ActionResult, ValidationResult, CodeContext } from './types';

export class AIAgentController {
    private readonly backupDir: string;
    private actionHistory: AgentAction[] = [];

    constructor(
        private openRouterService: OpenRouterService,
        private contextProvider: ContextProvider,
        private configManager: ConfigurationManager
    ) {
        // Create backup directory in extension's global storage
        this.backupDir = path.join(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '', '.fluxion-backups');
        this.ensureBackupDirectory();
    }

    async processUserMessage(message: string, context?: CodeContext): Promise<AIResponse> {
        try {
            // Get context if not provided
            if (!context) {
                const maxTokens = this.configManager.getMaxContextSize();
                context = await this.contextProvider.getContextForMessage(message, maxTokens);
            }

            // Build system prompt with context
            const systemPrompt = this.buildSystemPrompt(context);
            
            // Create messages array
            const messages: ChatMessage[] = [
                {
                    id: 'system',
                    role: 'system',
                    content: systemPrompt,
                    timestamp: new Date()
                },
                {
                    id: Date.now().toString(),
                    role: 'user',
                    content: message,
                    timestamp: new Date(),
                    context
                }
            ];

            // Send to AI service
            const response = await this.openRouterService.sendChatRequest(messages);

            // Validate any proposed actions
            if (response.actions && response.actions.length > 0) {
                for (const action of response.actions) {
                    const validation = await this.validateAction(action);
                    if (!validation.valid) {
                        action.requiresConfirmation = true;
                        // Add validation warnings to action description
                        action.description += `\n\nWarnings: ${validation.warnings.join(', ')}`;
                        if (validation.errors.length > 0) {
                            action.description += `\nErrors: ${validation.errors.join(', ')}`;
                        }
                    }
                }
            }

            return response;
        } catch (error) {
            throw new Error(`Failed to process message: ${error}`);
        }
    }

    async executeAction(action: AgentAction): Promise<ActionResult> {
        try {
            // Validate action before execution
            const validation = await this.validateAction(action);
            if (!validation.valid && validation.errors.length > 0) {
                return {
                    success: false,
                    message: 'Action validation failed',
                    error: validation.errors.join(', ')
                };
            }

            // Create backup if needed
            if (action.isDestructive || action.type === 'file_edit') {
                await this.createFileBackup(action.target);
            }

            let result: ActionResult;

            switch (action.type) {
                case 'file_edit':
                    result = await this.executeFileEdit(action);
                    break;
                case 'file_create':
                    result = await this.executeFileCreate(action);
                    break;
                case 'file_delete':
                    result = await this.executeFileDelete(action);
                    break;
                case 'terminal_command':
                    result = await this.executeTerminalCommand(action);
                    break;
                default:
                    result = {
                        success: false,
                        message: `Unknown action type: ${action.type}`
                    };
            }

            // Add to history if successful
            if (result.success) {
                this.actionHistory.push(action);
                
                // Limit history size
                if (this.actionHistory.length > 100) {
                    this.actionHistory = this.actionHistory.slice(-50);
                }
            }

            return result;
        } catch (error) {
            return {
                success: false,
                message: 'Action execution failed',
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    async createFileBackup(filePath: string): Promise<string> {
        try {
            if (!fs.existsSync(filePath)) {
                return ''; // No backup needed for non-existent files
            }

            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupFileName = `${path.basename(filePath)}.${timestamp}.backup`;
            const backupPath = path.join(this.backupDir, backupFileName);

            await fs.promises.copyFile(filePath, backupPath);
            return backupPath;
        } catch (error) {
            console.warn('Failed to create backup:', error);
            return '';
        }
    }

    async validateAction(action: AgentAction): Promise<ValidationResult> {
        const warnings: string[] = [];
        const errors: string[] = [];

        try {
            const workspaceRoot = this.contextProvider['getWorkspaceRoot']?.() || 
                                 vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '';

            switch (action.type) {
                case 'file_edit':
                case 'file_create':
                case 'file_delete':
                    // Validate file path is within workspace
                    if (!this.isPathInWorkspace(action.target, workspaceRoot)) {
                        errors.push('File path is outside workspace');
                    }

                    // Check if file exists for edit/delete operations
                    if ((action.type === 'file_edit' || action.type === 'file_delete') && 
                        !fs.existsSync(action.target)) {
                        errors.push('Target file does not exist');
                    }

                    // Check file permissions
                    if (fs.existsSync(action.target)) {
                        try {
                            await fs.promises.access(action.target, fs.constants.W_OK);
                        } catch {
                            errors.push('No write permission for target file');
                        }
                    }

                    // Warn about important files
                    if (this.isImportantFile(action.target)) {
                        warnings.push('Modifying important system file');
                        action.isDestructive = true;
                    }
                    break;

                case 'terminal_command':
                    // Validate command safety
                    if (this.isDangerousCommand(action.target)) {
                        errors.push('Command is potentially dangerous');
                    }

                    // Warn about destructive commands
                    if (this.isDestructiveCommand(action.target)) {
                        warnings.push('Command may modify files or system state');
                        action.isDestructive = true;
                    }
                    break;
            }

            return {
                valid: errors.length === 0,
                warnings,
                errors
            };
        } catch (error) {
            return {
                valid: false,
                warnings,
                errors: [`Validation error: ${error}`]
            };
        }
    }

    private buildSystemPrompt(context: CodeContext): string {
        let prompt = `You are Fluxion AI, an intelligent coding assistant integrated into VS Code. You can help with code analysis, generation, refactoring, and automation.

CAPABILITIES:
- Analyze and explain code
- Generate new code and files
- Refactor existing code
- Execute terminal commands
- Create, edit, and delete files
- Provide coding suggestions and best practices

CURRENT CONTEXT:`;

        if (context.workspaceRoot) {
            prompt += `\nWorkspace: ${path.basename(context.workspaceRoot)}`;
        }

        if (context.currentFile) {
            prompt += `\nCurrent file: ${path.basename(context.currentFile.path)} (${context.currentFile.language})`;
            if (context.currentFile.content.length < 2000) {
                prompt += `\nFile content:\n\`\`\`${context.currentFile.language}\n${context.currentFile.content}\n\`\`\``;
            } else {
                prompt += `\nFile content (truncated):\n\`\`\`${context.currentFile.language}\n${context.currentFile.content.substring(0, 2000)}...\n\`\`\``;
            }
        }

        if (context.selectedText) {
            prompt += `\nSelected text:\n\`\`\`\n${context.selectedText}\n\`\`\``;
        }

        if (context.projectStructure) {
            prompt += `\nProject structure:\n${this.serializeFileTree(context.projectStructure)}`;
        }

        prompt += `

ACTIONS:
When you need to perform actions, use this format:

\`\`\`action
{
  "type": "file_edit|file_create|file_delete|terminal_command",
  "description": "Human-readable description of what this action does",
  "target": "file/path/or/command",
  "content": "new file content or command arguments (optional)",
  "requiresConfirmation": true,
  "isDestructive": false
}
\`\`\`

GUIDELINES:
- Always explain your reasoning before suggesting actions
- Be cautious with destructive operations
- Prefer safe, reversible changes
- Ask for confirmation on important modifications
- Provide clear, helpful explanations
- Focus on the user's specific request and context`;

        return prompt;
    }

    private async executeFileEdit(action: AgentAction): Promise<ActionResult> {
        try {
            if (!action.content) {
                return {
                    success: false,
                    message: 'No content provided for file edit'
                };
            }

            await fs.promises.writeFile(action.target, action.content, 'utf8');

            // Refresh VS Code if file is open
            const document = vscode.workspace.textDocuments.find(
                doc => doc.uri.fsPath === action.target
            );
            if (document) {
                // Force VS Code to reload the file
                await vscode.commands.executeCommand('workbench.action.files.revert');
            }

            return {
                success: true,
                message: `Successfully edited ${path.basename(action.target)}`,
                changes: [action.target]
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to edit file',
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    private async executeFileCreate(action: AgentAction): Promise<ActionResult> {
        try {
            const dir = path.dirname(action.target);
            await fs.promises.mkdir(dir, { recursive: true });
            await fs.promises.writeFile(action.target, action.content || '', 'utf8');

            return {
                success: true,
                message: `Successfully created ${path.basename(action.target)}`,
                changes: [action.target]
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create file',
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    private async executeFileDelete(action: AgentAction): Promise<ActionResult> {
        try {
            await fs.promises.unlink(action.target);

            return {
                success: true,
                message: `Successfully deleted ${path.basename(action.target)}`,
                changes: [action.target]
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to delete file',
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    private async executeTerminalCommand(action: AgentAction): Promise<ActionResult> {
        try {
            const terminal = vscode.window.createTerminal({
                name: 'Fluxion AI',
                cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath
            });

            terminal.show();
            terminal.sendText(action.target);

            return {
                success: true,
                message: `Executed command: ${action.target}`,
                changes: []
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to execute command',
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    private isPathInWorkspace(filePath: string, workspaceRoot: string): boolean {
        if (!workspaceRoot) return false;
        const resolvedPath = path.resolve(filePath);
        const resolvedWorkspace = path.resolve(workspaceRoot);
        return resolvedPath.startsWith(resolvedWorkspace);
    }

    private isImportantFile(filePath: string): boolean {
        const fileName = path.basename(filePath).toLowerCase();
        const importantFiles = [
            'package.json', 'package-lock.json', 'yarn.lock',
            '.gitignore', '.env', '.env.local',
            'tsconfig.json', 'jsconfig.json',
            'webpack.config.js', 'vite.config.js'
        ];
        return importantFiles.includes(fileName);
    }

    private isDangerousCommand(command: string): boolean {
        const dangerousCommands = [
            'rm -rf', 'del /s', 'format', 'fdisk',
            'sudo rm', 'chmod 777', 'chown',
            'kill -9', 'killall', 'shutdown',
            'reboot', 'halt', 'init 0'
        ];
        return dangerousCommands.some(dangerous => 
            command.toLowerCase().includes(dangerous.toLowerCase())
        );
    }

    private isDestructiveCommand(command: string): boolean {
        const destructivePatterns = [
            'rm ', 'del ', 'move ', 'mv ',
            'git reset --hard', 'git clean -fd',
            'npm uninstall', 'yarn remove',
            'docker rm', 'docker rmi'
        ];
        return destructivePatterns.some(pattern => 
            command.toLowerCase().includes(pattern.toLowerCase())
        );
    }

    private ensureBackupDirectory(): void {
        try {
            if (!fs.existsSync(this.backupDir)) {
                fs.mkdirSync(this.backupDir, { recursive: true });
            }
        } catch (error) {
            console.warn('Failed to create backup directory:', error);
        }
    }

    private serializeFileTree(tree: any, indent: string = ''): string {
        let result = `${indent}${tree.name}\n`;
        if (tree.children) {
            for (const child of tree.children) {
                result += this.serializeFileTree(child, indent + '  ');
            }
        }
        return result;
    }

    getActionHistory(): AgentAction[] {
        return [...this.actionHistory];
    }

    clearActionHistory(): void {
        this.actionHistory = [];
    }
}