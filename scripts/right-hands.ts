import { rearmed, shielded } from "../src/game/player/retailor.ts";
import type { PlayerState } from "../src/game/types.ts";

/** The weapon that the trail in use asks for, as good as the one in hand; and a shield, for the trail that needs it. */
export const rightHands = (player: PlayerState): PlayerState => shielded(rearmed({ ...player, progress: { ...player.progress, shielded: undefined } }));
