import { applyProfileById, loadAccount, profileFromState, saveAccount, saveGameProgress, type AccountSave } from "./storage";
import type { GameState, Lang } from "../types";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(code: string): Uint8Array {
  const binary = atob(code);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeSaveCode(account: AccountSave): string {
  const json = JSON.stringify(account);
  return bytesToBase64(new TextEncoder().encode(json));
}

export function decodeSaveCode(code: string): AccountSave | null {
  try {
    const trimmed = code.trim().replace(/\s+/g, "");
    if (!trimmed) return null;
    const json = new TextDecoder().decode(base64ToBytes(trimmed));
    const parsed = JSON.parse(json) as Partial<AccountSave>;
    if (parsed.version !== 2 || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) return null;
    return {
      version: 2,
      accountName: String(parsed.accountName || "Conta Local").slice(0, 24),
      activeProfileId: String(parsed.activeProfileId || parsed.profiles[0]?.id || ""),
      profiles: parsed.profiles,
    };
  } catch {
    return null;
  }
}

export function exportCurrentSaveCode(state: GameState): string {
  saveGameProgress(state);
  const account = loadAccount();
  if (account.profiles.length === 0) {
    const profile = profileFromState(state);
    return encodeSaveCode({
      version: 2,
      accountName: state.accountName,
      activeProfileId: profile.id,
      profiles: [profile],
    });
  }
  return encodeSaveCode(account);
}

export function importSaveCode(
  state: GameState,
  code: string,
  lang: Lang,
): { ok: boolean; state: GameState; message: string } {
  const account = decodeSaveCode(code);
  if (!account) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "Código de save inválido." : "Invalid save code.",
    };
  }
  saveAccount(account);
  const loaded = applyProfileById({ ...state, started: true }, account.activeProfileId || account.profiles[0].id);
  if (!loaded) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "Não foi possível importar o save." : "Could not import the save.",
    };
  }
  return {
    ok: true,
    state: {
      ...loaded,
      logs: state.logs,
      nextLogId: state.nextLogId,
    },
    message:
      lang === "pt"
        ? `Save importado: ${loaded.profileName} (Nv. ${loaded.player.level}).`
        : `Save imported: ${loaded.profileName} (Lv. ${loaded.player.level}).`,
  };
}
