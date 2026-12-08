// 登录、注册、账号、管理后台页面。样式自带，跟随系统深浅色。
// 想换 logo：直接替换 src/logo.svg 即可（或改成 logo.png 并修改下面 LOGO 的路径）。
const LOGO = '/logo.svg';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const css = `
:root{--bg:#f6f7f9;--card:#fff;--fg:#14171c;--mut:#667085;--line:#e3e6eb;--pri:#2563eb;--prifg:#fff;--bad:#d92d20;--ok:#12805c;--warn:#b54708}
@media(prefers-color-scheme:dark){:root{--bg:#0d0f13;--card:#161a20;--fg:#eef0f3;--mut:#98a2b3;--line:#262c36;--pri:#5b8def;--prifg:#0b1020;--bad:#f97066;--ok:#47c59a;--warn:#fdb022}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:380px;margin:0 auto;padding:56px 16px}main.wide{max-width:1080px;padding:24px 16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:24px}
.brand{display:flex;align-items:center;gap:12px;margin:0 0 20px}.brand img{width:44px;height:44px;border-radius:10px;object-fit:contain}.brand h1{font-size:20px;margin:0}
label{display:block;font-size:13px;color:var(--mut);margin:14px 0 6px}
input,select{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg);font:inherit}
input:focus{outline:2px solid var(--pri);outline-offset:-1px}
button,.btn{display:inline-block;padding:9px 14px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--fg);font:inherit;cursor:pointer;text-decoration:none}
button.pri,.btn.pri{background:var(--pri);border-color:var(--pri);color:var(--prifg);width:100%;margin-top:20px;padding:11px}
button.sm{padding:4px 9px;font-size:13px}button.bad{color:var(--bad)}button:disabled{opacity:.6}
.msg{margin-top:14px;font-size:14px;min-height:20px;color:var(--bad)}.msg.ok{color:var(--ok)}
.foot{text-align:center;margin-top:16px;font-size:14px;color:var(--mut)}a{color:var(--pri)}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:middle}th{color:var(--mut);font-weight:500;white-space:nowrap}
.tag{display:inline-block;padding:1px 8px;border-radius:99px;font-size:12px;border:1px solid var(--line)}.tag.active{color:var(--ok)}.tag.banned{color:var(--bad)}.tag.expired{color:var(--warn)}
.bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 16px}.bar input{width:auto;min-width:200px}.grow{flex:1}
.tabs button[aria-pressed=true]{background:var(--pri);color:var(--prifg);border-color:var(--pri)}
.scroll{overflow-x:auto}code{font:12px ui-monospace,Menlo,Consolas,monospace;word-break:break-all}.actions{display:flex;gap:6px;flex-wrap:wrap}
`;

const shell = (title, body, wide = false) => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><link rel="icon" href="${LOGO}"><style>${css}</style></head><body><main class="${wide ? 'wide' : ''}">${body}</main></body></html>`;
const brand = t => `<div class="brand"><img src="${LOGO}" alt=""><h1>${esc(t)}</h1></div>`;

const formScript = (endpoint, redirect) => `<script>
document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button.pri'),m=document.getElementById('m');b.disabled=true;m.className='msg';m.textContent='';
try{const d=Object.fromEntries(new FormData(e.target));const r=await fetch('${endpoint}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json().catch(()=>({}));
if(!r.ok||!j.success){m.textContent=j.message||'请求失败';b.disabled=false;return}location.href=j.redirect||'${redirect}'}catch{m.textContent='网络错误，请重试';b.disabled=false}});
</script>`;

export function loginPage(openRegistration = true) {
  return shell('登录', `<div class="card">${brand('登录')}<form id="f"><label>用户名</label><input name="name" autocomplete="username" required><label>密码</label><input name="password" type="password" autocomplete="current-password" required><button class="pri">登录</button><div id="m" class="msg"></div></form></div><div class="foot">还没有账号？<a href="/register">注册</a></div>${formScript('/auth/login', '/')}`);
}
export function registerPage(needInvite) {
  return shell('注册', `<div class="card">${brand('注册')}<form id="f"><label>用户名（3-24 位字母、数字、下划线）</label><input name="name" autocomplete="username" required minlength="3" maxlength="24"><label>密码（至少 8 位）</label><input name="password" type="password" autocomplete="new-password" required minlength="8"><label>确认密码</label><input name="password2" type="password" autocomplete="new-password" required minlength="8">${needInvite ? '<label>邀请码</label><input name="inviteCode" required>' : ''}<button class="pri">注册</button><div id="m" class="msg"></div></form></div><div class="foot">已有账号？<a href="/login">登录</a></div>
