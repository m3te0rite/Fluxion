/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { IViewPaneOptions, ViewPane } from '../../../browser/parts/views/viewPane.js';
import { IKeybindingService } from '../../../../platform/keybinding/common/keybinding.js';
import { IContextMenuService } from '../../../../platform/contextview/browser/contextView.js';
import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { IContextKeyService } from '../../../../platform/contextkey/common/contextkey.js';
import { IViewDescriptorService } from '../../../common/views.js';
import { IInstantiationService } from '../../../../platform/instantiation/common/instantiation.js';
import { IOpenerService } from '../../../../platform/opener/common/opener.js';
import { IThemeService } from '../../../../platform/theme/common/themeService.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import * as dom from '../../../../base/browser/dom.js';
import { IHoverService } from '../../../../platform/hover/browser/hover.js';
import { FluxionOpenRouterService, IFluxionMessage } from './fluxionOpenRouterService.js';
import { ICommandService } from '../../../../platform/commands/common/commands.js';
import { IStorageService, StorageScope, StorageTarget } from '../../../../platform/storage/common/storage.js';
import { IClipboardService } from '../../../../platform/clipboard/common/clipboardService.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';
import { IFileService } from '../../../../platform/files/common/files.js';
import { ITextFileService } from '../../../services/textfile/common/textfiles.js';
import { URI } from '../../../../base/common/uri.js';
import { VSBuffer } from '../../../../base/common/buffer.js';

export const FLUXION_SIMPLE_CHAT_VIEW_ID = 'workbench.panel.chat.view.fluxion';

interface IChatSession {
	id: string;
	title: string;
	messages: IFluxionMessage[];
	timestamp: number;
}

export class FluxionSimpleChatView extends ViewPane {
	
	private chatContainer!: HTMLElement;
	private sidebarContainer!: HTMLElement;
	private mainContainer!: HTMLElement;
	private messagesContainer!: HTMLElement;
	private inputContainer!: HTMLElement;
	private inputBox!: HTMLTextAreaElement;
	private sendButton!: HTMLButtonElement;
	private conversationHistory: IFluxionMessage[] = [];
	private openRouterService: FluxionOpenRouterService;
	private currentSessionId: string | null = null;
	private sessions: IChatSession[] = [];
	private sidebarVisible: boolean = false;
	private autopilotMode: boolean = false;
	private modeSelector!: HTMLSelectElement;

	constructor(
		options: IViewPaneOptions,
		@IKeybindingService keybindingService: IKeybindingService,
		@IContextMenuService contextMenuService: IContextMenuService,
		@IConfigurationService configurationService: IConfigurationService,
		@IContextKeyService contextKeyService: IContextKeyService,
		@IViewDescriptorService viewDescriptorService: IViewDescriptorService,
		@IInstantiationService instantiationService: IInstantiationService,
		@IOpenerService openerService: IOpenerService,
		@IThemeService themeService: IThemeService,
		@IHoverService hoverService: IHoverService,
		@ILogService private readonly logService: ILogService,
		@ICommandService private readonly commandService: ICommandService,
		@IStorageService private readonly storageService: IStorageService,
		@IClipboardService private readonly clipboardService: IClipboardService,
		@IWorkspaceContextService private readonly workspaceContextService: IWorkspaceContextService,
		@IFileService private readonly fileService: IFileService,
		@ITextFileService private readonly textFileService: ITextFileService
	) {
		super(options, keybindingService, contextMenuService, configurationService, contextKeyService, viewDescriptorService, instantiationService, openerService, themeService, hoverService);
		
		this.openRouterService = new FluxionOpenRouterService(configurationService, logService);
		this.loadSessions();
		this.logService.info('Fluxion Simple Chat View initialized');
	}

