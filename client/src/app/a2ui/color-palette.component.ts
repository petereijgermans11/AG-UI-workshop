import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneStore } from '../core/scene/scene-store';

export const colorPaletteDefinition = {
    props: z.object({
        colors: z.array(z.string()).optional(),
    }),
};

@Component({
    selector: 'app-a2ui-color-palette',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="palette">
            <div class="section-title"><span>COLOR PALETTE</span></div>
            <div class="swatches">
                @for (color of colors(); track color) {
                    <button
                        type="button"
                        [style.background]="color"
                        [attr.aria-label]="color"
                        (click)="pick(color)"
                    ></button>
                }
            </div>
        </section>
    `,
    styles: `
        .palette {
            border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            padding: 18px 0;
        }
        .section-title {
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
            color: #9792bd;
            margin-bottom: 12px;
        }
        .swatches {
            display: flex;
            gap: 8px;
        }
        button {
            width: 36px;
            height: 36px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            cursor: pointer;
        }
    `,
})
export class ColorPaletteComponent {
    private readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});
    readonly colors = computed(
        () => (this.props()['colors'] as string[] | undefined) ?? this.store.state().palette
    );

    pick(color: string): void {
        const next = [color, ...this.store.state().palette.filter((c) => c !== color)].slice(0, 3);
        this.store.setPalette(next);
    }
}
