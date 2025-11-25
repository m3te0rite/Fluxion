import axios, { AxiosInstance, AxiosError } from 'axios';
import { ChatMessage, AIResponse, ModelInfo, ConnectionStatus } from './types';
import { ConfigurationManager } from './configurationManager';

export class OpenRouterService {
    private client: AxiosInstance;
    private readonly baseURL = 'https://openrouter.ai/api/v1';
    private readonly supportedModels: ModelInfo[] = [
        {
            id: 'anthropic/claude-3.5-sonnet',
            name: 'Claude 3.5 Sonnet',
            description: 'Anthropic\'s most capable model for coding tasks',
            contextLength: 200000
        },
        {
            id: 'openai/gpt-4o',
            name: 'GPT-4o',
            description: 'OpenAI\'s flagship multimodal model',
            contextLength: 128000
        },
        {
            id: 'qwen/qwen-2.5-72b-instruct',
            name: 'Qwen 2.5 72B Instruct',
            description: 'Alibaba\'s powerful multilingual model',
            contextLength: 32768
        },
        {
            id: 'meta-llama/llama-3.1-70b-instruct',
            name: 'Llama 3.1 70B Instruct',
            description: 'Meta\'s open-source instruction-tuned model',
            contextLength: 131072
        }
    ];

    constructor(private configManager: ConfigurationManager) {
        this.client = axios.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://vscode-fluxion.com',
                'X-Title': 'Fluxion IDEA for VS Code'
            }
        });

        // Add request interceptor to include API key
        this.client.interceptors.request.use(async (config) => {
            const apiKey = await this.configManager.getApiKey();
            if (apiKey) {
                config.headers.Authorization = `Bearer ${apiKey}`;
            }
            return config;
        });

        // Add response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                console.error('OpenRouter API Error:', error.response?.data || error.message);
                return Promise.reject(this.handleApiError(error));
            }
        );
    }

    async sendChatRequest(messages: ChatMessage[], model?: string): Promise<AIResponse> {
        try {
            const selectedModel = model || await this.configManager.getCurrentModel();
            
            // Format messages for OpenRouter API
            const formattedMessages = messages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));

            const response = await this.client.post('/chat/completions', {
                model: selectedModel,
                messages: formattedMessages,
                temperature: 0.7,
                max_tokens: 4000,
                stream: false
            });

            const aiMessage = response.data.choices[0]?.message?.content || 'No response received';
            
            // Parse response for potential actions
            const actions = this.parseActionsFromResponse(aiMessage);
            const codeBlocks = this.parseCodeBlocksFromResponse(aiMessage);

            return {
                message: aiMessage,
                actions,
                codeBlocks
            };
        } catch (error) {
            throw new Error(`Failed to send chat request: ${error}`);
        }
    }

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const tempClient = axios.create({
                baseURL: this.baseURL,
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            const response = await tempClient.post('/chat/completions', {
                model: 'anthropic/claude-3.5-sonnet',
                messages: [{ role: 'user', content: 'Hello' }],
                max_tokens: 10
            });

            return response.status === 200;
        } catch (error) {
            console.error('API key validation failed:', error);
            return false;
        }
    }

    async getAvailableModels(): Promise<ModelInfo[]> {
        return this.supportedModels;
    }

    async testConnection(): Promise<ConnectionStatus> {
        const startTime = Date.now();
        
        try {
            const apiKey = await this.configManager.getApiKey();
            if (!apiKey) {
                return {
                    connected: false,
                    error: 'No API key configured'
                };
            }

            const isValid = await this.validateApiKey(apiKey);
            const latency = Date.now() - startTime;

            return {
                connected: isValid,
                latency,
                error: isValid ? undefined : 'Invalid API key or connection failed'
            };
        } catch (error) {
            return {
                connected: false,
                error: `Connection test failed: ${error}`,
                latency: Date.now() - startTime
            };
        }
    }

    private handleApiError(error: AxiosError): Error {
        if (error.response) {
            const status = error.response.status;
            const data = error.response.data as any;
            
            switch (status) {
                case 401:
                    return new Error('Invalid API key. Please check your OpenRouter API key in settings.');
                case 402:
                    return new Error('Insufficient credits. Please add credits to your OpenRouter account.');
                case 429:
                    return new Error('Rate limit exceeded. Please wait a moment before trying again.');
                case 500:
                    return new Error('OpenRouter service error. Please try again later.');
                default:
                    return new Error(data?.error?.message || `API error: ${status}`);
            }
        } else if (error.request) {
            return new Error('Network error. Please check your internet connection.');
        } else {
            return new Error(`Request error: ${error.message}`);
        }
    }

    private parseActionsFromResponse(response: string): any[] {
        // Simple action parsing - look for action blocks
        const actionRegex = /```action\s*\n([\s\S]*?)\n```/g;
        const actions = [];
        let match;

        while ((match = actionRegex.exec(response)) !== null) {
            try {
                const actionData = JSON.parse(match[1]);
                actions.push({
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    ...actionData,
                    requiresConfirmation: actionData.requiresConfirmation ?? true,
                    isDestructive: actionData.isDestructive ?? false
                });
            } catch (error) {
                console.warn('Failed to parse action:', match[1]);
            }
        }

        return actions;
    }

    private parseCodeBlocksFromResponse(response: string): any[] {
        const codeBlockRegex = /```(\w+)?\s*\n([\s\S]*?)\n```/g;
        const codeBlocks = [];
        let match;

        while ((match = codeBlockRegex.exec(response)) !== null) {
            codeBlocks.push({
                language: match[1] || 'text',
                code: match[2].trim()
            });
        }

        return codeBlocks;
    }
}