import type { PlanetId } from '../shared/scene-state';
import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

function paletteNodes(colors?: string[]): Array<Record<string, unknown>> {
    return colors ? [{ id: 'palette', component: 'ColorPalette', colors }] : [];
}

export function buildPlanetSurface(
    planetId: PlanetId,
    colors?: string[]
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.planet,
        operations: surfaceOps(
            'solaris-planet',
            [
                { id: 'root', component: 'Column', children: ['card', ...(colors ? ['palette'] : []), 'deck', 'orbit', 'mission'] },
                ...paletteNodes(colors),
                { id: 'card', component: 'PlanetCard', planetId },
                { id: 'deck', component: 'MusicDeck', planetId },
                { id: 'orbit', component: 'OrbitControls' },
                { id: 'mission', component: 'MissionCard' },
            ],
            { planetId }
        ),
    };
}

export function buildCompareSurface(
    planets: PlanetId[],
    colors?: string[]
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.compare,
        operations: surfaceOps(
            'solaris-compare',
            [
                { id: 'root', component: 'Column', children: ['compare', ...(colors ? ['palette'] : []), 'deck', 'orbit'] },
                ...paletteNodes(colors),
                { id: 'compare', component: 'PlanetCompare', planets },
                { id: 'deck', component: 'MusicDeck', planetId: planets[0] },
                { id: 'orbit', component: 'OrbitControls' },
            ],
            { planets }
        ),
    };
}

export function buildEclipseSurface(
    planetId: PlanetId
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.eclipse,
        operations: surfaceOps(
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
        ),
    };
}
