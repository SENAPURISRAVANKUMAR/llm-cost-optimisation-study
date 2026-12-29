import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL;
const demoPassword = process.env.DEMO_PASSWORD;
const logPath = path.join(here, 'usage_log.csv');
const cache = new Map();
const maxCacheItems = 200;

const page = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Study Buddy</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6fb;color:#172033;font:16px system-ui,Segoe UI,sans-serif}main{max-width:760px;margin:32px auto;padding:24px;background:#fff;border-radius:18px;box-shadow:0 8px 35px #20305018}h1{margin:0 0 6px}p{color:#526078}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.mode{margin:16px 0;padding:12px;background:#f1f4fa;border-radius:10px}#chat{height:54vh;overflow:auto;border:1px solid #dce2ec;border-radius:12px;padding:14px}.bubble{white-space:pre-wrap;line-height:1.5;margin:10px 0;padding:12px 14px;border-radius:12px;max-width:90%}.user{background:#e7efff;margin-left:auto}.bot{background:#f2f4f7}.meta{font-size:12px;color:#69758a;margin-top:5px}form{display:flex;gap:10px;margin-top:12px}textarea{flex:1;resize:vertical;min-height:54px;padding:12px;border:1px solid #bfc9da;border-radius:10px;font:inherit}button,select{padding:11px 15px;border:0;border-radius:10px;background:#315fe5;color:white;font:inherit;cursor:pointer}select{background:white;color:#172033;border:1px solid #bfc9da}button:disabled{opacity:.6}small{display:block;margin-top:14px;color:#69758a}
</style><main><h1>My Study Buddy</h1><p>A simple chatbot that explains school topics in clear steps.</p>
<div class="mode row"><label for="mode">Study mode:</label><select id="mode"><option value="optimized">Optimized (short prompt, shorter replies, repeat cache)</option><option value="baseline">Baseline (longer prompt, fuller replies)</option></select><label for="access">Demo passcode:</label><input id="access" type="password" autocomplete="current-password" placeholder="Ask the owner" required><span id="status"></span></div>
<section id="chat" aria-live="polite"><div class="bubble bot">Hi! Ask me a study question. I’ll try to explain it clearly and say when I’m unsure.</div></section>
<form id="form"><textarea id="message" placeholder="Ask a question…" required></textarea><button id="send">Send</button></form>
<small>Your API key stays on the server. This demo writes token counts and settings to usage_log.csv; it does not save your messages.</small></main>
<script>
const form=document.querySelector('#form'),input=document.querySelector('#message'),chat=document.querySelector('#chat'),send=document.querySelector('#send'),status=document.querySelector('#status');let history=[];
function bubble(text,kind,meta=''){const div=document.createElement('div');div.className='bubble '+kind;div.textContent=text;if(meta){const m=document.createElement('div');m.className='meta';m.textContent=meta;div.append(m)}chat.append(div);chat.scrollTop=chat.scrollHeight}
form.addEventListener('submit',async e=>{e.preventDefault();const text=input.value.trim();if(!text)return;const mode=document.querySelector('#mode').value;bubble(text,'user');input.value='';send.disabled=true;status.textContent='Thinking…';const messages=[...history,{role:'user',content:text}];try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,mode,access:document.querySelector('#access').value})});const data=await r.json();if(!r.ok)throw new Error(data.error||'Request failed');bubble(data.answer,'bot',data.cached?'Cache hit · 0 new tokens':`${data.model} · ${data.input_tokens} input / ${data.output_tokens} output tokens`);history=[...messages,{role:'assistant',content:data.answer}].slice(-12);status.textContent=''}catch(err){bubble(err.message,'bot');status.textContent=''}finally{send.disabled=false;input.focus()}});
</script></html>`;

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function logUsage(row) {
  if (!fs.existsSync(logPath)) fs.writeFileSync(logPath, 'timestamp,run_name,model,input_tokens,output_tokens,cached\n');
  fs.appendFileSync(logPath, `${row.map(csvCell).join(',')}\n`);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 20_000) reject(new Error('Request is too large.'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function textFromResponse(data) {
  const pieces = [];
  for (const item of data.output ?? []) {
    if (item.type !== 'message') continue;
    for (const part of item.content ?? []) if (part.type === 'output_text') pieces.push(part.text);
  }
  return pieces.join('\n').trim();
}

async function chat(req, res) {
  if (!demoPassword) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'The demo owner has not set DEMO_PASSWORD on the server yet.' }));
    return;
  }
  if (!apiKey || !model) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Set OPENAI_API_KEY and OPENAI_MODEL in your local environment first. Never put the key in this file.' }));
    return;
  }
  let body;
  try { body = JSON.parse(await readBody(req)); }
  catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Send a valid JSON request.' })); return; }
  if (typeof body.access !== 'string' || body.access !== demoPassword) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Enter the demo passcode shared by the owner.' }));
    return;
  }
  let input;
  if (Array.isArray(body.messages)) {
    input = body.messages.slice(-12).filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string');
  } else {
    const message = String(body.message ?? '').trim();
    input = message ? [{ role: 'user', content: message }] : [];
  }
  const run = body.mode === 'baseline' ? 'baseline' : 'optimized';
  const latestUser = [...input].reverse().find(item => item.role === 'user');
  if (!latestUser || input.reduce((sum, item) => sum + item.content.length, 0) > 8000) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Write a question and keep recent chat under 8,000 characters.' })); return; }

  const instructions = run === 'baseline'
    ? 'You are a friendly personal study chatbot for a student. Explain clearly in age-appropriate language, use short steps, define unfamiliar terms, be accurate, and say when you are unsure. Help the learner understand rather than merely giving answers. Keep a supportive tone and do not provide unsafe advice.'
    : 'You are a friendly, age-appropriate study helper. Be accurate, concise, explain steps, and say when unsure.';
  const requestKey = JSON.stringify([run, model, instructions, input]);
  if (run === 'optimized' && cache.has(requestKey)) {
    const answer = cache.get(requestKey);
    logUsage([new Date().toISOString(), run, model, 0, 0, true]);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ answer, model, input_tokens: 0, output_tokens: 0, cached: true }));
    return;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        model,
        store: false,
        instructions,
        input,
        max_output_tokens: run === 'baseline' ? 300 : 120,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `OpenAI returned HTTP ${response.status}.`);
    const answer = textFromResponse(data) || 'I could not make a text answer. Please try again.';
    const inputTokens = Number(data.usage?.input_tokens ?? 0);
    const outputTokens = Number(data.usage?.output_tokens ?? 0);
    logUsage([new Date().toISOString(), run, model, inputTokens, outputTokens, false]);
    if (run === 'optimized') {
      cache.set(requestKey, answer);
      if (cache.size > maxCacheItems) cache.delete(cache.keys().next().value);
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ answer, model, input_tokens: inputTokens, output_tokens: outputTokens, cached: false }));
  } catch (error) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error.message || 'Could not reach OpenAI.' }));
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') return chat(req, res);
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page); return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found');
});

server.listen(port, () => console.log(`My Study Buddy is running at http://localhost:${port}`));
