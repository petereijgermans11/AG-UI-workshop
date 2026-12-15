import type { A2uiOperation } from './catalog-id';

export type AguiEvent = { type: string } & Record<string, unknown>;

export function emitA2uiSurface(
    send: (event: AguiEvent) => void,
    messageId: string,
    operations: A2uiOperation[]
): void {
    send({
        type: 'ACTIVITY_SNAPSHOT',
        messageId,
        activityType: 'a2ui-surface',
        replace: true,
        content: {
            a2ui_operations: operations,
        },
    });
}
