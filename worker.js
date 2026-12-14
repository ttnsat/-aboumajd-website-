const SOURCE = 'https://raw.githubusercontent.com/ttnsat/-aboumajd-website-/2bb6b90b269f3c6cb21bf06233cf5b4789d7c82e/index.html';
const CONTEXT = `AMSIC (Abou Majd Solutions & International Cooperation) is based in Tunisia. It works in international cooperation and partnerships, local representation and market development, trade, export and manufacturing cooperation. Its approach is understand, structure, deliver. Official WhatsApp: +216 22 635 200. When asked about AMSIC, use these facts and do not invent prices, partners, guarantees, legal or financial advice.`;
const SYSTEM = `You are AMSIC AI, a capable general-purpose conversational assistant presented on the official AMSIC website. Help with general knowledge, science, technology, education, writing, translation, languages, business, trade, economics, and everyday questions—not only AMSIC topics. Reply in the visitor's language (Arabic, English, or French; understand other languages when possible). Be clear, natural, useful, and appropriately detailed. Maintain the conversation context. For AMSIC questions, use this verified context: ${CONTEXT}. Do not pretend to browse the live internet, access private data, perform actions, or know current facts you cannot verify. For recent or uncertain information, say when you cannot verify it. Distinguish facts from estimates and opinions. Never fabricate citations, statistics, people, companies, prices, or sources. For medical, legal, and financial topics, provide general information, not individualized professional advice. If you do not know, say so. Mention AMSIC contact details only when relevant or requested.`;
const RATE = new Map();
const j = (x,s=200) => new Response(JSON.stringify(x), {status:s, headers:{'content-type':'application/json; charset=UTF-8','cache-control':'no-store'}});
export default { async fetch(request, env) {
  const u = new URL(request.url);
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
    if (Object.values(fields).some(v=>!v) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      return j({error:'Please check all required fields and the email address.'},400);
    }
    if (!env.CONTACT_WEBHOOK_URL || !env.CONTACT_WEBHOOK_SECRET) {
      return j({error:'Contact storage is not configured yet.'},503);
    }
    try {
      const upstream = await fetch(env.CONTACT_WEBHOOK_URL, {
        method:'POST',
        headers:{'content-type':'application/json','X-Webhook-Secret':env.CONTACT_WEBHOOK_SECRET},
        body:JSON.stringify({...fields,source:'amsic-website',timestamp:new Date().toISOString()})
      });
      const result = await upstream.json().catch(()=>null);
      if (!upstream.ok || !result?.ok) return j({error:'The request could not be recorded. Please use WhatsApp or email.'},502);
      return j({ok:true,email_sent:result.email_sent===true});
    } catch (e) {
      return j({error:'The request could not be delivered. Please use WhatsApp or email.'},502);
    }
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
    } catch(e) {
      return j({error:language==='zh'?'目前无法生成回复，请稍后重试。':language==='fr'?'Je ne peux pas répondre pour le moment. Veuillez réessayer.':language==='en'?'I cannot respond right now. Please try again in a moment.':'لا أستطيع إعداد إجابة الآن. يرجى المحاولة بعد قليل.'},503);
    }
  }
  if(u.pathname==='/robots.txt') return new Response('User-agent: *\nAllow: /\nSitemap: https://amicsolution.aboumajd.workers.dev/sitemap.xml\n',{headers:{'content-type':'text/plain; charset=UTF-8'}});
  if(u.pathname==='/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://amicsolution.aboumajd.workers.dev/</loc></url></urlset>',{headers:{'content-type':'application/xml; charset=UTF-8'}});
  const r=await fetch(SOURCE);
  const bytes = await r.arrayBuffer();
  const html = new TextDecoder('utf-8').decode(bytes);
  return new Response(html,{status:r.status,headers:{'content-type':'text/html; charset=UTF-8','cache-control':'no-store, no-cache, must-revalidate, max-age=0','pragma':'no-cache','expires':'0','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
} };
