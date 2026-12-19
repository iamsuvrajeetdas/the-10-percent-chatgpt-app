export interface ToolResult {
  isError?: boolean;
  structuredContent?: Record<string, unknown>;
  content?: Array<{ type: string; text?: string }>;
  _meta?: Record<string, unknown>;
}

interface OpenAiCompatibility {
  toolOutput?: Record<string, unknown>;
  callTool?: (name: string, args: Record<string, unknown>) => Promise<ToolResult>;
  setWidgetState?: (state: Record<string, unknown>) => Promise<void> | void;
  requestDisplayMode?: (options: {
    mode: "inline" | "pip" | "fullscreen";
  }) => Promise<unknown>;
}

declare global {
  interface Window {
    openai?: OpenAiCompatibility;
  }
}

type ToolResultListener = (result: ToolResult) => void;

class AppsBridge {
  private nextId = 0;
  private pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (reason: unknown) => void }
  >();
  private listeners = new Set<ToolResultListener>();
  private initialized: Promise<boolean> | null = null;

  constructor() {
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent) return;
      const message = event.data as {
        jsonrpc?: string;
        id?: number;
        method?: string;
        result?: unknown;
        error?: unknown;
        params?: ToolResult;
      };
      if (!message || message.jsonrpc !== "2.0") return;

      if (typeof message.id === "number") {
        const request = this.pending.get(message.id);
        if (!request) return;
        this.pending.delete(message.id);
        if (message.error) request.reject(message.error);
        else request.resolve(message.result);
        return;
      }

      if (message.method === "ui/notifications/tool-result" && message.params) {
        this.emit(message.params);
      }
    });
  }

  get initialToolOutput(): Record<string, unknown> | null {
    return window.openai?.toolOutput ?? null;
  }

  subscribe(listener: ToolResultListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(result: ToolResult) {
    this.listeners.forEach((listener) => listener(result));
  }

  private notify(method: string, params: Record<string, unknown>) {
    window.parent.postMessage({ jsonrpc: "2.0", method, params }, "*");
  }

  private request(method: string, params: Record<string, unknown>) {
    return new Promise<unknown>((resolve, reject) => {
      const id = ++this.nextId;
      this.pending.set(id, { resolve, reject });
      window.parent.postMessage({ jsonrpc: "2.0", id, method, params }, "*");
      window.setTimeout(() => {
        const request = this.pending.get(id);
        if (!request) return;
        this.pending.delete(id);
        reject(new Error(`Bridge request timed out: ${method}`));
      }, 4_000);
    });
  }

  async initialize(): Promise<boolean> {
    if (this.initialized) return this.initialized;
    this.initialized = (async () => {
      if (window.parent === window) return false;
      try {
        await this.request("ui/initialize", {
          appInfo: { name: "the-10-percent-widget", version: "0.1.0" },
          appCapabilities: {},
          protocolVersion: "2026-01-26",
        });
        this.notify("ui/notifications/initialized", {});
        return true;
      } catch (error) {
        console.warn("MCP Apps bridge initialization failed", error);
        return false;
      }
    })();
    return this.initialized;
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    standalone: () => ToolResult | Promise<ToolResult>,
  ): Promise<ToolResult> {
    const ready = await this.initialize();
    if (ready) {
      const result = (await this.request("tools/call", {
        name,
        arguments: args,
      })) as ToolResult;
      this.emit(result);
      return result;
    }
    if (window.openai?.callTool) {
      const result = await window.openai.callTool(name, args);
      this.emit(result);
      return result;
    }
    const result = await standalone();
    this.emit(result);
    return result;
  }

  persistWidgetState(state: Record<string, unknown>) {
    if (window.openai?.setWidgetState) {
      void window.openai.setWidgetState(state);
    }
  }

  requestFullscreen() {
    if (window.openai?.requestDisplayMode) {
      void window.openai.requestDisplayMode({ mode: "fullscreen" });
    }
  }
}

export const bridge = new AppsBridge();
