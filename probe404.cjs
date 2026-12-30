const { chromium } = require('playwright');
const fs = require('fs');
const env = fs.readFileSync('.env.production','utf8');
const supaUrl = /VITE_SUPABASE_URL=(.+)/.exec(env)[1].trim();
const anon = /VITE_SUPABASE_PUBLISHABLE_KEY=(.+)/.exec(env)[1].trim().replace(/^"|"$/g,'');
const s = JSON.parse(fs.readFileSync('/tmp/sess.json','utf8'));
const ref = new URL(supaUrl).hostname.split('.')[0];
const payload = { access_token: s.access_token, token_type:'bearer', expires_in:3600, expires_at: Math.floor(Date.now()/1000)+3600, refresh_token: s.refresh_token, user: JSON.parse(Buffer.from(s.access_token.split('.')[1],'base64url').toString()) };
(async () => {
  const b = await chromium.launch();
  for (const vp of [{w:1440,h:900,n:'desktop'},{w:390,h:844,n:'mobile'}]) {
    const ctx = await b.newContext({ viewport:{width:vp.w,height:vp.h} });
    await ctx.addInitScript(([k,v]) => { try { localStorage.setItem(k,v); } catch(e){} }, [`sb-${ref}-auth-token`, JSON.stringify(payload)]);
    const p = await ctx.newPage();
    const bad = [];
    p.on('response', r => { if (r.status() >= 400) bad.push(r.status()+' '+r.url()); });
    p.on('console', m => { if (m.type()==='error') bad.push('CONSOLE '+m.text()); });
    p.on('pageerror', e => bad.push('PAGEERR '+e.message));
    await p.goto('http://localhost:4173/analytics', { waitUntil:'networkidle', timeout:90000 }).catch(e=>bad.push('GOTO '+e.message));
    await p.waitForTimeout(5000);
    console.log('=== '+vp.n+' url=', p.url());
    console.log(bad.length ? bad.slice(0,15).join('\n') : '(nenhum erro)');
    await ctx.close();
  }
  await b.close();
})();