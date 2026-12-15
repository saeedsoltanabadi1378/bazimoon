import { useEffect, useState } from "react";
import { useSession } from "../app/session";
import { shouldAskForPush } from "../lib/push";
import { PushPrompt } from "./PushPrompt";
import { SaveProgressSheet, shouldPromptSave } from "./SaveProgress";

/** Choose once per solo result, even when profile data refreshes or a sheet closes. */
export function PostGamePrompt({ canSave = false }: { canSave?: boolean }) {
  const { isGuest } = useSession();
  const [prompt, setPrompt] = useState<"push" | "save" | "done" | null>(null);

  useEffect(() => {
    if (prompt !== null) return;
    const timer = window.setTimeout(() => {
      if (shouldAskForPush()) setPrompt("push");
      else if (canSave && shouldPromptSave(isGuest)) setPrompt("save");
      else setPrompt("done");
    }, 800);
    return () => window.clearTimeout(timer);
  }, [prompt, canSave, isGuest]);

  if (prompt === "push") return <PushPrompt active daily />;
  if (prompt === "save") return <SaveProgressSheet stage="prompt" onClose={() => setPrompt("done")} />;
  return null;
}
