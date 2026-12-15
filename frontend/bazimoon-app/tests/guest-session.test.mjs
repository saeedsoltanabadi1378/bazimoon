import assert from "node:assert/strict";
import test from "node:test";
import { BazimoonApiClient } from "../src/api/client.ts";

test("guest failure releases queued requests and a retry sends the new token", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  const api = new BazimoonApiClient("https://example.test");
  api.waitForGuestSession();
  const queued = ["/api/home", "/api/profile"].map(path => api.request("GET", path));
  api.finishGuestSession(false);
  await Promise.all(queued.map(request => assert.rejects(request, { status: 0 })));
  api.waitForGuestSession();
  const retry = api.request("GET", "/api/home");
  assert.equal(fetch.mock.callCount(), 0);
  api.useSession({ accessToken: "new-token" });
  await retry;
  assert.equal(fetch.mock.calls[0].arguments[1].headers.Authorization, "Bearer new-token");
});
