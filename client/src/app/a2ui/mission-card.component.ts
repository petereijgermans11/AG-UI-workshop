import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneStore } from '../core/scene/scene-store';

export const missionCardDefinition = {
    props: z.object({
        title: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-mission-card',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './mission-card.component.html',
    styleUrl: './mission-card.component.scss',
})
export class MissionCardComponent {
    readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});
}
