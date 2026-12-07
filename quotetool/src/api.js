const BASE = '/quotetool/public/api/public';
let cachedVersion = 0;
let cachedCatalog = null;

export async function getCatalog() {
  const v = cachedVersion ? `?v=${cachedVersion}` : '';
  const r = await fetch(`${BASE}/catalog.php${v}`, { credentials: 'include' });
  if (!r.ok) throw new Error(`catalog ${r.status}`);
  const data = await r.json();
  if (data.unchanged && cachedCatalog) return cachedCatalog;
  cachedVersion = data.version;
  cachedCatalog = data;
  return data;
}

export async function priceQuote(payload) {
  const r = await fetch(`${BASE}/quote.php`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error((await r.json()).error || 'quote failed');
  return r.json();
}

export async function sendCustomRequest(payload) {
  const r = await fetch(`${BASE}/custom-request.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error((await r.json()).error || 'request failed');
  return r.json();
}

export async function adminLogin(username, password) {
  const r = await fetch(`${BASE}/admin/login.php`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!r.ok) throw new Error((await r.json()).error || 'login failed');
  return r.json();
}
export async function adminLogout() {
  await fetch(`${BASE}/admin/logout.php`, { method: 'POST', credentials: 'include' });
}
export async function adminMe() {
  const r = await fetch(`${BASE}/admin/auth.php`, { credentials: 'include' });
  if (r.status === 401) return null;
  return r.json();
}
export async function adminPatchItem(id, price) {
  const r = await fetch(`${BASE}/admin/items.php`, {
    method: 'PATCH', credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, price }),
  });
  if (!r.ok) throw new Error((await r.json()).error || 'update failed');
  return r.json();
}
export async function adminPatchBundle(id, price) {
  const r = await fetch(`${BASE}/admin/bundles.php`, {
    method: 'PATCH', credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, price }),
  });
  if (!r.ok) throw new Error((await r.json()).error || 'update failed');
  return r.json();
}
