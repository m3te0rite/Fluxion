import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { CodeContext, FileTree } from './types';

export class ContextProvider {
    private readonly maxFileSize = 1024 * 1024; // 1MB max file size
    private readonly excludePatterns = [
        '**/node_modules/**',
        '**/dist/**',
        '**/build/**',
        '**/out/**',
        '**/.git/**',
        '**/coverage/**',
        '**/*.log',
        '**/*.min.js',
        '**/*.bundle.js'
    ];

    async getCurrentContext(): Promise<CodeContext> {
        const workspaceRoot = this.getWorkspaceRoot();
        const currentFile = await this.getCurrentFileInfo();
        const selectedText = this.getSelectedText();
        const openFiles = this.getOpenFiles();

        return {
            currentFile,
            selectedText,
            workspaceRoot,
            openFiles
        };
    }

    async getFileContent(filePath: string): Promise<string> {
        try {
            // Check if file is too large
            const stats = await fs.promises.stat(filePath);
            if (stats.size > this.maxFileSize) {
                return `[File too large: ${this.formatFileSize(stats.size)}]`;
            }

            // Check if file is binary
            if (this.isBinaryFile(filePath)) {
                return `[Binary file: ${path.basename(filePath)}]`;
            }

            const content = await fs.promises.readFile(filePath, 'utf8');
            return content;
        } catch (error) {
            return `[Error reading file: ${error}]`;
        }
    }

    async getProjectStructure(maxDepth: number = 3): Promise<FileTree> {
        const workspaceRoot = this.getWorkspaceRoot();
        if (!workspaceRoot) {
            throw new Error('No workspace folder open');
        }

        return await this.buildFileTree(workspaceRoot, maxDepth, 0);
    }

    getSelectedText(): string | undefined {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selection.isEmpty) {
            return undefined;
        }

        return editor.document.getText(editor.selection);
    }

    private getWorkspaceRoot(): string {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return '';
        }
        return workspaceFolders[0].uri.fsPath;
    }

    private async getCurrentFileInfo(): Promise<CodeContext['currentFile'] | undefined> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return undefined;
        }

        const document = editor.document;
        const filePath = document.uri.fsPath;
        const content = document.getText();
        const language = document.languageId;

        return {
            path: filePath,
            content,
            language
        };
    }

    private getOpenFiles(): string[] {
        return vscode.workspace.textDocuments
            .filter(doc => !doc.isUntitled && doc.uri.scheme === 'file')
            .map(doc => doc.uri.fsPath);
    }

    private async buildFileTree(dirPath: string, maxDepth: number, currentDepth: number): Promise<FileTree> {
        const stats = await fs.promises.stat(dirPath);
        const name = path.basename(dirPath);

        if (stats.isFile()) {
            return {
                name,
                path: dirPath,
                type: 'file'
            };
        }

        const tree: FileTree = {
            name,
            path: dirPath,
            type: 'directory',
            children: []
        };

        if (currentDepth >= maxDepth) {
            return tree;
        }

        try {
            const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dirPath, entry.name);
                
                // Skip excluded patterns
                if (this.shouldExclude(fullPath)) {
                    continue;
                }

                try {
                    const childTree = await this.buildFileTree(fullPath, maxDepth, currentDepth + 1);
                    tree.children!.push(childTree);
                } catch (error) {
                    // Skip files/directories we can't access
                    continue;
                }
            }

            // Sort children: directories first, then files
            tree.children!.sort((a, b) => {
                if (a.type !== b.type) {
                    return a.type === 'directory' ? -1 : 1;
                }
                return a.name.localeCompare(b.name);
            });

        } catch (error) {
            // If we can't read the directory, return it without children
        }

        return tree;
    }

    private shouldExclude(filePath: string): boolean {
        const relativePath = path.relative(this.getWorkspaceRoot(), filePath);
        
        return this.excludePatterns.some(pattern => {
            // Convert glob pattern to regex
            const regexPattern = pattern
                .replace(/\*\*/g, '.*')
                .replace(/\*/g, '[^/]*')
                .replace(/\?/g, '[^/]');
            
            const regex = new RegExp(regexPattern);
            return regex.test(relativePath);
        });
    }

    private isBinaryFile(filePath: string): boolean {
        const ext = path.extname(filePath).toLowerCase();
        const binaryExtensions = [
            '.exe', '.dll', '.so', '.dylib',
            '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.ico',
            '.mp3', '.mp4', '.avi', '.mov', '.wmv',
            '.zip', '.rar', '.7z', '.tar', '.gz',
            '.pdf', '.doc', '.docx', '.xls', '.xlsx',
            '.bin', '.dat', '.db', '.sqlite'
        ];
        
        return binaryExtensions.includes(ext);
    }

    private formatFileSize(bytes: number): string {
        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;
        
        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }
        
        return `${size.toFixed(1)} ${units[unitIndex]}`;
    }

    async getContextForMessage(message: string, maxTokens: number = 8000): Promise<CodeContext> {
        const context = await this.getCurrentContext();
        
        // Estimate token count (rough approximation: 1 token ≈ 4 characters)
        let tokenCount = 0;
        const estimateTokens = (text: string) => Math.ceil(text.length / 4);
        
        // Always include current file if available
        if (context.currentFile) {
            tokenCount += estimateTokens(context.currentFile.content);
        }
        
        // Include selected text (highest priority)
        if (context.selectedText) {
            tokenCount += estimateTokens(context.selectedText);
        }
        
        // Add project structure if we have room
        if (tokenCount < maxTokens * 0.7) {
            try {
                context.projectStructure = await this.getProjectStructure(2);
                const structureText = this.serializeFileTree(context.projectStructure);
                tokenCount += estimateTokens(structureText);
            } catch (error) {
                console.warn('Failed to get project structure:', error);
            }
        }
        
        // Truncate current file content if necessary
        if (context.currentFile && tokenCount > maxTokens) {
            const availableTokens = maxTokens - (tokenCount - estimateTokens(context.currentFile.content));
            const maxChars = availableTokens * 4;
            
            if (maxChars > 0) {
                context.currentFile.content = context.currentFile.content.substring(0, maxChars) + 
                    '\n\n[Content truncated due to length...]';
            }
        }
        
        return context;
    }

    private serializeFileTree(tree: FileTree, indent: string = ''): string {
        let result = `${indent}${tree.name}\n`;
        
        if (tree.children) {
            for (const child of tree.children) {
                result += this.serializeFileTree(child, indent + '  ');
            }
        }
        
        return result;
    }
}