	protected override renderBody(container: HTMLElement): void {
		super.renderBody(container);

		this.chatContainer = dom.append(container, dom.$('.fluxion-chat-container'));
		
		// Sidebar
		this.sidebarContainer = dom.append(this.chatContainer, dom.$('.fluxion-sidebar'));
		this.sidebarContainer.style.display = 'none';
		this.renderSidebar();
		
		// Main container
		this.mainContainer = dom.append(this.chatContainer, dom.$('.fluxion-main'));
		
		// Toolbar
		const toolbar = dom.append(this.mainContainer, dom.$('.fluxion-toolbar'));
		
		// Left side buttons
		const leftButtons = dom.append(toolbar, dom.$('.toolbar-left'));
		
		const historyButton = dom.append(leftButtons, dom.$('button.fluxion-toolbar-button.codicon.codicon-history')) as HTMLButtonElement;
		historyButton.title = 'Chat History';
		this._register(dom.addDisposableListener(historyButton, 'click', () => this.toggleSidebar()));
		
		const newChatButton = dom.append(leftButtons, dom.$('button.fluxion-toolbar-button.codicon.codicon-add')) as HTMLButtonElement;
		newChatButton.title = 'New Chat';
		this._register(dom.addDisposableListener(newChatButton, 'click', () => this.newChat()));
		
		const saveButton = dom.append(leftButtons, dom.$('button.fluxion-toolbar-button.codicon.codicon-save')) as HTMLButtonElement;
		saveButton.title = 'Save Chat';
		this._register(dom.addDisposableListener(saveButton, 'click', () => this.saveCurrentSession()));
		
		const clearButton = dom.append(leftButtons, dom.$('button.fluxion-toolbar-button.codicon.codicon-clear-all')) as HTMLButtonElement;
		clearButton.title = 'Clear Chat';
		this._register(dom.addDisposableListener(clearButton, 'click', () => this.clearChat()));
		
		// Right side buttons
		const rightButtons = dom.append(toolbar, dom.$('.toolbar-right'));
		
		// Mode selector
		const modeContainer = dom.append(rightButtons, dom.$('.mode-selector-container'));
		const modeLabel = dom.append(modeContainer, dom.$('span.mode-label'));
		modeLabel.textContent = 'Mode:';
		
		this.modeSelector = dom.append(modeContainer, dom.$('select.mode-selector')) as HTMLSelectElement;
		const askOption = dom.append(this.modeSelector, dom.$('option')) as HTMLOptionElement;
		askOption.value = 'ask';
		askOption.textContent = 'Ask';
		const autopilotOption = dom.append(this.modeSelector, dom.$('option')) as HTMLOptionElement;
		autopilotOption.value = 'autopilot';
		autopilotOption.textContent = 'Autopilot';
		
		this._register(dom.addDisposableListener(this.modeSelector, 'change', () => {
			this.autopilotMode = this.modeSelector.value === 'autopilot';
			this.logService.info(`Fluxion: Mode changed to ${this.autopilotMode ? 'Autopilot' : 'Ask'}`);
		}));
		
		const settingsButton = dom.append(rightButtons, dom.$('button.fluxion-toolbar-button.codicon.codicon-settings-gear')) as HTMLButtonElement;
		settingsButton.title = 'Fluxion Settings';
		this._register(dom.addDisposableListener(settingsButton, 'click', () => {
			this.commandService.executeCommand('workbench.action.openSettings', 'fluxion.chat');
		}));
		
		// Messages area
		this.messagesContainer = dom.append(this.mainContainer, dom.$('.fluxion-messages'));
		
		// Input area
		this.inputContainer = dom.append(this.mainContainer, dom.$('.fluxion-input-container'));
		
		this.inputBox = dom.append(this.inputContainer, dom.$('textarea.fluxion-input')) as HTMLTextAreaElement;
		this.inputBox.placeholder = 'Ask Fluxion AI anything... (Enter to send, Shift+Enter for new line)';
		this.inputBox.rows = 3;
		
		this.sendButton = dom.append(this.inputContainer, dom.$('button.fluxion-send-button')) as HTMLButtonElement;
		dom.append(this.sendButton, dom.$('span.codicon.codicon-send'));
		const sendText = dom.append(this.sendButton, dom.$('span'));
		sendText.textContent = ' Send';
		sendText.style.marginLeft = '4px';
		
		// Event listeners
		this._register(dom.addDisposableListener(this.sendButton, 'click', () => this.sendMessage()));
		this._register(dom.addDisposableListener(this.inputBox, 'keydown', (e: KeyboardEvent) => {
			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				this.sendMessage();
			}
		}));

