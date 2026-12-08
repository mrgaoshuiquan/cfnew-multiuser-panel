import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { kvGet, kvPut, kvDelete, kvKeys, kvGetMany } from './kv.mjs';

const scrypt = promisify(scryptCallback);
export const USER_EDITABLE = ['yx', 'yxURL', 'yxby', 'ipv4', 'ipv6', 'ispMobile', 'ispUnicom', 'ispTelecom', 'scu', 'ev', 'et', 'ex', 'alpn', 'qj', 'epd', 'epi', 'egi', 'ena'];
const nameRule = /^[a-zA-Z0-9_-]{3,24}$/;
const uuidRule = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class AppError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }

// ---------- 密码 ----------
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 32, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('base64') + '$' + hash.toString('base64');
}
export async function verifyPassword(password, stored) {
  const [kind, saltText, hashText] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !saltText || !hashText) return false;
  const expected = Buffer.from(hashText, 'base64');
  const actual = await scrypt(password, Buffer.from(saltText, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new AppError('密码长度需为 8 到 128 位');
}
export function checkName(name) {
  if (typeof name !== 'string' || !nameRule.test(name)) throw new AppError('用户名只能用字母、数字、下划线、短横线，长度 3 到 24 位');
}

// ---------- 会话（签名 Cookie，不依赖服务器内存） ----------
function secret() {
  const value = String(process.env.SESSION_SECRET || '');
  if (value.length < 24) throw new AppError('服务器未设置 SESSION_SECRET（至少 24 位随机字符）', 503);
  return value;
}
const sign = (scope, payload) => createHmac('sha256', secret() + ':' + scope).update(payload).digest('base64url');
export function makeToken(scope, data, ttlSeconds) {
  const payload = Buffer.from(JSON.stringify({ ...data, e: Date.now() + ttlSeconds * 1000 })).toString('base64url');
  return payload + '.' + sign(scope, payload);
}
export function readToken(scope, token) {
  const [payload, signature] = String(token || '').split('.');
  if (!payload || !signature) return null;
  const expected = sign(scope, payload);
  if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.e > Date.now() ? data : null; } catch { return null; }
}
export function cookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') || '').split(';')) { const index = part.indexOf('='); if (index > 0) out[part.slice(0, index).trim()] = part.slice(index + 1).trim(); }
  return out;
}
export function cookieHeader(name, value, maxAgeSeconds) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

// ---------- 限速（失败次数锁定，存在 KV，换浏览器、清缓存都绕不过） ----------
const memoryLimits = new Map();
export function clientIp(request) {
  const forwarded = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
  return forwarded.split(',')[0].trim() || 'unknown';
}
async function readLimit(key) {
  const local = memoryLimits.get(key);
  if (local && local.until > Date.now()) return local;
  try {
    const remote = await kvGet('rl:' + key);
    if (remote && remote.until > Date.now()) { memoryLimits.set(key, remote); return remote; }
  } catch {}
  return null;
}
export async function assertNotLocked(keys) {
  for (const key of keys) {
    const state = await readLimit(key.name);
    if (state && state.n >= key.max) throw new AppError('尝试次数过多，请 ' + Math.ceil((state.until - Date.now()) / 60000) + ' 分钟后再试', 429);
  }
}
export async function recordFailure(keys) {
  for (const key of keys) {
    const state = (await readLimit(key.name)) || { n: 0, until: Date.now() + key.windowSeconds * 1000 };
    state.n += 1;
    memoryLimits.set(key.name, state);
    if (memoryLimits.size > 5000) memoryLimits.delete(memoryLimits.keys().next().value);
    try { await kvPut('rl:' + key.name, state, Math.max(60, Math.ceil((state.until - Date.now()) / 1000))); } catch {}
  }
}
export async function clearFailures(keys) {
  for (const key of keys) { memoryLimits.delete(key.name); try { await kvDelete('rl:' + key.name); } catch {} }
}
export const loginLimits = (ip, name) => [
  { name: 'login-ip:' + ip, max: 30, windowSeconds: 900 },
  ...(name ? [{ name: 'login-user:' + name.toLowerCase(), max: 5, windowSeconds: 900 }] : []),
];
export const adminLimits = ip => [{ name: 'admin-ip:' + ip, max: 5, windowSeconds: 1800 }];
export const registerLimits = ip => [{ name: 'register-ip:' + ip, max: 10, windowSeconds: 3600 }];

