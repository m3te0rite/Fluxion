/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import './media/fluxion.css';
import * as nls from '../../../../nls.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { Registry } from '../../../../platform/registry/common/platform.js';
import { Extensions as ConfigurationExtensions, IConfigurationRegistry, ConfigurationScope } from '../../../../platform/configuration/common/configurationRegistry.js';
import { SyncDescriptor } from '../../../../platform/instantiation/common/descriptors.js';
import { IWorkbenchContribution, WorkbenchPhase, registerWorkbenchContribution2 } from '../../../common/contributions.js';
import { ViewContainer, IViewContainersRegistry, Extensions as ViewContainerExtensions, ViewContainerLocation, IViewsRegistry, Extensions as ViewExtensions, IViewDescriptor } from '../../../common/views.js';
import { FluxionSimpleChatView, FLUXION_SIMPLE_CHAT_VIEW_ID } from './fluxionSimpleChatView.js';
import { Codicon } from '../../../../base/common/codicons.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import { ViewPaneContainer } from '../../../browser/parts/views/viewPaneContainer.js';
import { localize2 } from '../../../../nls.js';

// Register Fluxion Chat configuration
const configurationRegistry = Registry.as<IConfigurationRegistry>(ConfigurationExtensions.Configuration);
configurationRegistry.registerConfiguration({
	id: 'fluxionChat',
	title: nls.localize('fluxionChatConfigurationTitle', "Fluxion Chat"),
	type: 'object',
	properties: {
		'fluxion.chat.apiKey': {
			type: 'string',
			description: nls.localize('fluxion.chat.apiKey', "OpenRouter API key for Fluxion Chat"),
			default: '',
			scope: ConfigurationScope.APPLICATION
		},
		'fluxion.chat.model': {
			type: 'string',
			default: 'anthropic/claude-3.5-sonnet',
			markdownDescription: nls.localize('fluxion.chat.model', "AI model to use for Fluxion Chat. Enter the model ID from OpenRouter.\n\n**Popular models:**\n- `anthropic/claude-3.5-sonnet` (Recommended)\n- `anthropic/claude-3-opus`\n- `openai/gpt-4-turbo`\n- `google/gemini-pro-1.5`\n- `meta-llama/llama-3.1-70b-instruct`\n\nSee all models at [openrouter.ai/models](https://openrouter.ai/models)")
		},
		'fluxion.chat.enabled': {
			type: 'boolean',
			description: nls.localize('fluxion.chat.enabled', "Enable Fluxion Chat integration"),
			default: true
		}
	}
});

// Register Fluxion Chat view container
const FLUXION_CONTAINER_ID = 'workbench.panel.fluxionChat';
const fluxionChatViewContainer: ViewContainer = Registry.as<IViewContainersRegistry>(ViewContainerExtensions.ViewContainersRegistry).registerViewContainer({
	id: FLUXION_CONTAINER_ID,
	title: localize2('fluxionChat.viewContainer.label', "Fluxion AI"),
	icon: Codicon.sparkle,
	ctorDescriptor: new SyncDescriptor(ViewPaneContainer, [FLUXION_CONTAINER_ID, { mergeViewWithContainerWhenSingleView: true }]),
	storageId: FLUXION_CONTAINER_ID,
	hideIfEmpty: false,
	order: 101,
}, ViewContainerLocation.AuxiliaryBar, { doNotRegisterOpenCommand: true });

// Register Fluxion Chat view
const fluxionChatViewDescriptor: IViewDescriptor[] = [{
	id: FLUXION_SIMPLE_CHAT_VIEW_ID,
	containerIcon: fluxionChatViewContainer.icon,
	containerTitle: fluxionChatViewContainer.title.value,
	singleViewPaneContainerTitle: fluxionChatViewContainer.title.value,
	name: localize2('fluxionChat.view.label', "Fluxion AI"),
	canToggleVisibility: false,
	canMoveView: true,
	openCommandActionDescriptor: {
		id: 'workbench.action.fluxionChat.open',
		title: fluxionChatViewContainer.title,
		mnemonicTitle: nls.localize({ key: 'miFluxionChat', comment: ['&& denotes a mnemonic'] }, "&&Fluxion Chat"),
		keybindings: {
			primary: 2048 | 1024 | 70 // Ctrl+Shift+F
		},
		order: 1
	},
	ctorDescriptor: new SyncDescriptor(FluxionSimpleChatView)
}];
Registry.as<IViewsRegistry>(ViewExtensions.ViewsRegistry).registerViews(fluxionChatViewDescriptor, fluxionChatViewContainer);

// Register welcome content
const viewsRegistry = Registry.as<IViewsRegistry>(ViewExtensions.ViewsRegistry);
viewsRegistry.registerViewWelcomeContent(FLUXION_SIMPLE_CHAT_VIEW_ID, {
	content: nls.localize('fluxionWelcomeViewContent', "AI-powered chat with Fluxion.\n[Start Chatting](command:workbench.action.fluxionChat.open)"),
	order: 1
});

class FluxionChatContribution extends Disposable implements IWorkbenchContribution {
	static readonly ID = 'workbench.contrib.fluxionChat';

	constructor(
		@ILogService private readonly logService: ILogService
	) {
		super();
		this.logService.info('Fluxion Chat: Contribution initialized');
	}
}

// Register the contribution
registerWorkbenchContribution2(FluxionChatContribution.ID, FluxionChatContribution, WorkbenchPhase.BlockStartup);

// Export for use in other modules
export { 
	FluxionSimpleChatView, 
	FLUXION_SIMPLE_CHAT_VIEW_ID
};
