// localStorage: the last nickname used, to prefill the form in new tabs.
// sessionStorage: this tab's nickname, so a reload rejoins the room.
const SAVED_NAME_KEY = "anlio.name";
const TAB_NAME_KEY = "anlio.tabName";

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
