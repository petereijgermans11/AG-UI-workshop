import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    viewChild,
} from '@angular/core';
import { AguiEventBus } from '../../../core/agui/event-bus';
import type { AguiEvent } from '../../../core/agui/event.model';

@Component({
    selector: 'app-event-strip',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './event-strip.html',
    styleUrl: './event-strip.scss',
})
export class EventStrip {
    readonly bus = inject(AguiEventBus);
    readonly chronologicalEvents = computed(() => [...this.bus.history()].reverse());
    private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

    constructor() {
        // Newest event sits on the right; keep it in view.
        afterRenderEffect(() => {
            this.chronologicalEvents();
            const list = this.list().nativeElement;
            list.scrollLeft = list.scrollWidth;
        });
    }

    selectEvent(event: AguiEvent): void {
        this.bus.selectedId.update((id) => (id === event.id ? null : event.id));
    }
}
