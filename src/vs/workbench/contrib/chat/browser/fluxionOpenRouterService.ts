/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { ILogService } from '../../../../platform/log/common/log.js';

export interface IFluxionMessage {
	role: 'user' | 'assistant' | 'system';
	content: string;
}

export interface IFluxionChatResponse {
	content: string;
	model: string;
	usage?: {
		prompt_tokens: number;
		completion_tokens: number;
		total_tokens: number;
	};
}

export class FluxionOpenRouterService {
	
	constructor(
		private readonly configurationService: IConfigurationService,
		private readonly logService: ILogService
	) {}

	async sendMessage(messages: IFluxionMessage[]): Promise<IFluxionChatResponse> {
		const apiKey = this.configurationService.getValue<string>('fluxion.chat.apiKey');
		const model = this.configurationService.getValue<string>('fluxion.chat.model') || 'anthropic/claude-3.5-sonnet';
		const baseUrl = this.configurationService.getValue<string>('fluxion.chat.baseUrl') || 'https://openrouter.ai/api/v1';
		const temperature = this.configurationService.getValue<number>('fluxion.chat.temperature') || 0.7;
		const maxTokens = this.configurationService.getValue<number>('fluxion.chat.maxTokens') || 4096;

		if (!apiKey) {
			throw new Error('OpenRouter API key not configured. Please set fluxion.chat.apiKey in settings.');
		}

		this.logService.info('Fluxion: Sending message to OpenRouter', { model, messageCount: messages.length });

		try {
			const response = await fetch(`${baseUrl}/chat/completions`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${apiKey}`,
					'HTTP-Referer': 'https://github.com/fluxion-ai/fluxion',
					'X-Title': 'Fluxion AI'
				},
				body: JSON.stringify({
					model,
					messages,
					temperature,
					max_tokens: maxTokens,
					stream: false
				})
			});

			if (!response.ok) {
				const errorText = await response.text();
				this.logService.error('Fluxion: OpenRouter API error', { status: response.status, error: errorText });
				throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
			}

			const data = await response.json();
			
			if (!data.choices || data.choices.length === 0) {
				throw new Error('No response from OpenRouter API');
			}

			const content = data.choices[0].message.content;
			
			this.logService.info('Fluxion: Received response from OpenRouter', { 
				model: data.model,
				tokens: data.usage?.total_tokens 
			});

			return {
				content,
				model: data.model,
				usage: data.usage
			};
		} catch (error) {
			this.logService.error('Fluxion: Error calling OpenRouter API', error);
			throw error;
		}
	}

	async testConnection(): Promise<boolean> {
		try {
			await this.sendMessage([
				{ role: 'user', content: 'Hello' }
			]);
			return true;
		} catch (error) {
			this.logService.error('Fluxion: Connection test failed', error);
			return false;
		}
	}
}
