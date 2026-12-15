import type { OutfitItem, Product } from '../shared/product-state';
import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

const SLOT_LABELS: Record<string, string> = {
    top: 'Top',
    bottom: 'Bottom',
    shoes: 'Shoes',
    acc: 'Accessoire',
};

const SLOT_ORDER = ['top', 'bottom', 'shoes', 'acc'] as const;

export function buildOutfitBoardSurface(
    outfit: OutfitItem[],
    catalog: Product[],
    suggestion?: string
): { messageId: string; operations: A2uiOperation[] } {
    const byId = new Map(catalog.map((p) => [p.id, p]));
    const bySlot = new Map(
        outfit.map((item) => [item.slot ?? 'acc', byId.get(item.productId) ?? null])
    );

    const slots = SLOT_ORDER.map((slot) => ({
        slot,
        label: SLOT_LABELS[slot],
        product: bySlot.get(slot) ?? null,
    }));

    return {
        messageId: A2UI_MESSAGE_IDS.outfit,
        operations: surfaceOps(
            'outfit-lab-board',
            {
                id: 'root',
                component: 'OutfitBoard',
                title: 'Outfit board',
                slots,
                suggestion,
            },
            { slots, suggestion }
        ),
    };
}
