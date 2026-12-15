import type { Product } from '../shared/product-state';
import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

export function buildProductGridSurface(
    products: Product[],
    title = 'Gevonden producten'
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.grid,
        operations: surfaceOps(
            'outfit-lab-grid',
            {
                id: 'root',
                component: 'ProductGrid',
                title,
                products,
            },
            { products }
        ),
    };
}
