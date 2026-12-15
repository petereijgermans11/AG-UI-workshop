import type { Product } from '../shared/product-state';
import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

export function buildCompareTableSurface(
    left: Product | null,
    right: Product | null,
    title = 'Vergelijking'
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.compare,
        operations: surfaceOps(
            'outfit-lab-compare',
            {
                id: 'root',
                component: 'CompareTable',
                title,
                left,
                right,
            },
            { left, right }
        ),
    };
}
