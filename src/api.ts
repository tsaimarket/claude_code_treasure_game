// Tiny fetch wrapper for the treasure game's backend API (Vite proxies /api -> :3001).
const TOKEN_KEY = 'treasure_token';

// Score summary returned by the backend for a logged-in user.
export interface ScoreSummary {
  best: number | null;
  recent: { score: number; created_at: string }[];
}

// Successful auth payload: a session token + username + the user's score summary.
export interface AuthResult extends ScoreSummary {
  token: string;
  username: string;
}

// Reads the saved session token. Input: none. Output: token (string) or null.
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

// Saves or clears the session token in localStorage. Input: token (string | null). Output: none.
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// POSTs JSON to an /api endpoint with the bearer token attached when present.
// Input: endpoint (string, no leading slash), body (object, optional).
// Output: parsed JSON; throws Error(message) on a non-2xx response.
async function post(endpoint: string, body?: unknown) {
  const token = getToken();
  const res = await fetch(`/api/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '發生錯誤');
  return data;
}

// Registers a new account and opens a session. Input: username, password. Output: AuthResult.
export async function signup(username: string, password: string): Promise<AuthResult> {
  return post('signup', { username, password });
}

// Logs in an existing account and opens a session. Input: username, password. Output: AuthResult.
export async function signin(username: string, password: string): Promise<AuthResult> {
  return post('signin', { username, password });
}

// Saves a finished game's score for the logged-in user.
// Input: score (number). Output: updated ScoreSummary.
export async function saveScore(score: number): Promise<ScoreSummary> {
  return post('scores', { score });
}

// Validates the saved token and fetches the current user's name + score summary.
// Input: none. Output: { username, best, recent } or null when not logged in / token invalid.
export async function fetchMe(): Promise<(ScoreSummary & { username: string }) | null> {
  const token = getToken();
  if (!token) return null;
  const res = await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  return res.json();
}

// Ends the server session and clears the local token. Input: none. Output: none.
export async function logout(): Promise<void> {
  try { await post('logout'); } catch { /* ignore network errors on logout */ }
  setToken(null);
}
