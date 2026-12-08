// 登录、注册、账号、管理后台页面。样式自带，跟随系统深浅色。
// 想换 logo：直接替换 src/logo.svg 即可。想改页面名称：改下面的 NAME。
const LOGO = '/logo.svg';
const NAME = '订阅面板';
// 登录、注册页的随机背景图接口。留空（''）就不加载图片，只显示深色底图。
const BG_API = 'https://www.loliapi.com/acg/';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const css = `
@font-face{font-family:Geist;src:url(/fonts/geist.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Geist Mono";src:url(/fonts/geist-mono.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{--paper:#f3f5f4;--panel:#fff;--sunk:#eaeeec;--line:#d9e0dd;--ink:#0e1b26;--mut:#5b6a72;--accent:#0b7a75;--accent-ink:#fff;--accent-soft:#dff1ef;--bad:#bf3a2d;--bad-soft:#fbe9e6;--warn:#a96a0c;--warn-soft:#fbf0dc;--side:#0e1b26;--side-ink:#e8f0ef;--side-mut:#8fa5a8;--shadow:0 1px 2px rgba(14,27,38,.06),0 8px 24px rgba(14,27,38,.06)}
@media(prefers-color-scheme:dark){:root{--paper:#0a1117;--panel:#111b23;--sunk:#0d151c;--line:#22313a;--ink:#e8f0f1;--mut:#8da1a9;--accent:#3cc4ba;--accent-ink:#04211f;--accent-soft:#10312f;--bad:#f07167;--bad-soft:#35191a;--warn:#e6b450;--warn-soft:#33270d;--side:#070d12;--shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.35)}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.65 Geist,-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-underline-offset:3px}a:hover{text-decoration-thickness:2px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}
code,.mono{font-family:"Geist Mono",ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}

/* ---- 登录 / 注册 ---- */
.split{min-height:100vh;display:grid;grid-template-columns:minmax(320px,5fr) minmax(360px,6fr)}
.side{position:relative;overflow:hidden;background:var(--side);color:var(--side-ink);padding:44px 48px;display:flex;flex-direction:column;justify-content:space-between}
.side .logo{display:flex;align-items:center;gap:12px;font-weight:600;font-size:17px;letter-spacing:.01em;position:relative;z-index:1}
.side .logo img{width:36px;height:36px;border-radius:9px;object-fit:contain;background:rgba(255,255,255,.06);padding:3px}
.side h2{font-size:30px;line-height:1.3;font-weight:600;margin:0 0 12px;max-width:14em;position:relative;z-index:1;letter-spacing:-.01em}
.side p{margin:0;color:var(--side-mut);max-width:24em;position:relative;z-index:1}
.side svg{position:absolute;right:-60px;bottom:-40px;width:130%;max-width:760px;opacity:.9;pointer-events:none}
.stage{display:flex;align-items:center;justify-content:center;padding:40px 24px}
.form{width:100%;max-width:360px}
.form h1{font-size:26px;line-height:1.3;margin:0 0 6px;font-weight:650;letter-spacing:-.01em}
.form .sub{color:var(--mut);margin:0 0 26px}
.field{margin-bottom:16px}.field label{display:block;font-size:13.5px;font-weight:500;margin-bottom:6px}
.field .hint{font-size:12.5px;color:var(--mut);margin-top:5px}
.input{position:relative}
input,select{width:100%;height:44px;padding:0 13px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);font:inherit;transition:border-color .15s,box-shadow .15s}
input::placeholder{color:color-mix(in srgb,var(--mut) 65%,transparent)}
input:hover{border-color:color-mix(in srgb,var(--ink) 30%,var(--line))}
input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}
.input input{padding-right:58px}
.peek{position:absolute;right:6px;top:6px;height:32px;padding:0 10px;border:0;background:transparent;color:var(--mut);border-radius:7px;font-size:13px;cursor:pointer}.peek:hover{color:var(--ink);background:var(--sunk)}
button{font:inherit;cursor:pointer}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 15px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--ink);text-decoration:none;font-weight:500;transition:background .15s,border-color .15s}
.btn:hover{background:var(--sunk)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.btn.primary:hover{filter:brightness(1.07);background:var(--accent)}
.btn.danger{color:var(--bad)}.btn.danger.fill{background:var(--bad);border-color:var(--bad);color:#fff}
.btn.block{width:100%;height:46px;font-size:15px;margin-top:8px}
.btn.sm{height:30px;padding:0 10px;font-size:13px;border-radius:7px}
.btn:disabled{opacity:.55;cursor:not-allowed}
.note{min-height:22px;margin-top:14px;font-size:14px;color:var(--bad)}.note.ok{color:var(--accent)}
.alt{margin-top:22px;color:var(--mut);font-size:14px}
@media(max-width:820px){.split{grid-template-columns:1fr;grid-template-rows:auto 1fr}.side{padding:22px 22px 24px;min-height:0}.side h2,.side p,.side svg{display:none}.stage{align-items:flex-start;padding-top:34px}}

/* ---- 带背景图的登录 / 注册页 ---- */
body.auth{min-height:100vh;background:#0e1b26;color:var(--ink)}
.auth .fall{position:fixed;inset:0;overflow:hidden;pointer-events:none}.auth .fall svg{position:absolute;right:-80px;bottom:-60px;width:min(1100px,140vw);opacity:.85}
.auth .bg{position:fixed;inset:0;background:center/cover no-repeat;opacity:0;transform:scale(1.03);transition:opacity 1s ease,transform 6s ease}.auth .bg.on{opacity:1;transform:scale(1)}
.auth .veil{position:fixed;inset:0;background:linear-gradient(180deg,rgba(6,12,18,.45),rgba(6,12,18,.12) 40%,rgba(6,12,18,.5))}
.auth .brandbar{position:fixed;top:0;left:0;right:0;display:flex;align-items:center;gap:12px;padding:22px 28px;color:#fff;font-weight:650;font-size:17px;text-shadow:0 1px 12px rgba(0,0,0,.45);z-index:2}
.auth .brandbar img{width:34px;height:34px;border-radius:9px;object-fit:contain;background:rgba(255,255,255,.14);padding:3px}
.auth .center{position:relative;z-index:1;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:84px 18px 70px}
.auth .glass{width:100%;max-width:400px;padding:34px 32px 30px;border-radius:20px;background:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.45);box-shadow:0 24px 70px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3)}
@media(prefers-color-scheme:dark){.auth .glass{background:rgba(12,20,28,.74);border-color:rgba(255,255,255,.12)}}
.auth .foot{position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:flex-end;align-items:center;gap:14px;padding:16px 24px;color:rgba(255,255,255,.75);font-size:12.5px;text-shadow:0 1px 8px rgba(0,0,0,.5);z-index:2}
.auth .foot button{border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.14);color:#fff;border-radius:99px;padding:5px 14px;font-size:13px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.auth .foot button:hover{background:rgba(255,255,255,.26)}
.auth .note{min-height:0;margin-top:10px}.auth .note:empty{margin:0}
@media(max-width:520px){.auth .glass{padding:28px 22px 24px}.auth .brandbar{padding:18px 20px}}

/* ---- 账号中心 ---- */
.auth .glass.wide{max-width:560px;padding:28px 30px 24px}
.me{display:flex;align-items:center;gap:14px;margin-bottom:6px}
.me .av{width:54px;height:54px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-size:22px;font-weight:650;flex:none}
.me h1{margin:0;font-size:22px}.me .dot{font-size:13.5px;color:var(--mut)}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;margin:18px 0 4px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--line)}
.facts div{background:color-mix(in srgb,var(--panel) 70%,transparent);padding:11px 14px}.facts small{display:block;color:var(--mut);font-size:12.5px}.facts b{font-size:14.5px;font-weight:600}
.sec{margin-top:22px;padding-top:20px;border-top:1px solid var(--line)}.sec h2{margin:0 0 4px;font-size:16px}.sec>p{margin:0 0 14px;color:var(--mut);font-size:13.5px}
.copyrow{display:flex;gap:8px;margin-bottom:10px}.copyrow input{flex:1;min-width:0;font-family:"Geist Mono",ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}
.copyrow .btn{height:44px}
.links{margin-top:20px;display:flex;justify-content:space-between;font-size:14px}
@media(max-width:520px){.facts{grid-template-columns:1fr}.auth .glass.wide{padding:22px 18px}}

/* ---- 管理后台 ---- */
.wrap{max-width:1180px;margin:0 auto;padding:0 20px 60px}
.top{display:flex;align-items:center;gap:12px;height:68px}
.top .logo{display:flex;align-items:center;gap:11px;font-weight:650;font-size:17px}.top .logo img{width:30px;height:30px;border-radius:8px;object-fit:contain}
.grow{flex:1}
.stats{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--line);border-radius:14px;background:var(--panel);margin:6px 0 26px;overflow:hidden}
.stat{padding:16px 20px;border-right:1px solid var(--line)}.stat:last-child{border-right:0}
.stat b{display:block;font-size:28px;line-height:1.15;font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.02em}.stat span{color:var(--mut);font-size:13px}
.stat.bad b{color:var(--bad)}.stat.warn b{color:var(--warn)}
.tabs{display:flex;gap:26px;border-bottom:1px solid var(--line);margin-bottom:18px}
.tabs button{border:0;background:none;padding:10px 0;color:var(--mut);font-weight:500;border-bottom:2px solid transparent;margin-bottom:-1px}
.tabs button[aria-selected=true]{color:var(--ink);border-color:var(--accent)}
.tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.tools input{width:260px;height:38px;border-radius:9px}
.seg{display:inline-flex;background:var(--sunk);border-radius:9px;padding:3px}.seg button{border:0;background:none;height:32px;padding:0 12px;border-radius:7px;color:var(--mut);font-size:13.5px;font-weight:500}.seg button[aria-pressed=true]{background:var(--panel);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.12)}
.table{border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:auto}
table{width:100%;border-collapse:collapse;font-size:14px;min-width:860px}
th{text-align:left;font-weight:500;color:var(--mut);font-size:13px;padding:11px 14px;border-bottom:1px solid var(--line);white-space:nowrap;background:color-mix(in srgb,var(--sunk) 55%,var(--panel))}
td{padding:12px 14px;border-bottom:1px solid var(--line);vertical-align:middle}tr:last-child td{border-bottom:0}
tbody tr:hover td{background:color-mix(in srgb,var(--sunk) 45%,transparent)}
.who{font-weight:600}.when{color:var(--mut);white-space:nowrap;font-variant-numeric:tabular-nums}
.dot{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}.dot::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent)}
.dot.banned::before{background:var(--bad)}.dot.expired::before{background:var(--warn)}
.uuid{display:inline-flex;align-items:center;gap:6px;color:var(--mut)}
.uuid button{border:0;background:none;color:var(--accent);font-size:12.5px;padding:2px 4px;border-radius:5px}.uuid button:hover{background:var(--accent-soft)}
.acts{display:flex;gap:6px;align-items:center;justify-content:flex-end}
details.more{position:relative}details.more summary{list-style:none;cursor:pointer}details.more summary::-webkit-details-marker{display:none}
.menu{position:absolute;right:0;top:34px;z-index:20;min-width:140px;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow);padding:5px}
.menu button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 11px;border-radius:6px;color:var(--ink);font-size:14px}.menu button:hover{background:var(--sunk)}.menu button.danger{color:var(--bad)}
.empty{padding:44px 20px;text-align:center;color:var(--mut)}
.panel{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:20px;margin-bottom:18px}
.panel h3{margin:0 0 4px;font-size:16px}.panel .sub{margin:0 0 16px;color:var(--mut);font-size:13.5px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;align-items:start}
.grid .field{margin:0}
.badge{display:inline-block;padding:1px 8px;border-radius:99px;font-size:12.5px;background:var(--sunk);color:var(--mut)}.badge.out{background:var(--bad-soft);color:var(--bad)}
.toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);opacity:0;pointer-events:none;background:var(--ink);color:var(--paper);padding:10px 16px;border-radius:10px;font-size:14px;transition:opacity .2s,transform .2s;z-index:100;max-width:90vw}
.toast.show{opacity:1;transform:translate(-50%,0)}.toast.bad{background:var(--bad);color:#fff}
dialog{border:1px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);padding:0;width:min(420px,calc(100vw - 32px));box-shadow:0 20px 60px rgba(0,0,0,.35)}
dialog::backdrop{background:rgba(6,12,18,.55)}
dialog form{padding:22px}dialog h3{margin:0 0 6px;font-size:18px}dialog .sub{margin:0 0 16px;color:var(--mut);font-size:14px}
dialog .row{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}
@media(max-width:700px){.stats{grid-template-columns:repeat(2,1fr)}.stat:nth-child(2){border-right:0}.stat:nth-child(-n+2){border-bottom:1px solid var(--line)}.tools input{width:100%}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const graphic = `<svg viewBox="0 0 700 520" fill="none" aria-hidden="true"><g stroke="#3cc4ba" stroke-opacity=".28" stroke-width="1.2"><path d="M80 420 230 300 390 340 520 190 660 230"/><path d="M230 300 270 150 430 90 520 190"/><path d="M390 340 470 460 610 430 660 230"/><path d="M80 420 170 500 470 460"/><path d="M270 150 120 170 80 420"/></g><g fill="#0e1b26" stroke="#3cc4ba" stroke-opacity=".55" stroke-width="1.5"><circle cx="80" cy="420" r="7"/><circle cx="230" cy="300" r="9"/><circle cx="390" cy="340" r="7"/><circle cx="270" cy="150" r="6"/><circle cx="430" cy="90" r="7"/><circle cx="470" cy="460" r="6"/><circle cx="610" cy="430" r="7"/><circle cx="660" cy="230" r="6"/><circle cx="120" cy="170" r="5"/><circle cx="170" cy="500" r="5"/></g><circle cx="520" cy="190" r="22" fill="#3cc4ba" fill-opacity=".12"/><circle cx="520" cy="190" r="9" fill="#3cc4ba"/></svg>`;

const head = title => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="color-scheme" content="light dark"><title>${esc(title)}</title><link rel="icon" href="${LOGO}"><style>${css}</style></head>`;

