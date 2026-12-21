# The 10% — ChatGPT App prototype

A privacy-first MCP server and React widget for the narrow V1 loop:

1. Search intentionally for one person.
2. Inspect aggregate trust context.
3. Privately contribute a relationship-backed trust position.
4. Request more context without revealing contributor identity.
5. Care for the Liora paper-flower companion.

This is a working product prototype, not a production trust database. The demo uses synthetic people, an in-memory store, and an explicitly labeled authorized demo member.

## How it works

```mermaid
flowchart LR
  C[ChatGPT] -->|search_private_network| S[MCP server]
  S --> St[(In-memory demo store)]
  C -->|open_the_10_percent| W[React widget]
  W -->|contribute, request context, water flower| S
  S -->|aggregate counts only, no names| W
```

## Architecture decision

Primary archetype: **`interactive-decoupled`**.

The widget stays mounted across repeated interaction. Data tools are separate from the render tool so ChatGPT can search and inspect structured results before deciding to open the UI. Widget actions call mutation tools through the MCP Apps bridge.

The scaffold adapts the official OpenAI React + Node examples and MCP App Basics server pattern from [`openai/openai-apps-sdk-examples`](https://github.com/openai/openai-apps-sdk-examples) at commit `18cc38e78a968712c357bacdc3c79fead5bfc6b4`.

```text
the-10-percent-chatgpt-app/
├── server/src/
│   ├── server.ts        # Streamable HTTP MCP server at /mcp
│   ├── store.ts         # In-memory demo data + deterministic pattern rules
│   ├── store.test.ts    # Search and independence-rule checks
│   └── types.ts         # Shared privacy-safe data contracts
├── web/src/
│   ├── App.tsx          # Search, profile, contribution, flower, account UI
│   ├── bridge.ts        # MCP Apps JSON-RPC bridge with ChatGPT compatibility fallback
│   ├── demo.ts          # Standalone browser fallback
│   └── styles.css       # Attached-reference-inspired visual system
├── dist/widget/         # Generated single-file MCP Apps widget
├── vite.config.ts
└── package.json
```

## Tool plan

| Tool | Job | UI | Impact |
| --- | --- | --- | --- |
| `search_private_network` | Intentional name or exact-handle search, maximum three results | Data only | Read-only, closed-world, idempotent |
| `get_person_context` | Fetch one selected person's aggregate context | Data only | Read-only, closed-world, idempotent |
| `open_the_10_percent` | Render the interactive widget after data selection | Render only | Read-only, closed-world, idempotent |
| `contribute_trust` | Record relationship context and one trust position | Existing widget updates | Mutating, non-destructive, closed-world, retry-safe |
| `request_private_context` | Queue a local demo context request | Existing widget updates | Mutating, non-destructive, closed-world, retry-safe |
| `water_flower` | Update Liora's care state | Existing widget updates | Mutating, non-destructive, closed-world, retry-safe |

The app deliberately does not use standard company-knowledge `search` / `fetch` tools: this is a private operational product with intentional anti-browse semantics, not a connector or deep-research corpus.

## Privacy invariants implemented

- Member-facing results contain aggregate counts and pattern state only.
- No contributor names, member IDs, invitation branches, caution categories, or raw notes are sent to the widget.
- Wildcards and one-character searches return no results.
- Search returns a maximum of three probable matches.
- Person IDs are opaque and non-sequential.
- `WILL_NOT_VOUCH` counts remain server-side; the UI receives only a calm pattern state.
- Trust contribution never collects a written review.
- Mutations require a caller UUID and replay the first receipt safely.
- The deterministic pattern rule requires invitation-branch independence before showing a caution pattern.

## Important security boundary

The current MCP descriptors use `noauth` because this is a local prototype. The UI label `AUTHORIZED_DEMO` is not authentication.

Before real member data exists, production must add:

1. One-time invite approval and role hierarchy in a persistent backend.
2. Passkey/WebAuthn sign-in on a first-party authorization site, without requiring member email or phone.
3. Trusted-browser approval using hashed, revocable `Secure`, `HttpOnly`, `SameSite` cookies.
4. OAuth 2.1 authorization discovery for the remote MCP server, backed by the passkey member session. This lets ChatGPT receive scoped tokens without changing the product's no-email/no-phone identity policy.
5. Server-side authorization on every tool call. The widget is never an authorization boundary.
6. Persistent storage, rate limiting, anti-scraping controls, audit events, CSRF protection, and aggregate-only queries.
7. A stable HTTPS production origin, exact CSP allowlists, monitoring, and incident controls.
8. `openWorldHint: true` for `request_private_context` when it begins sending real notifications.

Do not connect this prototype to real trust data.

## Run locally

Requirements: Node.js 20.19 or newer.

```bash
npm install
npm run check
npm start
```

The MCP endpoint is `http://localhost:8000/mcp`; health is `http://localhost:8000/health`.

For standalone UI iteration:

```bash
npm run dev:web
```

Open `http://localhost:5173`. Standalone mode uses synthetic fallback data but exercises the same interface and state transitions.

## Inspect the MCP server

```bash
npx @modelcontextprotocol/inspector@latest
```

Connect Inspector to `http://localhost:8000/mcp`, list the six tools, call `search_private_network` with `Rahul`, then call `open_the_10_percent` with:

```json
{
  "view": "person",
  "personId": "prs_rahul_7fk2"
}
```

## Connect in ChatGPT Developer Mode

Current official documentation uses **plugin** terminology for the same MCP-backed surface.

1. Build and start the app.
2. Expose port `8000` with a public HTTPS development tunnel, or configure OpenAI Secure MCP Tunnel.
3. In ChatGPT, open **Settings → Security and login** and enable **Developer mode**.
4. Go to **ChatGPT Plugins**, select the plus button, and add the public HTTPS URL including `/mcp`.
5. Review the discovered tool metadata.
6. Start a new conversation and add the connection from the tools menu.
7. After changing tool names, schemas, annotations, auth, or UI resources, restart the server and select **Refresh** on the connection.

Suggested prompts:

- “Open The 10% private network.”
- “Search the private network for Rahul Sharma.”
- “Show me the aggregate context for the matching Rahul.”
- “Open Liora, my paper flower.”

## Validation report

Reached repo-contract validation Level 2 plus standalone browser interaction:

- Vite production build: passed.
- TypeScript strict check: passed.
- Node tests: 2 passed.
- Local health route: passed.
- MCP `initialize`: passed; negotiated protocol `2025-11-25`.
- MCP `tools/list`: passed; six tools and annotations discovered.
- MCP search tool call: passed with aggregate-only result.
- Render tool call: passed.
- UI resource read: passed, `text/html;profile=mcp-app`, single-file bundle.
- Browser flow: search → person → contribution → aggregate update passed.
- Flower flow: water level 62% → 80% passed.
- Browser console: no application errors; only React's development-mode informational message.

Not run: MCP Inspector UI, a real ChatGPT Developer Mode connection, Secure MCP Tunnel, production auth, database persistence, multi-member authorization tests, or public deployment.

## Official OpenAI documentation used

- [Build an MCP server](https://developers.openai.com/plugins/build/mcp-server)
- [Add UI to your MCP server](https://developers.openai.com/plugins/build/chatgpt-ui)
- [Define tools](https://developers.openai.com/plugins/plan/tools)
- [Apps/plugin SDK reference](https://developers.openai.com/plugins/reference)
- [Examples](https://developers.openai.com/apps-sdk/build/examples/)
- [MCP server and UI quickstart](https://developers.openai.com/apps-sdk/quickstart/)
- [Connect and test in ChatGPT](https://developers.openai.com/plugins/deploy/connect-chatgpt)

The code prefers MCP Apps standard fields and methods (`_meta.ui.resourceUri`, `ui/*`, `tools/call`) and includes ChatGPT compatibility aliases only where useful (`openai/outputTemplate`, `openai/widgetAccessible`).
