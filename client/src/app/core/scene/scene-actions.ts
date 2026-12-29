import { inject, Injectable } from '@angular/core';
import { AguiEventBus } from '../agui/event-bus';
import { MOOD_PALETTES, PLANET_BY_ID, PLANETS } from '../../data/planets';
import type { AppMode, Mood, PlanetId, QualityTier, SceneState, SurfaceComponentSpec } from './scene.model';
import { SceneStore } from './scene-store';

@Injectable({ providedIn: 'root' })
export class SceneActions {
    private readonly store = inject(SceneStore);
    private readonly bus = inject(AguiEventBus);

    selectPlanet(id: PlanetId, options?: { explode?: boolean }): void {
        const planet = PLANET_BY_ID[id];
        if (!planet) return;

        this.bus.emit('RUN_STARTED', `select ${planet.nameNl}`, 'pink');
        const state = this.store.state();
        const progress = Math.min(state.mission.goal, state.mission.progress + 1);
        this.store.patch(
            {
                selectedPlanet: id,
                palette: [planet.color, planet.accent, MOOD_PALETTES[state.mood][2]],
                music: {
                    ...state.music,
                    ...planet.musicDefaults,
                    mood: (planet.musicDefaults.mood as Mood) ?? state.mood,
                },
                camera: { target: id, distance: planet.orbitRadius + 8 },
                mission: { ...state.mission, progress },
                score: state.score + 10,
                attractMode: false,
                explosionPlanet: options?.explode ? id : null,
                narrator: `${planet.nameNl} vormt nu de soundtrack. ${planet.descriptionNl}`,
                surfaceComponents: buildPlanetSurface(id),
            },
            `selectedPlanet → ${id}`
        );

        this.bus.emit('ACTIVITY_SNAPSHOT', 'PlanetCard + MusicDeck + OrbitControls', 'violet');
        this.bus.emit('TEXT_MESSAGE_END', this.store.narrator(), 'gold');
        this.bus.emit('RUN_FINISHED', `${planet.nameNl} actief`, 'green');

        if (options?.explode) {
            setTimeout(() => this.store.patch({ explosionPlanet: null }, 'rebuild planet'), 1600);
        }
    }

    setMood(mood: Mood): void {
        const planet = this.store.selected();
        this.store.patch(
            {
                mood,
                palette: MOOD_PALETTES[mood],
                music: { ...this.store.music(), mood },
                narrator: `Moodkanaal verschoven naar ${mood}. Elke laag leest dezelfde scene-state.`,
            },
            `mood → ${mood}`
        );
        this.bus.emit('ACTIVITY_SNAPSHOT', `ColorPalette · ${planet.nameNl}`, 'violet');
    }

    setMode(mode: AppMode): void {
        this.bus.emit('RUN_STARTED', 'mode switch', 'pink');
        this.store.patch({ mode }, `mode → ${mode}`);
        if (mode === 'conductor') {
            this.bus.emit('TOOL_CALL_START', 'render_solar_a2ui(…)', 'violet');
            this.bus.emit('LLM', 'conductor thinking', 'violet');
            this.store.patch(
                {
                    narrator:
                        'Conductor-modus compositieert een nieuw surface uit de gedeelde scene-state. (LLM volgt in fase 4.)',
                },
                'conductor narrate'
            );
        } else {
            this.bus.emit('RULES', 'fallback → explorer', 'green');
            this.store.patch(
                { narrator: 'Explorer-modus hersteld. Lokale regels houden de show draaiende.' },
                'explorer narrate'
            );
        }
        this.bus.emit('RUN_FINISHED', `${mode} actief`, 'green');
    }

    setTimeScale(value: number): void {
        const timeScale = Math.min(4, Math.max(0.25, value));
        this.store.patch(
            { timeScale, music: { ...this.store.music(), tempo: timeScale } },
            `timeScale → ${timeScale}×`
        );
    }

    toggleConference(): void {
        const conference = !this.store.conference();
        this.store.patch({ conference }, conference ? 'conference mode on' : 'conference mode off');
    }

    setQuality(quality: QualityTier): void {
        this.store.patch({ quality }, `quality → ${quality}`);
    }

    unlockAudio(): void {
        this.store.patch({ audioUnlocked: true, music: { ...this.store.music(), muted: false } }, 'audio unlocked');
        this.bus.emit('STATE_DELTA', 'Start de ervaring', 'gold');
    }

    toggleMute(): void {
        const muted = !this.store.music().muted;
        this.store.patch({ music: { ...this.store.music(), muted } }, muted ? 'audio muted' : 'audio on');
    }

    triggerEclipse(): void {
        this.bus.emit('RUN_STARTED', 'eclipse', 'pink');
        this.bus.emit('TOOL_CALL_START', 'trigger_eclipse()', 'violet');
        this.store.patch(
            {
                eclipseActive: true,
                narrator: 'Uitlijning gedetecteerd. Houd je adem in — de corona opent.',
                surfaceComponents: [
                    {
                        type: 'PlanetCard',
                        props: {
                            planetId: this.store.state().selectedPlanet,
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
            this.store.patch(
                {
                    eclipseActive: false,
                    surfaceComponents: buildPlanetSurface(this.store.state().selectedPlanet),
                },
                'eclipse end'
            );
            this.bus.emit('RUN_FINISHED', 'licht hersteld', 'green');
        }, 2200);
    }

    setCompare(ids: PlanetId[]): void {
        this.store.patch(
            {
                compare: ids.slice(0, 2),
                surfaceComponents: [
                    { type: 'PlanetCompare', props: { planets: ids.slice(0, 2) } },
                    ...buildPlanetSurface(ids[0] ?? this.store.state().selectedPlanet).slice(1),
                ],
                narrator: `Vergelijking: ${ids.map((id) => PLANET_BY_ID[id]?.nameNl).join(' vs ')}`,
            },
            `compare → ${ids.join(',')}`
        );
        this.bus.emit('ACTIVITY_SNAPSHOT', 'PlanetCompare', 'violet');
    }

    setPalette(colors: string[]): void {
        this.store.patch(
            {
                palette: colors,
                surfaceComponents: [
                    ...this.store.state().surfaceComponents.filter((c) => c.type !== 'ColorPalette'),
                    { type: 'ColorPalette', props: { colors } },
                ],
                narrator: 'Palet verschoven. Het universum luistert mee.',
            },
            'palette updated'
        );
    }

    setOrbitFlags(flags: { showRings?: boolean; showMoons?: boolean }): void {
        this.store.patch({ ...flags }, 'orbit controls');
    }

    setAttractMode(active: boolean): void {
        this.store.patch({ attractMode: active }, active ? 'attract mode' : 'user present');
    }

    tourNextPlanet(): void {
        const ids = PLANETS.map((planet) => planet.id);
        const index = ids.indexOf(this.store.state().selectedPlanet);
        this.selectPlanet(ids[(index + 1) % ids.length]);
    }
}

function buildPlanetSurface(id: PlanetId): SurfaceComponentSpec[] {
    return [
        { type: 'PlanetCard', props: { planetId: id } },
        { type: 'MusicDeck', props: { planetId: id } },
        { type: 'OrbitControls', props: {} },
        { type: 'MissionCard', props: {} },
    ];
}
