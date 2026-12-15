import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { A2UIProps } from '@copilotkit/angular/a2ui';
import { z } from 'zod';
import { a2uiProductSchema } from './product-schema';

export const compareTableDefinition = {
    props: z.object({
        title: z.string().optional(),
        left: a2uiProductSchema.nullable(),
        right: a2uiProductSchema.nullable(),
    }),
};

@Component({
    selector: 'app-a2ui-compare-table',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="a2ui-compare-table">
            <h3>{{ props().title ?? 'Vergelijking' }}</h3>
            <table>
                <thead>
                    <tr>
                        <th></th>
                        <th>{{ props().left?.name ?? '—' }}</th>
                        <th>{{ props().right?.name ?? '—' }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th scope="row">Prijs</th>
                        <td>{{ formatPrice(props().left) }}</td>
                        <td>{{ formatPrice(props().right) }}</td>
                    </tr>
                    <tr>
                        <th scope="row">Voorraad</th>
                        <td>{{ stockLabel(props().left) }}</td>
                        <td>{{ stockLabel(props().right) }}</td>
                    </tr>
                    <tr>
                        <th scope="row">Beschrijving</th>
                        <td>{{ props().left?.description ?? '—' }}</td>
                        <td>{{ props().right?.description ?? '—' }}</td>
                    </tr>
                </tbody>
            </table>
        </section>
    `,
    styles: `
        .a2ui-compare-table h3 {
            margin: 0 0 0.75rem;
            font-size: 1rem;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
            background: var(--a2ui-color-surface, #fff);
            border-radius: 12px;
            overflow: hidden;
        }
        th,
        td {
            border: 1px solid var(--a2ui-color-border, #e6e8ec);
            padding: 0.65rem 0.75rem;
            text-align: left;
            vertical-align: top;
        }
        thead th {
            background: #f4f5f7;
        }
        tbody th {
            width: 7rem;
            color: var(--a2ui-color-muted, #666);
            font-weight: 600;
        }
    `,
})
export class CompareTableComponent {
    readonly props = input.required<A2UIProps<{ CompareTable: typeof compareTableDefinition }, 'CompareTable'>>();

    protected formatPrice(product: { price: number; currency: string } | null | undefined): string {
        if (!product) return '—';
        return new Intl.NumberFormat('nl-NL', {
            style: 'currency',
            currency: product.currency || 'EUR',
        }).format(product.price);
    }

    protected stockLabel(product: { inStock: boolean } | null | undefined): string {
        if (!product) return '—';
        return product.inStock ? 'Op voorraad' : 'Niet op voorraad';
    }
}