// ---------- 用户 ----------
const trojanHash = uuid => createHash('sha224').update(uuid).digest('hex');
const userCache = new Map();
export function usable(user) { return !!user && user.status === 'active' && (!user.expire || user.expire > Date.now()); }
export async function getUser(uuid, { fresh = false } = {}) {
  if (!uuidRule.test(uuid)) return null;
  const cached = userCache.get(uuid);
  if (!fresh && cached && cached.until > Date.now()) return cached.user;
  const user = await kvGet('user:' + uuid);
  userCache.set(uuid, { user, until: Date.now() + 10000 });
  if (userCache.size > 2000) userCache.delete(userCache.keys().next().value);
  return user;
}
async function saveUser(user) { await kvPut('user:' + user.uuid, user); userCache.delete(user.uuid); }
export const publicUser = user => { const { pass, ...rest } = user; return rest; };

async function findByName(name) {
  const uuid = await kvGet('name:' + name.toLowerCase());
  return typeof uuid === 'string' ? getUser(uuid, { fresh: true }) : null;
}

export async function createUser({ name, password, inviteCode, admin = false, days = 0 }) {
  checkName(name); checkPassword(password);
  const lname = name.toLowerCase();
  if (await kvGet('name:' + lname)) throw new AppError('用户名已被占用');
  let invite = null;
  if (!admin) {
    if (process.env.OPEN_REGISTRATION !== 'yes') {
      const code = String(inviteCode || '').trim();
      if (!/^[A-Za-z0-9]{4,64}$/.test(code)) throw new AppError('邀请码无效');
      invite = await kvGet('invite:' + code);
      // max=0 表示不限次数；老数据没有 max 字段时按一次性处理
      const max = invite ? (invite.max === undefined ? 1 : invite.max) : 1;
      const used = invite ? (invite.used ?? (invite.usedBy ? 1 : 0)) : 0;
      if (!invite || (max > 0 && used >= max) || (invite.expire && invite.expire < Date.now())) throw new AppError('邀请码无效或已用完');
      invite.code = code; invite.max = max; invite.used = used;
    }
  }
  const uuid = randomUUID();
  const days2 = Number(days) > 0 ? Number(days) : invite?.days > 0 ? invite.days : 0;
  const user = { uuid, name, pass: await hashPassword(password), status: 'active', created: Date.now(), expire: days2 ? Date.now() + days2 * 86400000 : 0, sv: 1 };
  await kvPut('name:' + lname, uuid);
  await kvPut('user:' + uuid, user);
  await kvPut('th:' + trojanHash(uuid), uuid);
  if (invite) {
    const { code, ...rest } = invite;
    await kvPut('invite:' + code, { ...rest, used: invite.used + 1, lastUsedBy: name, lastUsedAt: Date.now() });
  }
  return user;
}

