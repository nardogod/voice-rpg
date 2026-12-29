import { cloudServer } from "./cloud-server.ts";
import type { AddressInfo } from "node:net";

/** Accounts from end to end: the real SQL, the real client and two devices that take turns. */
const devices = new Map<string, Map<string, string>>();
let disk = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => disk.get(key) ?? null,
  setItem: (key: string, value: string) => void disk.set(key, value),
  removeItem: (key: string) => void disk.delete(key),
};
let turn = 0;
/** Turning a device on: its own storage and a page that has just opened. */
async function open(name: string) {
  disk = devices.get(name) ?? new Map();
  devices.set(name, disk);
  const cloud = (await import(`../src/game/online/cloud.ts?${(turn += 1)}`)) as typeof import("../src/game/online/cloud.ts");
  cloud.useServer(url, "public");
  await cloud.resumeAccount();
  return cloud;
}
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};

const { server, db } = await cloudServer(0);
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const { createNamedCharacter } = await import("../src/game/player/profiles.ts");
const { createInitialState } = await import("../src/game/helpers.ts");
const { loadAccount, saveGameProgress, applyProfileById } = await import("../src/game/player/storage.ts");
const make = (name: string) => createNamedCharacter(createInitialState("knight", false, "pt", "guardian"), { name, vocation: "knight", branch: "guardian", lang: "pt" }).state;
const grow = (level: number) => {
  const state = applyProfileById(createInitialState("knight", true, "pt", "guardian"), loadAccount().activeProfileId)!;
  saveGameProgress({ ...state, player: { ...state.player, level } });
};
const levels = () => loadAccount().profiles.map((profile) => `${profile.name} ${profile.level}`).join();

let phone = await open("phone");
make("Thor");
check((await phone.createAccount("ab", "1234")) === "name" && (await phone.createAccount("Nardo", "123")) === "pass", "short names and passwords are refused");
check((await phone.createAccount("Nardo", "machado")) === null && phone.cloudState().phase === "in", "an account takes the character that was here", phone.cloudState());
grow(5);
await phone.pushSave();

let home = await open("home");
check((await home.createAccount(" nardo ", "outra")) === "taken", "a name has one owner, whatever the capitals");
check((await home.enterAccount("Nardo", "errada")) === "wrong" && (await home.enterAccount("Ninguem", "1234")) === "unknown", "wrong password and unknown name are told apart");
make("Solta");
check((await home.enterAccount("NARDO", "machado")) === null && levels() === "Thor 5,Solta 1", "home gets the character, and the loose one joins", levels());
grow(9);
await home.pushSave();

disk = devices.get("phone")!;
grow(6);
await phone.pushSave();
check(phone.cloudState().phase === "elsewhere", "the old screen may not write over newer progress", phone.cloudState());
phone = await open("phone");
check(phone.cloudState().phase === "in" && levels() === "Thor 9,Solta 1", "opening again brings the newest, with no password", levels());

grow(10);
phone.useServer("http://127.0.0.1:1", "public");
await phone.pushSave();
check(!phone.cloudState().safe && phone.cloudState().phase === "in" && !(await phone.leaveAccount()), "without a connection the game goes on, says so and does not let one leave");
phone = await open("phone");
check(levels() === "Thor 10,Solta 1" && phone.cloudState().safe, "what was not sent goes out on the next visit", levels());
home = await open("home");
check(levels() === "Thor 10,Solta 1", "and reaches the other device", levels());
check((await home.leaveAccount()) && loadAccount().profiles.length === 0 && home.cloudState().phase === "out", "leaving cleans the device");
make("Amiga");
check((await home.createAccount("Bela", "patas")) === null && levels() === "Amiga 1", "somebody else can use it", levels());

for (let i = 0; i < 5; i += 1) await home.enterAccount("Nardo", "chute");
check((await home.enterAccount("Nardo", "machado")) === "wait", "guessing closes the door for a while");
await db.exec("update voice_accounts set wait_until = null; select voice_reset('nardo', 'nova1')");
phone = await open("phone");
check(phone.cloudState().phase === "out", "a reset password sends every device out");
check((await phone.enterAccount("Nardo", "nova1")) === null && levels() === "Thor 10,Solta 1", "the new password opens the same characters, once", levels());

// A new season: what the server kept from the old one stays behind, on a device that was in and on a new one.
await db.exec("update voice_accounts set data = data - 'season', rev = rev + 1 where key = 'nardo'");
phone = await open("phone");
check(phone.cloudState().phase === "in" && levels() === "" && (disk.get("voice-rpg-before-season-2") ?? "").includes("Thor"), "characters of the old season stay behind, with a copy", levels());
let laptop = await open("laptop");
check((await laptop.enterAccount("Nardo", "nova1")) === null && levels() === "", "a new device does not bring them back either", levels());
make("Novo");
await laptop.pushSave();
phone = await open("phone");
check(levels() === "Novo 1", "a character of this season reaches every device", levels());
make("Extra");
await phone.pushSave();
{
  const { eraseProfile, listProfiles } = await import("../src/game/player/profiles.ts");
  eraseProfile(listProfiles().find(({ name }) => name === "Extra")!.id);
}
await phone.pushSave();
laptop = await open("laptop");
check(levels() === "Novo 1", "an erased character does not come back from the server", levels());
phone = await open("phone");
laptop = await open("tablet");
make("Cedo");
await laptop.createAccount("Cedo", "1234");
laptop = await open("sofa");
check((await laptop.enterAccount("Cedo", "1234")) === null && levels() === "Cedo 1", "an account just made is of this season", levels());
phone = await open("phone");

const direct = (what: string, body: object) => fetch(`${url}/rest/v1/rpc/${what}`, { method: "POST", body: JSON.stringify(body) }).then((answer) => answer.status);
check((await direct("voice_reset", { p_name: "Nardo", p_pass: "hacker" })) === 403 && (await direct("voice_session", {})) === 403, "the public key cannot reset a password");
const peek = await db.transaction(async (tx) => { await tx.exec("set local role anon"); await tx.query("select * from public.voice_accounts"); }).then(() => "read", () => "refused");
check(peek === "refused", "nor read the table");
const row = (await db.query<{ pass: string; token: string }>("select pass, (select token from voice_sessions limit 1) token from voice_accounts limit 1")).rows[0];
check(row.pass.startsWith("$2a$") && row.token.length === 64, "passwords and tokens are kept scrambled");
check((await direct("voice_save", { p_token: "x", p_data: {} })) === 200 && (await phone.createAccount("Grande", "1234")) === null, "a false token only gets a no");
server.close();
await db.close();
process.exit(failed ? 1 : 0);
