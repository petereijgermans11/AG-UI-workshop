import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneActions } from '../core/scene/scene-actions';
import type { Mood } from '../core/scene/scene.model';
import { SceneStore } from '../core/scene/scene-store';

export const musicDeckDefinition = {
    props: z.object({
        planetId: z.string().optional(),
    }),
};

const MOODS: Mood[] = ['mysterious', 'epic', 'dreamy', 'dark'];

@Component({
    selector: 'app-a2ui-music-deck',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './music-deck.component.html',
    styleUrl: './music-deck.component.scss',
    imports: [DecimalPipe],
})
export class MusicDeckComponent {
    readonly store = inject(SceneStore);
    readonly actions = inject(SceneActions);
    readonly props = input<Record<string, unknown>>({});
    readonly moods = MOODS;

    onTempo(event: Event): void {
        const value = Number((event.target as HTMLInputElement).value);
        this.actions.setTimeScale(value);
    }
}
