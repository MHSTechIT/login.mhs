// Fetch wrapper for BFF-proxied API calls.
// - always sends the session cookie (credentials: 'include')
// - on 401, tries one silent refresh, then retries; if still 401, sends to login

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const opts: RequestInit = { credentials: 'include', ...init }

  let res = await fetch(input, opts)
  if (res.status === 401) {
    const r = await fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
    if (r.ok) {
      res = await fetch(input, opts)
    }
    if (res.status === 401) {
      window.location.href = '/login'
    }
  }
  return res
}

async function asJson(res: Response) {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as any)?.error || `Request failed (${res.status})`)
  return data
}

const json = { 'Content-Type': 'application/json' }

export const api = {
  list: (resource: string, search = '') =>
    apiFetch(`/api/${resource}?limit=1000${search ? `&search=${encodeURIComponent(search)}` : ''}`).then(asJson) as Promise<any[]>,
  get: (resource: string, id: number | string) => apiFetch(`/api/${resource}/${id}`).then(asJson),
  create: (resource: string, body: any) =>
    apiFetch(`/api/${resource}`, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(asJson),
  update: (resource: string, id: number | string, body: any) =>
    apiFetch(`/api/${resource}/${id}`, { method: 'PUT', headers: json, body: JSON.stringify(body) }).then(asJson),
  remove: (resource: string, id: number | string) =>
    apiFetch(`/api/${resource}/${id}`, { method: 'DELETE' }).then(asJson),
  options: (name: string) => apiFetch(`/api/options/${name}`).then(asJson) as Promise<{ id: number; label: string }[]>,
  // Employee self-service (scoped server-side to the logged-in employee)
  selfGet: (path: string) => apiFetch(`/api/self/${path}`).then(asJson),
  selfPost: (path: string, body: any) =>
    apiFetch(`/api/self/${path}`, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(asJson),
}
