import { randomUUID } from 'node:crypto';
import type { RunAgentInput } from '@ag-ui/core';
import { Client } from '@modelcontextprotocol/sdk/client/index';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { emitA2uiSurface, type AguiEvent } from './a2ui/emit-surface';
import {
    outfitTotal,
    pickSurface,
    resolveOutfitProducts,
    suggestMissingSlot,
} from './a2ui/resolve-surface';
import { getLlmClient, type LlmClient } from './llm/llm-client';
import {
    pickToolForQuery,
    type DemoIntent,
    type ScriptedToolPick,
} from './llm/scripted-picker';
import { aguiToolsToOpenAI, MCP_CHAT_TOOLS, MCP_TOOL_NAMES } from './llm/tool-defs';
import {
    guessSlot,
    parseProducts,
    parseShowcaseState,
    showcaseStateSchema,
    type OutfitItem,
    type Product,
    type ShowcaseState,
} from './shared/product-state';

export type { AguiEvent };

export interface AgentRunOptions {
    input: Partial<RunAgentInput> & {
        messages?: Array<{ id?: string; role: string; content?: unknown }>;
        tools?: Array<{ name: string; description?: string; parameters?: unknown }>;
        context?: Array<{ description: string; value: string }>;
        state?: unknown;
    };
    send: (event: AguiEvent) => void;
    mcpUrl: string;
}

const SYSTEM_PROMPT = `Je bent de stylist van Outfit Lab.
Gebruik MCP-tools om producten op te zoeken. Antwoord kort in het Nederlands.
Frontend tools: set_budget, clear_outfit, pin_to_outfit.
De UI (productgrid, outfit board, vergelijking, budget) bouwt de server zelf via A2UI — jij hoeft geen layout te verzinnen.
Houd rekening met ambient context (outfit, budget, laatste zoekresultaat).`;

interface ExecutedTool {
    name: string;
    args: Record<string, unknown>;
    resultText: string;
    products?: Product[];
}

/**
 * Outfit Lab AG-UI agent.
 * - Met LLM: toolkeuze (MCP + frontend tools), daarna deterministische A2UI builders.
 * - Zonder LLM: scripted intents voor het demo-script.
 */
