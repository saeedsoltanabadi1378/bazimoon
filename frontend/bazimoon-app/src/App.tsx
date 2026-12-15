import { lazy, Suspense, useEffect, useMemo } from "react";
import { LanguageProvider, useLanguage } from "./i18n/LanguageContext";
import { SessionProvider, useSession } from "./app/session";
import { getFirstTouchAttribution } from "./lib/attribution";
import { NavigationProvider, useNavigation, type GameKey, type Route } from "./app/router";
import { LoadingScreen, StateScreen } from "./app/StateScreen";
import { HomeScreen } from "./hub/HomeScreen";
import { HubDataProvider } from "./hub/HubData";
import { initAppShell } from "./lib/platform";
import { readDeepLink } from "./lib/links";
import { GoogleButton } from "./ui/GoogleButton";
import { UpdatePrompt } from "./app/UpdatePrompt";
import { GoogleResultSheet } from "./hub/SaveProgress";
import { InviteBanner } from "./hub/InviteBanner";
import { NameGateProvider } from "./app/NameGate";

// Screens past Home load on demand so the first paint only needs the hub.
const MafiaRoute = lazy(() => import("./mafia/MafiaRoute").then((m) => ({ default: m.MafiaRoute })));
const MafiaTablesScreen = lazy(() => import("./hub/MafiaTablesScreen").then((m) => ({ default: m.MafiaTablesScreen })));
const CreateTableScreen = lazy(() => import("./hub/CreateTableScreen").then((m) => ({ default: m.CreateTableScreen })));
const SoloScreen = lazy(() => import("./hub/SoloScreen").then((m) => ({ default: m.SoloScreen })));
const LeagueScreen = lazy(() => import("./hub/LeagueScreen").then((m) => ({ default: m.LeagueScreen })));
const ProfileScreen = lazy(() => import("./hub/ProfileScreen").then((m) => ({ default: m.ProfileScreen })));
const MafiaStatsScreen = lazy(() => import("./hub/MafiaStatsScreen").then((m) => ({ default: m.MafiaStatsScreen })));
const RecapScreen = lazy(() => import("./mafia/RecapScreen").then((m) => ({ default: m.RecapScreen })));
const GameRoute = lazy(() => import("./games/GameRoute").then((m) => ({ default: m.GameRoute })));
const FriendsScreen = lazy(() => import("./hub/FriendsScreen").then((m) => ({ default: m.FriendsScreen })));
const FriendLinkScreen = lazy(() => import("./hub/FriendsScreen").then((m) => ({ default: m.FriendLinkScreen })));
const ClanScreen = lazy(() => import("./clans/ClanScreen").then((m) => ({ default: m.ClanScreen })));
const ClanLinkScreen = lazy(() => import("./clans/ClanLinkScreen").then((m) => ({ default: m.ClanLinkScreen })));
const ClanFormScreen = lazy(() => import("./clans/ClanFormScreen").then((m) => ({ default: m.ClanFormScreen })));
const ClanEventScreen = lazy(() => import("./clans/ClanEventScreen").then((m) => ({ default: m.ClanEventScreen })));
const CoupleRoute = lazy(() => import("./couple/CoupleRoute").then((m) => ({ default: m.CoupleRoute })));

const gameKeys: GameKey[] = ["zip", "queens", "merge", "mines", "memory", "word", "ladder", "stack", "blocks", "bricks", "sudoku", "snake", "dooz", "spy", "esmfamil", "shelem"];
const isGameKey = (key: string): key is GameKey => (gameKeys as string[]).includes(key);

