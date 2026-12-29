import { computed, inject, Injectable, signal } from '@angular/core';
import { AguiEventBus } from '../agui/event-bus';
import { PLANET_BY_ID } from '../../data/planets';
import { DEFAULT_SCENE, type SceneState } from './scene.model';

@Injectable({ providedIn: 'root' })
export class SceneStore {
    private readonly bus = inject(AguiEventBus);

    readonly state = signal<SceneState>(this.withDefaultSurface(DEFAULT_SCENE));
    readonly selected = computed(() => PLANET_BY_ID[this.state().selectedPlanet]);
    readonly mood = computed(() => this.state().mood);
    readonly mode = computed(() => this.state().mode);
    readonly conference = computed(() => this.state().conference);
    readonly timeScale = computed(() => this.state().timeScale);
    readonly narrator = computed(() => this.state().narrator);
    readonly surface = computed(() => this.state().surfaceComponents);
    readonly music = computed(() => this.state().music);
    readonly audioUnlocked = computed(() => this.state().audioUnlocked);
    readonly eclipseActive = computed(() => this.state().eclipseActive);
    readonly bassLevel = computed(() => this.state().bassLevel);
    readonly quality = computed(() => this.state().quality);
    readonly attractMode = computed(() => this.state().attractMode);
    private readonly spatial = signal({ x: 20, y: 0, z: 0 });
    readonly spatialPos = this.spatial.asReadonly();

    applySnapshot(partial: Partial<SceneState>, detail = 'scene updated'): void {
        this.state.update((s) => ({ ...s, ...partial, music: { ...s.music, ...(partial.music ?? {}) } }));
        this.bus.emit('STATE_SNAPSHOT', detail, 'blue', partial as Record<string, unknown>);
    }

    /** Apply a CopilotKit/AG-UI STATE_SNAPSHOT without echoing extra local events. */
    applyAgentSnapshot(raw: Record<string, unknown>): void {
        const selectedPlanet = raw['selectedPlanet'] as SceneState['selectedPlanet'] | undefined;
        this.state.update((s) => ({
            ...s,
            selectedPlanet: selectedPlanet ?? s.selectedPlanet,
            compare: (raw['compare'] as SceneState['compare']) ?? s.compare,
            timeScale: typeof raw['timeScale'] === 'number' ? raw['timeScale'] : s.timeScale,
            mood: (raw['mood'] as SceneState['mood']) ?? s.mood,
            palette: (raw['palette'] as string[]) ?? s.palette,
            music: { ...s.music, ...((raw['music'] as SceneState['music']) ?? {}) },
            camera: { ...s.camera, ...((raw['camera'] as SceneState['camera']) ?? {}) },
            mode: (raw['mode'] as SceneState['mode']) ?? s.mode,
            showRings: typeof raw['showRings'] === 'boolean' ? raw['showRings'] : s.showRings,
            showMoons: typeof raw['showMoons'] === 'boolean' ? raw['showMoons'] : s.showMoons,
            narrator: typeof raw['narrator'] === 'string' ? raw['narrator'] : s.narrator,
            surfaceComponents: (raw['surfaceComponents'] as SceneState['surfaceComponents']) ?? s.surfaceComponents,
            score: typeof raw['score'] === 'number' ? raw['score'] : s.score,
            eclipseActive: typeof raw['eclipseActive'] === 'boolean' ? raw['eclipseActive'] : s.eclipseActive,
            attractMode: false,
        }));
    }

    setNarrator(narrator: string): void {
        this.state.update((s) => ({ ...s, narrator }));
    }

    patch(partial: Partial<SceneState>, detail: string): void {
        this.state.update((s) => ({
            ...s,
            ...partial,
            music: { ...s.music, ...(partial.music ?? {}) },
            camera: { ...s.camera, ...(partial.camera ?? {}) },
            mission: { ...s.mission, ...(partial.mission ?? {}) },
        }));
        this.bus.emit('STATE_DELTA', detail, 'blue', partial as Record<string, unknown>);
    }

    setBassLevel(level: number): void {
        this.state.update((s) => ({ ...s, bassLevel: level }));
    }

    setSpatialPos(x: number, y: number, z: number): void {
        this.spatial.set({ x, y, z });
    }

    private withDefaultSurface(scene: SceneState): SceneState {
        return {
            ...scene,
            surfaceComponents: [
                { type: 'PlanetCard', props: { planetId: scene.selectedPlanet } },
                { type: 'MusicDeck', props: { planetId: scene.selectedPlanet } },
                { type: 'OrbitControls', props: {} },
                { type: 'MissionCard', props: {} },
            ],
        };
    }
}
