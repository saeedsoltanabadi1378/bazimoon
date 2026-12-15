import { useEffect, useRef, useState } from "react";
import { useNavigation } from "../app/router";
import { useSession } from "../app/session";
import { shouldAskForPush } from "../lib/push";
import { useInstallMode } from "../lib/install";
import { claimInstallOffer, recordFinish, resultKey } from "../lib/installOffer";
import { InstallSheet } from "./InstallSheet";
import { PushPrompt } from "./PushPrompt";
import { SaveProgressSheet, shouldPromptSave } from "./SaveProgress";

/** Choose once per result, even when profile data refreshes or a sheet closes. */
export function PostGamePrompt({ canSave = false, solo = true, resultId }: {
  canSave?: boolean;
  solo?: boolean;
  resultId?: string;
}) {
  const { route } = useNavigation();
  const mode = useInstallMode();
  const counted = useRef(false);
  const { isGuest } = useSession();
  const [prompt, setPrompt] = useState<"push" | "install" | "save" | "done" | null>(null);

  useEffect(() => {
    if (prompt !== null) return;
    if (!counted.current) {
      recordFinish(resultId ?? resultKey(route));
      counted.current = true;
    }
    const timer = window.setTimeout(() => {
      if (solo && shouldAskForPush()) setPrompt("push");
      else if (mode !== "installed" && claimInstallOffer()) setPrompt("install");
      else if (canSave && shouldPromptSave(isGuest)) setPrompt("save");
      else setPrompt("done");
    }, 800);
    return () => window.clearTimeout(timer);
  }, [prompt, canSave, isGuest, mode, resultId, route, solo]);

  if (prompt === "install" && mode !== "installed") return <InstallSheet postGame onClose={() => setPrompt("done")} />;
  if (prompt === "push") return <PushPrompt active daily />;
  if (prompt === "save") return <SaveProgressSheet stage="prompt" onClose={() => setPrompt("done")} />;
  return null;
}
