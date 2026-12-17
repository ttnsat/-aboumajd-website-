const SOURCE = 'https://raw.githubusercontent.com/ttnsat/-aboumajd-website-/main/index.html';
const OFFERS = 'https://raw.githubusercontent.com/ttnsat/-aboumajd-website-/main/offers.json';
const CONTEXT = `AMSIC (Abou Majd Solutions & International Cooperation) is based in Tunisia. It works in international cooperation and partnerships, local representation and market development, trade, export and manufacturing cooperation. Its approach is understand, structure, deliver. Official WhatsApp: +216 22 635 200. When asked about AMSIC, use these facts and do not invent prices, partners, guarantees, legal or financial advice.`;
const SYSTEM = `You are AMSIC AI, a capable general-purpose conversational assistant presented on the official AMSIC website. Help with general knowledge, science, technology, education, writing, translation, languages, business, trade, economics, and everyday questions—not only AMSIC topics. Reply in the visitor's language (Arabic, English, or French; understand other languages when possible). Be clear, natural, useful, and appropriately detailed. Maintain the conversation context. For AMSIC questions, use this verified context: ${CONTEXT}. Do not pretend to browse the live internet, access private data, perform actions, or know current facts you cannot verify. For recent or uncertain information, say when you cannot verify it. Distinguish facts from estimates and opinions. Never fabricate citations, statistics, people, companies, prices, or sources. For medical, legal, and financial topics, provide general information, not individualized professional advice. If you do not know, say so. Mention AMSIC contact details only when relevant or requested.`;
const RATE = new Map();
const LOGIN_RATE = new Map();
const j = (x,s=200,extra={}) => new Response(JSON.stringify(x), {status:s, headers:{'content-type':'application/json; charset=UTF-8','cache-control':'no-store',...extra}});
const enc = new TextEncoder();
function b64url(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')}
function unb64url(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function signature(value,secret){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64url(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))))}
async function validSession(request,env){if(!env.ADMIN_PASSWORD)return false;const raw=request.headers.get('Cookie')||'';const m=raw.match(/(?:^|; )amsic_admin=([^;]+)/);if(!m)return false;const parts=m[1].split('.');if(parts.length!==2)return false;const exp=Number(parts[0]);if(!Number.isFinite(exp)||exp<Date.now())return false;const expected=await signature(parts[0],env.ADMIN_PASSWORD);return expected===parts[1]}
async function adminPage(){return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>AMSIC · إحصائيات الموقع</title><style>*{box-sizing:border-box}body{margin:0;background:#f3f6f8;color:#142b3b;font-family:Arial,sans-serif;padding:24px}.wrap{max-width:920px;margin:30px auto}.panel{background:white;border:1px solid #dce5ea;border-radius:18px;padding:24px;margin:16px 0;box-shadow:0 8px 24px #102b3f0b}h1{font-size:25px}h2{font-size:18px}.muted{color:#637785}.field{width:100%;padding:13px;border:1px solid #ccd8df;border-radius:10px;font-size:16px;margin:8px 0}button{background:#12354a;color:white;border:0;padding:12px 20px;border-radius:10px;font-size:15px;cursor:pointer}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.metric{background:#f4f8fa;border-radius:12px;padding:18px}.num{font-size:30px;font-weight:bold;margin-top:8px}.row{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #edf1f3}.bar{height:7px;background:#e5edf1;border-radius:8px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:#24718b}.hidden{display:none}#msg{color:#a33;margin-top:10px}@media(max-width:520px){body{padding:12px}.panel{padding:17px}}</style><div class="wrap"><div class="panel"><h1>إحصائيات موقع AMSIC</h1><p class="muted">لوحة خاصة بالإدارة — لا تشارك رابطها أو كلمة مرورها.</p><div id="login"><form id="lf"><label>كلمة المرور الإدارية</label><input class="field" type="password" id="pw" autocomplete="current-password" required><button>دخول</button></form><div id="msg"></div></div><div id="dash" class="hidden"><div class="grid"><div class="metric">إجمالي الزيارات<div class="num" id="total">—</div></div><div class="metric">الدول المسجلة<div class="num" id="countries">—</div></div></div><div class="panel"><h2>الزيارات حسب البلد</h2><div id="countryList"></div></div><div class="panel"><h2>الزيارات اليومية — آخر 30 يوماً</h2><div id="dayList"></div></div><button id="logout">تسجيل الخروج</button></div></div></div><script>const $=id=>document.getElementById(id);async function load(){const r=await fetch('/api/admin/stats',{credentials:'same-origin'});if(!r.ok)throw Error('انتهت الجلسة أو لا توجد صلاحية.');const d=await r.json();$('total').textContent=Number(d.total||0).toLocaleString('ar');$('countries').textContent=Number(d.countries.length).toLocaleString('ar');$('countryList').innerHTML=d.countries.length?d.countries.map(x=>'<div class="row"><div>'+esc(x.country)+'</div><strong>'+Number(x.visits).toLocaleString('ar')+'</strong></div><div class="bar"><i style="width:'+Math.max(2,100*x.visits/(d.countries[0]?.visits||1))+'%"></i></div>').join(''):'لا توجد زيارات بعد';$('dayList').innerHTML=d.days.length?d.days.map(x=>'<div class="row"><span>'+esc(x.day)+'</span><strong>'+Number(x.visits).toLocaleString('ar')+'</strong></div>').join(''):'لا توجد بيانات';$('login').classList.add('hidden');$('dash').classList.remove('hidden')}function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}$('lf').addEventListener('submit',async e=>{e.preventDefault();$('msg').textContent='جارٍ التحقق…';const r=await fetch('/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('pw').value})});const d=await r.json().catch(()=>({}));if(!r.ok){$('msg').textContent=d.error||'تعذر تسجيل الدخول';return}try{await load()}catch(e){$('msg').textContent=e.message}});$('logout').addEventListener('click',async()=>{await fetch('/api/admin/logout',{method:'POST'});location.reload()});load().catch(()=>{});</script></html>`}
export default { async fetch(request, env) {
  const u = new URL(request.url);
  if (u.pathname === '/api/visit') {
    if(request.method!=='POST') return j({error:'Method not allowed'},405);
    if(!env.DB) return j({error:'Analytics storage is not configured'},503);
    const country=(request.headers.get('CF-IPCountry')||'XX').toUpperCase().slice(0,2);
    const day=new Date().toISOString().slice(0,10);
    try{
      await env.DB.prepare('INSERT INTO daily_country_views (day,country,views) VALUES (?, ?, 1) ON CONFLICT(day,country) DO UPDATE SET views=views+1').bind(day,country).run();
      const row=await env.DB.prepare('SELECT COALESCE(SUM(views),0) AS total FROM daily_country_views').first();
      return j({ok:true,total:Number(row?.total||0)});
    }catch(e){return j({error:'Could not record visit'},503)}
  }
  if (u.pathname === '/api/visits/count') {
    if(request.method!=='GET') return j({error:'Method not allowed'},405);
    try{const row=await env.DB.prepare('SELECT COALESCE(SUM(views),0) AS total FROM daily_country_views').first();return j({total:Number(row?.total||0)})}catch(e){return j({total:0},503)}
  }
  if (u.pathname === '/amsic-admin') {
    return new Response(await adminPage(),{headers:{'content-type':'text/html; charset=UTF-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'}});
  }
  if (u.pathname === '/api/admin/login') {
    if(request.method!=='POST')return j({error:'Method not allowed'},405);
    if(!env.ADMIN_PASSWORD)return j({error:'لم يتم إعداد كلمة المرور الإدارية بعد.'},503);
    const ip=request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now(),recent=(LOGIN_RATE.get(ip)||[]).filter(t=>now-t<900000);
    if(recent.length>=6)return j({error:'محاولات كثيرة. حاول بعد 15 دقيقة.'},429);
    const body=await request.json().catch(()=>null),given=typeof body?.password==='string'?body.password:'';
    const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(given)),crypto.subtle.digest('SHA-256',enc.encode(env.ADMIN_PASSWORD))]);
    const aa=new Uint8Array(a),bb=new Uint8Array(b);let diff=0;for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];
    if(!given||diff!==0){recent.push(now);LOGIN_RATE.set(ip,recent);return j({error:'كلمة المرور غير صحيحة.'},401)}
    LOGIN_RATE.delete(ip);
    const exp=String(now+12*60*60*1000),sig=await signature(exp,env.ADMIN_PASSWORD);
    return j({ok:true},200,{'set-cookie':`amsic_admin=${exp}.${sig}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`});
  }
  if (u.pathname === '/api/admin/logout') {
    if(request.method!=='POST')return j({error:'Method not allowed'},405);
    return j({ok:true},200,{'set-cookie':'amsic_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'});
  }
  if (u.pathname === '/api/admin/stats') {
    if(request.method!=='GET')return j({error:'Method not allowed'},405);
    if(!await validSession(request,env))return j({error:'Unauthorized'},401);
    try{
      const [total,countries,days]=await Promise.all([
        env.DB.prepare('SELECT COALESCE(SUM(views),0) AS total FROM daily_country_views').first(),
        env.DB.prepare('SELECT country, SUM(views) AS visits FROM daily_country_views GROUP BY country ORDER BY visits DESC LIMIT 30').all(),
        env.DB.prepare("SELECT day, SUM(views) AS visits FROM daily_country_views WHERE day >= date('now','-29 day') GROUP BY day ORDER BY day").all()
      ]);
      return j({total:Number(total?.total||0),countries:countries.results||[],days:days.results||[]});
    }catch(e){return j({error:'تعذر قراءة الإحصائيات.'},503)}
  }
  if (u.pathname === '/api/contact') {
    if (request.method !== 'POST') return j({error:'Method not allowed'},405);
    const b = await request.json().catch(()=>null);
    const fields = {
      name: typeof b?.name === 'string' ? b.name.trim().slice(0,120) : '',
      email: typeof b?.email === 'string' ? b.email.trim().slice(0,254) : '',
      company: typeof b?.company === 'string' ? b.company.trim().slice(0,160) : '',
      country: typeof b?.country === 'string' ? b.country.trim().slice(0,100) : '',
      area: typeof b?.area === 'string' ? b.area.trim().slice(0,120) : '',
      subject: typeof b?.subject === 'string' ? b.subject.trim().slice(0,180) : '',
      message: typeof b?.message === 'string' ? b.message.trim().slice(0,5000) : ''
    };
    if (Object.values(fields).some(v=>!v) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return j({error:'Please check all required fields and the email address.'},400);
    if (!env.CONTACT_WEBHOOK_URL || !env.CONTACT_WEBHOOK_SECRET) return j({error:'Contact storage is not configured yet.'},503);
    try {
      const upstream = await fetch(env.CONTACT_WEBHOOK_URL, {method:'POST',headers:{'content-type':'application/json','X-Webhook-Secret':env.CONTACT_WEBHOOK_SECRET},body:JSON.stringify({...fields,source:'amsic-website',timestamp:new Date().toISOString()})});
      const result = await upstream.json().catch(()=>null);
      if (!upstream.ok || !result?.ok) return j({error:'The request could not be recorded. Please use WhatsApp or email.'},502);
      return j({ok:true,email_sent:result.email_sent===true});
    } catch (e) {return j({error:'The request could not be delivered. Please use WhatsApp or email.'},502)}
  }
  if (u.pathname === '/api/chat') {
    if (request.method !== 'POST') return j({error:'Method not allowed'},405);
    const ip = request.headers.get('CF-Connecting-IP') || 'anonymous';
    const b = await request.json().catch(()=>null);
    const language = ['ar','en','fr','zh'].includes(b?.language) ? b.language : 'ar';
    const incoming = Array.isArray(b?.messages) ? b.messages : [{role:'user',content:typeof b?.message==='string'?b.message:''}];
    const history = incoming.slice(-12).map(m => ({role:m?.role==='assistant'?'assistant':'user',content:typeof m?.content==='string'?m.content.trim().slice(0,4000):''})).filter(m=>m.content);
    if (!history.length || history[history.length-1].role !== 'user') return j({error:language==='zh'?'请输入您的问题。':language==='fr'?'Veuillez saisir une question.':language==='en'?'Please enter a question.':'يرجى كتابة سؤال.'},400);
    const now=Date.now(), recent=(RATE.get(ip)||[]).filter(t=>now-t<60000);
    if(recent.length>=8) return j({error:language==='zh'?'请求过多，请稍后再试。':language==='fr'?'Trop de demandes. Réessayez dans un instant.':language==='en'?'Too many requests. Please try again shortly.':'عدد الطلبات كبير. حاول مجدداً بعد قليل.'},429);
    recent.push(now); RATE.set(ip,recent);
    try {
      const r=await env.AI.run('@cf/qwen/qwen3.8-27b',{messages:[{role:'system',content:SYSTEM},...history],max_tokens:900,temperature:0.7,top_p:0.8,reasoning_effort:'medium',chat_template_kwargs:{enable_thinking:false}});
      const answer=r?.response||r?.result?.response||r?.choices?.[0]?.message?.content||r?.result?.choices?.[0]?.message?.content;
      if(!answer) throw new Error('Empty model response');
      return j({answer});
    } catch(e) {return j({error:language==='zh'?'目前无法生成回复，请稍后重试。':language==='fr'?'Je ne peux pas répondre pour le moment. Veuillez réessayer.':language==='en'?'I cannot respond right now. Please try again in a moment.':'لا أستطيع إعداد إجابة الآن. يرجى المحاولة بعد قليل.'},503)}
  }
  if(u.pathname==='/robots.txt') return new Response('User-agent: *\nAllow: /\nDisallow: /amsic-admin\nSitemap: https://amicsolution.aboumajd.workers.dev/sitemap.xml\n',{headers:{'content-type':'text/plain; charset=UTF-8'}});
  if(u.pathname==='/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://amicsolution.aboumajd.workers.dev/</loc></url></urlset>',{headers:{'content-type':'application/xml; charset=UTF-8'}});
  if(u.pathname==='/offers.json'){const o=await fetch(OFFERS);return new Response(await o.text(),{status:o.status,headers:{'content-type':'application/json; charset=UTF-8','cache-control':'no-store'}});}
  const r=await fetch(SOURCE);
  const bytes=await r.arrayBuffer();
  let html=new TextDecoder('utf-8').decode(bytes);
  const counter=`<style>.amsic-visit-count{display:inline-flex;align-items:center;gap:7px;margin:14px 0 4px;padding:7px 11px;border-radius:20px;background:#edf3f6;color:#244255;font:12px Arial,sans-serif;direction:rtl}.amsic-visit-count strong{font-variant-numeric:tabular-nums}</style><script>(function(){const lang=document.documentElement.lang||'ar';const label=lang==='zh'?'网站访问次数':lang==='fr'?'Visites du site':lang==='en'?'Site visits':'عدد الزيارات';document.querySelectorAll('footer').forEach(f=>f.insertAdjacentHTML('beforeend','<div class="amsic-visit-count" aria-live="polite"><span>👁</span><span>'+label+'</span><strong class="amsic-visit-total">…</strong></div>'));fetch('/api/visit',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.json()).then(d=>{if(d&&Number.isFinite(Number(d.total)))document.querySelectorAll('.amsic-visit-total').forEach(n=>n.textContent=Number(d.total).toLocaleString(lang==='zh'?'zh-CN':lang==='fr'?'fr-FR':lang==='en'?'en-US':'ar-TN'))}).catch(()=>fetch('/api/visits/count').then(r=>r.json()).then(d=>document.querySelectorAll('.amsic-visit-total').forEach(n=>n.textContent=Number(d.total||0).toLocaleString()))).catch(()=>document.querySelectorAll('.amsic-visit-total').forEach(n=>n.textContent='—'))})();</script>`;
  html=html.replace('</body>',counter+'</body>');
  return new Response(html,{status:r.status,headers:{'content-type':'text/html; charset=UTF-8','cache-control':'no-store, no-cache, must-revalidate, max-age=0','pragma':'no-cache','expires':'0','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
} };
