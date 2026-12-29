export type PlanetId =
    | 'mercury'
    | 'venus'
    | 'earth'
    | 'mars'
    | 'jupiter'
    | 'saturn'
    | 'uranus'
    | 'neptune';

export type Mood = 'mysterious' | 'epic' | 'dreamy' | 'dark';
export type AppMode = 'explorer' | 'conductor';
export type QualityTier = 'low' | 'mid' | 'high';

export interface MusicState {
    tempo: number;
    intensity: number;
    brightness: number;
    bassWeight: number;
    reverb: number;
    mood: Mood;
    muted: boolean;
}

export interface CameraState {
    target: PlanetId | 'sun';
    distance: number;
}

export interface MissionState {
    id: string;
    title: string;
    description: string;
    progress: number;
    goal: number;
}

export interface SceneState {
    selectedPlanet: PlanetId;
    compare: PlanetId[];
    timeScale: number;
    mood: Mood;
    palette: string[];
    music: MusicState;
    camera: CameraState;
    mission: MissionState;
    score: number;
    badges: string[];
    mode: AppMode;
    conference: boolean;
    quality: QualityTier;
    showRings: boolean;
    showMoons: boolean;
    eclipseActive: boolean;
    explosionPlanet: PlanetId | null;
    audioUnlocked: boolean;
    attractMode: boolean;
    narrator: string;
    surfaceComponents: SurfaceComponentSpec[];
    bassLevel: number;
}

export interface SurfaceComponentSpec {
    type: string;
    props: Record<string, unknown>;
}

export const DEFAULT_MUSIC: MusicState = {
    tempo: 1,
    intensity: 0.45,
    brightness: 0.5,
    bassWeight: 0.4,
    reverb: 0.35,
    mood: 'dreamy',
    muted: true,
};

export const DEFAULT_SCENE: SceneState = {
    selectedPlanet: 'saturn',
    compare: [],
    timeScale: 1,
    mood: 'dreamy',
    palette: ['#c6a879', '#fff0b9', '#1a1530'],
    music: { ...DEFAULT_MUSIC },
    camera: { target: 'saturn', distance: 28 },
    mission: {
        id: 'alive-world',
        title: 'Vind een wereld die leeft',
        description: 'Selecteer drie planeten om je kosmische compositie te ontgrendelen.',
        progress: 1,
        goal: 3,
    },
    score: 0,
    badges: [],
    mode: 'explorer',
    conference: false,
    quality: 'mid',
    showRings: true,
    showMoons: true,
    eclipseActive: false,
    explosionPlanet: null,
    audioUnlocked: false,
    attractMode: false,
    narrator: 'Kies een planeet of vraag het universum iets.',
    surfaceComponents: [],
    bassLevel: 0,
};