const field = (label, name, opts = {}) => `<div class="field"><label for="${name}">${label}</label><div class="input"><input id="${name}" name="${name}" type="${opts.type || 'text'}" ${opts.auto ? `autocomplete="${opts.auto}"` : ''} ${opts.req === false ? '' : 'required'} ${opts.min ? `minlength="${opts.min}"` : ''} ${opts.max ? `maxlength="${opts.max}"` : ''} ${opts.ph ? `placeholder="${esc(opts.ph)}"` : ''}>${opts.type === 'password' ? '<button type="button" class="peek" tabindex="-1" aria-label="显示或隐藏密码">显示</button>' : ''}</div>${opts.hint ? `<div class="hint">${opts.hint}</div>` : ''}</div>`;

const authScript = (endpoint, redirect, extra = '') => `<script>
document.querySelectorAll('.peek').forEach(b=>b.addEventListener('click',()=>{const i=b.previousElementSibling;const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'隐藏':'显示'}));
document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button.primary'),m=document.getElementById('m');m.className='note';m.textContent='';${extra}
b.disabled=true;const old=b.textContent;b.textContent='请稍候…';
try{const d=Object.fromEntries(new FormData(f));const r=await fetch('${endpoint}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json().catch(()=>({}));
if(!r.ok||!j.success){m.textContent=j.message||'请求失败，请稍后重试';b.disabled=false;b.textContent=old;return}location.href=j.redirect||'${redirect}'}catch{m.textContent='网络错误，请检查网络后重试';b.disabled=false;b.textContent=old}});
</script>`;