/** Where the app opens: an invite or game link (/t/CODE, /g/ID, /couple/TOKEN, /ef/CODE, /f/CODE, /friends, /c/CODE, /clan, /play/GAME), or home. */
function initialRoutes(): Route[] {
  const link = readDeepLink();
  // The link has been read; keep the address bar on the app root so reloads open Home.
  if (link) {
    getFirstTouchAttribution();
    window.history.replaceState(null, "", "/");
  }
  switch (link?.kind) {
    case "game":
      return [{ name: "home" }, { name: "mafia", gameId: link.gameId }];
    case "table":
      return [{ name: "home" }, { name: "mafia", code: link.code }];
    case "coupleInvite":
      return [{ name: "home" }, { name: "couple", screen: "invite", token: link.token }];
    case "couple":
      return [{ name: "home" }, { name: "couple", screen: "home" }];
    case "esmfamil":
      return [{ name: "home" }, { name: "game", game: "esmfamil", screen: "lobby", params: { code: `EF-${link.code}` } }];
    case "shelem":
      return [{ name: "home" }, { name: "game", game: "shelem", screen: "lobby", params: { code: `SH-${link.code}` } }];
    case "friend":
      return [{ name: "home" }, { name: "friendLink", code: link.code }];
    case "friends":
      return [{ name: "home" }, { name: "friends" }];
    case "clanInvite":
      return [{ name: "home" }, { name: "clanLink", code: link.code }];
    case "clan":
      return [{ name: "home" }, { name: "clan" }];
    case "play":
      if (link.game === "mafia") return [{ name: "home" }, { name: "mafia" }];
      if (link.game === "couple") return [{ name: "home" }, { name: "couple", screen: "home" }];
      if (isGameKey(link.game)) return [{ name: "home" }, { name: "game", game: link.game, screen: "intro" }];
      break;
  }
  return [{ name: "home" }];
}

function CurrentScreen() {
  const { route, transition } = useNavigation();
  const session = useSession();
  const { t } = useLanguage();
  // Keep the requested route on the stack while the guest signs in or retries.
  if (route.name !== "home" && session.status !== "ready") {
    if (session.status === "offline" || session.status === "error") {
      return <StateScreen state={session.status} primaryLabel={t("tryAgain")} onPrimary={session.retry} />;
    }
    return <LoadingScreen />;
  }
  let screen;
  switch (route.name) {
    case "home":
      screen = <HomeScreen />;
      break;
    case "solo":
      screen = <SoloScreen />;
      break;
    case "league":
      screen = <LeagueScreen />;
      break;
    case "profile":
      screen = <ProfileScreen />;
      break;
    case "mafia":
      screen = route.gameId ? <MafiaRoute gameId={route.gameId} /> : <MafiaTablesScreen code={route.code} />;
      break;
    case "createTable":
      screen = <CreateTableScreen />;
      break;
    case "mafiaStats":
      screen = <MafiaStatsScreen />;
      break;
    case "friends":
      screen = <FriendsScreen />;
      break;
    case "friendLink":
      screen = <FriendLinkScreen code={route.code} />;
      break;
    case "clan":
      screen = <ClanScreen />;
      break;
    case "clanLink":
      screen = <ClanLinkScreen code={route.code} />;
      break;
    case "clanForm":
      screen = <ClanFormScreen clanId={route.clanId} />;
      break;
    case "clanEvent":
      screen = <ClanEventScreen clanId={route.clanId} />;
      break;
    case "recap":
      screen = <RecapScreen gameId={route.gameId} />;
      break;
    case "game":
      screen = <GameRoute route={route} />;
      break;
    case "couple":
      screen = <CoupleRoute route={route} />;
      break;
  }
  return <div key={JSON.stringify(route)} className="route-stage" data-transition={transition}>{screen}</div>;
}

function SessionGate() {
  const session = useSession();
  const { t } = useLanguage();
  const routes = useMemo(initialRoutes, []);

  switch (session.status) {
    case "loading":
      return <LoadingScreen />;
    case "signed-out":
      return (
        <StateScreen state="expired" secondaryLabel={t("continueAsGuest")} onSecondary={() => void session.continueAsGuest()}>
          <div style={{ width: "100%", maxWidth: 358, paddingTop: 8 }}>
            <GoogleButton />
          </div>
        </StateScreen>
      );
    case "offline":
    case "error":
    case "creating-guest":
    case "ready":
      return (
        <HubDataProvider>
          <NameGateProvider>
            <NavigationProvider initial={routes}>
              <Suspense fallback={<LoadingScreen />}>
                <CurrentScreen />
              </Suspense>
              {session.status === "ready" && <InviteBanner />}
            </NavigationProvider>
          </NameGateProvider>
          <GoogleResultSheet />
        </HubDataProvider>
      );
  }
}

export default function App() {
  useEffect(() => initAppShell(), []);
  return (
    <LanguageProvider>
      <SessionProvider>
        <SessionGate />
      </SessionProvider>
      <UpdatePrompt />
    </LanguageProvider>
  );
}
