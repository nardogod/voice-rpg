import { useState, type FormEvent } from "react";
import { cloudReady, createAccount, enterAccount, type CloudError } from "../../game/online/cloud";
import type { Lang } from "../../game/types";
import { useCloud } from "../hooks/useCloud";

const WHY: Record<CloudError, [pt: string, en: string]> = {
  name: ["O nome precisa ter de 3 a 24 letras.", "The name needs 3 to 24 letters."],
  pass: ["A senha precisa ter pelo menos 4 caracteres.", "The password needs at least 4 characters."],
  big: ["Esse save é grande demais para a conta.", "This save is too large for the account."],
  wait: ["Muitas tentativas. Espere dois minutos e tente de novo.", "Too many tries. Wait two minutes and try again."],
  taken: ["Esse nome já tem dono. Se for você, toque em Entrar.", "That name is taken. If it is you, press Log In."],
  unknown: ["Não existe conta com esse nome. Toque em Criar conta.", "No account with that name. Press Create Account."],
  wrong: ["Senha errada.", "Wrong password."],
  gone: ["Entre de novo com nome e senha.", "Log in again with name and password."],
  elsewhere: ["A conta está aberta em outro aparelho.", "The account is open on another device."],
  offline: ["Sem resposta do servidor. Tente de novo.", "The server did not answer. Try again."],
};

/** Name and password, on the first screen. Whoever came in once on a device never types them there again. */
export function AccountDoor({ lang }: { lang: Lang }) {
  const cloud = useCloud();
  const [name, setName] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState<CloudError | null>(null);
  const [busy, setBusy] = useState(false);
  const pt = lang === "pt";
  if (!cloudReady() || cloud.phase === "opening") return null;
  if (cloud.phase !== "out") {
    return (
      <div className="account-door is-in" data-testid="account-in">
        {pt ? "Conta" : "Account"}: <strong>{cloud.name}</strong>
        {cloud.safe ? "" : pt ? " · sem conexão, salvando neste aparelho" : " · offline, saving on this device"}
      </div>
    );
  }
  const go = async (how: typeof enterAccount) => {
    if (busy) return;
    if (name.trim().length < 3) return setError("name");
    if (pass.length < 4) return setError("pass");
    setBusy(true);
    setError(await how(name, pass));
    setBusy(false);
  };
  return (
    <form
      className="account-door panel"
      data-testid="account-door"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void go(enterAccount);
      }}
    >
      <strong>{pt ? "Entre para jogar em qualquer aparelho" : "Log in to play on any device"}</strong>
      <div className="account-door-row">
        <input className="cmd-input" data-testid="account-name" autoComplete="username" autoCapitalize="none" maxLength={24} placeholder={pt ? "Nome" : "Name"} aria-label={pt ? "Nome da conta" : "Account name"} value={name} onChange={(e) => setName(e.target.value)} />
        <input className="cmd-input" data-testid="account-pass" type="password" autoComplete="current-password" maxLength={72} placeholder={pt ? "Senha" : "Password"} aria-label={pt ? "Senha" : "Password"} value={pass} onChange={(e) => setPass(e.target.value)} />
      </div>
      <div className="account-door-row">
        <button type="submit" className="btn btn-primary" data-testid="account-enter" disabled={busy}>
          {pt ? "Entrar" : "Log In"}
        </button>
        <button type="button" className="btn" data-testid="account-create" disabled={busy} onClick={() => void go(createAccount)}>
          {pt ? "Criar conta" : "Create Account"}
        </button>
      </div>
      {error ? <div className="create-error" role="alert" data-testid="account-error">{WHY[error][pt ? 0 : 1]}</div> : null}
      <small className="muted">
        {pt ? "Use uma senha só do jogo e anote: não há e-mail para recuperar. Sem conta, o personagem fica só neste aparelho." : "Use a password made for this game and write it down: there is no e-mail to recover it. Without an account, the character stays on this device."}
      </small>
    </form>
  );
}
