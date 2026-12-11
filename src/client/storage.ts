import { TOKEN_PATTERN } from "../shared/protocol";
import { isLang, type Lang } from "./i18n/lang";

// localStorage: the last nickname used, to prefill the form in new tabs.
// sessionStorage: this tab's nickname, so a reload rejoins the room.
const SAVED_NAME_KEY = "anlio.name";
const TAB_NAME_KEY = "anlio.tabName";
// Per room. sessionStorage: this tab's token. localStorage: the browser's last one.
const tokenKey = (room: string) => `anlio.token.${room}`;
// localStorage: "1" while sounds are muted.
const MUTED_KEY = "anlio.muted";
// localStorage: "1" once this browser has sent a chat message.
const CHAT_USED_KEY = "anlio.chatUsed";
// localStorage: the language picked in this browser, if one was.
const LANG_KEY = "anlio.lang";

export function savedName(): string {
  return read(() => localStorage, SAVED_NAME_KEY) ?? "";
}

export function tabName(): string | null {
  return read(() => sessionStorage, TAB_NAME_KEY);
}

export function saveName(name: string) {
  write(() => localStorage, SAVED_NAME_KEY, name);
  write(() => sessionStorage, TAB_NAME_KEY, name);
}

// This tab's token for the room, made on first use, and the browser's last
// token as `resume` when it differs, to take back that seat if it is away.
export function tabToken(room: string): { token: string; resume?: string } {
  let token = read(() => sessionStorage, tokenKey(room));
  if (!token || !TOKEN_PATTERN.test(token)) {
    token = newToken();
    write(() => sessionStorage, tokenKey(room), token);
  }
  const last = read(() => localStorage, tokenKey(room));
  return last && last !== token && TOKEN_PATTERN.test(last) ? { token, resume: last } : { token };
}

export function rememberToken(room: string, token: string) {
  write(() => localStorage, tokenKey(room), token);
}

export function savedMuted(): boolean {
  return read(() => localStorage, MUTED_KEY) === "1";
}

export function saveMuted(muted: boolean) {
  write(() => localStorage, MUTED_KEY, muted ? "1" : "0");
}

export function savedChatUsed(): boolean {
  return read(() => localStorage, CHAT_USED_KEY) === "1";
}

export function saveChatUsed() {
  write(() => localStorage, CHAT_USED_KEY, "1");
}

export function savedLang(): Lang | null {
  const lang = read(() => localStorage, LANG_KEY);
  return isLang(lang) ? lang : null;
}

export function saveLang(lang: Lang) {
  write(() => localStorage, LANG_KEY, lang);
}

// getRandomValues works outside secure contexts too, e.g. a LAN address in dev.
function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Storage access can throw (private mode, blocked site data); treat that as empty.
function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value);
  } catch {
    // not remembered
  }
}
