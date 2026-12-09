import { handlePanel, hooks, loadWorkerConfig } from './server.mjs';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import * as A from './accounts.mjs';
import * as P from './pages.mjs';
import { addClientIcons } from './client-icons.mjs';

const uuidRule = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const USER_TTL = 7 * 86400, ADMIN_TTL = 12 * 3600;
const adminUuid = () => String(process.env.ADMIN_UUID || '').trim().toLowerCase();
const logo = await readFile(new URL('./logo.svg', import.meta.url));
// 客户端图标：src/icons 里的 PNG，按文件名白名单提供
const iconFiles = new Map();
for (const name of ['clash', 'stash', 'surge', 'sing-box', 'loon', 'quantumult-x', 'v2ray', 'v2rayng', 'nekoray', 'shadowrocket']) {
  try { iconFiles.set(name, await readFile(new URL('./icons/' + name + '.png', import.meta.url))); } catch {}
}
const html = (body, status = 200, headers = {}) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', ...headers } });
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers });
const fail = error => json({ success: false, message: error instanceof A.AppError ? error.message : '服务暂时不可用，请稍后重试' }, error.status || 500);
const redirect = (to, headers = {}) => new Response(null, { status: 302, headers: { Location: to, ...headers } });
const notFound = () => new Response('Not Found', { status: 404 });
const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// 只允许同站点发起的写请求，配合 SameSite=Strict 防跨站伪造。
function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || new URL(origin).host === new URL(request.url).host;
}
async function body(request) { try { const d = await request.json(); return d && typeof d === 'object' ? d : {}; } catch { return {}; } }

async function session(request) {
  try {
    const data = A.readToken('user', A.cookies(request).cf_session);
    if (!data) return null;
    const user = await A.getUser(data.u);
    if (!user || !A.usable(user) || user.sv !== data.v) return null;
    return user;
  } catch { return null; }
}
function adminSession(request) {
  try { return !!A.readToken('admin', A.cookies(request).cf_admin); } catch { return false; }
}
const setSession = user => ({ 'Set-Cookie': A.cookieHeader('cf_session', A.makeToken('user', { u: user.uuid, v: user.sv }, USER_TTL), USER_TTL) });

// ---- 用户的订阅配置：以管理员的全局配置为底，只允许覆盖白名单里的字段 ----
const HIDDEN = ['s', 'tp', 'd', 'p', 'ae', 'homepage'];
let baseCache = { until: 0, value: null };
async function baseConfig(workerBase) {
  if (baseCache.until > Date.now()) return baseCache.value;
  const value = await loadWorkerConfig(workerBase, adminUuid());
  baseCache = { until: Date.now() + 30000, value };
  return value;
}
hooks.loadConfig = async (workerBase, uuid) => {
  if (uuid === adminUuid()) return null;
  const user = await A.getUser(uuid);
  if (!A.usable(user)) throw Object.assign(new Error('账号不可用或已被封禁'), { status: 403, upstreamStatus: 404 });
  const config = { ...(await baseConfig(workerBase)) };
  for (const key of HIDDEN) delete config[key];
  return { ...config, ...(await A.getUserConfig(uuid)), uuid, kvEnabled: true };
};

async function userApi(request, user, suffix) {
  if (suffix === '/api/config' && request.method === 'GET') return json(await hooks.loadConfig(process.env.w, user.uuid));
  if (suffix === '/api/config' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ success: false, message: '来源不合法' }, 403);
    try {
      await A.saveUserConfig(user.uuid, await body(request));
      return json({ success: true, message: '配置已保存', config: await hooks.loadConfig(process.env.w, user.uuid) });
    } catch (error) { return fail(error); }
  }
  if (suffix === '/region' || suffix === '/test-api') return json({ region: 'CF', detectionMethod: '官方直连', manualRegion: '', ci: '', timestamp: new Date().toISOString() });
  return json({ success: false, message: '此接口不对普通用户开放' }, 403);
}

