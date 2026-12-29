import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneActions } from '../core/scene/scene-actions';
import { SceneStore } from '../core/scene/scene-store';

export const colorPaletteDefinition = {
    props: z.object({
        colors: z.array(z.string()).optional(),
    }),
};

@Component({
    selector: 'app-a2ui-color-palette',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './color-palette.component.html',
    styleUrl: './color-palette.component.scss',
})
export class ColorPaletteComponent {
    private readonly store = inject(SceneStore);
    private readonly actions = inject(SceneActions);
    readonly props = input<Record<string, unknown>>({});
    readonly colors = computed(() => (this.props()['colors'] as string[] | undefined) ?? this.store.state().palette);

    pick(color: string): void {
        const next = [color, ...this.store.state().palette.filter((c) => c !== color)].slice(0, 3);
        this.actions.setPalette(next);
    }
}