<script>document.getElementById('f').addEventListener('submit',e=>{const f=e.target;if(f.password.value!==f.password2.value){e.preventDefault();e.stopImmediatePropagation();document.getElementById('m').textContent='两次输入的密码不一致'}},true)</script>${formScript('/auth/register', '/')}`);
}
export function accountPage(user) {
  return shell('我的账号', `<div class="card">${brand('我的账号')}<p>当前用户：<b>${esc(user.name)}</b>${user.expire ? '<br>到期时间：' + new Date(user.expire).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : ''}</p><form id="f"><label>原密码</label><input name="oldPassword" type="password" autocomplete="current-password" required><label>新密码（至少 8 位）</label><input name="newPassword" type="password" autocomplete="new-password" required minlength="8"><button class="pri">修改密码</button><div id="m" class="msg"></div></form></div><div class="foot"><a href="/">返回面板</a> · <a href="#" onclick="fetch('/auth/logout',{method:'POST'}).then(()=>location.href='/login');return false">退出登录</a></div>${formScript('/auth/password', '/login')}`);
}
export function adminLoginPage() {
  return shell('管理员登录', `<div class="card">${brand('管理员登录')}<form id="f"><label>管理员账号</label><input name="name" autocomplete="username" required><label>密码</label><input name="password" type="password" autocomplete="current-password" required><button class="pri">登录</button><div id="m" class="msg"></div></form></div>${formScript('/administrator/login', '/administrator')}`);
}
export const userBar = '<div style="position:fixed;right:12px;bottom:12px;z-index:99999;font:13px -apple-system,sans-serif;background:rgba(20,23,28,.88);color:#fff;border-radius:99px;padding:6px 14px"><a href="/account" style="color:#fff;margin-right:12px">账号</a><a href="#" style="color:#fff" onclick="fetch(\'/auth/logout\',{method:\'POST\'}).then(()=>location.href=\'/login\');return false">退出</a></div>';

export function adminPage(adminUuid) {
  return shell('管理后台', `
