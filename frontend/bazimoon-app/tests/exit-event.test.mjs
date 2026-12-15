import assert from "node:assert/strict";
import test from "node:test";
import { BazimoonApiClient } from "../src/api/client.ts";

test("screen exits use authenticated keepalive without changing normal events", (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  const api = new BazimoonApiClient("https://example.test");
  api.setToken("test-token");
  api.trackEvent("screen_viewed", "navigation", { screen: "home" });
  api.trackEvent("screen_left", "navigation", { screen: "home", timeOnScreenMs: 1234 });

  const [view, exit] = fetch.mock.calls;
  assert.equal(view.arguments[1].keepalive, false);
  const [url, request] = exit.arguments;
  assert.equal(url, "https://example.test/api/events");
  assert.equal(request.keepalive, true);
  assert.equal(request.headers.Authorization, "Bearer test-token");
  assert.equal(JSON.parse(request.body).name, "screen_left");
  assert.ok(Buffer.byteLength(request.body) < 65536);
});
