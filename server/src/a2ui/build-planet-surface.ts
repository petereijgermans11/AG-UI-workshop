import type { PlanetId } from '../shared/scene-state';
import { A2UI_MESSAGE_IDS, surfaceOps, type A2uiOperation } from './catalog-id';

export function buildPlanetSurface(
    planetId: PlanetId
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.planet,
        operations: surfaceOps(
            'solaris-planet',
            [
                { id: 'root', component: 'Column', children: ['card', 'deck', 'orbit', 'mission'] },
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
    planets: PlanetId[]
): { messageId: string; operations: A2uiOperation[] } {
    return {
        messageId: A2UI_MESSAGE_IDS.compare,
        operations: surfaceOps(
            'solaris-compare',
            [
                { id: 'root', component: 'Column', children: ['compare', 'deck', 'orbit'] },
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
