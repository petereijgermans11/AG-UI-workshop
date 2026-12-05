import OpenAI, { AzureOpenAI } from 'openai';
import { getAzureOpenAIConfig, hasAzureOpenAI } from '../azure-config';

export interface LlmClient {
    client: OpenAI;
    model: string;
    label: string;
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
            }),
            model,
            label: `Ollama (${model})`,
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
        };
    }

    return null;
}