const authPage = ({ title, sub, body, endpoint, redirect, extra = '' }) => head(title) + `<body class="auth"><div class="fall">${graphic}</div><div class="bg" id="bg"></div><div class="veil"></div><header class="brandbar"><img src="${LOGO}" alt="">${esc(NAME)}</header><main class="center"><form class="form glass" id="f"><h1>${title}</h1><p class="sub">${sub}</p>${body}<div id="m" class="note" role="alert"></div></form></main>${authScript(endpoint, redirect, extra)}${BG_API ? bgScript : ''}</body></html>`;

const bgScript = `<script>
(()=>{const bg=document.getElementById('bg'),btn=document.getElementById('swap');let busy=false;
function load(){if(busy)return;busy=true;const im=new Image();im.referrerPolicy='no-referrer';
im.onload=()=>{bg.style.backgroundImage='url("'+im.src+'")';bg.classList.remove('on');void bg.offsetWidth;bg.classList.add('on');busy=false};
im.onerror=()=>{busy=false;if(btn){btn.textContent='加载失败，重试';}};
im.src=${JSON.stringify(BG_API)}+(${JSON.stringify(BG_API)}.includes('?')?'&':'?')+'t='+Date.now()}
if(btn)btn.addEventListener('click',()=>{btn.textContent='换一张';load()});load()})();
</script>`;

