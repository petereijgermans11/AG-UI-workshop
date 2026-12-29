import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideCopilotChatLabels, provideCopilotKit } from '@copilotkit/angular';
import { HttpAgent } from '@ag-ui/client';
import { solarisCatalog } from './a2ui/solaris-catalog';

const solarisAgent = new HttpAgent({
    url: 'http://localhost:3001/agui',
});

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideCopilotKit({
            enableInspector: false,
            selfManagedAgents: {
                default: solarisAgent,
            },
            a2ui: {
                catalog: solarisCatalog,
                includeSchema: false,
            },
        }),
        provideCopilotChatLabels({
            welcomeMessageText:
                'Solaris — probeer: “ga naar Saturnus”, “maak het dromerig”, “vergelijk Mars en Jupiter”, “laat een eclips zien”.',
            chatInputPlaceholder: 'Vraag het universum iets…',
        }),
    ],
};
