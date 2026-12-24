import { useEffect, useSyncExternalStore } from "react";
import { cloudState, pushSave, resumeAccount, watchCloud } from "../../game/online/cloud";

export const useCloud = () => useSyncExternalStore(watchCloud, cloudState, cloudState);

const EVERY_MS = 15_000;
let resumed = false;

/** Opens the account with the game and sends the progress now and then, and whenever the page goes away. */
export function useCloudSave(): void {
  useEffect(() => {
    if (!resumed) void resumeAccount();
    resumed = true;
    const timer = window.setInterval(() => void pushSave(), EVERY_MS);
    const onSight = () => void pushSave(document.hidden);
    const onLeave = () => void pushSave(true);
    document.addEventListener("visibilitychange", onSight);
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onSight);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);
}