export function loginPage() {
  return authPage({
    title: '登录', sub: '使用你的账号进入面板。', endpoint: '/auth/login', redirect: '/',
    body: field('用户名', 'name', { auto: 'username' }) + field('密码', 'password', { type: 'password', auto: 'current-password' }) + '<button class="btn primary block">登录</button><p class="alt">没有账号？<a href="/register">用邀请码注册</a></p>',
  });
}
export function registerPage(needInvite) {
  return authPage({
    title: '注册', sub: needInvite ? '需要管理员发给你的邀请码。' : '创建一个新账号。', endpoint: '/auth/register', redirect: '/',
    extra: "if(f.password.value!==f.password2.value){m.textContent='两次输入的密码不一致';return}",
    body: field('用户名', 'name', { auto: 'username', min: 3, max: 24, hint: '3 到 24 位，可用字母、数字、下划线和短横线' }) + field('密码', 'password', { type: 'password', auto: 'new-password', min: 8, hint: '至少 8 位' }) + field('再次输入密码', 'password2', { type: 'password', auto: 'new-password', min: 8 }) + (needInvite ? field('邀请码', 'inviteCode', { auto: 'off' }) : '') + '<button class="btn primary block">注册</button><p class="alt">已有账号？<a href="/login">登录</a></p>',
  });
}
export function accountPage(user, origin) {
  const date = t => t ? new Date(t).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '–';
  const left = user.expire ? Math.max(Math.ceil((user.expire - Date.now()) / 86400000), 0) : 0;
  const expire = user.expire ? date(user.expire) : '长期有效', expireNote = user.expire ? '<small style="margin:2px 0 0">还剩 ' + left + ' 天</small>' : '';
  const last = user.lastLogin ? new Date(user.lastLogin).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '本次是首次登录';
  const initial = esc([...user.name][0] || '?').toUpperCase();
  const subUrl = origin + '/' + user.uuid + '/sub';
  return head('账号管理') + `<body class="auth"><div class="fall">${graphic}</div><div class="bg" id="bg"></div><div class="veil"></div><header class="brandbar"><img src="${LOGO}" alt="">${esc(NAME)}</header>
<main class="center"><div class="glass wide">
<div class="me"><span class="av" aria-hidden="true">${initial}</span><div><h1>${esc(user.name)}</h1><span class="dot">正常使用中</span></div></div>
<div class="facts"><div><small>注册时间</small><b>${date(user.created)}</b></div><div><small>账号有效期</small><b>${esc(expire)}</b>${expireNote}</div><div><small>上次登录</small><b>${esc(last)}</b></div></div>

<section class="sec"><h2>我的订阅</h2><p>订阅地址和 UUID 只属于你，请不要发给别人，否则对方也能使用你的节点。</p>
<div class="field"><label for="sub">订阅地址</label><div class="copyrow"><input id="sub" readonly value="${esc(subUrl)}" onfocus="this.select()"><button type="button" class="btn" data-copy="sub">复制</button></div></div>
<div class="field"><label for="uid">UUID</label><div class="copyrow"><input id="uid" readonly value="${esc(user.uuid)}" onfocus="this.select()"><button type="button" class="btn" data-copy="uid">复制</button></div></div></section>

<section class="sec"><h2>修改密码</h2><p>修改后，所有设备上的登录都会退出，需要用新密码重新登录。</p>
<form id="f">${field('原密码', 'oldPassword', { type: 'password', auto: 'current-password' })}${field('新密码', 'newPassword', { type: 'password', auto: 'new-password', min: 8, hint: '至少 8 位' })}${field('再次输入新密码', 'newPassword2', { type: 'password', auto: 'new-password', min: 8 })}<button class="btn primary" style="margin-top:4px">修改密码</button><div id="m" class="note" role="alert"></div></form></section>

<section class="sec"><h2>退出所有设备</h2><p>在手机、其他电脑上登录过的话，可以一键让它们全部退出。订阅链接不受影响。</p><button type="button" class="btn" id="all">退出所有设备</button></section>

<div class="links"><a href="/">← 返回面板</a><a href="#" id="out">退出登录</a></div>
</div></main>
${authScript('/auth/password', '/login', "if(f.newPassword.value!==f.newPassword2.value){m.textContent='两次输入的新密码不一致';return}")}
<script>
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>{const i=document.getElementById(b.dataset.copy);i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(()=>{b.textContent='已复制'},()=>{document.execCommand('copy');b.textContent='已复制'});setTimeout(()=>b.textContent='复制',1600)}));
document.getElementById('out').addEventListener('click',e=>{e.preventDefault();fetch('/auth/logout',{method:'POST'}).then(()=>location.href='/login')});
document.getElementById('all').addEventListener('click',async e=>{if(!confirm('确定让所有设备退出登录吗？'))return;const b=e.target;b.disabled=true;try{await fetch('/auth/logout-all',{method:'POST'});location.href='/login'}catch{b.disabled=false}});
</script>${BG_API ? bgScript : ''}</body></html>`;
}
export function adminLoginPage() {
  return authPage({
    title: '管理员登录', sub: '仅限管理员使用。', endpoint: '/administrator/login', redirect: '/administrator',
    body: field('管理员账号', 'name', { auto: 'username' }) + field('密码', 'password', { type: 'password', auto: 'current-password' }) + '<button class="btn primary block">登录</button>',
  });
}

