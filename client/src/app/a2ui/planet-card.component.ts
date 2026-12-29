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
    template: `
        <article class="planet-card">
            <div class="card-kicker">
                <span>{{ planet().type }}</span>
                <span class="planet-id">{{ planet().symbol }} 0{{ planet().orbitIndex }}</span>
            </div>
            <h2>{{ title() || planet().nameNl }}</h2>
            <p>{{ planet().descriptionNl }}</p>
            @if (highlight(); as tip) {
                <p class="highlight">{{ tip }}</p>
            }
            <div
                class="planet-visual"
                [style.--planet-color]="planet().color"
                [style.--planet-accent]="planet().accent"
            >
                <span>{{ planet().symbol }}</span>
            </div>
            <div class="facts">
                <div>
                    <small>AFSTAND</small>
                    <strong>{{ planet().distance }}</strong>
                </div>
                <div>
                    <small>OPPERVLAK</small>
                    <strong>{{ planet().temperature }}</strong>
                </div>
            </div>
            <div class="personality">
                <span>PERSOONLIJKHEID</span>
                <b>{{ planet().personality }}</b>
            </div>
        </article>
    `,
    styles: `
        .planet-card {
            border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            padding: 22px 0;
        }
        .card-kicker {
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
            color: #9792bd;
        }
        .planet-id {
            color: #bca8ef;
        }
        h2 {
            font-family: Georgia, 'Iowan Old Style', serif;
            font-size: 42px;
            font-weight: 400;
            margin: 8px 0;
        }
        p {
            color: #aaa5c0;
            line-height: 1.55;
            font-size: 12px;
            margin: 0;
        }
        .highlight {
            margin-top: 8px;
            color: #f5ca7b;
        }
        .planet-visual {
            height: 80px;
            margin: 16px 0;
            border: 1px solid #ffffff12;
            border-radius: 8px;
            display: grid;
            place-items: center;
            background: radial-gradient(circle, var(--planet-color), #14132e 58%);
        }
        .planet-visual span {
            font-size: 54px;
            color: var(--planet-accent);
            text-shadow: 0 0 30px var(--planet-color);
        }
        .facts {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
        }
        .facts div {
            background: #ffffff07;
            padding: 10px;
            border-radius: 5px;
        }
        .facts small {
            display: block;
            color: #746f8f;
            font-size: 8px;
            letter-spacing: 0.12em;
        }
        .facts strong {
            display: block;
            font-size: 12px;
            margin-top: 5px;
        }
        .personality {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 13px;
            font-size: 10px;
        }
        .personality span {
            color: #797490;
            letter-spacing: 0.1em;
        }
        .personality b {
            color: #d6baff;
            font-weight: 500;
        }
    `,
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
