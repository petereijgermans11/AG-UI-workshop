import { Injectable, signal } from '@angular/core';
import type { AguiEvent, AguiEventTone, AguiEventType } from './event.model';

@Injectable({ providedIn: 'root' })
export class AguiEventBus {
    readonly history = signal<AguiEvent[]>([]);

    emit(
        type: AguiEventType | string,
        detail: string,
        tone: AguiEventTone = 'blue',
        payload?: Record<string, unknown>
    ): AguiEvent {
        const event: AguiEvent = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            type,
            detail,
            tone,
            timestamp: Date.now(),
            payload,
        };
        this.history.update((events) => [event, ...events].slice(0, 12));
        return event;
    }

    clear(): void {
        this.history.set([]);
    }
}
