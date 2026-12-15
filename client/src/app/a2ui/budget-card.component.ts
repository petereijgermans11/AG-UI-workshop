import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { A2UIProps } from '@copilotkit/angular/a2ui';
import { z } from 'zod';

export const budgetCardDefinition = {
    props: z.object({
        title: z.string().optional(),
        budget: z.number(),
        total: z.number(),
        currency: z.string().default('EUR'),
        itemCount: z.number().optional(),
    }),
};

@Component({
    selector: 'app-a2ui-budget-card',
    imports: [CurrencyPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="a2ui-budget-card" [class]="statusClass()">
            <h3>{{ props().title ?? 'Budget check' }}</h3>
            <div class="metrics">
                <div>
                    <span>Budget</span>
                    <strong>{{ props().budget | currency: currency() : 'symbol' : '1.2-2' }}</strong>
                </div>
                <div>
                    <span>Outfit</span>
                    <strong>{{ props().total | currency: currency() : 'symbol' : '1.2-2' }}</strong>
                </div>
                <div>
                    <span>Resterend</span>
                    <strong>{{ remaining() | currency: currency() : 'symbol' : '1.2-2' }}</strong>
                </div>
            </div>
            <p class="status">
                @if (remaining() >= 0) {
                    Binnen budget
                    @if (props().itemCount; as n) {
                        · {{ n }} item{{ n === 1 ? '' : 's' }}
                    }
                } @else {
                    {{ -remaining() | currency: currency() : 'symbol' : '1.2-2' }} over budget
                }
            </p>
        </section>
    `,
    styles: `
        .a2ui-budget-card {
            border-radius: 12px;
            padding: 1rem;
            border: 1px solid var(--a2ui-color-border, #e6e8ec);
            background: var(--a2ui-color-surface, #fff);
        }
        .a2ui-budget-card.ok {
            border-color: #86efac;
            background: #f0fdf4;
        }
        .a2ui-budget-card.over {
            border-color: #fca5a5;
            background: #fef2f2;
        }
        h3 {
            margin: 0 0 0.75rem;
            font-size: 1rem;
        }
        .metrics {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.5rem;
        }
        .metrics span {
            display: block;
            font-size: 0.75rem;
            color: var(--a2ui-color-muted, #666);
        }
        .metrics strong {
            font-size: 1.1rem;
        }
        .status {
            margin: 0.85rem 0 0;
            font-size: 0.9rem;
            font-weight: 600;
        }
        .ok .status {
            color: #166534;
        }
        .over .status {
            color: #991b1b;
        }
    `,
})
export class BudgetCardComponent {
    readonly props = input.required<A2UIProps<{ BudgetCard: typeof budgetCardDefinition }, 'BudgetCard'>>();

    protected readonly currency = computed(() => this.props().currency ?? 'EUR');
    protected readonly remaining = computed(() => (this.props().budget ?? 0) - (this.props().total ?? 0));
    protected readonly statusClass = computed(() => (this.remaining() >= 0 ? 'ok' : 'over'));
}
