import type { GameKey } from "../app/router";

/** Public address of the app; defaults to wherever it is running. */
function appBase() {
  return (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, "");
}

function sharedPath(path: string, source: "player_share" | "invite", campaign: string) {
  const tags = new URLSearchParams({ utm_source: source, utm_medium: "share", utm_campaign: campaign });
  return `${appBase()}${path}?${tags}`;
}

export function shareGameLink(game: GameKey | "mafia" | "couple") {
  return sharedPath(`/play/${game}`, "player_share", game);
}

const invites = [
  ["t_", "t", "mafia"], ["couple_", "couple", "couple"], ["ef_", "ef", "esmfamil"],
  ["sh_", "sh", "shelem"], ["f_", "f", "friend"], ["c_", "c", "clan"],
] as const;

export function appLink(start?: string) {
  if (!start) return sharedPath("/", "invite", "friend");
  for (const [prefix, path, campaign] of invites) {
    if (start.startsWith(prefix)) {
      return sharedPath(`/${path}/${encodeURIComponent(start.slice(prefix.length))}`, "invite", campaign);
    }
  }
  if (start === "couple") return shareGameLink("couple");
  return `${appBase()}/g/${encodeURIComponent(start)}`;
}

export type DeepLink =
  | { kind: "table"; code: string }
  | { kind: "game"; gameId: string }
  | { kind: "coupleInvite"; token: string }
  | { kind: "couple" }
  | { kind: "esmfamil"; code: string }
  | { kind: "shelem"; code: string }
  | { kind: "friend"; code: string }
  | { kind: "friends" }
  | { kind: "clanInvite"; code: string }
  | { kind: "clan" }
  | { kind: "play"; game: string };

/** Reads the deep link the app was opened with from its path. */
export function readDeepLink(pathname = window.location.pathname): DeepLink | null {
  const [first, second] = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (first === "t" && second) return { kind: "table", code: second };
  if (first === "g" && second) return { kind: "game", gameId: second };
  if (first === "couple") return second ? { kind: "coupleInvite", token: second } : { kind: "couple" };
  if (first === "ef" && second) return { kind: "esmfamil", code: second };
  if (first === "sh" && second) return { kind: "shelem", code: second };
  if (first === "f" && second) return { kind: "friend", code: second };
  // Friend notifications open /friends.
  if (first === "friends") return { kind: "friends" };
  if (first === "c" && second) return { kind: "clanInvite", code: second };
  // Clan notifications open /clan.
  if (first === "clan") return { kind: "clan" };
  // Play buttons on the search pages (/en/<game>/, /fa/<game>/) open /play/<game>.
  if (first === "play" && second) return { kind: "play", game: second };
  return null;
}
