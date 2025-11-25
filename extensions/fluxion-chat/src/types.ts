export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    context?: CodeContext;
}

export interface AgentAction {
    id: string;
    type: 'file_edit' | 'terminal_command' | 'file_create' | 'file_delete';
    description: string;
    target: string; // file path or command
    content?: string; // new file content or command args
    requiresConfirmation: boolean;
    isDestructive: boolean;
}

export interface CodeContext {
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

export interface AIResponse {
    message: string;
    actions?: AgentAction[];
    codeBlocks?: CodeBlock[];
    suggestions?: string[];
}

export interface CodeBlock {
    language: string;
    code: string;
    filename?: string;
}

export interface FileTree {
    name: string;
    path: string;
    type: 'file' | 'directory';
    children?: FileTree[];
}

export interface ModelInfo {
    id: string;
    name: string;
    description?: string;
    contextLength?: number;
}

export interface ConnectionStatus {
    connected: boolean;
    error?: string;
    latency?: number;
}

export interface ActionResult {
    success: boolean;
    message: string;
    error?: string;
    changes?: string[];
}

export interface ValidationResult {
    valid: boolean;
    warnings: string[];
    errors: string[];
}

export interface ThemeColors {
    primaryBackground: string;
    secondaryBackground: string;
    tertiaryBackground: string;
    accentBlue: string;
    textPrimary: string;
    textSecondary: string;
}