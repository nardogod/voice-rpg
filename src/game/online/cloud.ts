import { SAVE_KEY, loadAccount, ofThisSeason, saveAccount, stamped, type AccountSave, type SavedProfile } from "../player/storage";
import { ownsTab } from "../player/tab";
import { CLOUD_KEY, CLOUD_URL } from "./cloudConfig";

/**
 * The account: a name and a password that bring the characters to any device. The game keeps saving on the
 * device as always; this copies that save to the server and back. One device is active at a time.
 */
export type CloudError = "name" | "pass" | "big" | "wait" | "taken" | "unknown" | "wrong" | "gone" | "elsewhere" | "offline";
export interface CloudState {
  /** out: no account here. opening: asking the server. in: playing. elsewhere: another device took over. */
  phase: "out" | "opening" | "in" | "elsewhere";
  name: string;
  /** False while the last progress has not reached the server. */
  safe: boolean;
}
interface Link {
  name: string;
  token: string;
  rev: number;
  /** Fingerprint of the save the server has. */
  sent: string;
}
interface Answer {
  error?: CloudError;
  token?: string;
  rev?: number;
  name?: string;
  data?: AccountSave;
}

const LINK_KEY = "voice-rpg-cloud-v1";
const OWNER_KEY = "voice-rpg-owner-v1";
const BACKUP_KEY = "voice-rpg-save-backup";
const WAIT_MS = 8000;

let server = { url: CLOUD_URL, key: CLOUD_KEY };
export const cloudReady = (): boolean => server.url !== "";
/** For tests. */
export const useServer = (url: string, key: string): void => void (server = { url, key });

const read = (key: string): string => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const write = (key: string, value: string): void => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Private mode: the account works until the page closes.
  }
};
const readLink = (): Link | null => {
  try {
    return JSON.parse(read(LINK_KEY)) as Link;
  } catch {
    return null;
  }
};
const print = (text: string): string => {
  let mark = 5381;
  for (let i = 0; i < text.length; i += 1) mark = (Math.imul(mark, 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}:${mark}`;
};
const dirty = (link: Link): boolean => print(read(SAVE_KEY)) !== link.sent;

let state: CloudState = { phase: "out", name: "", safe: true };
const listeners = new Set<() => void>();
export const cloudState = (): CloudState => state;
export function watchCloud(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function become(change: Partial<CloudState>): void {
  if (Object.entries(change).every(([key, value]) => state[key as keyof CloudState] === value)) return;
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

async function ask(what: string, body: object, closing = false): Promise<Answer> {
  try {
    const answer = await fetch(`${server.url}/rest/v1/rpc/voice_${what}`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: server.key, ...(server.key.startsWith("ey") ? { authorization: `Bearer ${server.key}` } : {}) },
      body: JSON.stringify(body),
      keepalive: closing,
      signal: AbortSignal.timeout(WAIT_MS),
    });
    return answer.ok ? ((await answer.json()) as Answer) : { error: "offline" };
  } catch {
    return { error: "offline" };
  }
}

function keep(answer: Answer, token: string): void {
  const link: Link = { name: answer.name!, token, rev: answer.rev!, sent: print(read(SAVE_KEY)) };
  write(LINK_KEY, JSON.stringify(link));
  write(OWNER_KEY, link.name);
  become({ phase: "in", name: link.name, safe: true });
}

/** Characters made on this device before the account join it under free ids. */
export function joinProfiles(account: AccountSave, extra: SavedProfile[]): AccountSave {
  const profiles = [...account.profiles];
  for (const profile of extra) {
    let n = 1;
    while (profiles.some((entry) => entry.id === `profile-${n}`)) n += 1;
    profiles.push({ ...profile, id: `profile-${n}` });
  }
  return { ...account, profiles, activeProfileId: account.activeProfileId || (profiles[0]?.id ?? "") };
}

export async function createAccount(name: string, pass: string): Promise<CloudError | null> {
  const mine = read(OWNER_KEY) ? null : loadAccount();
  const data: AccountSave = { ...(mine ?? { version: 2, activeProfileId: "", profiles: [] }), accountName: name.trim().slice(0, 24) };
  const answer = await ask("create", { p_name: name, p_pass: pass, p_data: stamped(data) });
  if (answer.error) return answer.error;
  if (!mine) write(BACKUP_KEY, read(SAVE_KEY));
  saveAccount(data);
  keep(answer, answer.token!);
  return null;
}

export async function enterAccount(name: string, pass: string): Promise<CloudError | null> {
  const answer = await ask("enter", { p_name: name, p_pass: pass });
  if (answer.error) return answer.error;
  // What is here and belongs to an account stays out of this one; what belongs to nobody comes along.
  const loose = read(OWNER_KEY) ? [] : loadAccount().profiles;
  write(BACKUP_KEY, read(SAVE_KEY));
  saveAccount(ofThisSeason(answer.data!));
  keep(answer, answer.token!);
  if (loose.length > 0) {
    saveAccount(joinProfiles(loadAccount(), loose));
    await pushSave();
  }
  return null;
}

/** On opening the game: brings the newest progress, or sends what this device had not sent yet. */
export async function resumeAccount(): Promise<void> {
  const link = readLink();
  if (!cloudReady() || !link) return;
  become({ phase: "opening", name: link.name });
  const answer = await ask("open", { p_token: link.token });
  if (!ownsTab()) return;
  if (answer.error === "gone") {
    write(LINK_KEY, "");
    return become({ phase: "out", safe: true });
  }
  if (answer.error) return become({ phase: "in", safe: !dirty(link) });
  if (dirty(link) && answer.rev === link.rev) {
    become({ phase: "in", safe: false });
    return pushSave();
  }
  if (dirty(link)) write(BACKUP_KEY, read(SAVE_KEY));
  saveAccount(ofThisSeason(answer.data!));
  keep(answer, link.token);
}

let busy = false;
export async function pushSave(closing = false): Promise<void> {
  const link = readLink();
  if (!link || state.phase !== "in" || (busy && !closing) || !ownsTab()) return;
  const text = read(SAVE_KEY);
  const news = dirty(link);
  busy = true;
  // Browsers refuse large bodies while a page closes; the next visit sends them.
  const answer = await ask("save", { p_token: link.token, p_data: news ? JSON.parse(text) : null }, closing && text.length < 60_000);
  busy = false;
  // Another tab took the game meanwhile, and keeps the account from here on.
  if (!ownsTab()) return;
  if (answer.error === "elsewhere") return become({ phase: "elsewhere" });
  if (answer.error === "gone") {
    write(LINK_KEY, "");
    return become({ phase: "out", safe: true });
  }
  if (answer.error) return become({ safe: !news });
  if (news) write(LINK_KEY, JSON.stringify({ ...link, rev: answer.rev!, sent: print(text) }));
  become({ safe: true });
}

/** Leaves the device clean for somebody else, but only once the progress is safe. */
export async function leaveAccount(): Promise<boolean> {
  await pushSave();
  const link = readLink();
  if (link && (!state.safe || dirty(link))) return false;
  if (link) await ask("leave", { p_token: link.token });
  for (const key of [LINK_KEY, OWNER_KEY, SAVE_KEY, BACKUP_KEY]) write(key, "");
  become({ phase: "out", name: "", safe: true });
  return true;
}
