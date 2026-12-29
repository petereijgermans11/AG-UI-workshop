import { computed, inject, Injectable, signal } from '@angular/core';
import { AguiEventBus } from '../agui/event-bus';
import { MOOD_PALETTES, PLANET_BY_ID, PLANETS } from '../../data/planets';
import {
    DEFAULT_SCENE,
    type AppMode,
    type Mood,
    type PlanetId,
    type QualityTier,
    type SceneState,
    type SurfaceComponentSpec,
} from './scene.model';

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
            surfaceComponents:
                (raw['surfaceComponents'] as SceneState['surfaceComponents']) ?? s.surfaceComponents,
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

    selectPlanet(id: PlanetId, options?: { explode?: boolean }): void {
        const planet = PLANET_BY_ID[id];
        if (!planet) return;

        this.bus.emit('RUN_STARTED', `select ${planet.nameNl}`, 'pink');
        const progress = Math.min(this.state().mission.goal, this.state().mission.progress + 1);

        this.patch(
            {
                selectedPlanet: id,
                palette: [planet.color, planet.accent, MOOD_PALETTES[this.state().mood][2]],
                music: {
                    ...this.state().music,
                    ...planet.musicDefaults,
                    mood: (planet.musicDefaults.mood as Mood) ?? this.state().mood,
                },
                camera: { target: id, distance: planet.orbitRadius + 8 },
                mission: { ...this.state().mission, progress },
                score: this.state().score + 10,
                attractMode: false,
                explosionPlanet: options?.explode ? id : null,
                narrator: `${planet.nameNl} vormt nu de soundtrack. ${planet.descriptionNl}`,
                surfaceComponents: this.buildPlanetSurface(id),
            },
            `selectedPlanet → ${id}`
        );

        this.bus.emit('ACTIVITY_SNAPSHOT', 'PlanetCard + MusicDeck + OrbitControls', 'violet');
        this.bus.emit('TEXT_MESSAGE_END', this.state().narrator, 'gold');
        this.bus.emit('RUN_FINISHED', `${planet.nameNl} actief`, 'green');

        if (options?.explode) {
            setTimeout(() => this.patch({ explosionPlanet: null }, 'rebuild planet'), 1600);
        }
    }

    setMood(mood: Mood): void {
        const planet = this.selected();
        this.patch(
            {
                mood,
                palette: MOOD_PALETTES[mood],
                music: { ...this.state().music, mood },
                narrator: `Moodkanaal verschoven naar ${mood}. Elke laag leest dezelfde scene-state.`,
            },
            `mood → ${mood}`
        );
        this.bus.emit('ACTIVITY_SNAPSHOT', `ColorPalette · ${planet.nameNl}`, 'violet');
    }

    setMode(mode: AppMode): void {
        this.bus.emit('RUN_STARTED', 'mode switch', 'pink');
        this.patch({ mode }, `mode → ${mode}`);
        if (mode === 'conductor') {
            this.bus.emit('TOOL_CALL_START', 'render_solar_a2ui(…)', 'violet');
            this.bus.emit('LLM', 'conductor thinking', 'violet');
            this.patch(
                {
                    narrator:
                        'Conductor-modus compositieert een nieuw surface uit de gedeelde scene-state. (LLM volgt in fase 4.)',
                },
                'conductor narrate'
            );
        } else {
            this.bus.emit('RULES', 'fallback → explorer', 'green');
            this.patch(
                { narrator: 'Explorer-modus hersteld. Lokale regels houden de show draaiende.' },
                'explorer narrate'
            );
        }
        this.bus.emit('RUN_FINISHED', `${mode} actief`, 'green');
    }

    setTimeScale(value: number): void {
        const timeScale = Math.min(4, Math.max(0.25, value));
        this.patch({ timeScale, music: { ...this.state().music, tempo: timeScale } }, `timeScale → ${timeScale}×`);
    }

    toggleConference(): void {
        const conference = !this.state().conference;
        this.patch({ conference }, conference ? 'conference mode on' : 'conference mode off');
    }

    setQuality(quality: QualityTier): void {
        this.patch({ quality }, `quality → ${quality}`);
    }

    unlockAudio(): void {
        this.patch(
            { audioUnlocked: true, music: { ...this.state().music, muted: false } },
            'audio unlocked'
        );
        this.bus.emit('STATE_DELTA', 'Start de ervaring', 'gold');
    }

    toggleMute(): void {
        const muted = !this.state().music.muted;
        this.patch({ music: { ...this.state().music, muted } }, muted ? 'audio muted' : 'audio on');
    }

    setBassLevel(level: number): void {
        this.state.update((s) => ({ ...s, bassLevel: level }));
    }

    setSpatialPos(x: number, y: number, z: number): void {
        this.spatial.set({ x, y, z });
    }

    triggerEclipse(): void {
        this.bus.emit('RUN_STARTED', 'eclipse', 'pink');
        this.bus.emit('TOOL_CALL_START', 'trigger_eclipse()', 'violet');
        this.patch(
            {
                eclipseActive: true,
                narrator: 'Uitlijning gedetecteerd. Houd je adem in — de corona opent.',
                surfaceComponents: [
                    {
                        type: 'PlanetCard',
                        props: {
                            planetId: this.state().selectedPlanet,
                            title: 'Eclipse',
                            highlight: 'Corona-ring actief',
                        },
                    },
                ],
            },
            'eclipse start'
        );
        this.bus.emit('ACTIVITY_SNAPSHOT', 'eclipse surface', 'gold');
        setTimeout(() => {
            this.patch(
                {
                    eclipseActive: false,
                    surfaceComponents: this.buildPlanetSurface(this.state().selectedPlanet),
                },
                'eclipse end'
            );
            this.bus.emit('RUN_FINISHED', 'licht hersteld', 'green');
        }, 2200);
    }

    setCompare(ids: PlanetId[]): void {
        this.patch(
            {
                compare: ids.slice(0, 2),
                surfaceComponents: [
                    { type: 'PlanetCompare', props: { planets: ids.slice(0, 2) } },
                    ...this.buildPlanetSurface(ids[0] ?? this.state().selectedPlanet).slice(1),
                ],
                narrator: `Vergelijking: ${ids.map((id) => PLANET_BY_ID[id]?.nameNl).join(' vs ')}`,
            },
            `compare → ${ids.join(',')}`
        );
        this.bus.emit('ACTIVITY_SNAPSHOT', 'PlanetCompare', 'violet');
    }

    setPalette(colors: string[]): void {
        this.patch(
            {
                palette: colors,
                surfaceComponents: [
                    ...this.state().surfaceComponents.filter((c) => c.type !== 'ColorPalette'),
                    { type: 'ColorPalette', props: { colors } },
                ],
                narrator: 'Palet verschoven. Het universum luistert mee.',
            },
            'palette updated'
        );
    }

    setOrbitFlags(flags: { showRings?: boolean; showMoons?: boolean }): void {
        this.patch({ ...flags }, 'orbit controls');
    }

    setAttractMode(active: boolean): void {
        this.patch({ attractMode: active }, active ? 'attract mode' : 'user present');
    }

    tourNextPlanet(): void {
        const ids = PLANETS.map((p) => p.id);
        const idx = ids.indexOf(this.state().selectedPlanet);
        const next = ids[(idx + 1) % ids.length];
        this.selectPlanet(next);
    }

    private buildPlanetSurface(id: PlanetId): SurfaceComponentSpec[] {
        return [
            { type: 'PlanetCard', props: { planetId: id } },
            { type: 'MusicDeck', props: { planetId: id } },
            { type: 'OrbitControls', props: {} },
            { type: 'MissionCard', props: {} },
        ];
    }

    private withDefaultSurface(scene: SceneState): SceneState {
        return {
            ...scene,
            surfaceComponents: this.buildPlanetSurface(scene.selectedPlanet),
        };
    }
}
