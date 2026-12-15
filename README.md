# Outfit Lab — AG-UI + A2UI showcase

Chat-stylist voor merch: zoek producten, bouw een outfit, vergelijk items en check je budget. De assistent gebruikt MCP-tools voor data; **A2UI** tekent de UI in de chat; **AG-UI** deelt state met het lab-desk paneel.

**Stack:** Angular 22 + CopilotKit (client) · Express AG-UI agent + MCP (server) · Postgres/Prisma · optioneel Azure OpenAI / Ollama.

## Demo-script

1. `toon warme hoodies onder 60` → A2UI **ProductGrid**
2. `bouw outfit met product 2` → A2UI **OutfitBoard** (+ schoenen-tip)
3. `vergelijk met product 4` → A2UI **CompareTable**
4. `check of ik binnen budget blijf` → A2UI **BudgetCard**

Werkt zonder LLM (`LLM_PROVIDER=none`): scripted intents + deterministische A2UI builders.

## Hoe het werkt

```mermaid
sequenceDiagram
    actor U as Gebruiker
    participant C as Client
    participant S as Server (/agui)
    participant M as MCP (/mcp)

    U->>C: demo-prompt
    C->>S: POST /agui (bericht + state)
    S->>M: search/get product
    M-->>S: producten
    S-->>C: STATE_SNAPSHOT (products, outfit, budget)
    S-->>C: ACTIVITY_SNAPSHOT (a2ui-surface)
    S-->>C: TEXT_MESSAGE_*
    C->>U: catalog UI in chat + lab desk
```

A2UI surfaces komen als:

```ts
{
  type: 'ACTIVITY_SNAPSHOT',
  messageId: 'a2ui-surface-grid', // stabiel per surface-soort
  activityType: 'a2ui-surface',
  replace: true,
  content: { a2ui_operations: [/* createSurface, updateComponents, updateDataModel */] }
}
```

Catalog-id (client = server): `outfit-lab://catalog`.

## Shared state

`products` · `outfit[]` (`productId`, `slot`) · `budget` · `lastQuery` · `lastToolName`

Client: `ShowcaseStore` (Zod + `localStorage`). Server: dezelfde shape in `server/src/shared/product-state.ts`.

## Client

| Onderdeel | Rol |
|---|---|
| `provideCopilotKit({ selfManagedAgents, a2ui })` | `HttpAgent` → `/agui` + Outfit Lab catalog |
| `<copilot-chat>` | Chat; A2UI surfaces renderen hier |
| Lab desk (`app.html`) | Duurzame outfit/budget/zoeklijst uit state |
| Frontend tools | `set_budget`, `clear_outfit`, `pin_to_outfit` |

## Server

| Onderdeel | Rol |
|---|---|
| `POST /agui` | SSE AG-UI events |
| `agent.ts` | Tools → state → A2UI builder → tekst |
| `a2ui/*.ts` | Deterministische surfaces |
| `mcp-tools/` | `list_products`, `search_products`, `get_product` |

Met LLM kiest het model tools; A2UI JSON komt **niet** van het model, maar van dezelfde builders.

## Starten

```bash
cp .env.example .env
docker compose up -d --build
```

- App: http://localhost:4201
- Health: http://localhost:3001/health

**Lokaal:** `docker compose up -d postgres elasticsearch`, zet `DATABASE_URL`, daarna in `server/`: `npm run db:migrate && npm run db:seed && npm run dev`, in `client/`: `npm start`.

## Aandachtspunten

- Client-URL vast op `http://localhost:3001/agui`; CORS open; geen auth.
- A2UI activities zijn niet duurzaam over refresh — state wel; surfaces opnieuw via chat.
- Secrets in `.env` (gitignore); commit alleen `.env.example`.
