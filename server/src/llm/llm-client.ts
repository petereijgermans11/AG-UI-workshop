import OpenAI, { AzureOpenAI } from 'openai';
import { getAzureOpenAIConfig, hasAzureOpenAI } from '../azure-config';

export interface LlmClient {
    client: OpenAI;
    model: string;
    label: string;
    /** Extra systeemprompt-suffix, bv. `/no_think` om Qwen3-thinking uit te zetten. */
    promptSuffix: string;
}

function createOllamaFetch(): typeof fetch {
    return async (input, init) => {
        if (!init?.body || typeof init.body !== 'string') {
            return fetch(input, init);
        }

        let body: Record<string, unknown>;
        try {
            body = JSON.parse(init.body) as Record<string, unknown>;
        } catch {
            return fetch(input, init);
        }

        if (process.env.OLLAMA_THINK !== 'true') {
            body.think = false;
        }

        const reasoningEffort = process.env.OLLAMA_REASONING_EFFORT?.trim();
        if (reasoningEffort) {
            body.reasoning_effort = reasoningEffort;
        }

        return fetch(input, {
            ...init,
            body: JSON.stringify(body),
        });
    };
}

/**
 * Kiest de LLM-provider.
 * - LLM_PROVIDER=ollama: lokale Ollama via de OpenAI-compatibele /v1 API.
 * - Anders: Azure OpenAI als die geconfigureerd is.
 * - Geen van beide: null (scripted fallback).
 */
export function getLlmClient(): LlmClient | null {
    const provider = process.env.LLM_PROVIDER?.trim().toLowerCase();

    if (provider === 'ollama') {
        const model = process.env.OLLAMA_MODEL?.trim();
        if (!model) {
            throw new Error('OLLAMA_MODEL is required when LLM_PROVIDER=ollama');
        }
        return {
            client: new OpenAI({
                baseURL: process.env.OLLAMA_BASE_URL?.trim() || 'http://localhost:11434/v1',
                apiKey: 'ollama', // verplicht veld in de SDK; Ollama negeert het
                fetch: createOllamaFetch(),
            }),
            model,
            label: `Ollama (${model})`,
            promptSuffix: process.env.OLLAMA_THINK === 'true' ? '' : '\n/no_think',
        };
    }

    if (provider !== 'none' && hasAzureOpenAI()) {
        const config = getAzureOpenAIConfig();
        return {
            client: new AzureOpenAI({
                endpoint: config.endpoint,
                apiKey: config.apiKey,
                apiVersion: config.apiVersion,
                deployment: config.model,
            }),
            model: config.model,
            label: `Azure OpenAI (${config.model})`,
            promptSuffix: '',
        };
    }

    return null;
}