export async function runProductAgent({ input, send, mcpUrl }: AgentRunOptions): Promise<void> {
    const threadId = input.threadId ?? randomUUID();
    const runId = input.runId ?? randomUUID();

    const lastUser = [...(input.messages ?? [])].reverse().find((m) => m.role === 'user');
    const query = typeof lastUser?.content === 'string' ? lastUser.content : '';

    const prev = parseShowcaseState(input.state);
    let state: ShowcaseState = { ...prev, outfit: [...prev.outfit], products: [...prev.products] };

    send({ type: 'RUN_STARTED', threadId, runId });

    const mcp = new Client({ name: 'agui-agent', version: '1.0.0' });
    try {
        await mcp.connect(new StreamableHTTPClientTransport(new URL(mcpUrl)));

        const pick = pickToolForQuery(query || 'all');
        const llm = getLlmClient();
        const executed = llm
            ? await runWithLlm({ llm, input, query, send, mcp })
            : await runScripted({ pick, send, mcp });

        for (const step of executed) {
            if (step.products) {
                let products = step.products;
                if (pick.maxPrice != null) {
                    products = products.filter((p) => p.price <= pick.maxPrice!);
                }
                const replaceList =
                    step.name === 'search_products' || step.name === 'list_products';
                state = {
                    ...state,
                    products: replaceList ? products : mergeProducts(state.products, products),
                    lastQuery: query,
                    lastToolName: step.name,
                };
            }

            if (step.name === 'set_budget' && typeof step.args['amount'] === 'number') {
                state = { ...state, budget: step.args['amount'], lastToolName: step.name };
            }
            if (step.name === 'clear_outfit') {
                state = { ...state, outfit: [], lastToolName: step.name };
            }
            if (step.name === 'pin_to_outfit' && typeof step.args['productId'] === 'number') {
                const productId = step.args['productId'];
                const slotArg = step.args['slot'];
                const product =
                    state.products.find((p) => p.id === productId) ??
                    step.products?.find((p) => p.id === productId);
                const slot =
                    typeof slotArg === 'string' && ['top', 'bottom', 'shoes', 'acc'].includes(slotArg)
                        ? (slotArg as OutfitItem['slot'])
                        : product
                          ? guessSlot(product)
                          : 'acc';
                state = {
                    ...state,
                    outfit: pinOutfit(state.outfit, productId, slot),
                    lastToolName: step.name,
                };
            }
        }

        const intent = llm ? inferIntentFromQuery(query, pick.intent) : pick.intent;
        let compareLeft: Product | null = null;
        let compareRight: Product | null = null;
        let suggestion: string | undefined;

        if (intent === 'outfit') {
            const pinned =
                state.products.find((p) => p.id === pick.productId) ??
                executed.flatMap((s) => s.products ?? []).find((p) => p.id === pick.productId);
            if (pinned) {
                state = {
                    ...state,
                    products: mergeProducts(state.products, [pinned]),
                    outfit: pinOutfit(state.outfit, pinned.id, guessSlot(pinned)),
                    lastToolName: 'outfit',
                };
            }
            const catalog = resolveOutfitProducts(state);
            suggestion = suggestMissingSlot(state, catalog);
        }

        if (intent === 'compare') {
            const right =
                state.products.find((p) => p.id === pick.productId) ??
                executed.flatMap((s) => s.products ?? []).find((p) => p.id === pick.productId) ??
                null;
            const leftId = state.outfit[0]?.productId;
            const catalog = resolveOutfitProducts(state, right ? [right] : []);
            compareLeft = (leftId != null ? catalog.find((p) => p.id === leftId) : null) ?? catalog[0] ?? null;
            compareRight = right;
            if (right) {
                state = {
                    ...state,
                    products: mergeProducts(state.products, [right]),
                    lastToolName: 'compare',
                };
            }
        }

        if (intent === 'budget') {
            state = { ...state, lastToolName: 'budget' };
        }

        state = showcaseStateSchema.parse(state);
        send({ type: 'STATE_SNAPSHOT', snapshot: state });

        const surface = pickSurface(intent, state, {
            suggestion,
            compareLeft,
            compareRight,
        });
        if (surface) {
            emitA2uiSurface(send, surface.messageId, surface.operations);
        }

        emitText(send, buildReply(intent, query, state));
        send({ type: 'RUN_FINISHED', threadId, runId });
    } catch (err) {
        send({
            type: 'RUN_ERROR',
            message: err instanceof Error ? err.message : String(err),
        });
    } finally {
        await mcp.close().catch(() => {});
    }
}

async function runScripted({
    pick,
    send,
    mcp,
}: {
    pick: ScriptedToolPick;
    send: (e: AguiEvent) => void;
    mcp: Client;
}): Promise<ExecutedTool[]> {
    if (!pick.tool) return [];
    return [await executeMcpTool({ toolName: pick.tool, args: pick.args, send, mcp })];
}

async function runWithLlm({
    llm,
    input,
    query,
    send,
    mcp,
}: {
    llm: LlmClient;
    input: AgentRunOptions['input'];
    query: string;
    send: (e: AguiEvent) => void;
    mcp: Client;
}): Promise<ExecutedTool[]> {
    const { client, model } = llm;
    const tools = [...MCP_CHAT_TOOLS, ...aguiToolsToOpenAI(input.tools)];

    const messages: ChatCompletionMessageParam[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...contextToMessages(input.context),
        { role: 'user', content: query || 'Toon alle producten' },
    ];

    const completion = await client.chat.completions.create({
        model,
        messages,
        tools,
        tool_choice: 'auto',
    });

    const msg = completion.choices[0]?.message;
    const toolCalls = msg?.tool_calls ?? [];
    if (toolCalls.length === 0) {
        const pick = pickToolForQuery(query || 'all');
        return runScripted({ pick, send, mcp });
    }

    const executed: ExecutedTool[] = [];
    for (const call of toolCalls) {
        if (call.type !== 'function') continue;
        const name = call.function.name;
        const args = safeParseArgs(call.function.arguments);

        if (MCP_TOOL_NAMES.has(name)) {
            executed.push(
                await executeMcpTool({ toolName: name, args, send, mcp, toolCallId: call.id })
            );
            continue;
        }

        const toolCallId = call.id ?? randomUUID();
        emitToolCall(send, toolCallId, name, args);
        const resultText = JSON.stringify({ ok: true, ...args });
        send({
            type: 'TOOL_CALL_RESULT',
            messageId: randomUUID(),
            toolCallId,
            content: resultText,
            role: 'tool',
        });
        executed.push({ name, args, resultText });
    }

    return executed;
}