export async function authenticate(name, password) {
  const user = typeof name === 'string' && nameRule.test(name) ? await findByName(name) : null;
  // 用户不存在也做一次哈希计算，避免通过响应时间判断用户名是否存在。
  const ok = await verifyPassword(String(password || ''), user?.pass || 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=');
  if (!user || !ok) throw new AppError('用户名或密码错误', 401);
  if (user.status === 'banned') throw new AppError('账号已被封禁，请联系管理员', 403);
  if (!usable(user)) throw new AppError('账号已到期，请联系管理员', 403);
  user.lastLogin = Date.now();
  await saveUser(user);
  return user;
}

export async function changePassword(uuid, oldPassword, newPassword) {
  checkPassword(newPassword);
  const user = await getUser(uuid, { fresh: true });
  if (!user || !(await verifyPassword(String(oldPassword || ''), user.pass))) throw new AppError('原密码错误', 401);
  user.pass = await hashPassword(newPassword); user.sv = (user.sv || 1) + 1;
  await saveUser(user);
  return user;
}

export async function logoutAll(uuid) {
  const user = await getUser(uuid, { fresh: true });
  if (!user) throw new AppError('用户不存在', 404);
  user.sv = (user.sv || 1) + 1;
  await saveUser(user);
}

export async function listUsers() {
  const keys = await kvKeys('user:');
  const values = await kvGetMany(keys);
  return [...values.values()].filter(Boolean).map(publicUser).sort((a, b) => b.created - a.created);
}

export async function adminUpdate(uuid, action, value) {
  const user = await getUser(uuid, { fresh: true });
  if (!user) throw new AppError('用户不存在', 404);
  if (action === 'ban') { user.status = 'banned'; user.sv = (user.sv || 1) + 1; }
  else if (action === 'unban') user.status = 'active';
  else if (action === 'password') { checkPassword(value); user.pass = await hashPassword(value); user.sv = (user.sv || 1) + 1; }
  else if (action === 'expire') { const days = Number(value); if (!Number.isFinite(days) || days < 0 || days > 36500) throw new AppError('天数无效'); user.expire = days ? Date.now() + days * 86400000 : 0; }
  else if (action === 'delete') {
    await Promise.all([kvDelete('user:' + uuid), kvDelete('th:' + trojanHash(uuid)), kvDelete('cfg:' + uuid), kvDelete('name:' + user.name.toLowerCase())]);
    userCache.delete(uuid);
    return null;
  } else if (action === 'resetuuid') {
    const next = randomUUID(), old = user.uuid;
    const cfg = await kvGet('cfg:' + old);
    const moved = { ...user, uuid: next, sv: (user.sv || 1) + 1 };
    await kvPut('user:' + next, moved);
    await kvPut('th:' + trojanHash(next), next);
    await kvPut('name:' + user.name.toLowerCase(), next);
    if (cfg) await kvPut('cfg:' + next, cfg);
    await Promise.all([kvDelete('user:' + old), kvDelete('th:' + trojanHash(old)), kvDelete('cfg:' + old)]);
    userCache.delete(old);
    return publicUser(moved);
  } else throw new AppError('未知操作');
  await saveUser(user);
  return publicUser(user);
}

// ---------- 每个用户自己的订阅设置 ----------
export async function getUserConfig(uuid) {
  const stored = await kvGet('cfg:' + uuid);
  const out = {};
  if (stored && typeof stored === 'object') for (const key of USER_EDITABLE) if (stored[key] !== undefined) out[key] = stored[key];
  return out;
}
export async function saveUserConfig(uuid, patch) {
  const current = await getUserConfig(uuid);
  for (const [key, value] of Object.entries(patch || {})) {
    if (!USER_EDITABLE.includes(key)) continue;
    if (value === '' || value === null) { delete current[key]; continue; }
    if (!['string', 'boolean', 'number'].includes(typeof value)) throw new AppError('配置格式无效');
    if (typeof value === 'string' && value.length > (key === 'yx' ? 262144 : 4096)) throw new AppError('配置字段过长：' + key, 413);
    current[key] = value;
  }
  await kvPut('cfg:' + uuid, current);
  return current;
}

// ---------- 邀请码 ----------
export async function createInvites(count, days, note, max = 1, customCode = '') {
  const limit = Math.floor(Number(max));
  if (!Number.isFinite(limit) || limit < 0 || limit > 1000000) throw new AppError('可用次数无效（0 表示不限次数）');
  const record = () => ({ created: Date.now(), days: Number(days) > 0 ? Number(days) : 0, note: String(note || '').slice(0, 60), max: limit, used: 0 });
  const custom = String(customCode || '').trim();
  if (custom) {   // 自定义邀请码，例如 VIP888
    if (!/^[A-Za-z0-9]{4,64}$/.test(custom)) throw new AppError('自定义邀请码只能用字母和数字，4 到 64 位');
    if (await kvGet('invite:' + custom)) throw new AppError('这个邀请码已存在');
    await kvPut('invite:' + custom, record());
    return [custom];
  }
  const n = Math.min(Math.max(Math.floor(Number(count) || 1), 1), 200);
  const out = [];
  for (let i = 0; i < n; i++) {
    const code = randomBytes(9).toString('base64url').replace(/[^A-Za-z0-9]/g, 'x').slice(0, 12);
    await kvPut('invite:' + code, record());
    out.push(code);
  }
  return out;
}
export async function listInvites() {
  const keys = await kvKeys('invite:');
  const values = await kvGetMany(keys);
  return keys.map(key => ({ code: key.slice(7), ...(values.get(key) || {}) })).sort((a, b) => (b.created || 0) - (a.created || 0));
}
export const deleteInvite = code => kvDelete('invite:' + String(code).replace(/[^A-Za-z0-9]/g, ''));
