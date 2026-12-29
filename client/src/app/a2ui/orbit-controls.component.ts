import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneActions } from '../core/scene/scene-actions';
import { SceneStore } from '../core/scene/scene-store';

export const orbitControlsDefinition = {
    props: z.object({
        label: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-orbit-controls',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './orbit-controls.component.html',
    styleUrl: './orbit-controls.component.scss',
})
export class OrbitControlsComponent {
    readonly store = inject(SceneStore);
    readonly actions = inject(SceneActions);
    readonly props = input<Record<string, unknown>>({});
    readonly qualities = ['low', 'mid', 'high'] as const;
}
