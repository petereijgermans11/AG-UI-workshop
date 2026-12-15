import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideCopilotChatLabels, provideCopilotKit } from '@copilotkit/angular';
import { HttpAgent } from '@ag-ui/client';
import { outfitCatalog } from './a2ui/outfit-catalog';

const productAgent = new HttpAgent({
    url: 'http://localhost:3001/agui',
});

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideCopilotKit({
            selfManagedAgents: {
                default: productAgent,
            },
            a2ui: {
                catalog: outfitCatalog,
                includeSchema: false,
            },
        }),
        provideCopilotChatLabels({
            welcomeMessageText:
                'Outfit Lab — probeer: “toon warme hoodies onder 60”, “bouw outfit met product 2”, “vergelijk met product 4”, “check of ik binnen budget blijf”.',
            chatInputPlaceholder: 'Zoek, bouw outfit, vergelijk of check budget…',
        }),
    ],
};
