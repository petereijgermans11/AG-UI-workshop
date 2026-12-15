import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    OnDestroy,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { CopilotChat, injectAgentStore } from '@copilotkit/angular';
import { connectShowcaseToCopilot } from './showcase/showcase-copilot';
import { ShowcaseStore } from './showcase/showcase.store';

@Component({
    selector: 'app-root',
    imports: [CopilotChat, CurrencyPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './app.html',
    styleUrl: './app.scss',
})
export class App implements OnDestroy {
    private readonly agentStore = injectAgentStore('default');
    protected readonly showcase = inject(ShowcaseStore);

    protected readonly busy = computed(() => this.agentStore().isRunning());
    protected readonly items = this.showcase.products;
    protected readonly outfitRows = this.showcase.outfitProducts;
    protected readonly budget = this.showcase.budget;
    protected readonly outfitTotal = this.showcase.outfitTotal;
    protected readonly remaining = this.showcase.remaining;

    private readonly toolCall$ = this.agentStore().agent.subscribe({
        onToolCallEndEvent: ({ toolCallName, toolCallArgs }) => {
            console.log(`[tool] ${toolCallName}`, toolCallArgs);
        },
    });

    constructor() {
        connectShowcaseToCopilot();

        effect(() => {
            const raw = this.agentStore().state();
            if (raw && typeof raw === 'object' && ('products' in (raw as object) || 'outfit' in (raw as object))) {
                this.showcase.applySnapshot(raw);
            }
        });
    }

    ngOnDestroy(): void {
        this.toolCall$.unsubscribe();
    }
}
