import { ramp, type Ramp } from "./brush";
import type { PlayerState } from "../../types";
import type { Body } from "./dress";

/** The colours of skin one can choose from, light to dark: each from its line to its shine. Nobody chosen is the first drawn. */
export const TONES: Ramp[] = ["5a3a34 b07c68 f0c8b0 fadccb fff0e6", "4a2a24 a06a4a e0a880 eec09a f8dcc0", "44281c 8c5a3a c98d62 dba67c ecc6a0", "3a2018 744628 a86e44 c0885c d8a87c", "2e1810 583218 84502c 9c6840 b88860", "221009 42240f 633a1e 7c4e2e 986a48", "180b08 2e180c 482814 5e3a22 7c543a"].map(ramp);
export const toneOf = (tone: unknown): number | undefined => (Number.isInteger(tone) && (tone as number) >= 0 && (tone as number) < TONES.length ? (tone as number) : undefined);
/** Who is under the clothes of a character. */
export const fleshOf = (player: Pick<PlayerState, "branch" | "girl" | "tone">): Body => ({ branch: player.branch, girl: player.girl, ...(player.tone !== undefined && TONES[player.tone] ? { skin: TONES[player.tone] } : {}) });
