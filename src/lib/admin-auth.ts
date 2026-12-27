// In-memory admin session token (never stored in localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAdminToken(token: string | null) {
  inMemoryToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryToken;
}

export async function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (!inMemoryToken) {
    throw new Error('Debes iniciar sesión como administrador.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${inMemoryToken}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
