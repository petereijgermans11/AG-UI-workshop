import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { A2UIProps } from '@copilotkit/angular/a2ui';
import { z } from 'zod';
import { a2uiProductSchema } from './product-schema';

export const productGridDefinition = {
    props: z.object({
        products: z.array(a2uiProductSchema).default([]),
        title: z.string().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-product-grid',
    imports: [CurrencyPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="a2ui-product-grid">
            @if (props().title; as title) {
                <h3>{{ title }}</h3>
            }
            <div class="grid">
                @for (p of props().products ?? []; track p.id) {
                    <article class="card">
                        <img [src]="p.imageUrl" [alt]="p.name" />
                        <div class="body">
                            <h4>{{ p.name }}</h4>
                            <p class="desc">{{ p.description }}</p>
                            <div class="row">
                                <strong>{{ p.price | currency: p.currency : 'symbol' : '1.2-2' }}</strong>
                                <span class="stock" [class.out]="!p.inStock">
                                    {{ p.inStock ? 'Op voorraad' : 'Niet op voorraad' }}
                                </span>
                            </div>
                        </div>
                    </article>
                } @empty {
                    <p class="empty">Geen producten.</p>
                }
            </div>
        </section>
    `,
    styles: `
        .a2ui-product-grid h3 {
            margin: 0 0 0.75rem;
            font-size: 1rem;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
            gap: 0.75rem;
        }
        .card {
            background: var(--a2ui-color-surface, #fff);
            border: 1px solid var(--a2ui-color-border, #e6e8ec);
            border-radius: 12px;
            overflow: hidden;
        }
        img {
            width: 100%;
            height: 120px;
            object-fit: cover;
            display: block;
            background: #e6e8ec;
        }
        .body {
            padding: 0.75rem;
        }
        h4 {
            margin: 0 0 0.35rem;
            font-size: 0.95rem;
        }
        .desc {
            margin: 0;
            color: var(--a2ui-color-muted, #666);
            font-size: 0.8rem;
            line-height: 1.4;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }
        .row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 0.5rem;
            margin-top: 0.6rem;
        }
        .stock {
            font-size: 0.7rem;
            color: #1b7f3b;
            background: #e7f6ec;
            padding: 0.2rem 0.5rem;
            border-radius: 999px;
            white-space: nowrap;
        }
        .stock.out {
            color: #a12626;
            background: #fbe9e9;
        }
        .empty {
            color: var(--a2ui-color-muted, #666);
            margin: 0;
        }
    `,
})
export class ProductGridComponent {
    readonly props = input.required<A2UIProps<{ ProductGrid: typeof productGridDefinition }, 'ProductGrid'>>();
}
