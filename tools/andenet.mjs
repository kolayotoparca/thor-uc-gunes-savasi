// Senaryo ile oyunun birbirini tuttuğunu denetler:  node tools/andenet.mjs   →  TEMİZ ya da sorun listesi
//  ÇALINMIYOR sahne an     söylenen satırı olan an hiçbir görev dosyasında (g01…g10.js, gson.js, gyan.js) geçmiyor
//  HAVUZ an                havuzdaki atışmanın konuşanlarını kapsayan bir havuz(G, s, [...]) çağrısı yok
//  YOK dosya sahne an      oyna / soz / sozBek / soyle / satirlar çağrısı senaryoda söylenen satırı olmayan bir anı istiyor
//  ESKİ dosya -> dosya     oyunun yüklediği bir dosya emekli bir bölüm dosyasını içe alıyor
import fs from 'fs'; const { SN } = await import('../js/senaryo.js');
const kok = new URL('../js/', import.meta.url), oku = f => fs.readFileSync(new URL(f, kok), 'utf8'), var_ = f => fs.existsSync(new URL(f, kok));
const EMEKLI = ['ara.js', 'tuz.js', 'dunya.js', 'gercek.js', 'kapi.js', 'viktor.js', 'yan.js', 'gunluk.js'], GOREV = f => /^(g\d\d|gson|gyan)\.js$/.test(f);
// oyunun gerçekten yüklediği dosyalar: main.js'ten başlayan içe alma zinciri
const canli = new Set(), sorun = []; const gez = f => { if (canli.has(f) || !var_(f)) return; canli.add(f); for (const m of oku(f).matchAll(/from\s*'\.\/([\w.]+)'|import\s*'\.\/([\w.]+)'|import\(\s*'\.\/([\w.]+)'\s*\)/g)) { const g = m[1] || m[2] || m[3]; if (EMEKLI.includes(g)) sorun.push(`ESKİ ${f} -> ${g}`); else gez(g); } }; gez('main.js');
const gorev = fs.readdirSync(kok).filter(GOREV), src = Object.fromEntries(gorev.map(f => [f, oku(f)]));
for (const f of gorev) if (!canli.has(f)) sorun.push(`YÜKLENMİYOR ${f}`);
// 1) senaryodaki her an bir görev dosyasında geçiyor mu
const T = Object.values(src);
for (const sn in SN) for (const an of new Set(SN[sn].map(l => l.an))) {
  if (sn === 'havuz') { const K = new Set(SN[sn].filter(l => l.an === an).map(l => l.k)); const ok = T.some(t => [...t.matchAll(/\bhavuz\(\s*G,\s*s,\s*\[([^\]]*)\]/g)].some(m => { const L = m[1].match(/\w+/g) || []; return [...K].every(k => L.includes(k)); })); if (!ok) sorun.push(`HAVUZ ${an} (${[...K].join(', ')})`); continue; }
  if (!T.some(t => new RegExp(`['"\`]${sn}['"\`]`).test(t) && new RegExp(`['"\`]${an}['"\`]`).test(t))) sorun.push(`ÇALINMIYOR ${sn} ${an}`);
}
// 2) oyunda istenen her an senaryoda var mı
for (const f of new Set([...canli, ...gorev])) { if (f === 'senaryo.js') continue; for (const m of oku(f).matchAll(/\b(?:oyna|soz|sozBek|soyle|satirlar)\(\s*(?:G,\s*s,\s*)?['"](\w+)['"],\s*['"](\w+)['"]/g)) if (!(SN[m[1]] || []).some(l => l.an === m[2])) sorun.push(`YOK ${f} ${m[1]} ${m[2]}`); }
for (const s of sorun) console.log(s);
console.log(sorun.length ? sorun.length + ' sorun' : 'TEMİZ');
