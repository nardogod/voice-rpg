import type { ChangeEvent, KeyboardEvent } from "react";
import type { App } from "../useGame";

/** The room's chat. */
export function ChatPanel({ app }: { app: App }) {
  const { chatOpen, chatMessages, lang, chatDraft, setChatDraft, sendWorldChat } = app;

  return chatOpen ? (
    <div className="mmo-chat" data-testid="mmo-chat">
      <div className="mmo-chat-log" data-testid="mmo-chat-log">
        {chatMessages.length === 0 ? (
          <div className="faint">{lang === "pt" ? "Nenhuma mensagem ainda." : "No messages yet."}</div>
        ) : (
          chatMessages.map((entry) => (
            <div key={entry.id} className={`mmo-chat-line${entry.find ? " is-find" : ""}`}>
              <strong>{entry.find ? `★ ${entry.name}` : `${entry.name}:`}</strong> {entry.text}
            </div>
          ))
        )}
      </div>
      <div className="cmd-row">
        <input
          className="cmd-input"
          data-testid="mmo-chat-input"
          value={chatDraft}
          placeholder={lang === "pt" ? "chat olá amigos" : "chat hello friends"}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setChatDraft(e.target.value)}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === "Enter") {
              sendWorldChat(chatDraft);
              setChatDraft("");
            }
          }}
        />
        <button
          type="button"
          className="btn btn-compact"
          data-testid="mmo-chat-send"
          onClick={() => {
            sendWorldChat(chatDraft);
            setChatDraft("");
          }}
        >
          {lang === "pt" ? "Enviar" : "Send"}
        </button>
      </div>
    </div>
  ) : null;
}
