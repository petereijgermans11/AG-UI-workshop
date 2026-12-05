import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideCopilotChatLabels, provideCopilotKit } from '@copilotkit/angular';
import { HttpAgent } from '@ag-ui/client';

// AG-UI agent die via SSE praat met de Node server (die MCP + Azure OpenAI gebruikt).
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
        }),
        provideCopilotChatLabels({
            welcomeMessageText: 'Vraag om producten, bv. “toon alle hoodies” of “product 3”.',
            chatInputPlaceholder: 'Zoek producten of vraag om cards/tabel…',
        }),
    ],
};