<div class="bar"><div class="brand grow" style="margin:0"><img src="${LOGO}" alt=""><h1>管理后台</h1></div>
${adminUuid ? `<a class="btn" href="/${esc(adminUuid)}" target="_blank">全局节点配置</a>` : ''}<button id="out">退出</button></div>
<div class="bar tabs"><button data-t="users" aria-pressed="true">用户</button><button data-t="invites" aria-pressed="false">邀请码</button></div>
<div id="users" class="card"><div class="bar"><input id="q" placeholder="搜索用户名 / UUID"><span id="count" style="color:var(--mut)"></span><span class="grow"></span><button id="add">新建用户</button><button id="reload">刷新</button></div><div class="scroll"><table><thead><tr><th>用户名</th><th>状态</th><th>UUID</th><th>注册时间</th><th>到期</th><th>最近登录</th><th>操作</th></tr></thead><tbody id="rows"></tbody></table></div></div>
<div id="invites" class="card" hidden><div class="bar"><input id="code" placeholder="自定义邀请码，如 VIP888（留空则随机）" maxlength="64" style="min-width:260px"><label style="margin:0">随机生成数量</label><input id="n" type="number" value="5" min="1" max="200" style="width:80px;min-width:0"><label style="margin:0">每个码可用次数（0=不限）</label><input id="mx" type="number" value="1" min="0" style="width:80px;min-width:0"><label style="margin:0">账号有效天数（0=永久）</label><input id="d" type="number" value="0" min="0" style="width:80px;min-width:0"><input id="note" placeholder="备注（可选）" maxlength="60"><button id="gen">生成</button><button id="copyAll">复制可用的</button></div><div class="scroll"><table><thead><tr><th>邀请码</th><th>备注</th><th>账号天数</th><th>已用 / 可用</th><th></th></tr></thead><tbody id="irows"></tbody></table></div></div>
<div id="m" class="msg"></div>
<script>
const $=id=>document.getElementById(id);let users=[],invites=[];
const api=async(path,method='GET',body)=>{const r=await fetch('/administrator/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(r.status===404){location.href='/administrator';throw new Error('登录已失效')}const j=await r.json().catch(()=>({}));if(!r.ok||j.success===false)throw new Error(j.message||'操作失败');return j};
const say=(t,ok)=>{$('m').textContent=t;$('m').className='msg'+(ok?' ok':'')};
const fmt=t=>t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'-';
const status=u=>u.status==='banned'?'banned':(u.expire&&u.expire<Date.now()?'expired':'active');
const label={active:'正常',banned:'已封禁',expired:'已到期'};
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function draw(){const q=$('q').value.trim().toLowerCase();const list=users.filter(u=>!q||u.name.toLowerCase().includes(q)||u.uuid.includes(q));$('count').textContent=list.length+' / '+users.length+' 人';
$('rows').innerHTML=list.map(u=>{const s=status(u);return '<tr><td><b>'+E(u.name)+'</b></td><td><span class="tag '+s+'">'+label[s]+'</span></td><td><code>'+u.uuid+'</code></td><td>'+fmt(u.created)+'</td><td>'+(u.expire?fmt(u.expire):'永久')+'</td><td>'+fmt(u.lastLogin)+'</td><td class="actions">'+(u.status==='banned'?'<button class="sm" data-a="unban" data-u="'+u.uuid+'">解封</button>':'<button class="sm bad" data-a="ban" data-u="'+u.uuid+'">封禁</button>')+'<button class="sm" data-a="password" data-u="'+u.uuid+'">改密码</button><button class="sm" data-a="expire" data-u="'+u.uuid+'">设到期</button><button class="sm" data-a="resetuuid" data-u="'+u.uuid+'">换UUID</button><button class="sm bad" data-a="delete" data-u="'+u.uuid+'">删除</button></td></tr>'}).join('')||'<tr><td colspan="7" style="color:var(--mut)">暂无用户</td></tr>'}
async function loadUsers(){try{users=(await api('users')).users;draw();say('')}catch(e){say(e.message)}}
const maxOf=i=>i.max===undefined?1:i.max,usedOf=i=>i.used??(i.usedBy?1:0),alive=i=>!(maxOf(i)>0&&usedOf(i)>=maxOf(i))&&!(i.expire&&i.expire<Date.now());
const inviteState=i=>usedOf(i)+' / '+(maxOf(i)===0?'不限':maxOf(i))+(alive(i)?'':'（已用完）');
async function loadInvites(){try{invites=(await api('invites')).invites;$('irows').innerHTML=invites.map(i=>'<tr><td><code>'+i.code+'</code></td><td>'+E(i.note||'')+'</td><td>'+(i.days||'永久')+'</td><td>'+(i.usedBy?'已被 '+E(i.usedBy)+' 使用':(i.expire&&i.expire<Date.now()?'已过期':'未使用'))+'</td><td><button class="sm bad" data-c="'+i.code+'">删除</button></td></tr>').join('')||'<tr><td colspan="5" style="color:var(--mut)">暂无邀请码</td></tr>'}catch(e){say(e.message)}}
$('rows').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,u=b.dataset.u,name=(users.find(x=>x.uuid===u)||{}).name;let value;
if(a==='delete'&&!confirm('确定删除用户 '+name+'？此操作不可恢复。'))return;if(a==='ban'&&!confirm('确定封禁 '+name+'？'))return;if(a==='resetuuid'&&!confirm('更换 UUID 后，'+name+' 旧的订阅会立刻失效，需要重新导入。继续？'))return;
if(a==='password'){value=prompt('给 '+name+' 设置新密码（至少 8 位）');if(!value)return}
if(a==='expire'){value=prompt('从现在起多少天后到期？输入 0 表示永久','30');if(value===null)return}
try{await api('users/'+u,'POST',{action:a,value});say('已完成',true);loadUsers()}catch(err){say(err.message)}});
$('q').addEventListener('input',draw);$('reload').onclick=loadUsers;
$('add').onclick=async()=>{const name=prompt('新用户名');if(!name)return;const password=prompt('密码（至少 8 位）');if(!password)return;const days=prompt('有效天数，0 表示永久','0');try{await api('users','POST',{name,password,days:Number(days)||0});say('已创建',true);loadUsers()}catch(err){say(err.message)}};
$('gen').onclick=async()=>{try{const r=await api('invites','POST',{code:$('code').value.trim(),count:Number($('n').value),max:Number($('mx').value),days:Number($('d').value),note:$('note').value});say('已生成：'+r.codes.slice(0,3).join('、')+(r.codes.length>3?' 等':''),true);$('code').value='';loadInvites()}catch(err){say(err.message)}};
$('irows').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{await api('invites/'+b.dataset.c,'DELETE');loadInvites()}catch(err){say(err.message)}});
$('copyAll').onclick=()=>{const t=invites.filter(alive).map(i=>i.code).join('\\n');navigator.clipboard.writeText(t).then(()=>say('已复制 '+t.split('\\n').filter(Boolean).length+' 个',true))};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('users').hidden=b.dataset.t!=='users';$('invites').hidden=b.dataset.t!=='invites';if(b.dataset.t==='invites')loadInvites()});
$('out').onclick=()=>fetch('/administrator/logout',{method:'POST'}).then(()=>location.href='/administrator');
loadUsers();
</script>`, true);
}
