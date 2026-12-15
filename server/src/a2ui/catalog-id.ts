export const OUTFIT_CATALOG_ID = 'outfit-lab://catalog';

export const A2UI_MESSAGE_IDS = {
    grid: 'a2ui-surface-grid',
    outfit: 'a2ui-surface-outfit',
    compare: 'a2ui-surface-compare',
    budget: 'a2ui-surface-budget',
} as const;

export type A2uiOperation = {
    version: 'v0.9';
    createSurface?: {
        surfaceId: string;
        catalogId: string;
    };
    updateComponents?: {
        surfaceId: string;
        components: Array<Record<string, unknown>>;
    };
    updateDataModel?: {
        surfaceId: string;
        path?: string;
        value?: unknown;
    };
};

export function surfaceOps(
    surfaceId: string,
    rootComponent: Record<string, unknown>,
    data: Record<string, unknown> = {}
): A2uiOperation[] {
    return [
        {
            version: 'v0.9',
            createSurface: {
                surfaceId,
                catalogId: OUTFIT_CATALOG_ID,
            },
        },
        {
            version: 'v0.9',
            updateComponents: {
                surfaceId,
                components: [rootComponent],
            },
        },
        {
            version: 'v0.9',
            updateDataModel: {
                surfaceId,
                path: '/',
                value: data,
            },
        },
    ];
}
