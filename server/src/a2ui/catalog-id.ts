export const SOLARIS_CATALOG_ID = 'solaris://catalog';

export const A2UI_MESSAGE_IDS = {
    planet: 'a2ui-surface-planet',
    compare: 'a2ui-surface-compare',
    eclipse: 'a2ui-surface-eclipse',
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
    components: Array<Record<string, unknown>>,
    data: Record<string, unknown> = {}
): A2uiOperation[] {
    return [
        {
            version: 'v0.9',
            createSurface: {
                surfaceId,
                catalogId: SOLARIS_CATALOG_ID,
            },
        },
        {
            version: 'v0.9',
            updateComponents: {
                surfaceId,
                components,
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
