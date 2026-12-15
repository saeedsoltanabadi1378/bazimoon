import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
});
globalThis.window = new EventTarget();

test("the second distinct finish unlocks a single offer across visits", async () => {
  const first = await import("../src/lib/installOffer.ts?first");
  first.recordFinish("mafia:1");
  assert.equal(first.claimInstallOffer(), false);
  const next = await import("../src/lib/installOffer.ts?next");
  next.recordFinish("mafia:1");
  assert.equal(next.claimInstallOffer(), false);
  next.recordFinish();
  assert.equal(next.claimInstallOffer(), true);
  assert.equal(next.claimInstallOffer(), false);
  const later = await import("../src/lib/installOffer.ts?later");
  later.recordFinish();
  assert.equal(later.claimInstallOffer(), false);
});

test("Profile sheet leaves the offer available and a result remount counts once", async () => {
  storage.clear();
  const offer = await import("../src/lib/installOffer.ts?profile");
  const route = { name: "game", game: "zip", screen: "result" };
  offer.recordFinish(offer.resultKey(route));
  const sheet = readFileSync(new URL("../src/hub/InstallSheet.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(sheet, /markInstallSeen|claimInstallOffer/);
  offer.recordFinish(offer.resultKey(route));
  assert.equal(offer.claimInstallOffer(), false);
  offer.recordFinish(offer.resultKey({ ...route }));
  assert.equal(offer.claimInstallOffer(), true);
});

test("Chrome keeps its native prompt until tapped and installation dismisses the offer", async () => {
  storage.clear();
  const { currentMode, promptInstall, installGuide } = await import("../src/lib/install.ts");
  assert.equal(installGuide("Android Telegram"), "inApp");
  assert.equal(installGuide("iPhone Instagram"), "inApp");
  let calls = 0;
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: async () => { calls++; },
    userChoice: Promise.resolve({ outcome: "accepted" }),
  });
  window.dispatchEvent(event);
  assert.ok(event.defaultPrevented);
  assert.equal(currentMode(), "prompt");
  assert.equal(calls, 0);
  assert.ok(await promptInstall());
  assert.equal(calls, 1);
  assert.equal(await promptInstall(), false);
  window.dispatchEvent(new Event("appinstalled"));
  assert.equal(currentMode(), "installed");
  const { recordFinish, claimInstallOffer } = await import("../src/lib/installOffer.ts");
  recordFinish();
  recordFinish();
  assert.equal(claimInstallOffer(), false);
});
