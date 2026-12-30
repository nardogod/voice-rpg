import type { PlayerState } from "../types";
import { knowCity } from "../adventure/explore";
import { starterKit } from "./firstSteps";
import { BRANCHES, VOCATIONS } from "../content/data";
import { createInitialState } from "../helpers";
import {
  applyProfileById,
  loadAccount,
  profileFromState,
  saveAccount,
  saveGameProgress,
  type SavedProfile,
} from "./storage";
import type { BranchId, GameState, Lang, VocationId } from "../types";

export interface ProfileSummary {
  id: string;
  name: string;
  vocation: VocationId;
  branch: BranchId;
  level: number;
  active: boolean;
}

function nextProfileId(accountProfiles: SavedProfile[]): string {
  let n = accountProfiles.length + 1;
  let id = `profile-${n}`;
  while (accountProfiles.some((profile) => profile.id === id)) {
    n += 1;
    id = `profile-${n}`;
  }
  return id;
}

/** Whoever is born now makes the spells of the trail, and has none made yet. */
const newborn = (player: PlayerState): PlayerState => starterKit({ ...player, progress: { ...player.progress, known: [], callings: {} } }, "pt");

export function listProfiles(): ProfileSummary[] {
  const account = loadAccount();
  return account.profiles.map((profile) => ({
    id: profile.id,
    name: profile.name,
    vocation: profile.vocation,
    branch: profile.branch,
    level: profile.level,
    active: profile.id === account.activeProfileId,
  }));
}

/** From this level on, erasing asks for the name. */
export const mustSpell = ({ level }: Pick<ProfileSummary, "level">): boolean => level >= 10;
export const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Takes a character out of the account for good. Whoever erases the one in play has to freeze the saves and reload. */
export function eraseProfile(profileId: string): boolean {
  const account = loadAccount();
  const profiles = account.profiles.filter((profile) => profile.id !== profileId);
  if (profiles.length === account.profiles.length) return false;
  saveAccount({ ...account, profiles, activeProfileId: account.activeProfileId === profileId ? (profiles[0]?.id ?? "") : account.activeProfileId });
  return !loadAccount().profiles.some((profile) => profile.id === profileId);
}

export function renameAccount(state: GameState, accountName: string): GameState {
  const name = accountName.trim().slice(0, 24) || state.accountName;
  const next = { ...state, accountName: name };
  saveGameProgress(next);
  return next;
}

export function renameProfile(state: GameState, profileName: string): GameState {
  const name = profileName.trim().slice(0, 24) || state.profileName;
  const next = { ...state, profileName: name };
  saveGameProgress(next);
  return next;
}

export function validateCharacterName(
  name: string,
  lang: Lang,
): { ok: true; name: string } | { ok: false; message: string } {
  const trimmed = name.trim().slice(0, 24);
  if (!trimmed) {
    return {
      ok: false,
      message:
        lang === "pt"
          ? "Digite um nome para o personagem."
          : "Enter a name for the character.",
    };
  }
  return { ok: true, name: trimmed };
}

export function rosterScreenMode(profileCount: number, showCreateForm: boolean): "create" | "roster" {
  if (profileCount <= 0) return "create";
  return showCreateForm ? "create" : "roster";
}

export function createNamedCharacter(
  state: GameState,
  input: { name: string; vocation: VocationId; branch: BranchId; lang: Lang; girl?: boolean; tone?: number },
): { ok: boolean; state: GameState; message: string } {
  const checked = validateCharacterName(input.name, input.lang);
  if (!checked.ok) {
    return { ok: false, state, message: checked.message };
  }
  const account = loadAccount();
  if (account.profiles.length === 0) {
    const branch = BRANCHES[input.branch]?.vocation === input.vocation ? input.branch : VOCATIONS[input.vocation].defaultBranch;
    const blank = createInitialState(input.vocation, true, input.lang, branch);
    const fresh = {
      ...blank,
      player: { ...newborn(knowCity(blank.player)), girl: input.girl === true, ...(input.tone !== undefined ? { tone: input.tone } : {}) },
      accountName: state.accountName || "Conta Local",
      profileId: "profile-1",
      profileName: checked.name,
    };
    saveGameProgress(fresh);
    const vocName = input.lang === "pt" ? VOCATIONS[input.vocation].namePt : VOCATIONS[input.vocation].name;
    const branchName = input.lang === "pt" ? BRANCHES[branch].namePt : BRANCHES[branch].name;
    return {
      ok: true,
      state: fresh,
      message:
        input.lang === "pt"
          ? `Personagem criado: ${checked.name} (${vocName} · ${branchName}).`
          : `Character created: ${checked.name} (${vocName} · ${branchName}).`,
    };
  }
  const started = state.started
    ? state
    : (applyProfileById(createInitialState(input.vocation, true, input.lang, input.branch), account.activeProfileId) ?? state);
  return createCharacterProfile(started, { ...input, name: checked.name });
}