async function executeMcpTool({
    toolName,
    args,
    send,
    mcp,
    toolCallId = randomUUID(),
}: {
    toolName: string;
    args: Record<string, unknown>;
    send: (e: AguiEvent) => void;
    mcp: Client;
    toolCallId?: string;
}): Promise<ExecutedTool> {
    emitToolCall(send, toolCallId, toolName, args);

    const result = await mcp.callTool({ name: toolName, arguments: args });
    const first = result.content as Array<{ type: string; text?: string }> | undefined;
    const text = first?.[0]?.text ?? '[]';

    send({
        type: 'TOOL_CALL_RESULT',
        messageId: randomUUID(),
        toolCallId,
        content: text,
        role: 'tool',
    });

    return {
        name: toolName,
        args,
        resultText: text,
        products: parseProducts(text),
    };
}

function pinOutfit(
    outfit: OutfitItem[],
    productId: number,
    slot: OutfitItem['slot']
): OutfitItem[] {
    const rest = outfit.filter((o) => o.productId !== productId && o.slot !== slot);
    return [...rest, { productId, slot }];
}

function mergeProducts(existing: Product[], next: Product[]): Product[] {
    const byId = new Map(existing.map((p) => [p.id, p]));
    for (const p of next) byId.set(p.id, p);
    return [...byId.values()];
}

function inferIntentFromQuery(query: string, fallback: DemoIntent): DemoIntent {
    return pickToolForQuery(query || 'all').intent || fallback;
}

function emitToolCall(
    send: (e: AguiEvent) => void,
    toolCallId: string,
    toolCallName: string,
    args: Record<string, unknown>
): void {
    send({ type: 'TOOL_CALL_START', toolCallId, toolCallName });
    send({ type: 'TOOL_CALL_ARGS', toolCallId, delta: JSON.stringify(args) });
    send({ type: 'TOOL_CALL_END', toolCallId });
}

function contextToMessages(
    context: Array<{ description: string; value: string }> | undefined
): ChatCompletionMessageParam[] {
    if (!context?.length) return [];
    const body = context.map((c) => `${c.description}: ${c.value}`).join('\n');
    return [{ role: 'system', content: `Ambient context:\n${body}` }];
}

function buildReply(intent: DemoIntent, query: string, state: ShowcaseState): string {
    const catalog = resolveOutfitProducts(state);
    if (intent === 'budget') {
        const total = outfitTotal(state, catalog);
        const remaining = state.budget - total;
        if (state.outfit.length === 0) {
            return 'Je outfit is nog leeg. Pin eerst producten, dan check ik je budget.';
        }
        return remaining >= 0
            ? `Outfit kost €${total.toFixed(2)}. Je zit €${remaining.toFixed(2)} onder je budget van €${state.budget.toFixed(2)}.`
            : `Outfit kost €${total.toFixed(2)}. Dat is €${(-remaining).toFixed(2)} over je budget van €${state.budget.toFixed(2)}.`;
    }
    if (intent === 'outfit') {
        if (state.outfit.length === 0) {
            return 'Ik kon geen product pinnen. Noem een product-id, bv. “bouw outfit met product 2”.';
        }
        const names = state.outfit
            .map((o) => catalog.find((p) => p.id === o.productId)?.name ?? `#${o.productId}`)
            .join(', ');
        return `Outfit bijgewerkt: ${names}.`;
    }
    if (intent === 'compare') {
        return 'Hier is de vergelijking naast je outfit.';
    }
    if (state.products.length === 0) {
        return `Ik heb helaas geen producten gevonden voor "${query}".`;
    }
    return `Ik heb ${state.products.length} product${state.products.length === 1 ? '' : 'en'} gevonden: ${state.products
        .map((p) => `${p.name} (€${p.price.toFixed(2)}${p.inStock ? '' : ', niet op voorraad'})`)
        .join(', ')}.`;
}

function emitText(send: (e: AguiEvent) => void, reply: string): void {
    const messageId = randomUUID();
    send({ type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' });
    send({ type: 'TEXT_MESSAGE_CONTENT', messageId, delta: reply });
    send({ type: 'TEXT_MESSAGE_END', messageId });
}

function safeParseArgs(raw: string | undefined): Record<string, unknown> {
    if (!raw) return {};
    try {
        const parsed = JSON.parse(raw) as unknown;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : {};
    } catch {
        return {};
    }
}