export const userBar = '<div style="position:fixed;right:14px;bottom:14px;z-index:99999;font:13px Geist,-apple-system,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;background:rgba(14,27,38,.92);color:#e8f0ef;border-radius:99px;padding:7px 16px;box-shadow:0 6px 20px rgba(0,0,0,.25)"><a href="/account" style="color:#e8f0ef;text-decoration:none;margin-right:14px">账号管理</a><a href="#" style="color:#e8f0ef;text-decoration:none" onclick="fetch(\'/auth/logout\',{method:\'POST\'}).then(()=>location.href=\'/login\');return false">退出登录</a></div>';

export function adminPage(adminUuid) {
  return head('管理后台') + `<body><div class="wrap">
<header class="top"><div class="logo"><img src="${LOGO}" alt="">管理后台</div><span class="grow"></span>${adminUuid ? `<a class="btn" href="/${esc(adminUuid)}" target="_blank" rel="noopener">全局节点配置</a>` : ''}<button class="btn" id="out">退出登录</button></header>
<section class="stats" aria-label="概览"><div class="stat"><b id="s-all">–</b><span>用户总数</span></div><div class="stat"><b id="s-ok">–</b><span>正常</span></div><div class="stat bad"><b id="s-ban">–</b><span>已封禁</span></div><div class="stat warn"><b id="s-soon">–</b><span>7 天内到期</span></div></section>
<nav class="tabs" role="tablist"><button role="tab" data-t="users" aria-selected="true">用户</button><button role="tab" data-t="invites" aria-selected="false">邀请码</button></nav>

<section id="users">
<div class="tools"><input id="q" type="search" placeholder="搜索用户名或 UUID" aria-label="搜索"><div class="seg" id="flt"><button data-f="all" aria-pressed="true">全部</button><button data-f="active" aria-pressed="false">正常</button><button data-f="banned" aria-pressed="false">已封禁</button><button data-f="expired" aria-pressed="false">已到期</button></div><span class="grow"></span><button class="btn" id="reload">刷新</button><button class="btn primary" id="add">新建用户</button></div>
<div class="table"><table><thead><tr><th>用户名</th><th>状态</th><th>UUID</th><th>注册时间</th><th>到期</th><th>最近登录</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>
</section>

<section id="invites" hidden>
<div class="panel"><h3>生成邀请码</h3><p class="sub">填写自定义邀请码就生成这一个；留空则按数量随机生成。</p>
<div class="grid"><div class="field"><label for="code">自定义邀请码</label><input id="code" placeholder="例如 VIP888" maxlength="64" autocomplete="off"></div><div class="field"><label for="n">随机生成数量</label><input id="n" type="number" value="5" min="1" max="200"></div><div class="field"><label for="mx">每个码可用次数</label><input id="mx" type="number" value="1" min="0"><div class="hint">0 表示不限次数</div></div><div class="field"><label for="d">账号有效天数</label><input id="d" type="number" value="0" min="0"><div class="hint">0 表示永久</div></div><div class="field"><label for="note">备注</label><input id="note" maxlength="60" placeholder="可不填"></div></div><div style="margin-top:16px"><button class="btn primary" id="gen" style="height:42px;padding:0 26px">生成</button></div></div>
<div class="tools"><span class="grow"></span><button class="btn" id="copyAll">复制所有可用的邀请码</button></div>
<div class="table"><table style="min-width:640px"><thead><tr><th>邀请码</th><th>备注</th><th>账号有效期</th><th>已用 / 可用</th><th></th></tr></thead><tbody id="irows"></tbody></table></div>
</section>
</div>
<dialog id="dlg"><form method="dialog" id="dform"><h3 id="dt"></h3><p class="sub" id="dd"></p><div id="df"></div><div class="row"><button class="btn" type="button" id="dno">取消</button><button class="btn primary" id="dyes">确定</button></div></form></dialog>
<div class="toast" id="toast" role="status"></div>
<script>
const $=id=>document.getElementById(id);let users=[],invites=[],filter='all';
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;const say=(t,bad)=>{const el=$('toast');el.textContent=t;el.className='toast show'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>el.className='toast',bad?4200:2200)};
const api=async(path,method='GET',body)=>{const r=await fetch('/administrator/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(r.status===404){location.href='/administrator';throw new Error('登录已失效，请重新登录')}const j=await r.json().catch(()=>({}));if(!r.ok||j.success===false)throw new Error(j.message||'操作失败');return j};
const fmt=t=>t?new Date(t).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}):'–';
const fmtT=t=>t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'从未';
const state=u=>u.status==='banned'?'banned':(u.expire&&u.expire<Date.now()?'expired':'active');
const label={active:'正常',banned:'已封禁',expired:'已到期'};
const copy=t=>navigator.clipboard.writeText(t).then(()=>say('已复制'),()=>say('复制失败，请手动复制',true));

function ask({title,text='',fields=[],ok='确定',danger=false}){return new Promise(res=>{const d=$('dlg');$('dt').textContent=title;$('dd').textContent=text;$('dd').hidden=!text;
$('df').innerHTML=fields.map(f=>'<div class="field"><label for="f_'+f.name+'">'+E(f.label)+'</label><input id="f_'+f.name+'" type="'+(f.type||'text')+'" value="'+E(f.value||'')+'" '+(f.min!==undefined?'min="'+f.min+'" ':'')+'autocomplete="off">'+(f.hint?'<div class="hint">'+E(f.hint)+'</div>':'')+'</div>').join('');
const y=$('dyes');y.textContent=ok;y.className='btn '+(danger?'danger fill':'primary');let done=false;
const finish=v=>{if(done)return;done=true;d.close();res(v)};
y.onclick=e=>{e.preventDefault();const o={};for(const f of fields)o[f.name]=$('f_'+f.name).value.trim();if(fields.some(f=>f.required&&!o[f.name])){$('f_'+fields.find(f=>f.required&&!o[f.name]).name).focus();return}finish(o)};
$('dno').onclick=()=>finish(null);d.oncancel=e=>{e.preventDefault();finish(null)};d.showModal();const first=$('df').querySelector('input');if(first)first.focus()})}

function stats(){$('s-all').textContent=users.length;$('s-ok').textContent=users.filter(u=>state(u)==='active').length;$('s-ban').textContent=users.filter(u=>u.status==='banned').length;const w=Date.now()+7*864e5;$('s-soon').textContent=users.filter(u=>u.status!=='banned'&&u.expire&&u.expire>Date.now()&&u.expire<w).length}
function draw(){const q=$('q').value.trim().toLowerCase();const list=users.filter(u=>(filter==='all'||state(u)===filter)&&(!q||u.name.toLowerCase().includes(q)||u.uuid.includes(q)));
$('rows').innerHTML=list.map(u=>{const s=state(u);return '<tr><td class="who">'+E(u.name)+'</td><td><span class="dot '+s+'">'+label[s]+'</span></td><td><span class="uuid"><code>'+u.uuid.slice(0,8)+'…'+u.uuid.slice(-4)+'</code><button data-copy="'+u.uuid+'">复制</button></span></td><td class="when">'+fmt(u.created)+'</td><td class="when">'+(u.expire?fmt(u.expire):'永久')+'</td><td class="when">'+fmtT(u.lastLogin)+'</td><td><div class="acts">'+(u.status==='banned'?'<button class="btn sm" data-a="unban" data-u="'+u.uuid+'">解封</button>':'<button class="btn sm danger" data-a="ban" data-u="'+u.uuid+'">封禁</button>')+'<details class="more"><summary class="btn sm">更多</summary><div class="menu"><button data-a="password" data-u="'+u.uuid+'">重置密码</button><button data-a="expire" data-u="'+u.uuid+'">设置到期</button><button data-a="resetuuid" data-u="'+u.uuid+'">更换 UUID</button><button class="danger" data-a="delete" data-u="'+u.uuid+'">删除用户</button></div></details></div></td></tr>'}).join('')||'<tr><td colspan="7" class="empty">'+(users.length?'没有符合条件的用户':'还没有用户。生成邀请码发给他们，或点右上角“新建用户”。')+'</td></tr>'}
async function loadUsers(){try{users=(await api('users')).users;stats();draw()}catch(e){say(e.message,true)}}

$('rows').addEventListener('click',async e=>{const c=e.target.closest('[data-copy]');if(c){copy(c.dataset.copy);return}const b=e.target.closest('button[data-a]');if(!b)return;document.querySelectorAll('details.more[open]').forEach(x=>x.open=false);
const a=b.dataset.a,u=b.dataset.u,name=(users.find(x=>x.uuid===u)||{}).name;let value;
if(a==='ban'){if(!await ask({title:'封禁 '+name,text:'封禁后，他的订阅和节点约 30 秒内失效，也无法登录。可以随时解封。',ok:'封禁',danger:true}))return}
if(a==='delete'){if(!await ask({title:'删除 '+name,text:'账号和设置会被永久删除，无法恢复。',ok:'删除',danger:true}))return}
if(a==='resetuuid'){if(!await ask({title:'更换 '+name+' 的 UUID',text:'旧的订阅和节点会立刻失效，用户需要重新导入新的订阅链接。',ok:'更换'}))return}
if(a==='password'){const r=await ask({title:'重置 '+name+' 的密码',fields:[{name:'p',label:'新密码',hint:'至少 8 位',required:true}],ok:'重置'});if(!r)return;value=r.p}
if(a==='expire'){const r=await ask({title:'设置 '+name+' 的到期时间',fields:[{name:'d',label:'从现在起几天后到期',value:'30',type:'number',min:0,hint:'填 0 表示永久有效',required:true}],ok:'保存'});if(!r)return;value=r.d}
try{await api('users/'+u,'POST',{action:a,value});say({ban:'已封禁',unban:'已解封',password:'密码已重置',expire:'到期时间已更新',resetuuid:'UUID 已更换',delete:'已删除'}[a]);loadUsers()}catch(err){say(err.message,true)}});
document.addEventListener('click',e=>{if(!e.target.closest('details.more'))document.querySelectorAll('details.more[open]').forEach(x=>x.open=false)});
$('q').addEventListener('input',draw);$('reload').onclick=()=>{loadUsers();say('已刷新')};
$('flt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.f;document.querySelectorAll('#flt button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
$('add').onclick=async()=>{const r=await ask({title:'新建用户',text:'不需要邀请码，直接创建账号。',fields:[{name:'name',label:'用户名',hint:'3 到 24 位字母、数字、下划线、短横线',required:true},{name:'password',label:'密码',hint:'至少 8 位',required:true},{name:'days',label:'有效天数',value:'0',type:'number',min:0,hint:'填 0 表示永久有效'}],ok:'创建'});if(!r)return;try{await api('users','POST',{name:r.name,password:r.password,days:Number(r.days)||0});say('已创建用户 '+r.name);loadUsers()}catch(err){say(err.message,true)}};

const maxOf=i=>i.max===undefined?1:i.max,usedOf=i=>i.used??(i.usedBy?1:0),alive=i=>!(maxOf(i)>0&&usedOf(i)>=maxOf(i))&&!(i.expire&&i.expire<Date.now());
async function loadInvites(){try{invites=(await api('invites')).invites;$('irows').innerHTML=invites.map(i=>'<tr><td><code>'+E(i.code)+'</code></td><td>'+(E(i.note||'')||'<span style="color:var(--mut)">–</span>')+'</td><td>'+(i.days?i.days+' 天':'永久')+'</td><td><span class="badge'+(alive(i)?'':' out')+'">'+usedOf(i)+' / '+(maxOf(i)===0?'不限':maxOf(i))+(alive(i)?'':' 已用完')+'</span></td><td><div class="acts"><button class="btn sm" data-copy="'+E(i.code)+'">复制</button><button class="btn sm danger" data-c="'+E(i.code)+'">删除</button></div></td></tr>').join('')||'<tr><td colspan="5" class="empty">还没有邀请码。在上面生成一些。</td></tr>'}catch(e){say(e.message,true)}}
$('gen').onclick=async()=>{try{const r=await api('invites','POST',{code:$('code').value.trim(),count:Number($('n').value),max:Number($('mx').value),days:Number($('d').value),note:$('note').value});say('已生成 '+r.codes.length+' 个邀请码');$('code').value='';loadInvites()}catch(err){say(err.message,true)}};
$('irows').addEventListener('click',async e=>{const c=e.target.closest('[data-copy]');if(c){copy(c.dataset.copy);return}const b=e.target.closest('button[data-c]');if(!b)return;if(!await ask({title:'删除邀请码 '+b.dataset.c,text:'删除后这个邀请码不能再用于注册，已注册的用户不受影响。',ok:'删除',danger:true}))return;try{await api('invites/'+b.dataset.c,'DELETE');loadInvites()}catch(err){say(err.message,true)}});
$('copyAll').onclick=()=>{const t=invites.filter(alive).map(i=>i.code).join('\\n');if(!t){say('没有可用的邀请码',true);return}copy(t)};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));$('users').hidden=b.dataset.t!=='users';$('invites').hidden=b.dataset.t!=='invites';if(b.dataset.t==='invites')loadInvites()});
$('out').onclick=()=>fetch('/administrator/logout',{method:'POST'}).then(()=>location.href='/administrator');
loadUsers();
</script></body></html>`;
}

