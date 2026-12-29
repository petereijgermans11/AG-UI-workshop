export type AguiEventTone = 'green' | 'blue' | 'pink' | 'gold' | 'violet';

export type AguiEventType =
    | 'RUN_STARTED'
    | 'RUN_FINISHED'
    | 'RUN_ERROR'
    | 'STATE_SNAPSHOT'
    | 'STATE_DELTA'
    | 'ACTIVITY_SNAPSHOT'
    | 'TEXT_MESSAGE_START'
    | 'TEXT_MESSAGE_CONTENT'
    | 'TEXT_MESSAGE_END'
    | 'TOOL_CALL_START'
    | 'TOOL_CALL_END'
    | 'RULES'
    | 'LLM';

export interface AguiEvent {
    id: string;
    type: AguiEventType | string;
    detail: string;
    tone: AguiEventTone;
    timestamp: number;
    payload?: Record<string, unknown>;
}
