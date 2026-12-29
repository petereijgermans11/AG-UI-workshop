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
    templateUrl: './planet-compare.component.html',
    styleUrl: './planet-compare.component.scss',
})
export class PlanetCompareComponent {
    readonly props = input<Record<string, unknown>>({});
    readonly planets = computed(() => {
        const ids = (this.props()['planets'] as PlanetId[] | undefined) ?? [];
        return ids.map((id) => PLANET_BY_ID[id]).filter(Boolean);
    });
}
