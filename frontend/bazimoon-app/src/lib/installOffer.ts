import type { Route } from "../app/router";
import { readLocal, writeLocal } from "./storage.ts";

const OFFER_KEY = "bazimoon-install-offer";
type OfferState = { first: string | null } | "due" | "shown";
let state = readLocal<OfferState | null>(OFFER_KEY, null);

const resultIds = new WeakMap<Route, string>();

// Daily recaps can be reopened across visits. Other results retain their route on back navigation.
export function resultKey(route: Route) {
  if (route.name === "game" && route.params?.mode === "daily" && route.params.number != null) {
    return [route.game, route.params.letters, route.params.number].join(":");
  }
  let id = resultIds.get(route);
  if (!id) {
    id = crypto.randomUUID?.() ?? [Date.now(), Math.random()].join(":");
    resultIds.set(route, id);
  }
  return id;
}

function remember(next: OfferState) {
  state = next;
  writeLocal(OFFER_KEY, next);
}

/** Remember only the first game until another finishes. Ignore a repeated ID when viewing a recap. */
export function recordFinish(id?: string) {
  if (state === "shown" || state === "due") return;
  if (!state) remember({ first: id ?? null });
  else if (!id || state.first !== id) remember("due");
}

/** Claim only when the sheet will actually appear, so a quick exit can defer the offer. */
export function claimInstallOffer() {
  if (state !== "due" || readLocal<OfferState | null>(OFFER_KEY, null) === "shown") return false;
  markInstallSeen();
  return true;
}

export function markInstallSeen() {
  remember("shown");
}
