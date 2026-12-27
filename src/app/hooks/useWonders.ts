import { useEffect } from "react";
import { herald, type Wonder } from "../../game/battle/wonders";
import { ITEMS } from "../../game/content/data";
import { playWonderSfx } from "../../game/audio/sfx";
import type { ChatPacket } from "../../game/online/multiplayer";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

/** The sound of a rare find, and the word that goes to the friends about the rarest. */
export function useWonders(app: State & Feedback) {
  const { gameRef, playerIdRef, nextPacketId, publishMmo, setChatMessages, langRef } = app;
  useEffect(() => herald((wonder: Wonder) => {
    playWonderSfx(wonder.great);
    if (!wonder.great || wonder.by) return;
    const pt = langRef.current === "pt";
    const item = ITEMS[wonder.itemId];
    const packet: ChatPacket = {
      type: "chat", packetId: nextPacketId(), id: playerIdRef.current, name: gameRef.current.profileName, find: wonder.itemId,
      text: `${pt ? "achou" : "found"} ${pt ? item.namePt : item.name}!`, x: Math.round(wonder.x), y: Math.round(wonder.y), updatedAt: Date.now(),
    };
    // The world is told after this turn of the game has settled.
    window.setTimeout(() => { setChatMessages((prev) => [...prev.slice(-39), packet]); publishMmo(packet); }, 0);
  }), [gameRef, langRef, nextPacketId, playerIdRef, publishMmo, setChatMessages]);
}