export function playSavedProfile(profileId: string, lang: Lang): { ok: boolean; state: GameState | null; message: string } {
  const account = loadAccount();
  const profile = account.profiles.find((entry) => entry.id === profileId);
  if (!profile) {
    return {
      ok: false,
      state: null,
      message: lang === "pt" ? "Personagem não encontrado." : "Character not found.",
    };
  }
  saveAccount({ ...account, activeProfileId: profileId });
  const loaded = applyProfileById(createInitialState(profile.vocation, true, lang, profile.branch), profileId);
  if (!loaded) {
    return {
      ok: false,
      state: null,
      message: lang === "pt" ? "Não foi possível carregar o personagem." : "Could not load the character.",
    };
  }
  return {
    ok: true,
    state: loaded,
    message:
      lang === "pt"
        ? `Personagem ativo: ${loaded.profileName} (Nv. ${loaded.player.level}).`
        : `Active character: ${loaded.profileName} (Lv. ${loaded.player.level}).`,
  };
}

export function createCharacterProfile(
  state: GameState,
  input: { name: string; vocation: VocationId; branch: BranchId; lang: Lang; girl?: boolean; tone?: number },
): { ok: boolean; state: GameState; message: string } {
  const checked = validateCharacterName(input.name, input.lang);
  if (!checked.ok) {
    return { ok: false, state, message: checked.message };
  }
  if (state.hunt) {
    return {
      ok: false,
      state,
      message:
        input.lang === "pt"
          ? "REGRA BLOQUEADA: Termine ou resgate a caça AFK antes de criar outro personagem."
          : "RULE BLOCKED: Finish or claim the AFK hunt before creating another character.",
    };
  }
  const branch = BRANCHES[input.branch]?.vocation === input.vocation ? input.branch : VOCATIONS[input.vocation].defaultBranch;
  saveGameProgress(state);
  const account = loadAccount();
  const id = nextProfileId(account.profiles);
  const name = checked.name;
  const fresh = createInitialState(input.vocation, true, input.lang, branch);
  const profile = profileFromState(
    {
      ...fresh,
      player: { ...newborn(knowCity(fresh.player)), girl: input.girl === true, ...(input.tone !== undefined ? { tone: input.tone } : {}) },
      accountName: state.accountName,
      profileId: id,
      profileName: name,
    },
    id,
    name,
  );
  saveAccount({
    version: 2,
    accountName: state.accountName,
    activeProfileId: id,
    profiles: [...account.profiles, profile],
  });
  const loaded = applyProfileById(state, id);
  if (!loaded) {
    return {
      ok: false,
      state,
      message: input.lang === "pt" ? "Não foi possível criar o personagem." : "Could not create the character.",
    };
  }
  const vocName = input.lang === "pt" ? VOCATIONS[input.vocation].namePt : VOCATIONS[input.vocation].name;
  const branchName = input.lang === "pt" ? BRANCHES[branch].namePt : BRANCHES[branch].name;
  return {
    ok: true,
    state: {
      ...loaded,
      logs: state.logs,
      nextLogId: state.nextLogId,
    },
    message:
      input.lang === "pt"
        ? `Personagem criado: ${name} (${vocName} · ${branchName}).`
        : `Character created: ${name} (${vocName} · ${branchName}).`,
  };
}

export function switchCharacterProfile(
  state: GameState,
  profileId: string,
  lang: Lang,
): { ok: boolean; state: GameState; message: string } {
  if (state.hunt) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Termine ou resgate a caça AFK antes de trocar de personagem."
          : "RULE BLOCKED: Finish or claim the AFK hunt before switching characters.",
    };
  }
  if (profileId === state.profileId) {
    return {
      ok: true,
      state,
      message: lang === "pt" ? "Este personagem já está ativo." : "This character is already active.",
    };
  }
  saveGameProgress(state);
  const loaded = applyProfileById(state, profileId);
  if (!loaded) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "Personagem não encontrado." : "Character not found.",
    };
  }
  const account = loadAccount();
  saveAccount({ ...account, activeProfileId: profileId });
  return {
    ok: true,
    state: {
      ...loaded,
      logs: state.logs,
      nextLogId: state.nextLogId,
      monsters: state.monsters,
    },
    message:
      lang === "pt"
        ? `Personagem ativo: ${loaded.profileName} (Nv. ${loaded.player.level}).`
        : `Active character: ${loaded.profileName} (Lv. ${loaded.player.level}).`,
  };
}
