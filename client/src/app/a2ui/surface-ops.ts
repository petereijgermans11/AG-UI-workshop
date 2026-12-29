import { SOLARIS_CATALOG_ID } from './solaris-catalog';
import type { PlanetId } from '../core/scene/scene.model';

export type A2uiOperation = {
    version: 'v0.9';
    createSurface?: { surfaceId: string; catalogId: string };
    updateComponents?: { surfaceId: string; components: Array<Record<string, unknown>> };
    updateDataModel?: { surfaceId: string; path?: string; value?: unknown };
};

function surfaceOps(
    surfaceId: string,
    components: Array<Record<string, unknown>>,
    data: Record<string, unknown> = {}
): A2uiOperation[] {
    return [
        { version: 'v0.9', createSurface: { surfaceId, catalogId: SOLARIS_CATALOG_ID } },
        { version: 'v0.9', updateComponents: { surfaceId, components } },
        { version: 'v0.9', updateDataModel: { surfaceId, path: '/', value: data } },
    ];
}

function paletteNodes(colors?: string[]): Array<Record<string, unknown>> {
    return colors ? [{ id: 'palette', component: 'ColorPalette', colors }] : [];
}

export function planetSurfaceOps(planetId: PlanetId, colors?: string[]): A2uiOperation[] {
    const palette = paletteNodes(colors);
    return surfaceOps(
        'solaris-planet',
        [
            {
                id: 'root',
                component: 'Column',
                children: ['card', ...palette.map(() => 'palette'), 'deck', 'orbit', 'mission'],
            },
            ...palette,
            { id: 'card', component: 'PlanetCard', planetId },
            { id: 'deck', component: 'MusicDeck', planetId },
            { id: 'orbit', component: 'OrbitControls' },
            { id: 'mission', component: 'MissionCard' },
        ],
        { planetId }
    );
}

export function compareSurfaceOps(planets: PlanetId[], colors?: string[]): A2uiOperation[] {
    const palette = paletteNodes(colors);
    return surfaceOps(
        'solaris-compare',
        [
            {
                id: 'root',
                component: 'Column',
                children: ['compare', ...palette.map(() => 'palette'), 'deck', 'orbit'],
            },
            ...palette,
            { id: 'compare', component: 'PlanetCompare', planets },
            { id: 'deck', component: 'MusicDeck', planetId: planets[0] },
            { id: 'orbit', component: 'OrbitControls' },
        ],
        { planets }
    );
}

export function eclipseSurfaceOps(planetId: PlanetId): A2uiOperation[] {
    return surfaceOps(
        'solaris-eclipse',
        [
            {
                id: 'root',
                component: 'PlanetCard',
                planetId,
                title: 'Eclipse',
                highlight: 'Corona-ring actief',
            },
        ],
        { planetId }
    );
}

export function operationsFromScene(input: {
    selectedPlanet: PlanetId;
    compare: PlanetId[];
    eclipseActive: boolean;
    paletteColors?: string[];
}): A2uiOperation[] {
    if (input.eclipseActive) return eclipseSurfaceOps(input.selectedPlanet);
    if (input.compare.length >= 2) return compareSurfaceOps(input.compare, input.paletteColors);
    return planetSurfaceOps(input.selectedPlanet, input.paletteColors);
}

/** Catalog widgets in render order, without the basic layout nodes. */
export function surfaceWidgets(operations: A2uiOperation[]): string[] {
    const nodes = operations.flatMap((op) => op.updateComponents?.components ?? []);
    const byId = new Map(nodes.map((node) => [node['id'], node]));
    const walk = (id: unknown): string[] => {
        const node = byId.get(id);
        if (!node) return [];
        const children = node['children'] as unknown[] | undefined;
        return children ? children.flatMap(walk) : [String(node['component'])];
    };
    return walk('root');
}