// ---- 用户面板页内嵌入的“当前账号”区域与按钮位置调整 ----
const actionBarCss = `#cpActionBar{left:auto!important;right:20px!important;bottom:20px!important;transform:none!important;width:auto!important;max-width:calc(100vw - 40px)!important;margin:0!important}
#cpActionBar::before,#cpActionBar::after{content:none!important;display:none!important}
#cpActionStatus{left:auto!important;right:20px!important;transform:none!important}
`;
export const adminChromeCss = `<style id="cf-admin-chrome">${actionBarCss}
.uchip{margin-left:auto;display:flex;align-items:center;padding:6px 0}
.uchip .ubtn{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:color-mix(in srgb,currentColor 5%,transparent);color:inherit;font-size:14.5px;font-weight:500;text-decoration:none;white-space:nowrap}
.uchip .ubtn:hover{background:color-mix(in srgb,currentColor 11%,transparent)}
.cp-tabs,.cp-tabs-inner{height:auto!important;max-height:none!important;overflow:visible!important}
.cp-tabs-inner{display:flex;align-items:center;flex-wrap:wrap}
</style>`;
export const adminChip = '<div class="uchip"><a class="ubtn" href="/administrator">返回管理后台</a></div>';
export const userChromeCss = `<style id="cf-user-chrome">
.uchip{margin-left:auto;display:flex;align-items:center;gap:12px;padding:6px 0;flex-wrap:nowrap}
.uchip .uav{width:38px;height:38px;border-radius:50%;background:#0b7a75;color:#fff;display:grid;place-items:center;font-weight:650;font-size:16px;flex:none}
.uchip .uinfo{display:flex;flex-direction:column;line-height:1.25;text-align:left;min-width:0}
.uchip .uinfo b{font-size:15px;font-weight:650;max-width:11em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.uchip .uinfo small{font-size:12.5px;opacity:.7;white-space:nowrap}
.uchip .ubtn{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:color-mix(in srgb,currentColor 5%,transparent);color:inherit;font:inherit;font-size:14.5px;font-weight:500;text-decoration:none;cursor:pointer;white-space:nowrap}
.uchip .ubtn:hover{background:color-mix(in srgb,currentColor 11%,transparent)}
.uchip .ubtn.out{color:#c0392b;border-color:color-mix(in srgb,#c0392b 45%,transparent)}
.dark .uchip .ubtn.out{color:#f07167}
.cp-tabs,.cp-tabs-inner{height:auto!important;max-height:none!important;overflow:visible!important}
.cp-tabs-inner{display:flex;align-items:center;flex-wrap:wrap}
@media(max-width:640px){.uchip{width:100%;margin:6px 0 4px}.uchip .ubtn{padding:0 12px}.uchip .uinfo small{display:none}}
${actionBarCss}
</style>`;
export function userChip(user) {
  const left = user.expire ? Math.ceil((user.expire - Date.now()) / 86400000) : 0;
  const info = user.expire ? '有效期至 ' + new Date(user.expire).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }) + '（剩 ' + Math.max(left, 0) + ' 天）' : '长期有效';
  const initial = esc([...user.name][0] || '?').toUpperCase();
  return `<div class="uchip"><span class="uav" aria-hidden="true">${initial}</span><span class="uinfo"><b title="${esc(user.name)}">${esc(user.name)}</b><small>${esc(info)}</small></span><a class="ubtn" href="/account">账号管理</a><button type="button" class="ubtn out" onclick="fetch('/auth/logout',{method:'POST'}).then(()=>location.href='/login')">退出登录</button></div>`;
}
