/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * In-memory Bearer token API client (tokens are kept only in JS memory, never localStorage).
 */
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(path, {...options, headers, credentials: 'same-origin'});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Server bilan bog‘lanishda xato yuz berdi.');
  }
  return data as T;
}
