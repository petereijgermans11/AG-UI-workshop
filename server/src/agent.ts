import { randomUUID } from 'node:crypto';
import type { RunAgentInput } from '@ag-ui/core';
import { emitA2uiSurface, type AguiEvent } from './a2ui/emit-surface';
import {
    buildCompareSurface,
    buildEclipseSurface,
    buildPlanetSurface,
} from './a2ui/build-planet-surface';
import { findPlanet } from './data/planets';
import {
    defaultSurface,
    parseSceneState,
    type Mood,
    type PlanetId,
    type SceneState,
} from './shared/scene-state';

export type { AguiEvent };

export interface AgentRunOptions {
    input: Partial<RunAgentInput> & {
        messages?: Array<{ id?: string; role: string; content?: unknown }>;
        state?: unknown;
    };
    send: (event: AguiEvent) => void;
}

/**
 * Solaris AG-UI agent — Explorer rules first.
 * Conductor/LLM is stubbed: falls back to the same deterministic resolver.
 */
export async function runSolarisAgent({ input, send }: AgentRunOptions): Promise<void> {
    const threadId = input.threadId ?? randomUUID();
    const runId = input.runId ?? randomUUID();

    const lastUser = [...(input.messages ?? [])].reverse().find((m) => m.role === 'user');
    const query = typeof lastUser?.content === 'string' ? lastUser.content : '';

    let state = parseSceneState(input.state);
    send({ type: 'RUN_STARTED', threadId, runId });
    send({
        type: 'CUSTOM',
        name: 'RULES',
        value: { detail: 'intent resolver · explorer', route: 'rules' },
    });

    const result = resolveIntent(query, state);
    state = result.state;

    send({
        type: 'STATE_SNAPSHOT',
        snapshot: state,
    });

    if (result.surface) {
        emitA2uiSurface(send, result.surface.messageId, result.surface.operations);
    }

    emitText(send, state.narrator);
    send({ type: 'RUN_FINISHED', threadId, runId });
}

function resolveIntent(
    query: string,
    prev: SceneState
): {
    state: SceneState;
    surface?: ReturnType<typeof buildPlanetSurface>;
} {
    const input = query.trim();
    if (!input) {
        return {
            state: {
                ...prev,
                surfaceComponents: defaultSurface(prev.selectedPlanet),
            },
            surface: surfaceFor({ ...prev, surfaceComponents: [] }),
        };
    }

    let state: SceneState = { ...prev, music: { ...prev.music } };

    if (/eclips|eclipse/i.test(input)) {
        state = {
            ...state,
            eclipseActive: true,
            narrator: 'Uitlijning gedetecteerd. Houd je adem in — de corona opent.',
        };
        return { state, surface: buildEclipseSurface(state.selectedPlanet) };
    }

    const planet = findPlanet(input);
    if (planet) {
        state = {
            ...state,
            selectedPlanet: planet.id,
            camera: { target: planet.id, distance: planet.orbitRadius + 8 },
            palette: [planet.color, planet.accent, '#1a1530'],
            surfaceComponents: defaultSurface(planet.id),
            score: state.score + 10,
            eclipseActive: false,
            compare: [],
            narrator: `${planet.nameNl} vormt nu de soundtrack.`,
        };
    }

    const mood = matchMood(input);
    if (mood) {
        state = {
            ...state,
            mood,
            music: { ...state.music, mood },
            narrator: `Moodkanaal verschoven naar ${mood}.`,
        };
    }

    if (/sneller|faster/i.test(input)) {
        const timeScale = Math.min(4, state.timeScale + 0.5);
        state = { ...state, timeScale, music: { ...state.music, tempo: timeScale } };
    }
    if (/trager|slower/i.test(input)) {
        const timeScale = Math.max(0.25, state.timeScale - 0.5);
        state = { ...state, timeScale, music: { ...state.music, tempo: timeScale } };
    }

    const palette = matchPalette(input);
    if (palette) {
        state = {
            ...state,
            palette,
            surfaceComponents: [
                ...state.surfaceComponents.filter((c) => c.type !== 'ColorPalette'),
                { type: 'ColorPalette', props: { colors: palette } },
            ],
            narrator: 'Palet verschoven. Het universum luistert mee.',
        };
    }

    const compare = parseCompare(input);
    if (compare) {
        state = {
            ...state,
            compare,
            narrator: `Vergelijking: ${compare.join(' vs ')}`,
            surfaceComponents: [
                { type: 'PlanetCompare', props: { planets: compare } },
                ...defaultSurface(compare[0]),
            ],
        };
    }

    if (!planet && !mood && !compare && !palette && !/eclips|eclipse|sneller|faster|trager|slower/i.test(input)) {
        state = {
            ...state,
            narrator:
                'Ik begreep dat niet helemaal. Probeer: “ga naar Jupiter”, “maak het dromerig”, of “laat een eclips zien”.',
        };
    }

    return { state, surface: surfaceFor(state) };
}

/** Surface composition is a pure function of state: same state, same widgets. */
function surfaceFor(state: SceneState): ReturnType<typeof buildPlanetSurface> {
    const colors = state.surfaceComponents.some((c) => c.type === 'ColorPalette') ? state.palette : undefined;
    return state.compare.length >= 2
        ? buildCompareSurface(state.compare, colors)
        : buildPlanetSurface(state.selectedPlanet, colors);
}

function matchPalette(input: string): string[] | null {
    if (/blauw|blue/i.test(input)) return ['#3a6ea5', '#a5c8ff', '#0a1224'];
    if (/goud|gold|paars|purple/i.test(input)) return ['#c6a879', '#d0b2ff', '#1a1530'];
    return null;
}

function matchMood(input: string): Mood | null {
    if (/dromerig|dreamy|dream|droom/i.test(input)) return 'dreamy';
    if (/episch|epic/i.test(input)) return 'epic';
    if (/donker|dark/i.test(input)) return 'dark';
    if (/mysterieus|mysterious|mysterie/i.test(input)) return 'mysterious';
    return null;
}

function parseCompare(input: string): PlanetId[] | null {
    if (!/vergelijk|compare/i.test(input)) return null;
    const found: PlanetId[] = [];
    for (const token of [
        'mercury',
        'venus',
        'earth',
        'mars',
        'jupiter',
        'saturn',
        'uranus',
        'neptune',
        'mercurius',
        'aarde',
        'saturnus',
        'neptunus',
    ]) {
        if (input.toLowerCase().includes(token)) {
            const match = findPlanet(token);
            if (match && !found.includes(match.id)) found.push(match.id);
        }
    }
    return found.length >= 2 ? found.slice(0, 2) : null;
}

function emitText(send: (event: AguiEvent) => void, text: string): void {
    const messageId = randomUUID();
    send({ type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' });
    send({ type: 'TEXT_MESSAGE_CONTENT', messageId, delta: text });
    send({ type: 'TEXT_MESSAGE_END', messageId });
}
