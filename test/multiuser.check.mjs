import http from 'node:http';
const ADMIN='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const fake=http.createServer((req,res)=>{ if(req.url==='/'+ADMIN+'/api/config'){res.setHeader('content-type','application/json');res.end(JSON.stringify({uuid:ADMIN,coreVersion:'2026.10.17.2',kvEnabled:true,ev:'yes',et:'no',ex:'no',s:'socks-secret',tp:'trojan-secret',d:'secretpath',p:'6.6.6.6',yx:'1.1.1.1:443#a',ipv4:'yes',ipv6:'yes',ispMobile:'yes',ispUnicom:'yes',ispTelecom:'yes',epd:'yes',epi:'yes',egi:'yes'}))}else{res.statusCode=404;res.end('no')}}).listen(0);
await new Promise(r=>fake.once('listening',r));
Object.assign(process.env,{CFNEW_ALLOW_PRIVATE:'yes',CFNEW_MEMORY_KV:'yes',SESSION_SECRET:'x'.repeat(40),ADMIN_USER:'boss',ADMIN_PASSWORD:'Adm1nPass!',ADMIN_UUID:ADMIN,w:'http://127.0.0.1:'+fake.address().port});
const {handleApp}=await import('../src/app.mjs');
const base='http://panel.test';
const call=(path,{method='GET',json,cookie,ip='9.9.9.9'}={})=>handleApp(new Request(base+path,{method,headers:{...(json?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{}),'x-forwarded-for':ip},body:json?JSON.stringify(json):undefined}));
const ck=r=>(r.headers.get('set-cookie')||'').split(';')[0];
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
// admin
let r=await call('/administrator');ok('admin login page',r.status===200&&(await r.text()).includes('管理员登录'));
r=await call('/administrator/api/users');ok('admin api 404 when anon',r.status===404);
r=await call('/administrator/login',{method:'POST',json:{name:'boss',password:'bad'}});ok('admin bad pw 401',r.status===401);
r=await call('/administrator/login',{method:'POST',json:{name:'boss',password:'Adm1nPass!'}});const ac=ck(r);ok('admin login ok',r.status===200&&ac.startsWith('cf_admin='));
r=await call('/administrator/api/invites',{method:'POST',json:{count:2,days:30,note:'t'},cookie:ac});const codes=(await r.json()).codes;ok('invites',codes?.length===2);
// register
r=await call('/auth/register',{method:'POST',json:{name:'alice',password:'password1',password2:'password1',inviteCode:'badcode123'}});ok('register bad invite',r.status===400);
r=await call('/auth/register',{method:'POST',json:{name:'alice',password:'password1',password2:'password1',inviteCode:codes[0]}});const uc=ck(r);ok('register ok',r.status===200&&uc.startsWith('cf_session='));
r=await call('/auth/register',{method:'POST',json:{name:'alice',password:'password1',password2:'password1',inviteCode:codes[1]}});ok('dup name rejected',r.status===400);
r=await call('/auth/register',{method:'POST',json:{name:'bob',password:'password1',password2:'password1',inviteCode:codes[0]}});ok('used invite rejected',r.status===400);
r=await call('/administrator/api/users',{cookie:ac});const users=(await r.json()).users;const alice=users.find(u=>u.name==='alice');ok('alice listed w/o hash',alice&&!alice.pass&&alice.expire>Date.now());
// user pages
r=await call('/',{cookie:uc});ok('/ redirects to uuid',r.status===302&&r.headers.get('location')==='/'+alice.uuid);
r=await call('/'+alice.uuid,{cookie:uc});let page=await r.text();ok('user panel renders',r.status===200&&page.includes('window.CFNEW')&&page.includes('退出'));
for(const sct of ['socks-secret','trojan-secret','secretpath','6.6.6.6'])ok('no leak '+sct,!page.includes(sct)); const ix=page.indexOf('1.2.3.4'); if(ix>=0)console.log(page.slice(ix-80,ix+40));
ok('page uses user uuid',page.includes(alice.uuid)&&!page.includes(ADMIN));
r=await call('/'+alice.uuid,{});ok('anon panel -> login',r.status===302&&r.headers.get('location')==='/login');
r=await call('/'+ADMIN,{cookie:uc});ok('user cannot open admin panel',r.status===404);
r=await call('/'+ADMIN+'/api/config',{cookie:uc});ok('user cannot hit admin api',r.status===404);
r=await call('/panel?uuid='+ADMIN+'&host=x');ok('legacy /panel closed',r.status===404);
r=await call('/worker-api/aaa/'+ADMIN+'/api/config');ok('worker-api closed',r.status===404);
r=await call('/'+alice.uuid+'/api/preferred-ips',{cookie:uc});ok('preferred-ips blocked',r.status===403);
// config save
r=await call('/'+alice.uuid+'/api/config',{method:'POST',json:{yx:'8.8.8.8:443#mine',s:'hack',p:'6.6.6.6'},cookie:uc});let j=await r.json();ok('save whitelisted',j.success&&j.config.yx==='8.8.8.8:443#mine');
r=await call('/'+alice.uuid+'/api/config',{cookie:uc});j=await r.json();ok('non-whitelisted ignored',j.s===undefined&&j.p===undefined&&j.uuid===alice.uuid);
// subscription public
r=await call('/'+alice.uuid+'/sub');let sub=await r.text();ok('sub works anon',r.status===200&&sub.length>20);
const b64=Buffer.from(sub,'base64').toString();ok('sub nodes use alice uuid',b64.includes(alice.uuid)&&b64.includes('8.8.8.8'));
// ban
r=await call('/administrator/api/users/'+alice.uuid,{method:'POST',json:{action:'ban'},cookie:ac});ok('ban',r.status===200);
r=await call('/'+alice.uuid+'/sub');ok('banned sub rejected',r.status>=400);
// session cached up to 10s: force wait
await new Promise(r=>setTimeout(r,10500));
r=await call('/'+alice.uuid,{cookie:uc});ok('banned session dropped',r.status===302&&r.headers.get('location')==='/login');
r=await call('/auth/login',{method:'POST',json:{name:'alice',password:'password1'}});ok('banned login refused',r.status===403);
r=await call('/administrator/api/users/'+alice.uuid,{method:'POST',json:{action:'unban'},cookie:ac});ok('unban',r.status===200);
r=await call('/auth/login',{method:'POST',json:{name:'alice',password:'password1'}});ok('login after unban',r.status===200);
// lockout: 5 fails then even correct pw refused, from different ip too (account-level)
for(let i=0;i<5;i++)await call('/auth/login',{method:'POST',json:{name:'alice',password:'wrong'+i},ip:'1.1.1.'+i});
r=await call('/auth/login',{method:'POST',json:{name:'alice',password:'password1'},ip:'5.5.5.5'});ok('lockout independent of ip/browser',r.status===429);
// reset uuid
r=await call('/administrator/api/users/'+alice.uuid,{method:'POST',json:{action:'resetuuid'},cookie:ac});j=await r.json();ok('resetuuid',j.user?.uuid&&j.user.uuid!==alice.uuid);
r=await call('/'+alice.uuid+'/sub');ok('old uuid dead',r.status>=400);
r=await call('/'+j.user.uuid+'/sub');ok('new uuid works',r.status===200);
r=await call('/administrator/api/users/'+j.user.uuid,{method:'POST',json:{action:'delete'},cookie:ac});ok('delete',r.status===200);
// admin lockout
for(let i=0;i<5;i++)await call('/administrator/login',{method:'POST',json:{name:'boss',password:'no'},ip:'7.7.7.7'});
r=await call('/administrator/login',{method:'POST',json:{name:'boss',password:'Adm1nPass!'},ip:'7.7.7.7'});ok('admin lockout',r.status===429);

