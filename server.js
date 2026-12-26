import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { nanoid } from "nanoid";
import archiver from "archiver";
import Groq from "groq-sdk";

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const generatedDir = path.join(__dirname, "generated");
await fs.mkdir(generatedDir, { recursive: true });

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const page = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0b0b0e"><title>VOID AI — Coding Engine</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#0b0b0e;--panel:#141419;--line:#292932;--muted:#92929d;--red:#f12b45;--text:#f5f5f7}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 70% 0%,#35111b 0,transparent 38%),var(--bg);color:var(--text);font-family:Manrope,system-ui;min-height:100vh}
main{width:min(850px,calc(100% - 34px));margin:auto}.top{height:76px;border-bottom:1px solid #25232a;display:flex;align-items:center;justify-content:space-between}
.logo{font-weight:800;font-size:21px;letter-spacing:2px}.logo span{color:var(--red)}.status{font:10px 'DM Mono';color:#a4a4ae}.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#4bd69b;margin-right:7px}
.hero{padding:85px 0 32px}.eyebrow{font:10px 'DM Mono';letter-spacing:2px;color:#fa6478}.eyebrow:before{content:"";display:inline-block;width:22px;height:1px;background:var(--red);vertical-align:middle;margin-right:9px}
h1{font-size:clamp(42px,8vw,68px);line-height:1.05;letter-spacing:-3px;margin:20px 0 14px}h1 span{color:var(--red)}.desc{color:var(--muted);font-size:13px;line-height:1.8;max-width:570px}
.card{background:linear-gradient(140deg,#19161c,#111115);border:1px solid #40323a;border-radius:13px;overflow:hidden;box-shadow:0 18px 60px #0008}
.cardhead{padding:16px 18px;border-bottom:1px solid #302932;font:10px 'DM Mono';letter-spacing:1.4px;color:#c8c0c8}
textarea{width:100%;min-height:155px;resize:vertical;background:transparent;border:0;outline:0;color:white;padding:20px;font:13px/1.8 Manrope}textarea::placeholder{color:#696771}
.actions{padding:0 15px 15px;display:flex;align-items:center;justify-content:space-between;gap:12px}.hint{font-size:10px;color:#777680}
button,.download{border:0;border-radius:8px;background:linear-gradient(120deg,#fa3b54,#bd142e);color:white;padding:12px 16px;font:700 11px Manrope;cursor:pointer;text-decoration:none}
button:disabled{opacity:.5}.loading,.result,.error{margin-top:22px;border-radius:11px;padding:17px}.loading{background:#211217;border:1px solid #57202d;color:#ff9baa;font-size:12px}
.result{background:#111115;border:1px solid var(--line)}h2{font-size:23px;margin:10px 0 5px}.summary{font-size:11px;color:var(--muted);margin-bottom:17px}
.file{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #24242b;font-size:11px}.file small{margin-left:auto;color:#777;font-family:'DM Mono'}
.downloadrow{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:17px}.downloadrow strong{font-size:11px}.downloadrow p{font-size:10px;color:#888;margin:4px 0}
.error{background:#281116;border:1px solid #722638;color:#ff9baa;font-size:11px;line-height:1.6}
footer{margin:75px 0 20px;padding:20px 0;border-top:1px solid #24242b;display:flex;justify-content:space-between;color:#666;font:9px 'DM Mono';letter-spacing:1px}
.hidden{display:none!important}@media(max-width:560px){.hero{padding-top:65px}h1{letter-spacing:-2px}.actions{align-items:flex-end}.hint{max-width:145px;line-height:1.5}.downloadrow{align-items:stretch;flex-direction:column}.download{text-align:center}footer{font-size:8px}}
</style></head><body><main>
<header class="top"><div class="logo">VOID<span>AI</span></div><div class="status"><i class="dot"></i><span id="status">CHECKING ENGINE</span></div></header>
<section class="hero"><div class="eyebrow">YOUR IDEAS. BUILT.</div><h1>Build something<br><span>extraordinary.</span></h1>
<p class="desc">Jelaskan aplikasi atau website yang kamu inginkan. VOID AI akan membuat file proyek lengkap dan mengemasnya menjadi ZIP untuk diunduh.</p></section>
<section class="card"><div class="cardhead">✳ &nbsp; PROJECT INSTRUCTIONS <span style="float:right;color:#777">GROQ POWERED</span></div>
<textarea id="prompt" maxlength="12000" placeholder="Contoh: Buat website toko online modern dengan katalog produk, keranjang belanja, dashboard admin, dan desain responsif..."></textarea>
<div class="actions"><span class="hint">Jelaskan fitur, desain, dan platform secara detail.</span><button id="go">Generate files ↗</button></div></section>
<div id="loading" class="loading hidden">VOID AI sedang membangun proyek dan menyusun file...</div>
<div id="error" class="error hidden"></div>
<section id="result" class="result hidden"><div class="eyebrow">GENERATION COMPLETE</div><h2 id="title">Project ready</h2><div class="summary" id="summary"></div>
<div class="cardhead" style="padding-left:0;padding-right:0">PROJECT FILES <span id="count" style="float:right"></span></div><div id="files"></div>
<div class="downloadrow"><div><strong>Project packaged.</strong><p>Unduh semua file dalam satu ZIP.</p></div><a id="download" class="download">↓ Download ZIP</a></div></section>
<footer><span>VOID AI © 2026</span><span>BUILT FOR BUILDERS ●</span></footer></main>
<script>
const $=id=>document.getElementById(id);
async function health(){try{const r=await fetch('/api/health');const d=await r.json();$('status').textContent=d.configured?'GROQ CONNECTED':'GROQ KEY MISSING';$('status').style.color=d.configured?'#71dba8':'#ff7789'}catch{$('status').textContent='ENGINE OFFLINE'}}
function size(n){return n<1024?n+' B':(n/1024).toFixed(1)+' KB'}
$('go').onclick=async()=>{const prompt=$('prompt').value.trim();$('error').classList.add('hidden');$('result').classList.add('hidden');if(prompt.length<4){$('error').textContent='Tulis deskripsi proyek terlebih dahulu.';$('error').classList.remove('hidden');return}
$('go').disabled=true;$('loading').classList.remove('hidden');try{const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});const d=await r.json();if(!r.ok)throw Error(d.error||'Gagal membuat proyek.');
$('title').textContent=d.projectName;$('summary').textContent=d.summary;$('count').textContent=d.files.length+' FILES';$('files').innerHTML='';
for(const f of d.files){const row=document.createElement('div');row.className='file';const name=document.createElement('span');name.textContent='▣ &nbsp;'+f.path;const sizeEl=document.createElement('small');sizeEl.textContent=size(f.size);row.append(name,sizeEl);$('files').append(row)}
$('download').href=d.downloadUrl;$('result').classList.remove('hidden');$('result').scrollIntoView({behavior:'smooth'});
}catch(e){$('error').textContent=e.message;$('error').classList.remove('hidden')}finally{$('go').disabled=false;$('loading').classList.add('hidden')}};
health();
</script></body></html>`;

app.get("/", (_req, res) => res.type("html").send(page));
app.get("/api/health", (_req, res) => res.json({ ok: true, provider: "Groq", model: MODEL, configured: Boolean(groq) }));

const systemPrompt = `You are VOID AI, an expert software engineer. Return ONLY valid JSON:
{"projectName":"short-name","summary":"brief description","files":[{"path":"index.html","content":"complete file content"}]}
Create a complete usable project for the user's request. Include README.md with run instructions. Use relative safe file paths only. Maximum 30 files and 1.5 MB total. No markdown fences or text outside JSON. Never include secrets or API keys. Do not create malware, ransomware, credential theft, stealth, persistence, destructive scripts, or unauthorized access tools.`;

function safeManifest(data) {
  if (!data || !Array.isArray(data.files) || data.files.length < 1 || data.files.length > 30) throw Error("Manifest proyek tidak valid.");
  let total=0; const seen=new Set();
  const files=data.files.map(f=>{
    if(typeof f.path!=="string"||typeof f.content!=="string")throw Error("Format file tidak valid.");
    const p=f.path.replaceAll("\\\\","/");
    if(p.startsWith("/")||p.split("/").some(x=>!x||x==="."||x==="..")||!/^[a-zA-Z0-9._/-]+$/.test(p))throw Error("Path file tidak aman.");
    if(seen.has(p))throw Error("Path file duplikat.");seen.add(p);total+=Buffer.byteLength(f.content);
    return {path:p,content:f.content};
  });
  if(total>1500000)throw Error("Ukuran proyek melebihi 1.5 MB.");
  const projectName=String(data.projectName||"void-project").toLowerCase().replace(/[^a-z0-9-_]+/g,"-").slice(0,48)||"void-project";
  return {projectName,summary:String(data.summary||"Project generated by VOID AI").slice(0,500),files};
}

app.post("/api/generate",async(req,res)=>{
  try{
    if(!groq)return res.status(503).json({error:"GROQ_API_KEY belum diatur di Environment Variables Render."});
    const prompt=String(req.body?.prompt||"").trim();
    if(prompt.length<4)return res.status(400).json({error:"Jelaskan proyek yang ingin dibuat."});
    if(prompt.length>12000)return res.status(413).json({error:"Prompt terlalu panjang (maksimal 12.000 karakter)."});
    const completion=await groq.chat.completions.create({model:MODEL,temperature:0.2,max_completion_tokens:16000,response_format:{type:"json_object"},messages:[{role:"system",content:systemPrompt},{role:"user",content:prompt}]});
    const raw=completion.choices?.[0]?.message?.content||"";let parsed;
    try{parsed=JSON.parse(raw)}catch{throw Error("Respons AI bukan JSON valid. Coba lagi dengan instruksi lebih spesifik.");}
    const manifest=safeManifest(parsed);const id=nanoid(12);const dir=path.join(generatedDir,id);await fs.mkdir(dir,{recursive:true});
    for(const f of manifest.files){const dest=path.join(dir,f.path);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,f.content,"utf8");}
    await fs.writeFile(path.join(dir,"void-manifest.json"),JSON.stringify({projectName:manifest.projectName,summary:manifest.summary},null,2));
    res.json({id,projectName:manifest.projectName,summary:manifest.summary,files:manifest.files.map(f=>({path:f.path,size:Buffer.byteLength(f.content)})),downloadUrl:`/api/projects/${id}/download`});
  }catch(e){console.error(e);res.status(500).json({error:e.message||"Gagal membuat proyek."});}
});
app.get("/api/projects/:id/download",async(req,res)=>{
  const id=String(req.params.id||"");if(!/^[A-Za-z0-9_-]{8,30}$/.test(id))return res.status(400).json({error:"ID tidak valid."});
  const dir=path.join(generatedDir,id);
  try{await fs.access(path.join(dir,"void-manifest.json"));res.setHeader("Content-Type","application/zip");res.setHeader("Content-Disposition",`attachment; filename="VOID-${id}.zip"`);const archive=archiver("zip",{zlib:{level:9}});archive.on("error",()=>res.end());archive.pipe(res);archive.directory(dir,false);await archive.finalize();}
  catch{return res.status(404).json({error:"Proyek tidak ditemukan."});}
});
app.listen(PORT,"0.0.0.0",()=>console.log(`VOID AI listening on ${PORT}`));
