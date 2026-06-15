import react from "@vitejs/plugin-react";
import type { IncomingMessage } from "node:http";
import { defineConfig } from "vite";

/** Lets browser navigations hit the SPA while API and websocket requests continue to proxy. */
function bypassListHtmlNavigation(request: IncomingMessage): string | undefined {
  if (request.method === "GET" && request.headers.accept?.includes("text/html")) {
    return "/index.html";
  }

  return undefined;
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/auth": {
        target: "http://127.0.0.1:3000"
      },
      "/health": {
        target: "http://127.0.0.1:3000"
      },
      "/lists": {
        bypass: bypassListHtmlNavigation,
        target: "http://127.0.0.1:3000",
        ws: true
      }
    }
  }
});
