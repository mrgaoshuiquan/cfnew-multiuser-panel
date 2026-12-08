// Cloudflare KV 的 REST 客户端。账号、邀请码、用户配置和限速记录都存在这里，
// 与 Worker 绑定的是同一个 KV 空间，所以封禁后 Worker 能直接读到。
// 本地测试可设 CFNEW_MEMORY_KV=yes 改用内存（重启即丢，不要用于正式环境）。
const memory = new Map();

function api() {
  const account = String(process.env.CF_ACCOUNT_ID || '').trim();
  const namespace = String(process.env.CF_KV_NAMESPACE_ID || '').trim();
  const token = String(process.env.CF_API_TOKEN || '').trim();
  if (!account || !namespace || !token) throw new Error('未配置 CF_ACCOUNT_ID / CF_KV_NAMESPACE_ID / CF_API_TOKEN');
  return { base: `https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces/${namespace}`, token };
}

const useMemory = () => process.env.CFNEW_MEMORY_KV === 'yes';

async function call(path, init = {}) {
  const { base, token } = api();
  const response = await fetch(base + path, { ...init, headers: { Authorization: 'Bearer ' + token, ...(init.headers || {}) }, signal: AbortSignal.timeout(10000) });
  return response;
}

export async function kvGet(key) {
  if (useMemory()) { const item = memory.get(key); if (!item || (item.exp && item.exp < Date.now())) return null; return JSON.parse(item.value); }
  const response = await call('/values/' + encodeURIComponent(key));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('读取 KV 失败（HTTP ' + response.status + '）');
  const text = await response.text();
  try { return JSON.parse(text); } catch { return null; }
}

export async function kvPut(key, value, ttlSeconds) {
  if (useMemory()) { memory.set(key, { value: JSON.stringify(value), exp: ttlSeconds ? Date.now() + ttlSeconds * 1000 : 0 }); return; }
  const query = ttlSeconds ? '?expiration_ttl=' + Math.max(60, Math.floor(ttlSeconds)) : '';
  const response = await call('/values/' + encodeURIComponent(key) + query, { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(value) });
  if (!response.ok) throw new Error('写入 KV 失败（HTTP ' + response.status + '）');
}

export async function kvDelete(key) {
  if (useMemory()) { memory.delete(key); return; }
  const response = await call('/values/' + encodeURIComponent(key), { method: 'DELETE' });
  if (!response.ok && response.status !== 404) throw new Error('删除 KV 失败（HTTP ' + response.status + '）');
}

export async function kvKeys(prefix) {
  if (useMemory()) return [...memory.entries()].filter(([k, v]) => k.startsWith(prefix) && (!v.exp || v.exp > Date.now())).map(([k]) => k);
  const names = []; let cursor = '';
  do {
    const response = await call('/keys?limit=1000&prefix=' + encodeURIComponent(prefix) + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    if (!response.ok) throw new Error('列出 KV 失败（HTTP ' + response.status + '）');
    const data = await response.json();
    names.push(...data.result.map(item => item.name));
    cursor = data.result_info?.cursor || '';
  } while (cursor);
  return names;
}

// 批量读取：一次最多 100 个键，比逐个读取快很多。
export async function kvGetMany(keys) {
  const out = new Map();
  if (useMemory()) { for (const key of keys) out.set(key, await kvGet(key)); return out; }
  for (let i = 0; i < keys.length; i += 100) {
    const chunk = keys.slice(i, i + 100);
    const response = await call('/bulk/get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: chunk, type: 'json' }) });
    if (response.ok) {
      const data = await response.json();
      const values = data.result?.values || {};
      for (const key of chunk) out.set(key, values[key] ?? null);
    } else {
      for (const key of chunk) out.set(key, await kvGet(key));
    }
  }
  return out;
}
