/** Two tabs of one browser: only the newest writes. */
const disk = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = { getItem: (key: string) => disk.get(key) ?? null, setItem: (key: string, value: string) => void disk.set(key, String(value)), removeItem: (key: string) => void disk.delete(key) };
const { SAVE_KEY, loadAccount, saveAccount } = await import("../src/game/player/storage.ts");
const { TAB_KEY, claimTab, ownsTab } = await import("../src/game/player/tab.ts");

let failed = 0;
const check = (ok: boolean, name: string) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
};
const named = (accountName: string) => saveAccount({ version: 2, accountName, activeProfileId: "", profiles: [] });
named("antes");
check(ownsTab() && Boolean(disk.get(SAVE_KEY)), "without tabs everything writes as always");
claimTab();
const first = disk.get(TAB_KEY)!;
named("primeira");
check(ownsTab() && loadAccount().accountName === "primeira", "the tab in play saves");
disk.set(TAB_KEY, "another");
const kept = disk.get(SAVE_KEY);
named("velha");
check(!ownsTab() && disk.get(SAVE_KEY) === kept, "once a newer tab opens, the old one cannot write");
claimTab();
named("volta");
check(ownsTab() && disk.get(TAB_KEY) !== first && loadAccount().accountName === "volta", "continuing here takes the game back");
disk.delete(TAB_KEY);
check(ownsTab(), "a cleared browser locks nobody out");
if (failed > 0) process.exit(1);
