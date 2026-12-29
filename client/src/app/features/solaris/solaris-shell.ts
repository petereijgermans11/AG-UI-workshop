import { ChangeDetectionStrategy, Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { AguiEventBus } from '../../core/agui/event-bus';
import { SolarisAgent } from '../../core/agui/solaris-agent';
import { SceneStore } from '../../core/scene/scene-store';
import { SceneActions } from '../../core/scene/scene-actions';
import { A2uiSurface } from './a2ui-surface/a2ui-surface';
import { EventStrip } from './event-strip/event-strip';
import { MusicEngine } from './music/music-engine';
import { PromptBar } from './prompt-bar/prompt-bar';
import { UniverseScene } from './universe/universe-scene';

@Component({
    selector: 'app-solaris-shell',
    imports: [UniverseScene, A2uiSurface, PromptBar, EventStrip],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './solaris-shell.html',
    styleUrl: './solaris-shell.scss',
})
export class SolarisShell implements OnInit, OnDestroy {
    readonly store = inject(SceneStore);
    readonly actions = inject(SceneActions);
    private readonly bus = inject(AguiEventBus);
    private readonly music = inject(MusicEngine);
    private readonly agent = inject(SolarisAgent);
    private idleTimer?: ReturnType<typeof setTimeout>;
    private tourTimer?: ReturnType<typeof setInterval>;

    ngOnInit(): void {
        this.bus.emit('STATE_SNAPSHOT', 'scene ready · 8 bodies', 'blue');
        this.bus.emit('ACTIVITY_SNAPSHOT', 'surface mounted', 'violet');
        this.bus.emit('RULES', 'copilotkit · explorer ready', 'green');
        this.bumpIdle();
    }

    ngOnDestroy(): void {
        this.clearIdle();
    }

    async start(): Promise<void> {
        await this.music.unlock();
        this.bumpIdle();
    }

    @HostListener('document:keydown', ['$event'])
    onKey(event: KeyboardEvent): void {
        if (event.key === 'p' || event.key === 'P') {
            if ((event.target as HTMLElement)?.tagName === 'INPUT') return;
            this.actions.toggleConference();
        }
        this.bumpIdle();
    }

    @HostListener('document:pointerdown')
    onPointer(): void {
        this.bumpIdle();
    }

    private bumpIdle(): void {
        this.clearIdle();
        if (this.store.attractMode()) this.actions.setAttractMode(false);
        this.idleTimer = setTimeout(() => {
            this.actions.setAttractMode(true);
            this.store.patch({ narrator: 'Attract-modus: autonome tour door het zonnestelsel.' }, 'attract');
            this.tourTimer = setInterval(() => {
                this.actions.tourNextPlanet();
                this.agent.refreshLocalSurface();
            }, 12000);
        }, 45000);
    }

    private clearIdle(): void {
        if (this.idleTimer) clearTimeout(this.idleTimer);
        if (this.tourTimer) clearInterval(this.tourTimer);
        this.idleTimer = undefined;
        this.tourTimer = undefined;
    }
}
