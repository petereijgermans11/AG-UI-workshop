import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AguiEventBus } from '../../../core/agui/event-bus';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneActions } from '../../../core/scene/scene-actions';
import { SceneStore } from '../../../core/scene/scene-store';
import { compactJson } from './compact-json';

const DATA_EVENTS = ['STATE_SNAPSHOT', 'STATE_DELTA', 'ACTIVITY_SNAPSHOT', 'TOOL_CALL_START', 'RUN_ERROR'];

@Component({
    selector: 'app-protocol-inspector',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './protocol-inspector.html',
    styleUrl: './protocol-inspector.scss',
})
export class ProtocolInspector {
    readonly agent = inject(SolarisAgent);
    readonly store = inject(SceneStore);
    readonly actions = inject(SceneActions);
    private readonly bus = inject(AguiEventBus);

    /** Event pinned in the strip, else the latest one carrying data. */
    readonly event = computed(() => {
        const history = this.bus.history();
        return (
            history.find((e) => e.id === this.bus.selectedId()) ??
            history.find((e) => e.payload && !('conference' in e.payload) && DATA_EVENTS.includes(e.type)) ??
            history[0] ??
            null
        );
    });

    readonly trail = computed(() => {
        const since = this.agent.intent()?.since;
        if (since === undefined) return [];
        const types = this.bus
            .history()
            .filter((e) => e.timestamp >= since)
            .map((e) => e.type)
            .reverse();
        return [...new Set(types)].filter((type) => !type.startsWith('TEXT_'));
    });

    readonly diff = computed(() => {
        const diff = this.agent.surfaceDiff();
        if (!diff) return null;
        return {
            ...diff,
            changed: diff.before.join() !== diff.after.join(),
            added: diff.after.filter((w) => !diff.before.includes(w)),
        };
    });

    readonly eventJson = computed(() => compactJson(this.event()?.payload ?? { detail: this.event()?.detail }));
    readonly operationsJson = computed(() => compactJson(this.agent.operations()));
}
