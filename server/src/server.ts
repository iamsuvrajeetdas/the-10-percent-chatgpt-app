import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  contributeTrust,
  getPerson,
  getWidgetPayload,
  requestContext,
  searchPeople,
  waterFlower,
} from "./store.js";
import {
  relationshipDurations,
  relationshipTypes,
  trustPositions,
} from "./types.js";

const SERVER_VERSION = "0.1.0";
const WIDGET_URI = "ui://the-10-percent/private-network-v1.html";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..", "..");
const widgetPath = path.join(rootDir, "dist", "widget", "index.html");

function readWidgetHtml(): string {
  if (!fs.existsSync(widgetPath)) {
    throw new Error(
      `Widget bundle not found at ${widgetPath}. Run \"npm run build\" first.`,
    );
  }
  return fs.readFileSync(widgetPath, "utf8");
}

function noAuthMeta() {
  return {
    securitySchemes: [{ type: "noauth" as const }],
  };
}

function createServer(): McpServer {
  const server = new McpServer(
    {
      name: "the-10-percent-private-network",
      version: SERVER_VERSION,
    },
    {
      instructions:
        "This is a privacy-first prototype. Never infer or reveal contributor identities. Use search_private_network before get_person_context, and use open_the_10_percent only when the user would benefit from the interactive private-network UI.",
    },
  );

  registerAppTool(
    server,
    "search_private_network",
    {
      title: "Search the private network",
      description:
        "Use this when an authorized member wants to intentionally look for one specific person by name or exact social handle. It returns at most three privacy-safe aggregate matches and never supports browsing or wildcard search.",
      inputSchema: {
        query: z
          .string()
          .trim()
          .min(2)
          .max(80)
          .describe("A specific full or partial name, or an exact @handle."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { visibility: ["model", "app"] },
        "openai/toolInvocation/invoking": "Searching privately…",
        "openai/toolInvocation/invoked": "Private search complete",
      },
    },
    async ({ query }) => {
      const results = searchPeople(query);
      return {
        structuredContent: {
          query,
          resultCount: results.length,
          results,
        },
        content: [
          {
            type: "text" as const,
            text:
              results.length === 0
                ? "No close match was found. The private network does not support broad browsing."
                : `Found ${results.length} close aggregate match${results.length === 1 ? "" : "es"}. No contributor identities are included.`,
          },
        ],
      };
    },
  );

  registerAppTool(
    server,
    "get_person_context",
    {
      title: "Get aggregate person context",
      description:
        "Use this after a private-network search when the user has selected one opaque person ID and wants aggregated trust context. It never returns contributor identities, contributor IDs, invitation lineage, raw caution categories, or notes.",
      inputSchema: {
        personId: z.string().min(8).max(80),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { visibility: ["model", "app"] },
        "openai/toolInvocation/invoking": "Loading private context…",
        "openai/toolInvocation/invoked": "Context ready",
      },
    },
    async ({ personId }) => {
      const person = getPerson(personId);
      if (!person) {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "That person was not found." }],
        };
      }
      return {
        structuredContent: { person },
        content: [
          {
            type: "text" as const,
            text: `Loaded aggregate network context for ${person.fullName}. The result contains counts and a pattern state only.`,
          },
        ],
      };
    },
  );

  registerAppTool(
    server,
    "open_the_10_percent",
    {
      title: "Open The 10%",
      description:
        "Use this when the user wants the interactive The 10% private-network interface. For a person view, call search_private_network and get_person_context first, then pass the selected opaque person ID.",
      inputSchema: {
        view: z
          .enum(["home", "person", "contribute", "flower"])
          .default("home"),
        personId: z.string().min(8).max(80).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { resourceUri: WIDGET_URI, visibility: ["model", "app"] },
        "openai/outputTemplate": WIDGET_URI,
        "openai/widgetAccessible": true,
        "openai/toolInvocation/invoking": "Opening the private network…",
        "openai/toolInvocation/invoked": "Private network ready",
      },
    },
    async ({ view, personId }) => {
      const payload = getWidgetPayload(view, personId);
      return {
        structuredContent: payload as unknown as Record<string, unknown>,
        content: [
          {
            type: "text" as const,
            text:
              "The private network interface is open. It is a local prototype with aggregate demo data and does not represent production authentication.",
          },
        ],
        _meta: {
          demoMode: true,
          authBoundary:
            "Production must authorize every tool server-side after invite approval, passkey sign-in, and trusted-browser checks.",
        },
      };
    },
  );

  registerAppTool(
    server,
    "contribute_trust",
    {
      title: "Contribute a trust position",
      description:
        "Use this only after the member confirms she personally knows the selected person and supplies relationship context. This prototype updates in-memory aggregate demo state; it does not publish written reviews or contributor identity.",
      inputSchema: {
        personId: z.string().min(8).max(80),
        relationshipType: z.enum(relationshipTypes),
        duration: z.enum(relationshipDurations),
        position: z.enum(trustPositions),
        mutationId: z.uuid().describe("Caller-generated UUID used for retry safety."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { visibility: ["model", "app"] },
        "openai/toolInvocation/invoking": "Saving your private position…",
        "openai/toolInvocation/invoked": "Private position saved",
      },
    },
    async (input) => {
      try {
        const result = contributeTrust(input);
        return {
          structuredContent: result,
          content: [
            {
              type: "text" as const,
              text: result.replayed
                ? "The existing contribution receipt was returned safely."
                : "Your private trust position was recorded in the demo. Other members would see aggregate context only.",
            },
          ],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "That person was not found." }],
        };
      }
    },
  );

  registerAppTool(
    server,
    "request_private_context",
    {
      title: "Request more context",
      description:
        "Use this when an authorized member asks to request more context about a selected person. In this prototype it queues a local demo request only; production must notify eligible contributors anonymously and require mutual consent before any identity reveal.",
      inputSchema: {
        personId: z.string().min(8).max(80),
        mutationId: z.uuid().describe("Caller-generated UUID used for retry safety."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { visibility: ["model", "app"] },
        "openai/toolInvocation/invoking": "Requesting context…",
        "openai/toolInvocation/invoked": "Context request queued",
      },
    },
    async (input) => {
      try {
        const result = requestContext(input);
        return {
          structuredContent: result,
          content: [
            {
              type: "text" as const,
              text: result.replayed
                ? "The existing context-request receipt was returned."
                : "A private demo context request was queued.",
            },
          ],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "That person was not found." }],
        };
      }
    },
  );

  registerAppTool(
    server,
    "water_flower",
    {
      title: "Water the paper flower",
      description:
        "Use this when the member wants to care for her private paper-flower companion. It updates retry-safe demo companion state and does not affect trust intelligence.",
      inputSchema: {
        mutationId: z.uuid().describe("Caller-generated UUID used for retry safety."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ...noAuthMeta(),
        ui: { visibility: ["model", "app"] },
        "openai/toolInvocation/invoking": "Watering Liora…",
        "openai/toolInvocation/invoked": "Liora is refreshed",
      },
    },
    async ({ mutationId }) => {
      const result = waterFlower(mutationId);
      return {
        structuredContent: result,
        content: [
          {
            type: "text" as const,
            text: result.replayed
              ? "The existing flower-care receipt was returned."
              : "Liora has been watered.",
          },
        ],
      };
    },
  );

  registerAppResource(
    server,
    "The 10% private network widget",
    WIDGET_URI,
    {
      mimeType: RESOURCE_MIME_TYPE,
      description:
        "Interactive privacy-first search, person context, trust contribution, and paper-flower companion UI.",
    },
    async () => {
      const appOrigin = process.env.APP_ORIGIN?.replace(/\/+$/, "");
      return {
        contents: [
          {
            uri: WIDGET_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: readWidgetHtml(),
            _meta: {
              ui: {
                prefersBorder: false,
                csp: {
                  connectDomains: [],
                  resourceDomains: [],
                },
                ...(appOrigin ? { domain: appOrigin } : {}),
              },
              "openai/widgetDescription":
                "A private, members-only interface for intentional person search, aggregate trust context, private contribution, and the Liora paper-flower companion. The prototype never displays contributor identities.",
              "openai/widgetPrefersBorder": false,
            },
          },
        ],
      };
    },
  );

  return server;
}

const port = Number.parseInt(process.env.PORT ?? "8000", 10);
const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin: process.env.NODE_ENV === "production" ? false : true,
  }),
);
app.use(express.json({ limit: "256kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "the-10-percent", version: SERVER_VERSION });
});

app.all("/mcp", async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.listen(port, () => {
  console.log(`The 10% MCP server listening on http://localhost:${port}/mcp`);
});
