import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { z } from 'zod';
import { PLANET_BY_ID } from '../data/planets';
import type { PlanetId } from '../core/scene/scene.model';
import { SceneStore } from '../core/scene/scene-store';

export const planetCardDefinition = {
    props: z.object({
        planetId: z.string().optional(),
        title: z.string().optional(),
        highlight: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-planet-card',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './planet-card.component.html',
    styleUrl: './planet-card.component.scss',
})
export class PlanetCardComponent {
    private readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});

    readonly planet = computed(() => {
        const id = (this.props()['planetId'] as PlanetId) || this.store.state().selectedPlanet;
        return PLANET_BY_ID[id] ?? this.store.selected();
    });
    readonly title = computed(() => this.props()['title'] as string | undefined);
    readonly highlight = computed(() => this.props()['highlight'] as string | undefined);
}
