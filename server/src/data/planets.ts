import type { PlanetId } from '../shared/scene-state';

export interface PlanetData {
    id: PlanetId;
    nameNl: string;
    aliases: string[];
    color: string;
    accent: string;
    orbitRadius: number;
}

export const PLANETS: PlanetData[] = [
    { id: 'mercury', nameNl: 'Mercurius', aliases: ['mercury', 'mercurius'], color: '#ff7a2e', accent: '#ffd27a', orbitRadius: 6 },
    { id: 'venus', nameNl: 'Venus', aliases: ['venus'], color: '#ff9a32', accent: '#ffe08a', orbitRadius: 8.5 },
    { id: 'earth', nameNl: 'Aarde', aliases: ['earth', 'aarde', 'terra'], color: '#1f7dff', accent: '#7cf0ff', orbitRadius: 11 },
    { id: 'mars', nameNl: 'Mars', aliases: ['mars'], color: '#ff3d1f', accent: '#ffb056', orbitRadius: 14 },
    { id: 'jupiter', nameNl: 'Jupiter', aliases: ['jupiter'], color: '#f0a03a', accent: '#ffd27a', orbitRadius: 20 },
    { id: 'saturn', nameNl: 'Saturnus', aliases: ['saturn', 'saturnus'], color: '#ffd56a', accent: '#fff6c8', orbitRadius: 26 },
    { id: 'uranus', nameNl: 'Uranus', aliases: ['uranus'], color: '#2ef0e4', accent: '#d9ffff', orbitRadius: 32 },
    { id: 'neptune', nameNl: 'Neptunus', aliases: ['neptune', 'neptunus'], color: '#2a4dff', accent: '#8eb6ff', orbitRadius: 38 },
];

export function findPlanet(query: string): PlanetData | undefined {
    const q = query.toLowerCase();
    return PLANETS.find((p) => p.aliases.some((a) => q.includes(a)));
}
