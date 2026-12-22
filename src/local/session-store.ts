/** The signed-in session token for the local edition, kept in localStorage (or memory if refused). */
const KEY = "curryaf:session";
let memory: string | null = null;

export function getToken() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function setToken(token: string | null) {
  memory = token;
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage refused: the session lasts until the page closes.
  }
}
