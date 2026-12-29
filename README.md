# Solaris — AG-UI + A2UI + Three.js

Interactief zonnestelsel voor op het podium: Three.js-universum, glazen A2UI-surface, Web Audio-soundtrack en een zichtbare AG-UI event-strip.

**Stack:** Angular 22 + Three.js + CopilotKit A2UI-catalogus (client) · Express AG-UI agent (server) · Explorer rules offline · Ollama klaar voor Conductor (fase 4).

## Demo-script talk (6 minuten)

Zaalregels: conference-modus aan (**P**), inspector aan (**I**), server draait. Toon nooit alleen de 3D-scène of alleen JSON. Elke zin hoort bij een live actie: intent → event → surface → wereld.

1. “Dit is geen chatvenster. Dit is een agent die een interface én een wereld bestuurt.” → **Begin**
2. `ga naar Saturnus` (of klik) → `RUN_STARTED → STATE_SNAPSHOT → ACTIVITY_SNAPSHOT`, camera vliegt, planet-surface verschijnt
3. Wijs 5 seconden naar A2UI-operaties: “`PlanetCard` met `planetId: saturn`. Geen HTML van het model.” Wijs naar `solaris://catalog`: “alleen deze 6 widgets.”
4. `vergelijk Mars en Jupiter` → surface-diff: compositie wisselt
5. `maak het blauw` → `ColorPalette` komt erbij
6. Mood-knop in het paneel → scène en muziek veranderen: “De surface schrijft terug.” (`STATE_DELTA`, lokaal; de volgende run stuurt de state mee naar de agent)
7. **Server uit** (gesimuleerd) + zelfde prompt → badge `LOCAL`: “AG-UI mag wegvallen; catalogus en state blijven.” Daarna weer **Server aan**
8. `laat een eclips zien` → kort showmoment, terug naar de protocolzin

Conductor is nog een stub: toon de RULES/LLM-split en zeg dat eerlijk.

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
