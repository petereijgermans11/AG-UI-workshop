import type { Mood, MusicState, PlanetId } from '../core/scene/scene.model';

export interface PlanetData {
    id: PlanetId;
    name: string;
    nameNl: string;
    symbol: string;
    type: string;
    distance: string;
    temperature: string;
    color: string;
    accent: string;
    description: string;
    descriptionNl: string;
    personality: string;
    fact: string;
    factNl: string;
    orbitIndex: number;
    orbitRadius: number;
    size: number;
    signature: 'storm' | 'rings' | 'dust' | 'glow' | 'glitch' | 'ocean' | 'haze' | 'swift';
    musicDefaults: Partial<MusicState>;
    aliases: string[];
}

export const PLANETS: PlanetData[] = [
    {
        id: 'mercury',
        name: 'Mercury',
        nameNl: 'Mercurius',
        symbol: '☿',
        type: 'TERRESTRIAL',
        distance: '57.9M km',
        temperature: '167°C',
        color: '#ff7a2e',
        accent: '#ffd27a',
        description: 'A fast, restless world of iron and impact craters.',
        descriptionNl: 'Een snelle, rusteloze wereld van ijzer en inslagkraters.',
        personality: 'Snel · nerveus',
        fact: 'A Mercury day lasts 59 Earth days.',
        factNl: 'Een Mercuriusdag duurt 59 aardse dagen.',
        orbitIndex: 1,
        orbitRadius: 6,
        size: 0.38,
        signature: 'swift',
        musicDefaults: { tempo: 1.6, brightness: 0.85, intensity: 0.55, bassWeight: 0.2, reverb: 0.15 },
        aliases: ['mercury', 'mercurius', 'kwik'],
    },
    {
        id: 'venus',
        name: 'Venus',
        nameNl: 'Venus',
        symbol: '♀',
        type: 'TERRESTRIAL',
        distance: '108.2M km',
        temperature: '464°C',
        color: '#ff9a32',
        accent: '#ffe08a',
        description: 'A warm, veiled world where clouds glow like amber.',
        descriptionNl: 'Een warme, gesluierde wereld waar wolken gloeien als amber.',
        personality: 'Warm · mysterieus',
        fact: 'Venus spins in the opposite direction.',
        factNl: 'Venus draait de andere kant op.',
        orbitIndex: 2,
        orbitRadius: 8.5,
        size: 0.95,
        signature: 'haze',
        musicDefaults: { tempo: 0.7, brightness: 0.4, intensity: 0.4, bassWeight: 0.55, reverb: 0.5, mood: 'mysterious' },
        aliases: ['venus'],
    },
    {
        id: 'earth',
        name: 'Earth',
        nameNl: 'Aarde',
        symbol: '⊕',
        type: 'TERRESTRIAL',
        distance: '149.6M km',
        temperature: '15°C',
        color: '#1f7dff',
        accent: '#7cf0ff',
        description: 'A blue archive of oceans, clouds and living systems.',
        descriptionNl: 'Een blauw archief van oceanen, wolken en levende systemen.',
        personality: 'Levendig · organisch',
        fact: 'Earth is the only known world with life.',
        factNl: 'Aarde is de enige bekende wereld met leven.',
        orbitIndex: 3,
        orbitRadius: 11,
        size: 1,
        signature: 'ocean',
        musicDefaults: { tempo: 1, brightness: 0.55, intensity: 0.5, bassWeight: 0.35, reverb: 0.3 },
        aliases: ['earth', 'aarde', 'terra'],
    },
    {
        id: 'mars',
        name: 'Mars',
        nameNl: 'Mars',
        symbol: '♂',
        type: 'TERRESTRIAL',
        distance: '227.9M km',
        temperature: '-63°C',
        color: '#ff3d1f',
        accent: '#ffb056',
        description: 'A red frontier of rust, dust and ancient riverbeds.',
        descriptionNl: 'Een rode frontier van roest, stof en oude rivierbeddingen.',
        personality: 'Avontuurlijk · stoutmoedig',
        fact: 'Mars has the tallest volcano in the solar system.',
        factNl: 'Mars heeft de hoogste vulkaan in het zonnestelsel.',
        orbitIndex: 4,
        orbitRadius: 14,
        size: 0.53,
        signature: 'dust',
        musicDefaults: { tempo: 1.1, brightness: 0.35, intensity: 0.65, bassWeight: 0.5, reverb: 0.4, mood: 'epic' },
        aliases: ['mars'],
    },
    {
        id: 'jupiter',
        name: 'Jupiter',
        nameNl: 'Jupiter',
        symbol: '♃',
        type: 'GAS GIANT',
        distance: '778.5M km',
        temperature: '-110°C',
        color: '#f0a03a',
        accent: '#ffd27a',
        description: 'A giant storm engine wrapped in bands of cloud.',
        descriptionNl: 'Een reusachtige stormmachine gehuld in wolkenbanden.',
        personality: 'Krachtig · orkestraal',
        fact: 'Its Great Red Spot is larger than Earth.',
        factNl: 'De Grote Rode Vlek is groter dan de Aarde.',
        orbitIndex: 5,
        orbitRadius: 20,
        size: 2.2,
        signature: 'storm',
        musicDefaults: { tempo: 0.85, brightness: 0.35, intensity: 0.8, bassWeight: 0.9, reverb: 0.45, mood: 'epic' },
        aliases: ['jupiter'],
    },
    {
        id: 'saturn',
        name: 'Saturn',
        nameNl: 'Saturnus',
        symbol: '♄',
        type: 'GAS GIANT',
        distance: '1.43B km',
        temperature: '-140°C',
        color: '#ffd56a',
        accent: '#fff6c8',
        description: 'An elegant giant wearing the solar system’s brightest rings.',
        descriptionNl: 'Een elegante reus met de helderste ringen van het zonnestelsel.',
        personality: 'Elegant · glinsterend',
        fact: 'Saturn’s rings are mostly ice particles.',
        factNl: 'De ringen van Saturnus bestaan vooral uit ijsdeeltjes.',
        orbitIndex: 6,
        orbitRadius: 26,
        size: 1.9,
        signature: 'rings',
        musicDefaults: { tempo: 0.9, brightness: 0.7, intensity: 0.5, bassWeight: 0.45, reverb: 0.55, mood: 'dreamy' },
        aliases: ['saturn', 'saturnus'],
    },
    {
        id: 'uranus',
        name: 'Uranus',
        nameNl: 'Uranus',
        symbol: '⛢',
        type: 'ICE GIANT',
        distance: '2.87B km',
        temperature: '-195°C',
        color: '#2ef0e4',
        accent: '#d9ffff',
        description: 'A tilted, turquoise world with a strange sideways rhythm.',
        descriptionNl: 'Een gekantelde turkooizen wereld met een vreemd ritme.',
        personality: 'Vreemd · glitchy',
        fact: 'Uranus rotates on its side.',
        factNl: 'Uranus draait op zijn zij.',
        orbitIndex: 7,
        orbitRadius: 32,
        size: 1.4,
        signature: 'glitch',
        musicDefaults: { tempo: 1.25, brightness: 0.6, intensity: 0.55, bassWeight: 0.3, reverb: 0.4, mood: 'mysterious' },
        aliases: ['uranus'],
    },
    {
        id: 'neptune',
        name: 'Neptune',
        nameNl: 'Neptunus',
        symbol: '♆',
        type: 'ICE GIANT',
        distance: '4.5B km',
        temperature: '-200°C',
        color: '#2a4dff',
        accent: '#8eb6ff',
        description: 'A deep blue world where winds outrun every storm on Earth.',
        descriptionNl: 'Een diepblauwe wereld waar winden elke aardse storm overtreffen.',
        personality: 'Diep · dromerig',
        fact: 'Neptune has the fastest winds in the solar system.',
        factNl: 'Neptunus heeft de snelste winden in het zonnestelsel.',
        orbitIndex: 8,
        orbitRadius: 38,
        size: 1.35,
        signature: 'glow',
        musicDefaults: { tempo: 0.65, brightness: 0.3, intensity: 0.35, bassWeight: 0.6, reverb: 0.85, mood: 'dreamy' },
        aliases: ['neptune', 'neptunus'],
    },
];

export const PLANET_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<
    PlanetId,
    PlanetData
>;

export function findPlanet(query: string): PlanetData | undefined {
    const q = query.toLowerCase().trim();
    return PLANETS.find((p) => p.aliases.some((a) => q.includes(a)) || q.includes(p.id));
}

export const MOOD_PALETTES: Record<Mood, string[]> = {
    mysterious: ['#6b4f9a', '#c4a8ff', '#1a1028'],
    epic: ['#c45b4a', '#ffb07c', '#1a0e10'],
    dreamy: ['#536fcb', '#a5c8ff', '#0e1428'],
    dark: ['#2a2a38', '#8a8aa0', '#08080f'],
};
