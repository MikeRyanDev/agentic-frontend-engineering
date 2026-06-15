import { expect, test } from "vitest";

import { buildRealtimeUrl, parseRealtimeMessage } from "./realtime";

test("buildRealtimeUrl converts same-origin HTTP locations to websocket URLs", () => {
  const url = buildRealtimeUrl("/lists/events", {
    protocol: "http:",
    host: "127.0.0.1:5173"
  });

  expect(url).toBe("ws://127.0.0.1:5173/lists/events");
});

test("buildRealtimeUrl preserves secure websocket protocol for HTTPS locations", () => {
  const url = buildRealtimeUrl("lists/list-1/events", {
    protocol: "https:",
    host: "app.example.test"
  });

  expect(url).toBe("wss://app.example.test/lists/list-1/events");
});

test("parseRealtimeMessage accepts known snapshot messages", () => {
  const result = parseRealtimeMessage(
    JSON.stringify({
      type: "todo-lists.snapshot",
      lists: []
    })
  );

  expect(result).toEqual({
    message: {
      type: "todo-lists.snapshot",
      lists: []
    },
    ok: true
  });
});

test("parseRealtimeMessage rejects malformed realtime payloads", () => {
  const result = parseRealtimeMessage(JSON.stringify({ type: "unknown.event" }));

  expect(result).toEqual({
    error: "Unsupported realtime message type.",
    ok: false
  });
});