		// Check if API key is configured
		const apiKey = this.configurationService.getValue<string>('fluxion.chat.apiKey');
		if (!apiKey) {
			this.showSetupMessage();
		} else {
			this.addWelcomeMessage();
		}
	}

	private addWelcomeMessage(): void {
		const welcomeMsg = dom.append(this.messagesContainer, dom.$('.fluxion-message.assistant'));
		const contentDiv = dom.append(welcomeMsg, dom.$('.message-content'));
		
		const iconDiv = dom.append(contentDiv, dom.$('.message-icon'));
		dom.append(iconDiv, dom.$('span.codicon.codicon-sparkle'));
		
		const textSpan = dom.append(contentDiv, dom.$('span.message-text'));
		textSpan.textContent = 'Hello! I\'m Fluxion AI. I can help you with coding, debugging, refactoring, and answering technical questions. What would you like to work on?';
	}

	private showSetupMessage(): void {
		const setupMsg = dom.append(this.messagesContainer, dom.$('.fluxion-message.system.setup'));
		const content = dom.append(setupMsg, dom.$('.message-content'));
		
		const header = dom.append(content, dom.$('.setup-header'));
		dom.append(header, dom.$('span.codicon.codicon-key'));
		const title = dom.append(header, dom.$('span'));
		title.textContent = 'Configuration Required';
		
		const intro = dom.append(content, dom.$('p.setup-intro'));
		intro.textContent = 'Connect your OpenRouter API key and choose your preferred AI model to get started.';
		
		// Configuration steps
		const steps = dom.append(content, dom.$('.setup-steps'));
		
		const step1 = dom.append(steps, dom.$('.setup-step'));
		const step1Icon = dom.append(step1, dom.$('.step-icon'));
		step1Icon.textContent = '1';
		const step1Text = dom.append(step1, dom.$('.step-text'));
		step1Text.textContent = 'Get your API key from OpenRouter';
		
		const step2 = dom.append(steps, dom.$('.setup-step'));
		const step2Icon = dom.append(step2, dom.$('.step-icon'));
		step2Icon.textContent = '2';
		const step2Text = dom.append(step2, dom.$('.step-text'));
		step2Text.textContent = 'Configure API key and select model in settings';
		
		const step3 = dom.append(steps, dom.$('.setup-step'));
		const step3Icon = dom.append(step3, dom.$('.step-icon'));
		step3Icon.textContent = '3';
		const step3Text = dom.append(step3, dom.$('.step-text'));
		step3Text.textContent = 'Reload window to start chatting';
		
		// Action buttons
		const actions = dom.append(content, dom.$('.setup-actions'));
		
		const settingsBtn = dom.append(actions, dom.$('button.setup-button.primary')) as HTMLButtonElement;
		dom.append(settingsBtn, dom.$('span.codicon.codicon-settings-gear'));
		const settingsText = dom.append(settingsBtn, dom.$('span'));
		settingsText.textContent = 'Open Settings';
		this._register(dom.addDisposableListener(settingsBtn, 'click', () => {
			this.commandService.executeCommand('workbench.action.openSettings', 'fluxion.chat');
		}));
		
		const linkBtn = dom.append(actions, dom.$('button.setup-button.secondary')) as HTMLButtonElement;
		dom.append(linkBtn, dom.$('span.codicon.codicon-link-external'));
		const linkText = dom.append(linkBtn, dom.$('span'));
		linkText.textContent = 'Get API Key';
		this._register(dom.addDisposableListener(linkBtn, 'click', () => {
			this.openerService.open('https://openrouter.ai/keys');
		}));
	}

	private clearChat(): void {
		this.conversationHistory = [];
		dom.clearNode(this.messagesContainer);
		this.addWelcomeMessage();
		this.logService.info('Fluxion Chat: Conversation cleared');
	}

	private async sendMessage(): Promise<void> {
		const message = this.inputBox.value.trim();
		if (!message) {
			return;
		}

		const apiKey = this.configurationService.getValue<string>('fluxion.chat.apiKey');
		if (!apiKey) {
			this.addMessage('system', 'Please configure your OpenRouter API key in settings first.');
			return;
		}

		this.inputBox.disabled = true;
		this.sendButton.disabled = true;
		this.inputBox.value = '';
		
		this.addMessage('user', message);
		this.conversationHistory.push({ role: 'user', content: message });
		
		const thinkingMsg = this.addThinkingMessage();
		
		try {
			// Prepare messages with system prompt and context
			const messagesToSend: IFluxionMessage[] = [];
			
			// Gather workspace context (includes mentioned files)
			const workspaceContext = await this.gatherWorkspaceContext(message);
			
			// Add system prompt
			const systemPrompt = `You are Fluxion AI, a professional coding assistant integrated into VSCode. You help developers with:
- Writing, debugging, and refactoring code
- Explaining technical concepts
- Reviewing code and suggesting improvements
- Answering programming questions
- Generating code snippets and solutions

${this.autopilotMode ? `**AUTOPILOT MODE ACTIVE**: 
When you generate code, it will be AUTOMATICALLY WRITTEN to files. Use this format:

\`\`\`apply:filename.ext
// COMPLETE file content here - this will REPLACE the entire file
\`\`\`

IMPORTANT:
- Include the COMPLETE file content, not just changes
- The entire file will be replaced with your code
- Always specify the correct filename after "apply:"
- Generate working, complete code
` : '**ASK MODE**: Provide suggestions and code examples, but don\'t apply changes automatically.'}

Be concise, professional, and focus on practical solutions. Format code using markdown code blocks with language tags.

${workspaceContext}`;

			// For first message, add system prompt at the beginning
			if (this.conversationHistory.length === 1) {
				messagesToSend.push({
					role: 'system',
					content: systemPrompt
				});
				messagesToSend.push(...this.conversationHistory);
			} else {
				// For subsequent messages, inject fresh context as a system message before the latest user message
				// This keeps context fresh and prioritized
				const historyWithoutLast = this.conversationHistory.slice(0, -1);
				const lastMessage = this.conversationHistory[this.conversationHistory.length - 1];
				
				messagesToSend.push({
					role: 'system',
					content: systemPrompt
				});
				messagesToSend.push(...historyWithoutLast);
				
				// Add context reminder before the latest message
				messagesToSend.push({
					role: 'system',
					content: `CURRENT WORKSPACE CONTEXT (refreshed):\n${workspaceContext}`
				});
				messagesToSend.push(lastMessage);
			}
			
			const response = await this.openRouterService.sendMessage(messagesToSend);
			thinkingMsg.remove();
			
			// Store full content in history, but display collapsed version in autopilot mode
			this.conversationHistory.push({ role: 'assistant', content: response.content });
			const displayContent = this.autopilotMode ? this.collapseCodeBlocks(response.content) : response.content;
			this.addMessage('assistant', displayContent);
			
			// Apply code changes if in autopilot mode
			if (this.autopilotMode) {
				await this.applyCodeChanges(response.content);
			}
			
			this.saveCurrentSession();
			
			this.logService.info('Fluxion Chat: Message sent successfully', { 
				model: response.model,
				tokens: response.usage?.total_tokens 
			});
		} catch (error) {
			thinkingMsg.remove();
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.addErrorMessage(errorMessage);
			this.logService.error('Fluxion Chat error:', error);
		} finally {
			this.inputBox.disabled = false;
			this.sendButton.disabled = false;
			this.inputBox.focus();
		}
	}

	private addMessage(role: 'user' | 'assistant' | 'system', content: string): HTMLElement {
		const messageDiv = dom.append(this.messagesContainer, dom.$(`.fluxion-message.${role}`));
		const contentDiv = dom.append(messageDiv, dom.$('.message-content'));
		
		const iconDiv = dom.append(contentDiv, dom.$('.message-icon'));
		if (role === 'user') {
			dom.append(iconDiv, dom.$('span.codicon.codicon-account'));
		} else if (role === 'assistant') {
			dom.append(iconDiv, dom.$('span.codicon.codicon-sparkle'));
		} else {
			dom.append(iconDiv, dom.$('span.codicon.codicon-info'));
		}
		
		const textSpan = dom.append(contentDiv, dom.$('span.message-text'));
		textSpan.textContent = content;
		
		if (role === 'assistant') {
			const actions = dom.append(messageDiv, dom.$('.message-actions'));
			const copyBtn = dom.append(actions, dom.$('button.message-action-button.codicon.codicon-copy')) as HTMLButtonElement;
			copyBtn.title = 'Copy response';
			this._register(dom.addDisposableListener(copyBtn, 'click', () => {
				this.copyToClipboard(content);
				copyBtn.classList.remove('codicon-copy');
				copyBtn.classList.add('codicon-check');
				setTimeout(() => {
					copyBtn.classList.remove('codicon-check');
					copyBtn.classList.add('codicon-copy');
				}, 2000);
			}));
		}
		
		this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
		return messageDiv;
	}

	private addThinkingMessage(): HTMLElement {
		const messageDiv = dom.append(this.messagesContainer, dom.$('.fluxion-message.assistant.thinking'));
		const contentDiv = dom.append(messageDiv, dom.$('.message-content'));
		
		const iconDiv = dom.append(contentDiv, dom.$('.message-icon'));
		dom.append(iconDiv, dom.$('span.codicon.codicon-loading.codicon-modifier-spin'));
		
		const text = dom.append(contentDiv, dom.$('span.message-text'));
		text.textContent = 'Thinking...';
		
		this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
		return messageDiv;
	}

	private addErrorMessage(errorText: string): void {
		const messageDiv = dom.append(this.messagesContainer, dom.$('.fluxion-message.system.error'));
		const contentDiv = dom.append(messageDiv, dom.$('.message-content'));
		
		const header = dom.append(contentDiv, dom.$('.setup-header'));
		dom.append(header, dom.$('span.codicon.codicon-error'));
		const title = dom.append(header, dom.$('span'));
		title.textContent = 'Error';
		
		const description = dom.append(contentDiv, dom.$('p.welcome-description'));
		description.textContent = errorText;
		
		this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
	}

	private loadSessions(): void {
		const stored = this.storageService.get('fluxion.chat.sessions', StorageScope.WORKSPACE, '[]');
		try {
			this.sessions = JSON.parse(stored);
		} catch {
			this.sessions = [];
		}
	}

	private saveSessions(): void {
		this.storageService.store('fluxion.chat.sessions', JSON.stringify(this.sessions), StorageScope.WORKSPACE, StorageTarget.USER);
	}

	private saveCurrentSession(): void {
		if (this.conversationHistory.length === 0) {
			return;
		}

		const title = this.generateSessionTitle();
		
		if (this.currentSessionId) {
			const session = this.sessions.find(s => s.id === this.currentSessionId);
			if (session) {
				session.messages = [...this.conversationHistory];
				session.title = title;
				session.timestamp = Date.now();
			}
		} else {
			this.currentSessionId = `session-${Date.now()}`;
			this.sessions.unshift({
				id: this.currentSessionId,
				title,
				messages: [...this.conversationHistory],
				timestamp: Date.now()
			});
		}

		this.saveSessions();
		this.renderSidebar();
	}

	private generateSessionTitle(): string {
		const firstUserMessage = this.conversationHistory.find(m => m.role === 'user');
		if (firstUserMessage) {
			const title = firstUserMessage.content.substring(0, 50);
			return title.length < firstUserMessage.content.length ? title + '...' : title;
		}
		return 'New Chat';
	}

	private loadSession(sessionId: string): void {
		const session = this.sessions.find(s => s.id === sessionId);
		if (!session) {
			return;
		}

		this.currentSessionId = sessionId;
		this.conversationHistory = [...session.messages];
		dom.clearNode(this.messagesContainer);

		session.messages.forEach(msg => {
			this.addMessage(msg.role as 'user' | 'assistant' | 'system', msg.content);
		});

		this.renderSidebar();
	}

	private deleteSession(sessionId: string): void {
		this.sessions = this.sessions.filter(s => s.id !== sessionId);
		this.saveSessions();
		
		if (this.currentSessionId === sessionId) {
			this.newChat();
		}
		
		this.renderSidebar();
	}

	private newChat(): void {
		this.currentSessionId = null;
		this.conversationHistory = [];
		dom.clearNode(this.messagesContainer);
		
		const apiKey = this.configurationService.getValue<string>('fluxion.chat.apiKey');
		if (apiKey) {
			this.addWelcomeMessage();
		} else {
			this.showSetupMessage();
		}
		
		this.renderSidebar();
	}

	private toggleSidebar(): void {
		this.sidebarVisible = !this.sidebarVisible;
		if (this.sidebarVisible) {
			this.sidebarContainer.style.display = 'flex';
			this.mainContainer.style.marginLeft = '250px';
		} else {
			this.sidebarContainer.style.display = 'none';
			this.mainContainer.style.marginLeft = '0';
		}
	}

	private renderSidebar(): void {
		if (!this.sidebarContainer) {
			return;
		}

		dom.clearNode(this.sidebarContainer);

		const header = dom.append(this.sidebarContainer, dom.$('.sidebar-header'));
		const titleEl = dom.append(header, dom.$('span.sidebar-title'));
		titleEl.textContent = 'Chat History';

		const newChatBtn = dom.append(header, dom.$('button.sidebar-new-chat.codicon.codicon-add')) as HTMLButtonElement;
		newChatBtn.title = 'New Chat';
		this._register(dom.addDisposableListener(newChatBtn, 'click', () => this.newChat()));

		const sessionsList = dom.append(this.sidebarContainer, dom.$('.sessions-list'));

		if (this.sessions.length === 0) {
			const empty = dom.append(sessionsList, dom.$('.sessions-empty'));
			empty.textContent = 'No saved chats';
			return;
		}

		this.sessions.forEach(session => {
			const sessionItem = dom.append(sessionsList, dom.$('.session-item'));
			if (session.id === this.currentSessionId) {
				sessionItem.classList.add('active');
			}

			const sessionContent = dom.append(sessionItem, dom.$('.session-content'));
			this._register(dom.addDisposableListener(sessionContent, 'click', () => this.loadSession(session.id)));

			const sessionTitle = dom.append(sessionContent, dom.$('.session-title'));
			sessionTitle.textContent = session.title;

			const sessionTime = dom.append(sessionContent, dom.$('.session-time'));
			sessionTime.textContent = this.formatTimestamp(session.timestamp);

			const deleteBtn = dom.append(sessionItem, dom.$('button.session-delete.codicon.codicon-trash')) as HTMLButtonElement;
			deleteBtn.title = 'Delete chat';
			this._register(dom.addDisposableListener(deleteBtn, 'click', (e) => {
				e.stopPropagation();
				this.deleteSession(session.id);
			}));
		});
	}

	private formatTimestamp(timestamp: number): string {
		const now = Date.now();
		const diff = now - timestamp;
		const minutes = Math.floor(diff / 60000);
		const hours = Math.floor(diff / 3600000);
		const days = Math.floor(diff / 86400000);

		if (minutes < 1) {
			return 'Just now';
		} else if (minutes < 60) {
			return `${minutes}m ago`;
		} else if (hours < 24) {
			return `${hours}h ago`;
		} else if (days < 7) {
			return `${days}d ago`;
		} else {
			return new Date(timestamp).toLocaleDateString();
		}
	}

	private collapseCodeBlocks(content: string): string {
		// Replace code blocks with collapsed indicators
		return content.replace(/```(?:apply:)?([^\n]*)\n([\s\S]*?)```/g, (match, lang, code) => {
			const lines = code.trim().split('\n').length;
			const filename = lang.trim() || 'code';
			return `\n📝 **Code applied to ${filename}** (${lines} lines) - [View in file]\n`;
		});
	}

	private copyToClipboard(text: string): void {
		this.clipboardService.writeText(text);
		this.logService.info('Fluxion: Copied to clipboard');
	}

	private async applyCodeChanges(content: string): Promise<void> {
		let match;
		let appliedCount = 0;
		const workspaceFolder = this.workspaceContextService.getWorkspace().folders[0];
		
		if (!workspaceFolder) {
			this.logService.warn('Fluxion: No workspace folder to apply changes');
			return;
		}

		// First, look for explicit apply: blocks
		const applyRegex = /```apply:([^\n]+)\n([\s\S]*?)```/g;
		while ((match = applyRegex.exec(content)) !== null) {
			const filePath = match[1].trim();
			const code = match[2];

			try {
				const fileUri = URI.joinPath(workspaceFolder.uri, filePath);
				
				// Create parent directories if needed
				const parentDir = URI.joinPath(fileUri, '..');
				try {
					await this.fileService.createFolder(parentDir);
				} catch (e) {
					// Directory might already exist, that's fine
				}
				
				// Use fileService to write file (creates if doesn't exist, overwrites if it does)
				const fileContent = VSBuffer.fromString(code);
				await this.fileService.writeFile(fileUri, fileContent);
				appliedCount++;
				this.logService.info(`Fluxion: Applied changes to ${filePath}`);
			} catch (error) {
				this.logService.error(`Fluxion: Failed to apply changes to ${filePath}`, error);
			}
		}

		// If no explicit apply: blocks, look for code blocks with file extensions
		if (appliedCount === 0) {
			const fileExtRegex = /```(html|css|js|ts|jsx|tsx|py|java|cpp|c|go|rs|php|rb|json|yaml|yml|xml|md)\n([\s\S]*?)```/gi;
			const matches = Array.from(content.matchAll(fileExtRegex));
			
			// Try to infer filename from context
			for (const codeMatch of matches) {
				const code = codeMatch[2];
				
				// Look for filename mentions before the code block
				const beforeBlock = content.substring(0, codeMatch.index);
				const filenameMatch = beforeBlock.match(/(?:file|to|in|update|modify|edit|create)\s+[`']?([a-zA-Z0-9_\-./]+\.(?:html|css|js|ts|jsx|tsx|py|java|cpp|c|go|rs|php|rb|json|yaml|yml|xml|md))[`']?/i);
				
				if (filenameMatch) {
					const filePath = filenameMatch[1];
					try {
						const fileUri = URI.joinPath(workspaceFolder.uri, filePath);
						
						// Create parent directories if needed
						const parentDir = URI.joinPath(fileUri, '..');
						try {
							await this.fileService.createFolder(parentDir);
						} catch (e) {
							// Directory might already exist, that's fine
						}
						
						const fileContent = VSBuffer.fromString(code);
						await this.fileService.writeFile(fileUri, fileContent);
						appliedCount++;
						this.logService.info(`Fluxion: Applied changes to ${filePath}`);
					} catch (error) {
						this.logService.error(`Fluxion: Failed to apply changes to ${filePath}`, error);
					}
				}
			}
		}

		if (appliedCount > 0) {
			// Show persistent notification in chat
			const notification = dom.append(this.messagesContainer, dom.$('.fluxion-message.system.success'));
			const notifContent = dom.append(notification, dom.$('.message-content'));
			
			const header = dom.append(notifContent, dom.$('.notification-header'));
			dom.append(header, dom.$('span.codicon.codicon-check-all'));
			const title = dom.append(header, dom.$('span'));
			title.textContent = 'Changes Applied';
			
			const description = dom.append(notifContent, dom.$('p.notification-text'));
			description.textContent = `Successfully updated ${appliedCount} file${appliedCount > 1 ? 's' : ''} in autopilot mode`;
			
			this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
		}
	}

	private async gatherWorkspaceContext(userMessage?: string): Promise<string> {
		const workspaceFolder = this.workspaceContextService.getWorkspace().folders[0];
		if (!workspaceFolder) {
			return 'No workspace folder open.';
		}

		let context = `# Workspace Context\n\n`;
		context += `**Workspace:** ${workspaceFolder.name}\n`;
		context += `**Path:** ${workspaceFolder.uri.fsPath}\n\n`;

		try {
			// Get all files in workspace
			const files = await this.fileService.resolve(workspaceFolder.uri, { resolveMetadata: true });
			const fileList: Array<{ path: string; uri: any }> = [];
			
			const collectFiles = (resource: any, depth: number = 0) => {
				if (depth > 4) return;
				if (fileList.length > 100) return;
				
				if (resource.children) {
					for (const child of resource.children) {
						if (child.isDirectory) {
							if (['node_modules', '.git', 'dist', 'out', 'build', '.vscode', '__pycache__', 'vendor'].includes(child.name)) {
								continue;
							}
							collectFiles(child, depth + 1);
						} else {
							const ext = child.name.split('.').pop()?.toLowerCase();
							if (ext && ['ts', 'js', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'md', 'json', 'yaml', 'yml', 'html', 'css', 'scss', 'txt'].includes(ext)) {
								const relativePath = child.resource.path.replace(workspaceFolder.uri.path, '').substring(1);
								fileList.push({ path: relativePath, uri: child.resource });
							}
						}
					}
				}
			};

			collectFiles(files);
			
			// Read important files automatically
			const importantFiles = ['package.json', 'README.md', 'requirements.txt', 'pom.xml', 'Cargo.toml', 'go.mod'];
			const readFiles: Array<{ path: string; content: string }> = [];
			
			for (const fileName of importantFiles) {
				const file = fileList.find(f => f.path === fileName);
				if (file) {
					try {
						const content = await this.textFileService.read(file.uri);
						readFiles.push({ path: fileName, content: content.value.substring(0, 3000) });
					} catch { }
				}
			}

			// Intelligently read relevant files based on user message
			if (userMessage) {
				const messageLower = userMessage.toLowerCase();
				
				// Detect file mentions (explicit or implicit)
				const mentionedFiles = fileList.filter(f => {
					const fileName = f.path.split('/').pop()?.toLowerCase() || '';
					const fileNameNoExt = fileName.split('.')[0];
					return messageLower.includes(f.path.toLowerCase()) ||
						   messageLower.includes(fileName) ||
						   messageLower.includes(fileNameNoExt);
				});

				// Detect context-based file needs
				const contextFiles: typeof fileList = [];
				
				// If asking about HTML/web, include HTML/CSS/JS files
				if (messageLower.match(/\b(html|web|page|site|frontend|ui|interface)\b/)) {
					contextFiles.push(...fileList.filter(f => 
						/\.(html|css|js|jsx|tsx)$/i.test(f.path)
					).slice(0, 10));
				}
				
				// If asking about backend/API, include server files
				if (messageLower.match(/\b(api|server|backend|endpoint|route)\b/)) {
					contextFiles.push(...fileList.filter(f => 
						/\.(py|js|ts|java|go|rs|php)$/i.test(f.path) &&
						/(server|api|route|controller|handler)/i.test(f.path)
					).slice(0, 10));
				}
				
				// If asking about config/setup, include config files
				if (messageLower.match(/\b(config|setup|install|deploy|build)\b/)) {
					contextFiles.push(...fileList.filter(f => 
						/(config|setup|\.env|docker|webpack|vite|tsconfig|babel)/i.test(f.path)
					).slice(0, 8));
				}
				
				// If asking about tests, include test files
				if (messageLower.match(/\b(test|spec|unit|integration)\b/)) {
					contextFiles.push(...fileList.filter(f => 
						/(test|spec|\.test\.|\.spec\.)/i.test(f.path)
					).slice(0, 8));
				}
				
				// If asking about "this project" or "the code", include main entry points
				if (messageLower.match(/\b(this project|the code|entire|whole|all)\b/)) {
					contextFiles.push(...fileList.filter(f => 
						/(index|main|app|server)\.(html|js|ts|py|java|go|rs)$/i.test(f.path)
					).slice(0, 15));
				}

				// Combine mentioned and context files
				const filesToRead = [...new Set([...mentionedFiles, ...contextFiles])].slice(0, 20);

				for (const file of filesToRead) {
					if (!readFiles.find(rf => rf.path === file.path)) {
						try {
							const content = await this.textFileService.read(file.uri);
							const fileSize = content.value.length;
							// Read more content for free models
							const maxSize = fileSize < 50000 ? fileSize : 20000;
							readFiles.push({ 
								path: file.path, 
								content: content.value.substring(0, maxSize) + (fileSize > maxSize ? '\n\n... (file truncated, showing first 20KB)' : '')
							});
						} catch (error) {
							this.logService.warn(`Fluxion: Could not read ${file.path}`, error);
						}
					}
				}
			}

			// Add file list
			if (fileList.length > 0) {
				context += `## Project Structure (${fileList.length} files):\n`;
				const grouped: { [key: string]: string[] } = {};
				fileList.forEach(file => {
					const dir = file.path.includes('/') ? file.path.substring(0, file.path.lastIndexOf('/')) : 'root';
					if (!grouped[dir]) grouped[dir] = [];
					grouped[dir].push(file.path.split('/').pop() || file.path);
				});
				
				Object.keys(grouped).sort().slice(0, 20).forEach(dir => {
					context += `\n**${dir}/**\n`;
					grouped[dir].slice(0, 10).forEach(file => {
						context += `  - ${file}\n`;
					});
					if (grouped[dir].length > 10) {
						context += `  ... and ${grouped[dir].length - 10} more files\n`;
					}
				});
			}

			// Add file contents
			if (readFiles.length > 0) {
				context += `\n## File Contents:\n`;
				for (const file of readFiles) {
					const ext = file.path.split('.').pop() || 'txt';
					context += `\n### ${file.path}\n\`\`\`${ext}\n${file.content}\n\`\`\`\n`;
				}
			}

		} catch (error) {
			this.logService.error('Fluxion: Error gathering workspace context', error);
			context += '\n*Error reading workspace files*\n';
		}

		return context;
	}

	override focus(): void {
		super.focus();
		this.inputBox?.focus();
	}
}
