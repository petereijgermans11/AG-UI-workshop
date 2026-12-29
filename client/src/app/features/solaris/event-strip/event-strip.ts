import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AguiEventBus } from '../../../core/agui/event-bus';

@Component({
    selector: 'app-event-strip',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="event-strip" aria-label="AG-UI event stream">
            <span class="event-label">▸ AG-UI NERVOUS SYSTEM</span>
            @for (event of bus.history(); track event.id) {
                <span class="event-pill" [class]="event.tone">
                    <b>{{ event.type }}</b>
                    <small>{{ event.detail }}</small>
                </span>
            }
        </div>
    `,
    styles: `
        .event-strip {
            min-height: 50px;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 4vw;
            overflow: hidden;
            white-space: nowrap;
            background: #0b0a1d;
        }
        .event-label {
            color: #756f91;
            margin-right: 8px;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
        }
        .event-pill {
            padding: 6px 9px;
            border: 1px solid #ffffff14;
            border-radius: 4px;
            font-size: 9px;
            display: flex;
            gap: 8px;
            align-items: center;
            animation: pill-in 0.35s ease;
            box-shadow: 0 0 12px rgba(160, 120, 255, 0.12);
        }
        .event-pill b {
            color: #cdb8ff;
            font-size: 8px;
            letter-spacing: 0.08em;
        }
        .event-pill small {
            color: #827c98;
        }
        .event-pill.green b {
            color: #72ddbd;
            text-shadow: 0 0 8px #72ddbd88;
        }
        .event-pill.blue b {
            color: #7ca8ff;
            text-shadow: 0 0 8px #7ca8ff88;
        }
        .event-pill.pink b {
            color: #ff94c3;
            text-shadow: 0 0 8px #ff94c388;
        }
        .event-pill.gold b {
            color: #f5ca7b;
            text-shadow: 0 0 8px #f5ca7b88;
        }
        .event-pill.violet b {
            color: #c09bff;
            text-shadow: 0 0 8px #c09bff88;
        }
        @keyframes pill-in {
            from {
                opacity: 0;
                transform: translateY(6px);
            }
            to {
                opacity: 1;
                transform: none;
            }
        }
    `,
})
export class EventStrip {
    readonly bus = inject(AguiEventBus);
}
