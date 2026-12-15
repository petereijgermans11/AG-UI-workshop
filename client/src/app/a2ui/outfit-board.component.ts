import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { A2UIProps } from '@copilotkit/angular/a2ui';
import { z } from 'zod';
import { a2uiOutfitSlotSchema } from './product-schema';

export const outfitBoardDefinition = {
    props: z.object({
        title: z.string().optional(),
        slots: z.array(a2uiOutfitSlotSchema).default([]),
        suggestion: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-outfit-board',
    imports: [CurrencyPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="a2ui-outfit-board">
            <h3>{{ props().title ?? 'Outfit board' }}</h3>
            <div class="slots">
                @for (slot of props().slots ?? []; track slot.slot) {
                    <article class="slot" [class.filled]="!!slot.product">
                        <span class="label">{{ slot.label }}</span>
                        @if (slot.product; as p) {
                            <img [src]="p.imageUrl" [alt]="p.name" />
                            <strong>{{ p.name }}</strong>
                            <span>{{ p.price | currency: p.currency : 'symbol' : '1.2-2' }}</span>
                        } @else {
                            <p class="empty">Leeg</p>
                        }
                    </article>
                }
            </div>
            @if (props().suggestion; as tip) {
                <p class="suggestion">{{ tip }}</p>
            }
        </section>
    `,
    styles: `
        .a2ui-outfit-board h3 {
            margin: 0 0 0.75rem;
            font-size: 1rem;
        }
        .slots {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.75rem;
        }
        .slot {
            border: 1px dashed var(--a2ui-color-border, #c9ccd3);
            border-radius: 12px;
            padding: 0.75rem;
            background: #fafbfc;
            min-height: 140px;
            display: flex;
            flex-direction: column;
            gap: 0.35rem;
        }
        .slot.filled {
            border-style: solid;
            background: var(--a2ui-color-surface, #fff);
        }
        .label {
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--a2ui-color-muted, #666);
        }
        img {
            width: 100%;
            height: 72px;
            object-fit: cover;
            border-radius: 8px;
            background: #e6e8ec;
        }
        strong {
            font-size: 0.9rem;
        }
        .empty {
            margin: auto 0;
            color: var(--a2ui-color-muted, #666);
            font-size: 0.85rem;
        }
        .suggestion {
            margin: 0.75rem 0 0;
            padding: 0.65rem 0.8rem;
            border-radius: 8px;
            background: #eef5ff;
            color: #1d4f91;
            font-size: 0.85rem;
        }
    `,
})
export class OutfitBoardComponent {
    readonly props = input.required<A2UIProps<{ OutfitBoard: typeof outfitBoardDefinition }, 'OutfitBoard'>>();
}
