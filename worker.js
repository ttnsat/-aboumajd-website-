const SOURCE = 'https://raw.githubusercontent.com/ttnsat/-aboumajd-website-/6cc8fbce4c400200238613369ad4587f24c263df/index.html';
const CONTEXT = `AMSIC (Abou Majd Solutions & International Cooperation) is based in Tunisia. It provides international cooperation and partnerships, local representation and market development, and trade, export and manufacturing cooperation. Its approach is understand, structure, deliver. Official WhatsApp: +216 22 635 200. Do not invent prices, partners, guarantees, legal or financial advice.`;
const SYSTEM = `You are the official AMSIC website assistant. Use only this context: ${CONTEXT} Reply in the visitor's requested language (ar, en, or fr). If the answer is not in context, direct them to WhatsApp. Be concise and professional.`;
const RATE = new Map();
const j = (x,s=200) => new Response(JSON.stringify(x), {status:s, headers:{'content-type':'application/json; charset=UTF-8','cache-control':'no-store','access-control-allow-origin':'*'}});
export default { async fetch(request, env) {
  const u = new URL(request.url);
  if (u.pathname === '/api/chat') {
    if (request.method !== 'POST') return j({error:'Method not allowed'},405);
    const ip = request.headers.get('CF-Connecting-IP') || 'anonymous';
    const b = await request.json().catch(()=>null);
    const message = typeof b?.message === 'string' ? b.message.trim().slice(0,1200) : '';
    const language = ['ar','en','fr'].includes(b?.language) ? b.language : 'ar';
    if (!message) return j({error:'Please enter a question.'},400);
    const now=Date.now(), recent=(RATE.get(ip)||[]).filter(t=>now-t<60000);
    if(recent.length>=8) return j({error:'Too many requests. Please try again shortly.'},429);
    recent.push(now); RATE.set(ip,recent);
    try { const r=await env.AI.run('@cf/ibm-granite/granite-4.0-h-micro',{messages:[{role:'system',content:SYSTEM},{role:'user',content:`Language: ${language}\nQuestion: ${message}`}],max_tokens:220,temperature:0.2}); return j({answer:r?.response||r?.result?.response||r?.choices?.[0]?.message?.content||r?.result?.choices?.[0]?.message?.content||'Please contact AMSIC on WhatsApp: +216 22 635 200.'}); }
    catch(e){ return j({error: language==='fr'?'Veuillez nous contacter sur WhatsApp : +216 22 635 200.':language==='en'?'Please contact AMSIC on WhatsApp: +216 22 635 200.':'يرجى التواصل مع AMSIC عبر WhatsApp: +216 22 635 200.'},503); }
  }
  if(u.pathname==='/robots.txt') return new Response('User-agent: *\nAllow: /\nSitemap: https://amicsolution.aboumajd.workers.dev/sitemap.xml\n',{headers:{'content-type':'text/plain; charset=UTF-8'}});
  if(u.pathname==='/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://amicsolution.aboumajd.workers.dev/</loc></url></urlset>',{headers:{'content-type':'application/xml; charset=UTF-8'}});
  const r=await fetch(SOURCE);
  const bytes = await r.arrayBuffer();
  const html = new TextDecoder('utf-8').decode(bytes);
  return new Response(html,{status:r.status,headers:{'content-type':'text/html; charset=UTF-8','cache-control':'no-store, no-cache, must-revalidate, max-age=0','pragma':'no-cache','expires':'0','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
} };