async function adminApi(request, path) {
  if (!adminSession(request)) return notFound();
  if (request.method !== 'GET' && !sameOrigin(request)) return json({ success: false, message: '来源不合法' }, 403);
  try {
    if (path === 'users' && request.method === 'GET') return json({ success: true, users: await A.listUsers() });
    if (path === 'users' && request.method === 'POST') {
      const d = await body(request);
      const user = await A.createUser({ name: String(d.name || ''), password: String(d.password || ''), admin: true, days: d.days });
      return json({ success: true, user: A.publicUser(user) });
    }
    let m = path.match(/^users\/([0-9a-f-]{36})$/);
    if (m && request.method === 'POST') { const d = await body(request); return json({ success: true, user: await A.adminUpdate(m[1], String(d.action), d.value) }); }
    if (path === 'invites' && request.method === 'GET') return json({ success: true, invites: await A.listInvites() });
    if (path === 'invites' && request.method === 'POST') { const d = await body(request); return json({ success: true, codes: await A.createInvites(d.count, d.days, d.note, d.max === undefined ? 1 : d.max, d.code) }); }
    m = path.match(/^invites\/([A-Za-z0-9]+)$/);
    if (m && request.method === 'DELETE') { await A.deleteInvite(m[1]); return json({ success: true }); }
    return notFound();
  } catch (error) { return fail(error); }
}

async function authRoutes(request, url) {
  const post = request.method === 'POST';
  if (post && !sameOrigin(request)) return json({ success: false, message: '来源不合法' }, 403);
  const ip = A.clientIp(request);
  try {
    if (url.pathname === '/auth/login' && post) {
      const d = await body(request); const limits = A.loginLimits(ip, String(d.name || ''));
      await A.assertNotLocked(limits);
      try { const user = await A.authenticate(String(d.name || ''), String(d.password || '')); await A.clearFailures(limits.slice(1)); return json({ success: true, redirect: '/' }, 200, setSession(user)); }
      catch (error) { if (error.status === 401) await A.recordFailure(limits); throw error; }
    }
    if (url.pathname === '/auth/register' && post) {
      const d = await body(request); const limits = A.registerLimits(ip);
      await A.assertNotLocked(limits); await A.recordFailure(limits);
      if (d.password !== d.password2) throw new A.AppError('两次输入的密码不一致');
      const user = await A.createUser({ name: String(d.name || ''), password: String(d.password || ''), inviteCode: d.inviteCode });
      return json({ success: true, redirect: '/' }, 200, setSession(user));
    }
    if (url.pathname === '/auth/logout' && post) return json({ success: true }, 200, { 'Set-Cookie': A.cookieHeader('cf_session', '', 0) });
    if (url.pathname === '/auth/logout-all' && post) {
      const user = await session(request); if (!user) throw new A.AppError('请先登录', 401);
      await A.logoutAll(user.uuid);
      return json({ success: true }, 200, { 'Set-Cookie': A.cookieHeader('cf_session', '', 0) });
    }
    if (url.pathname === '/auth/password' && post) {
      const user = await session(request); if (!user) throw new A.AppError('请先登录', 401);
      const d = await body(request); const limits = A.loginLimits(ip, user.name);
      await A.assertNotLocked(limits);
      try { await A.changePassword(user.uuid, String(d.oldPassword || ''), String(d.newPassword || '')); }
      catch (error) { if (error.status === 401) await A.recordFailure(limits); throw error; }
      return json({ success: true, redirect: '/login' }, 200, { 'Set-Cookie': A.cookieHeader('cf_session', '', 0) });
    }
  } catch (error) { return fail(error); }
  return notFound();
}

async function adminRoutes(request, url) {
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/administrator' && request.method === 'GET') return html(adminSession(request) ? P.adminPage(adminUuid()) : P.adminLoginPage());
  if (path === '/administrator/login' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ success: false, message: '来源不合法' }, 403);
    const limits = A.adminLimits(A.clientIp(request));
    try {
      await A.assertNotLocked(limits);
      const d = await body(request);
      const okUser = safeEqual(d.name || '', process.env.ADMIN_USER || '\0'), okPass = safeEqual(d.password || '', process.env.ADMIN_PASSWORD || '\0');
      if (!process.env.ADMIN_USER || !process.env.ADMIN_PASSWORD) throw new A.AppError('服务器未设置 ADMIN_USER / ADMIN_PASSWORD', 503);
      if (!okUser || !okPass) { await A.recordFailure(limits); throw new A.AppError('账号或密码错误', 401); }
      await A.clearFailures(limits);
      return json({ success: true }, 200, { 'Set-Cookie': A.cookieHeader('cf_admin', A.makeToken('admin', { a: 1 }, ADMIN_TTL), ADMIN_TTL) });
    } catch (error) { return fail(error); }
  }
  if (path === '/administrator/logout' && request.method === 'POST') return json({ success: true }, 200, { 'Set-Cookie': A.cookieHeader('cf_admin', '', 0) });
  if (path.startsWith('/administrator/api/')) return adminApi(request, path.slice('/administrator/api/'.length));
  return notFound();
}

