import {
  isSfxEnabled,
  playAttackSfx,
  playBattleStartSfx,
  playBlockedSfx,
  playDeathSfx,
  playEnemyHitSfx,
  playHealSfx,
  playLevelUpSfx,
  playSpellSfx,
  playStepSfx,
  playUiSfx,
  playVictorySfx,
  promotePlaybackSession,
  resumeAudioContext,
  setSfxEnabled,
  unlockAudio,
} from "../src/game/audio/sfx.ts";

let failed = 0;

function check(name: string, ok: boolean) {
  if (ok) {
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${name}`);
  }
}

const exportsOk =
  typeof unlockAudio === "function" &&
  typeof playBattleStartSfx === "function" &&
  typeof playAttackSfx === "function" &&
  typeof playSpellSfx === "function" &&
  typeof playEnemyHitSfx === "function" &&
  typeof playVictorySfx === "function" &&
  typeof playLevelUpSfx === "function" &&
  typeof promotePlaybackSession === "function" &&
  typeof resumeAudioContext === "function" &&
  typeof playDeathSfx === "function" &&
  typeof playHealSfx === "function" &&
  typeof playBlockedSfx === "function" &&
  typeof playStepSfx === "function" &&
  typeof playUiSfx === "function" &&
  typeof setSfxEnabled === "function" &&
  typeof isSfxEnabled === "function";

check("sfx module exports unlock and play helpers", exportsOk);
check("sfx starts enabled", isSfxEnabled() === true);

let threw = false;
try {
  unlockAudio();
  playBattleStartSfx();
  playAttackSfx();
  playSpellSfx("damage");
  playSpellSfx("heal");
  playSpellSfx("shield");
  playEnemyHitSfx();
  playVictorySfx();
  playVictorySfx(true);
  playLevelUpSfx();
  resumeAudioContext();
  playDeathSfx();
  playHealSfx();
  playBlockedSfx();
  playStepSfx();
  playUiSfx();
  setSfxEnabled(false);
  playAttackSfx();
  setSfxEnabled(true);
} catch (err) {
  threw = true;
  console.error(err);
}

check("sfx helpers no-op safely without window/AudioContext", !threw);
check("sfx can be toggled back on", isSfxEnabled() === true);

check("playback session guard is safe without navigator.audioSession", promotePlaybackSession() === false);

const fakeSession = { type: "ambient" };
Object.defineProperty(globalThis, "navigator", {
  value: { audioSession: fakeSession },
  configurable: true,
});
check("Safari audioSession is promoted to playback", promotePlaybackSession() === true && fakeSession.type === "playback");

if (failed > 0) {
  console.error(`\n${failed} sfx test(s) failed`);
  process.exit(1);
}

console.log("\nAll sfx tests passed");
