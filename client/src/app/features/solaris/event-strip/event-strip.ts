import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AguiEventBus } from '../../../core/agui/event-bus';
import type { AguiEvent } from '../../../core/agui/event.model';

@Component({
    selector: 'app-event-strip',
    imports: [DatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './event-strip.html',
    styleUrl: './event-strip.scss',
})
export class EventStrip {
    readonly bus = inject(AguiEventBus);
    readonly chronologicalEvents = computed(() => [...this.bus.history()].reverse());
    private readonly selectedId = signal<string | null>(null);
    readonly selectedEvent = computed(() => {
        const events = this.bus.history();
        return events.find((event) => event.id === this.selectedId()) ?? events[0] ?? null;
    });

    selectEvent(event: AguiEvent): void {
        this.selectedId.set(event.id);
    }

    clearEvents(): void {
        this.bus.clear();
        this.selectedId.set(null);
    }

    payloadFor(event: AguiEvent): string {
        return event.payload
            ? JSON.stringify(event.payload, null, 2)
            : 'Geen payload bij dit event; de detailtekst hierboven is de beschikbare informatie.';
    }
}
