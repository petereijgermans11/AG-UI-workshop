# Solaris — AG-UI + A2UI + Three.js

Interactief zonnestelsel voor op het podium: Three.js-universum, glazen A2UI-surface, Web Audio-soundtrack en een zichtbare AG-UI event-strip.

**Stack:** Angular 22 + Three.js + CopilotKit A2UI-catalogus (client) · Express AG-UI agent (server) · Explorer rules offline · Ollama klaar voor Conductor (fase 4).

## Demo-script (Explorer)

1. Klik **Start de ervaring** (audio-unlock)
2. Klik **Saturnus** → fly-to + PlanetCard + muziek
3. Prompt: `maak Saturnus dromerig` → mood + grading
4. Prompt: `ga naar Jupiter` → scène + events
5. Toets **P** → conference-modus
6. Prompt of knop: `laat een eclips zien`

## Architectuur

```text
Input (klik / tekst / stem)
  → CopilotKit AgentStore + HttpAgent
  → POST /agui (AG-UI SSE)
  → STATE_SNAPSHOT / ACTIVITY_SNAPSHOT
  → SceneStore + copilot-a2ui-surface + event-strip
  → Three.js / MusicEngine

Fallback: server down → lokale ExplorerResolver
```

Prompts en planeetklikken lopen via CopilotKit (`injectAgentStore('default')`). Explorer blijft de veilige terugval als `/agui` niet bereikbaar is.

## Starten

```bash
# client
cd client && npm start          # http://localhost:4201

# server (optioneel voor Explorer)
cd server && npm run dev        # http://localhost:3001/agui
```

## Shared scene-state

`selectedPlanet` · `compare[]` · `timeScale` · `mood` · `palette` · `music{…}` · `camera` · `mode` · `surfaceComponents`

Catalog-id: `solaris://catalog`

## Modes

| Mode | Gedrag |
|---|---|
| Explorer ⚡ rules | Deterministische NL/EN intents, ~100 ms, offline |
| Conductor 🧠 LLM | Stub in fase 1–3; Ollama/Azure volgt in fase 4 |

## Fasering

1. ~~Fundament~~ — scène, state, event-bus
2. ~~Explorer~~ — resolver, A2UI, muziek
3. ~~Showmoments~~ — strip, eclipse, attract, conference
4. Conductor — `render_solar_a2ui`, validatie, fallback
5. Participatie — audience QR, missies
6. Polish — golden prompts, performance
