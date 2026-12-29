import { computed, inject, Injectable, signal } from '@angular/core';
import { injectAgentStore } from '@copilotkit/angular';
import type { AgentSubscriber } from '@ag-ui/client';
import { operationsFromScene, type A2uiOperation } from '../../a2ui/surface-ops';
import { PLANET_BY_ID } from '../../data/planets';
import { IntentResolver } from '../explorer/intent-resolver';
import { SceneActions } from '../scene/scene-actions';
import type { PlanetId } from '../scene/scene.model';
import { SceneStore } from '../scene/scene-store';
import { AguiEventBus } from './event-bus';
import type { AguiEventTone } from './event.model';

@Injectable({ providedIn: 'root' })
export class SolarisAgent {
    private readonly agentStore = injectAgentStore('default');
    private readonly scene = inject(SceneStore);
    private readonly actions = inject(SceneActions);
    private readonly bus = inject(AguiEventBus);
    private readonly resolver = inject(IntentResolver);

    readonly running = computed(() => this.agentStore().isRunning());
    readonly operations = signal<A2uiOperation[]>(
        operationsFromScene({
            selectedPlanet: this.scene.state().selectedPlanet,
            compare: this.scene.state().compare,
            eclipseActive: this.scene.state().eclipseActive,
        })
    );
    readonly transport = signal<'copilotkit' | 'local'>('copilotkit');

    constructor() {
        this.agentStore().agent.subscribe(this.subscriber());
    }

    async runPrompt(prompt: string): Promise<void> {
        const input = prompt.trim();
        if (!input) return;
        this.actions.setAttractMode(false);
        await this.runRemote(input, () => this.resolver.resolve(input));
    }

    async selectPlanet(id: PlanetId): Promise<void> {
        const planet = PLANET_BY_ID[id];
        if (!planet) return;
        this.actions.setAttractMode(false);
        await this.runRemote(`ga naar ${planet.nameNl}`, () => this.actions.selectPlanet(id));
    }

    async triggerEclipse(): Promise<void> {
        await this.runRemote('laat een eclips zien', () => this.actions.triggerEclipse());
    }

    refreshLocalSurface(): void {
        const state = this.scene.state();
        this.operations.set(
            operationsFromScene({
                selectedPlanet: state.selectedPlanet,
                compare: state.compare,
                eclipseActive: state.eclipseActive,
            })
        );
    }

    private async runRemote(prompt: string, fallback: () => void): Promise<void> {
        const agent = this.agentStore().agent;
        if (agent.isRunning) agent.abortRun();

        agent.addMessage({
            id: crypto.randomUUID(),
            role: 'user',
            content: prompt,
        });
        agent.setState(this.agentState());

        try {
            this.transport.set('copilotkit');
            await agent.runAgent();
        } catch {
            this.transport.set('local');
            this.bus.emit('RULES', 'CopilotKit offline · local explorer', 'green');
            fallback();
            this.refreshLocalSurface();
        }
    }

    private agentState(): Record<string, unknown> {
        const s = this.scene.state();
        return {
            selectedPlanet: s.selectedPlanet,
            compare: s.compare,
            timeScale: s.timeScale,
            mood: s.mood,
            palette: s.palette,
            music: s.music,
            camera: s.camera,
            mode: s.mode,
            showRings: s.showRings,
            showMoons: s.showMoons,
            narrator: s.narrator,
            surfaceComponents: s.surfaceComponents,
            score: s.score,
            eclipseActive: s.eclipseActive,
        };
    }

    private subscriber(): AgentSubscriber {
        return {
            onEvent: ({ event }) => {
                const type = String(event.type);
                if (type === 'CUSTOM') {
                    const custom = event as { name?: string; value?: { detail?: string } };
                    this.bus.emit(custom.name ?? 'CUSTOM', custom.value?.detail ?? custom.name ?? 'custom', 'green', {
                        ...(custom as Record<string, unknown>),
                    });
                    return;
                }
                this.bus.emit(
                    type,
                    this.detailFor(event as Record<string, unknown>),
                    this.toneFor(type),
                    event as Record<string, unknown>
                );
            },
            onStateSnapshotEvent: ({ event }) => {
                const snapshot = (event as { snapshot?: Record<string, unknown> }).snapshot;
                if (!snapshot) return;
                this.scene.applyAgentSnapshot(snapshot);
                if (snapshot['eclipseActive'] === true) {
                    window.setTimeout(() => {
                        this.scene.applyAgentSnapshot({ eclipseActive: false });
                        this.refreshLocalSurface();
                    }, 2200);
                }
            },
            onActivitySnapshotEvent: ({ event }) => {
                const content = (event as { content?: { a2ui_operations?: A2uiOperation[] } }).content;
                if (content?.a2ui_operations?.length) {
                    this.operations.set(content.a2ui_operations);
                } else {
                    this.refreshLocalSurface();
                }
            },
            onTextMessageContentEvent: ({ textMessageBuffer }) => {
                if (textMessageBuffer) this.scene.setNarrator(textMessageBuffer);
            },
            onRunFailed: ({ error }) => {
                this.bus.emit('RUN_ERROR', error.message, 'pink');
            },
        };
    }

    private toneFor(type: string): AguiEventTone {
        if (type.startsWith('RUN_START')) return 'pink';
        if (type.startsWith('RUN_FINISH')) return 'green';
        if (type.startsWith('TEXT_')) return 'gold';
        if (type.startsWith('TOOL_') || type.startsWith('ACTIVITY_')) return 'violet';
        if (type.startsWith('STATE_')) return 'blue';
        return 'blue';
    }

    private detailFor(event: Record<string, unknown>): string {
        const type = String(event['type'] ?? '');
        if (type === 'STATE_SNAPSHOT') {
            const snap = event['snapshot'] as { selectedPlanet?: string; mood?: string } | undefined;
            return snap?.selectedPlanet ? `selectedPlanet → ${snap.selectedPlanet}` : 'scene snapshot';
        }
        if (type === 'ACTIVITY_SNAPSHOT') return String(event['messageId'] ?? 'a2ui-surface');
        if (type === 'TEXT_MESSAGE_CONTENT') return String(event['delta'] ?? '');
        if (type === 'RUN_STARTED') return 'copilotkit · ag-ui';
        if (type === 'RUN_FINISHED') return 'run complete';
        return type.toLowerCase();
    }
}
