import { computed, inject, Injectable, signal } from '@angular/core';
import { injectAgentStore } from '@copilotkit/angular';
import type { AgentSubscriber } from '@ag-ui/client';
import { operationsFromScene, surfaceWidgets, type A2uiOperation } from '../../a2ui/surface-ops';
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
    readonly operations = signal<A2uiOperation[]>(this.buildOperations());
    readonly operationsSource = signal<'ag-ui' | 'local'>('local');
    readonly widgets = computed(() => surfaceWidgets(this.operations()));
    readonly surfaceDiff = signal<{ before: string[]; after: string[] } | null>(null);
    readonly intent = signal<{ text: string; since: number } | null>(null);
    readonly transport = signal<'copilotkit' | 'local'>('copilotkit');
    readonly serverDown = signal(false);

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

    toggleServer(): void {
        const down = !this.serverDown();
        this.serverDown.set(down);
        this.transport.set(down ? 'local' : 'copilotkit');
        this.bus.emit(
            'RULES',
            down ? 'server uit (gesimuleerd) · local explorer' : 'server aan · copilotkit',
            down ? 'pink' : 'green'
        );
    }

    /** A widget click already changed state; record it as intent and sync the surface. */
    noteUiAction(label: string): void {
        const latest = this.bus.history()[0];
        this.intent.set({ text: `klik in A2UI: ${label}`, since: latest?.timestamp ?? Date.now() });
        const next = this.buildOperations();
        if (JSON.stringify(next) !== JSON.stringify(this.operations())) this.setSurface(next, 'local');
    }

    refreshLocalSurface(): void {
        this.setSurface(this.buildOperations(), 'local');
    }

    private buildOperations(): A2uiOperation[] {
        const state = this.scene.state();
        const hasPalette = state.surfaceComponents.some((c) => c.type === 'ColorPalette');
        return operationsFromScene({
            selectedPlanet: state.selectedPlanet,
            compare: state.compare,
            eclipseActive: state.eclipseActive,
            paletteColors: hasPalette ? state.palette : undefined,
        });
    }

    private setSurface(operations: A2uiOperation[], source: 'ag-ui' | 'local'): void {
        this.surfaceDiff.set({ before: this.widgets(), after: surfaceWidgets(operations) });
        this.operations.set(operations);
        this.operationsSource.set(source);
    }

    private runLocal(fallback: () => void): void {
        this.transport.set('local');
        fallback();
        this.refreshLocalSurface();
        if (this.scene.eclipseActive()) window.setTimeout(() => this.refreshLocalSurface(), 2300);
    }

    private async runRemote(prompt: string, fallback: () => void): Promise<void> {
        this.intent.set({ text: prompt, since: Date.now() });
        this.bus.selectedId.set(null);
        if (this.serverDown()) {
            this.bus.emit('RULES', 'server uit · local explorer', 'green');
            this.runLocal(fallback);
            return;
        }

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
            this.bus.emit('RULES', 'CopilotKit offline · local explorer', 'green');
            this.runLocal(fallback);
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
                    this.setSurface(content.a2ui_operations, 'ag-ui');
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
