import { effect, inject, Injectable, OnDestroy } from '@angular/core';
import { SceneStore } from '../../../core/scene/scene-store';
import { SceneActions } from '../../../core/scene/scene-actions';
import { MusicAudioGraph } from './music-audio-graph';

@Injectable({ providedIn: 'root' })
export class MusicEngine implements OnDestroy {
    private readonly store = inject(SceneStore);
    private readonly actions = inject(SceneActions);
    private readonly graph = new MusicAudioGraph(this.store);

    constructor() {
        effect(() => {
            this.store.audioUnlocked();
            this.store.music();
            this.store.state().selectedPlanet;
            void this.graph.sync();
        });
    }

    ngOnDestroy(): void {
        this.graph.dispose();
    }

    async unlock(): Promise<void> {
        await this.graph.unlock();
        this.actions.unlockAudio();
    }
}
