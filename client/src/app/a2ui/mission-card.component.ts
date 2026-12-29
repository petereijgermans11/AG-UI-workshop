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
    template: `
        <section class="mission">
            <span class="section-title">MISSION / 01</span>
            <strong>{{ store.state().mission.title }}</strong>
            <p>{{ store.state().mission.description }}</p>
            <div class="progress">
                <i
                    [style.width.%]="
                        (store.state().mission.progress / store.state().mission.goal) * 100
                    "
                ></i>
            </div>
            <small>
                {{ store.state().mission.progress }}/{{ store.state().mission.goal }} · score
                {{ store.state().score }}
            </small>
        </section>
    `,
    styles: `
        .mission {
            padding: 22px 0 8px;
        }
        .section-title {
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
            color: #9792bd;
        }
        strong {
            display: block;
            font-family: Georgia, serif;
            font-size: 17px;
            font-weight: 400;
            margin: 12px 0 6px;
        }
        p {
            margin: 0 0 15px;
            color: #8c87a4;
            font-size: 11px;
        }
        .progress {
            height: 4px;
            background: #ffffff0d;
            border-radius: 4px;
            overflow: hidden;
        }
        .progress i {
            display: block;
            height: 100%;
            background: linear-gradient(90deg, #8060d2, #d3b1ff);
            border-radius: 4px;
            transition: 0.4s;
        }
        small {
            display: block;
            margin-top: 8px;
            text-align: right;
            color: #746f8f;
            font-size: 8px;
            letter-spacing: 0.12em;
        }
    `,
})
export class MissionCardComponent {
    readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});
}
