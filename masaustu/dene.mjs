// Kurulmuş oyunu açar, menüyü bekler, hikâyeyi başlatır, hataları yazar, görüntü alır: node dene.mjs "C:\...\oyun.exe"
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const exe = process.argv[2], W = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), sn = () => Math.round((Date.now() - t0) / 1000) + ' sn', er = [];
const p = spawn(exe, ['--pencere', '--remote-debugging-port=9333', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'thor-'))], { stdio: 'inherit' }); let cikti = null; p.on('exit', c => cikti = c);
const bit = (k, m) => { console.log(sn(), m); if (cikti === null) p.kill(); setTimeout(() => process.exit(k), 1500); };
let pg; while (!pg && Date.now() - t0 < 90000 && cikti === null) { await W(1500); try { pg = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page'); } catch { } }
if (!pg) { bit(1, 'Pencere açılmadı, çıkış kodu ' + cikti); await W(5000); }
const ws = new WebSocket(pg.webSocketDebuggerUrl), cb = {}; let id = 0; await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
ws.onmessage = m => { const d = JSON.parse(m.data); cb[d.id]?.(d); if (d.method === 'Runtime.exceptionThrown') er.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') er.push(d.params.args.map(a => a.value || a.description).join(' ').slice(0, 300)); };
const s = (method, params = {}) => new Promise(r => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); }), ev = async e => (await s('Runtime.evaluate', { expression: e, returnByValue: true })).result?.result?.value;
const foto = async ad => { const r = await s('Page.captureScreenshot'); if (r.result) fs.writeFileSync(ad, Buffer.from(r.result.data, 'base64')); };
await s('Runtime.enable'); console.log(sn(), 'pencere açık:', pg.url, await ev('navigator.userAgent'));
const bekle = async (e, ms, ad) => { const t = Date.now(); while (Date.now() - t < ms && cikti === null) { if (await ev(e)) { console.log(sn(), ad); return true; } await W(2000); } console.log(sn(), 'OLMADI:', ad, '|', await ev('document.body.innerText.slice(0,200)')); return false; };
const menu = await bekle(`document.body.innerText.includes('Yeni oyun')`, 240000, 'menü geldi'); await foto('dene-menu.png');
const tus = async t => ev(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.innerText.trim().startsWith('${t}'))[0];if(!b)return false;b.click();return true})()`);
let oyun = false; if (menu) { console.log(sn(), 'Yeni oyun:', await tus('Yeni oyun')); await W(3000); console.log(sn(), 'Savaşçı:', await tus('Savaşçı')); await W(6000); console.log(sn(), 'ekran:', (await ev('document.body.innerText.slice(0,160)'))?.replace(/\n/g, ' | ')); await W(25000); await foto('dene-oyun.png'); oyun = true; }
console.log('HATA', er.length, JSON.stringify(er.slice(0, 10))); const ok = menu && oyun && !er.length && cikti === null; bit(ok ? 0 : 1, ok ? 'SAĞLAM' : 'SORUN VAR');
