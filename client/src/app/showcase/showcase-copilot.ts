import { computed, inject } from '@angular/core';
import { connectAgentContext, registerFrontendTool } from '@copilotkit/angular';
import { z } from 'zod';
import { outfitSlotSchema } from '../shared/models/product-state';
import { ShowcaseStore } from './showcase.store';

export function connectShowcaseToCopilot(): void {
    const store = inject(ShowcaseStore);

    connectAgentContext(
        computed(() => ({
            description: 'Huidige Outfit Lab state (zoekresultaat, outfit, budget)',
            value: JSON.stringify({
                productCount: store.products().length,
                productNames: store.products().slice(0, 12).map((p) => p.name),
                outfit: store.outfit().map((o) => ({
                    productId: o.productId,
                    slot: o.slot,
                    name: store.products().find((p) => p.id === o.productId)?.name,
                })),
                outfitTotal: store.outfitTotal(),
                budget: store.budget(),
                remaining: store.remaining(),
                lastQuery: store.lastQuery(),
                lastToolName: store.lastToolName(),
            }),
        })),
    );

    registerFrontendTool({
        name: 'set_budget',
        description: 'Zet het outfit-budget in euro’s.',
        parameters: z.object({
            amount: z.number().positive().describe('Budgetbedrag in EUR'),
        }),
        handler: async ({ amount }) => {
            store.setBudget(amount);
            return { ok: true, budget: amount, remaining: store.remaining() };
        },
    });

    registerFrontendTool({
        name: 'clear_outfit',
        description: 'Leeg het huidige outfit board.',
        parameters: z.object({}),
        handler: async () => {
            store.clearOutfit();
            return { ok: true, outfit: [] };
        },
    });

    registerFrontendTool({
        name: 'pin_to_outfit',
        description: 'Pin een product aan het outfit board (optioneel slot).',
        parameters: z.object({
            productId: z.number().describe('Product-id'),
            slot: outfitSlotSchema.optional().describe('top | bottom | shoes | acc'),
        }),
        handler: async ({ productId, slot }) => {
            store.pinToOutfit(productId, slot);
            return { ok: true, outfit: store.outfit(), remaining: store.remaining() };
        },
    });
}
