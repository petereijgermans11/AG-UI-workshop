import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

export function buildBudgetCardSurface(input: {
    budget: number;
    total: number;
    itemCount: number;
    currency?: string;
}): { messageId: string; operations: A2uiOperation[] } {
    const { budget, total, itemCount, currency = 'EUR' } = input;
    return {
        messageId: A2UI_MESSAGE_IDS.budget,
        operations: surfaceOps(
            'outfit-lab-budget',
            {
                id: 'root',
                component: 'BudgetCard',
                title: 'Budget check',
                budget,
                total,
                itemCount,
                currency,
            },
            { budget, total, itemCount, currency }
        ),
    };
}