export async function handleApp(request) {
  const url = new URL(request.url);
  const p = url.pathname;
  const icon = p.match(/^\/icons\/([a-z0-9-]+)\.png$/);
  if (icon) return iconFiles.has(icon[1]) ? new Response(iconFiles.get(icon[1]), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } }) : notFound();
  if (p === '/logo.svg') return new Response(logo, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' } });
  if (p === '/health' || p.startsWith('/fonts/') || p.startsWith('/preferred/') || p === '/rules-license') return handlePanel(request);
  if (p === '/administrator' || p.startsWith('/administrator/')) return adminRoutes(request, url);
  if (p.startsWith('/auth/')) return authRoutes(request, url);
  if (!process.env.w || !adminUuid()) return html('服务器未设置 w / ADMIN_UUID 环境变量', 503);

  if (p === '/login' || p === '/register') {
    if (await session(request)) return redirect('/');
    return html(p === '/login' ? P.loginPage() : P.registerPage(process.env.OPEN_REGISTRATION !== 'yes'));
  }
  const user = await session(request);
  if (p === '/account') return user ? html(P.accountPage(user, url.origin)) : redirect('/login');
  if (p === '/') return user ? redirect('/' + user.uuid) : redirect('/login');

  // 优选探测：必须登录，且只能代表自己的 UUID
  if (p === '/api/preferred/probe' || p === '/api/preferred/list') {
    if (!user) return json({ success: false, message: '请先登录' }, 401);
    const text = await request.text();
    let d; try { d = JSON.parse(text); } catch { d = {}; }
    if (String(d.uuid || '').toLowerCase() !== user.uuid) return json({ success: false, message: '无权操作' }, 403);
    return handlePanel(new Request(request.url, { method: 'POST', headers: request.headers, body: text }));
  }

  const m = p.match(/^\/([0-9a-f-]{36})(\/.*)?$/i);
  if (!m || !uuidRule.test(m[1].toLowerCase())) return notFound();   // 同时关闭了旧的 /panel、/sub?uuid=、/worker-api/ 入口
  const id = m[1].toLowerCase(), rest = (m[2] || '').replace(/\/+$/, '');

  if (id === adminUuid()) {                       // 管理员的全局配置面板：原版功能，需管理员会话
    if (!adminSession(request)) return notFound();
    const response = await handlePanel(request);
    if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
    let text = addClientIcons(await response.text()).replace('</head>', P.adminChromeCss + '</head>').replace(/<title>[\s\S]*?<\/title>/, '<title>订阅中心(管理员)</title>');
    const slot = /(<nav class="cp-tabs"[^>]*>\s*<div class="cp-tabs-inner">[\s\S]*?)(<\/div>\s*<\/nav>)/;
    if (slot.test(text)) text = text.replace(slot, (_m, x, y) => x + P.adminChip + y);
    return new Response(text, { status: response.status, headers: response.headers });
  }
  if (rest === '/sub') return handlePanel(request);  // 订阅链接：UUID 即令牌，客户端无需登录；封禁后自动失效
  if (!user || user.uuid !== id) return user ? redirect('/' + user.uuid) : redirect('/login');
  if (rest === '') {
    const response = await handlePanel(request);
    if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
    let text = addClientIcons(await response.text());
    // 把“当前账号 / 账号管理 / 退出登录”放进页面顶部目录栏的右侧；页面结构变了找不到位置时，退回悬浮小条。
    const slot = /(<nav class="cp-tabs"[^>]*>\s*<div class="cp-tabs-inner">[\s\S]*?)(<\/div>\s*<\/nav>)/;
    text = text.replace('</head>', P.userChromeCss + '</head>');
    text = slot.test(text) ? text.replace(slot, (_m, a, b) => a + P.userChip(user) + b) : text.replace('</body>', P.userBar + '</body>');
    return new Response(text, { status: response.status, headers: response.headers });
  }
  return userApi(request, user, rest);
}
