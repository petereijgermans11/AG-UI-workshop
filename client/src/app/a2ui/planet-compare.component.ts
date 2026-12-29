import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { z } from 'zod';
import { PLANET_BY_ID } from '../data/planets';
import type { PlanetId } from '../core/scene/scene.model';

export const planetCompareDefinition = {
    props: z.object({
        planets: z.array(z.string()).default([]),
    }),
};

@Component({
    selector: 'app-a2ui-planet-compare',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="compare">
            <div class="section-title"><span>PLANET COMPARE</span></div>
            <div class="cols">
                @for (p of planets(); track p.id) {
                    <div class="col">
                        <strong>{{ p.nameNl }}</strong>
                        <div class="bar"><i [style.width.%]="p.size * 40" [style.background]="p.color"></i></div>
                        <small>grootte</small>
                        <div class="bar"><i [style.width.%]="p.orbitIndex * 12" [style.background]="p.accent"></i></div>
                        <small>baan</small>
                    </div>
                }
            </div>
        </section>
    `,
    styles: `
        .compare {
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
        .cols {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }
        .col strong {
            display: block;
            margin-bottom: 8px;
            font-size: 13px;
        }
        .bar {
            height: 6px;
            background: #ffffff0d;
            border-radius: 4px;
            overflow: hidden;
            margin: 4px 0;
        }
        .bar i {
            display: block;
            height: 100%;
        }
        small {
            color: #746f8f;
            font-size: 9px;
        }
    `,
})
export class PlanetCompareComponent {
    readonly props = input<Record<string, unknown>>({});
    readonly planets = computed(() => {
        const ids = (this.props()['planets'] as PlanetId[] | undefined) ?? [];
        return ids.map((id) => PLANET_BY_ID[id]).filter(Boolean);
    });
}
