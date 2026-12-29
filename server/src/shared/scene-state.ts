import { z } from 'zod';

export const planetIdSchema = z.enum([
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
]);

export type PlanetId = z.infer<typeof planetIdSchema>;

export const moodSchema = z.enum(['mysterious', 'epic', 'dreamy', 'dark']);
export type Mood = z.infer<typeof moodSchema>;

export const musicSchema = z.object({
    tempo: z.number().default(1),
    intensity: z.number().default(0.45),
    brightness: z.number().default(0.5),
    bassWeight: z.number().default(0.4),
    reverb: z.number().default(0.35),
    mood: moodSchema.default('dreamy'),
    muted: z.boolean().default(true),
});

export const sceneStateSchema = z.object({
    selectedPlanet: planetIdSchema.default('saturn'),
    compare: z.array(planetIdSchema).default([]),
    timeScale: z.number().default(1),
    mood: moodSchema.default('dreamy'),
    palette: z.array(z.string()).default(['#c6a879', '#fff0b9', '#1a1530']),
    music: musicSchema.default({}),
    camera: z
        .object({
            target: z.union([planetIdSchema, z.literal('sun')]).default('saturn'),
            distance: z.number().default(28),
        })
        .default({}),
    mode: z.enum(['explorer', 'conductor']).default('explorer'),
    showRings: z.boolean().default(true),
    showMoons: z.boolean().default(true),
    narrator: z.string().default('Kies een planeet of vraag het universum iets.'),
    surfaceComponents: z
        .array(
            z.object({
                type: z.string(),
                props: z.record(z.unknown()).default({}),
            })
        )
        .default([]),
    score: z.number().default(0),
    eclipseActive: z.boolean().default(false),
});

export type SceneState = z.infer<typeof sceneStateSchema>;

export function parseSceneState(raw: unknown): SceneState {
    const parsed = sceneStateSchema.safeParse(raw ?? {});
    if (parsed.success) return parsed.data;
    return sceneStateSchema.parse({});
}

export function defaultSurface(planetId: PlanetId) {
    return [
        { type: 'PlanetCard', props: { planetId } },
        { type: 'MusicDeck', props: { planetId } },
        { type: 'OrbitControls', props: {} },
        { type: 'MissionCard', props: {} },
    ];
}
