import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { EventEncoder } from '@ag-ui/encoder';
import { getLlmClient } from './llm/llm-client';
import { runSolarisAgent, type AguiEvent } from './agent';

const here = fileURLToPath(new URL('.', import.meta.url));
const serverRoot = resolve(here, '..');
const repoRoot = resolve(serverRoot, '..');
loadEnv({ path: resolve(repoRoot, '.env') });
loadEnv({ path: resolve(serverRoot, '.env') });

const PORT = Number(process.env.PORT ?? 3001);

const app = express();

app.use(
    cors({
        origin: '*',
        allowedHeaders: ['Content-Type', 'Accept'],
    })
);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
    res.json({ ok: true, app: 'solaris' });
});

/**
 * AG-UI endpoint: POST een RunAgentInput, ontvang een SSE stream van AG-UI events.
 * Explorer mode is volledig deterministisch; Conductor/LLM volgt in fase 4.
 */
app.post('/agui', async (req: Request, res: Response) => {
    const encoder = new EventEncoder({ accept: 'text/event-stream' });

    res.writeHead(200, {
        'Content-Type': encoder.getContentType(),
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
    });

    const send = (event: AguiEvent) => {
        res.write(encoder.encodeSSE(event as Parameters<EventEncoder['encodeSSE']>[0]));
    };

    try {
        await runSolarisAgent({ input: req.body, send });
    } catch (err) {
        send({ type: 'RUN_ERROR', message: String(err) });
    } finally {
        res.end();
    }
});

app.use((_req, res) => {
    res.status(404).send('Not found');
});

app.use((err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
    console.error(err);
    if (!res.headersSent) res.status(500).send('Internal error');
});

app.listen(PORT, () => {
    console.log(`Solaris server op http://localhost:${PORT}`);
    console.log(`  AG-UI:  http://localhost:${PORT}/agui (SSE)`);
    const llm = getLlmClient();
    console.log(
        llm
            ? `  LLM:    ${llm.label} (Conductor stub — Explorer rules actief)`
            : '  LLM:    not configured — Explorer rules only'
    );
});
