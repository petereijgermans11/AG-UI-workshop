import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { z } from 'zod';
import { SceneStore } from '../core/scene/scene-store';

export const orbitControlsDefinition = {
    props: z.object({
        label: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-orbit-controls',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="orbit-controls">
            <div class="section-title"><span>ORBIT CONTROLS</span></div>
            <div class="row">
                <button
                    [class.active]="store.state().showRings"
                    (click)="store.setOrbitFlags({ showRings: !store.state().showRings })"
                >
                    Ringen
                </button>
                <button
                    [class.active]="store.state().showMoons"
                    (click)="store.setOrbitFlags({ showMoons: !store.state().showMoons })"
                >
                    Manen
                </button>
                <button (click)="store.setTimeScale(store.timeScale() + 0.5)">Sneller</button>
                <button (click)="store.setTimeScale(store.timeScale() - 0.5)">Trager</button>
            </div>
            <div class="quality">
                <span>Kwaliteit</span>
                @for (q of qualities; track q) {
                    <button [class.active]="store.quality() === q" (click)="store.setQuality(q)">
                        {{ q }}
                    </button>
                }
            </div>
        </section>
    `,
    styles: `
        .orbit-controls {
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
        .row,
        .quality {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
        }
        .quality {
            margin-top: 10px;
            align-items: center;
        }
        .quality span {
            font-size: 10px;
            color: #817c99;
            margin-right: 4px;
        }
        button {
            padding: 7px 10px;
            color: #85809e;
            background: #ffffff06;
            border: 1px solid transparent;
            border-radius: 4px;
            font-size: 10px;
            cursor: pointer;
        }
        button.active {
            color: #d2baff;
            border-color: #9870dc99;
            background: #7a4fbd22;
        }
    `,
})
export class OrbitControlsComponent {
    readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});
    readonly qualities = ['low', 'mid', 'high'] as const;
}