r=await call('/administrator/api/invites',{method:'POST',json:{code:'VIP888',max:0},cookie:ac});ok('custom unlimited invite',(await r.json()).codes?.[0]==='VIP888');
r=await call('/administrator/api/invites',{method:'POST',json:{code:'VIP888',max:0},cookie:ac});ok('dup custom invite rejected',r.status===400);
for(const nm of ['vip_a','vip_b','vip_c']){r=await call('/auth/register',{method:'POST',json:{name:nm,password:'password1',password2:'password1',inviteCode:'VIP888'},ip:'3.3.3.'+nm.length+nm.charCodeAt(4)});ok('unlimited invite use '+nm,r.status===200)}
r=await call('/administrator/api/invites',{method:'POST',json:{code:'TWICE2',max:2},cookie:ac});
for(const nm of ['tw_a','tw_b','tw_c']){r=await call('/auth/register',{method:'POST',json:{name:nm,password:'password1',password2:'password1',inviteCode:'TWICE2'},ip:'4.4.4.'+nm.charCodeAt(3)});ok('2-use invite '+nm+(nm==='tw_c'?' rejected':' ok'),nm==='tw_c'?r.status===400:r.status===200)}

r=await call('/'+ADMIN,{cookie:ac});{const h=await r.text();ok('admin panel opens, action bar moved right',r.status===200&&h.includes('cf-admin-chrome')&&h.includes('返回管理后台'))}
{const r1=await call('/auth/register',{method:'POST',json:{name:'acct1',password:'password1',password2:'password1',inviteCode:'VIP888'},ip:'8.8.1.1'});const c1=ck(r1);
 let r2=await call('/account',{cookie:c1});const h=await r2.text();ok('account page shows info',r2.status===200&&h.includes('acct1')&&h.includes('/sub')&&h.includes('退出所有设备'));
 r2=await call('/account');ok('account page needs login',r2.status===302);
 r2=await call('/auth/logout-all',{method:'POST',cookie:c1});ok('logout-all ok',r2.status===200);
 r2=await call('/account',{cookie:c1});ok('old session invalid after logout-all',r2.status===302);
 const r3=await call('/auth/login',{method:'POST',json:{name:'acct1',password:'password1'},ip:'8.8.1.2'});const c3=ck(r3);ok('re-login works',r3.status===200);
 r2=await call('/auth/password',{method:'POST',json:{oldPassword:'wrong',newPassword:'newpassw0rd'},cookie:c3,ip:'8.8.1.3'});ok('wrong old password rejected',r2.status===401);
 r2=await call('/auth/password',{method:'POST',json:{oldPassword:'password1',newPassword:'newpassw0rd'},cookie:c3,ip:'8.8.1.3'});ok('password changed',r2.status===200);
 r2=await call('/auth/login',{method:'POST',json:{name:'acct1',password:'newpassw0rd'},ip:'8.8.1.4'});ok('login with new password',r2.status===200);}

r=await call('/icons/clash.png');ok('icon served',r.status===200&&r.headers.get('content-type')==='image/png');r=await call('/icons/../server.mjs');ok('icon path whitelist',r.status===404);r=await call('/icons/nope.png');ok('unknown icon 404',r.status===404);
console.log(fails?'FAILED '+fails:'ALL PASSED');fake.close();process.exit(fails?1:0);
