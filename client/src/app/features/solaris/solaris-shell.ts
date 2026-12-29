import {
    ChangeDetectionStrategy,
    Component,
    HostListener,
    inject,
    OnDestroy,
    OnInit,
} from '@angular/core';
import { AguiEventBus } from '../../core/agui/event-bus';
import { SolarisAgent } from '../../core/agui/solaris-agent';
import { SceneStore } from '../../core/scene/scene-store';
import { A2uiSurface } from './a2ui-surface/a2ui-surface';
import { EventStrip } from './event-strip/event-strip';
import { MusicEngine } from './music/music-engine';
import { PromptBar } from './prompt-bar/prompt-bar';
import { UniverseScene } from './universe/universe-scene';

@Component({
    selector: 'app-solaris-shell',
    imports: [UniverseScene, A2uiSurface, PromptBar, EventStrip],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @if (!store.audioUnlocked()) {
            <div class="gate">
                <div class="gate-card">
                    <p class="kicker">SOLARIS · AG-UI / A2UI LAB</p>
                    <h1>Start de ervaring</h1>
                    <p>Één klik ontgrendelt audio, de scène en het zenuwstelsel.</p>
                    <button type="button" (click)="start()">✦ Begin</button>
                </div>
            </div>
        }

        <div
            [class]="
                'solaris-shell mood-' +
                store.mood() +
                (store.conference() ? ' conference' : '') +
                (store.eclipseActive() ? ' eclipse' : '')
            "
        >
            <header class="topbar">
                <div class="brand">
                    <span class="brand-mark">✦</span>
                    <span>SOLARIS</span>
                    <small>AG-UI / A2UI LAB</small>
                </div>
                <div class="mode-switch" role="group" aria-label="Mode">
                    <button
                        type="button"
                        [class.active]="store.mode() === 'explorer'"
                        (click)="store.setMode('explorer')"
                    >
                        Explorer <b>⚡ rules</b>
                    </button>
                    <button
                        type="button"
                        [class.active]="store.mode() === 'conductor'"
                        (click)="store.setMode('conductor')"
                    >
                        Conductor <b>🧠 LLM</b>
                    </button>
                </div>
                <div class="top-actions">
                    <button
                        type="button"
                        (click)="store.toggleMute()"
                        [class.active]="!store.music().muted"
                        aria-label="Toggle audio"
                    >
                        {{ store.music().muted ? '○' : '◉' }} <span>audio</span>
                    </button>
                    <button
                        type="button"
                        (click)="store.toggleConference()"
                        [class.active]="store.conference()"
                    >
                        P <span>stage</span>
                    </button>
                    <span class="clock">
                        {{ store.timeScale() }}×
                        <small>TIME</small>
                    </span>
                </div>
            </header>

            <main class="stage">
                <section class="universe" aria-label="Solaris universe">
                    <app-universe-scene />
                    <div class="universe-copy">
                        <span>DEEP SPACE / COPILOTKIT · AG-UI</span>
                        <h1>Make the<br /><em>universe</em> listen.</h1>
                        <p>{{ store.narrator() }}</p>
                    </div>
                    <div class="legend">
                        <span><i class="dot live"></i> LIVE SCENE</span>
                        <span><i class="dot"></i> 8 BODIES</span>
                        <span>TIME {{ store.timeScale() }}×</span>
                        @if (store.attractMode()) {
                            <span>ATTRACT</span>
                        }
                    </div>
                    <div class="mood-veil" aria-hidden="true"></div>
                </section>
                <app-a2ui-surface />
            </main>

            <footer class="bottom">
                <app-prompt-bar />
                <app-event-strip />
            </footer>
        </div>
    `,
    styleUrl: './solaris-shell.scss',
})
export class SolarisShell implements OnInit, OnDestroy {
    readonly store = inject(SceneStore);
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
            this.store.toggleConference();
        }
        this.bumpIdle();
    }

    @HostListener('document:pointerdown')
    onPointer(): void {
        this.bumpIdle();
    }

    private bumpIdle(): void {
        this.clearIdle();
        if (this.store.attractMode()) this.store.setAttractMode(false);
        this.idleTimer = setTimeout(() => {
            this.store.setAttractMode(true);
            this.store.patch(
                { narrator: 'Attract-modus: autonome tour door het zonnestelsel.' },
                'attract'
            );
            this.tourTimer = setInterval(() => {
                this.store.tourNextPlanet();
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
