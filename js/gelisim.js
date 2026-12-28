// Thor'un gelişimi: deneyim, seviye, gelişim puanı. Güç, zırh ve öteki dallar kalıcı olarak yükselir
import { BEATS, UPS } from './story.js'; import { YAN } from './bolumler.js'; import { KESIF } from './kesif.js'; import { SN } from './senaryo.js'; import { ABIL } from './powers.js';
export const UST = 5, DALLAR = [
  { k: 'guc', n: 'Güç', ad: ['Yolcunun çekici', 'Uyanmış Mjölnir', 'Fırtına dövmesi', 'Cüce işi', 'Gök demiri', 'Tanrıların öfkesi'], d: 'Bütün vuruşların yüzde 5 sertleşir', o: v => `Vuruş gücü +%${v * 5}` },
  { k: 'zir', n: 'Zırh', ad: ['Yolcu zırhı', 'Demir işleme', 'Kurt postu', 'Cüce dövmesi', 'Asgard zırhı', 'Odin\'in mührü'], d: 'Canın 8 artar, aldığın hasar azalır', o: v => `Can +${v * 8}, hasar -%${(v * 3.5).toLocaleString('tr')}` },
  { k: 'yil', n: 'Yıldırım', ad: ['Kıvılcım', 'Çakım', 'Gök damarı', 'Fırtına kalbi', 'Gök gürültüsü', 'Ragnarök'], d: 'Çağırdığın yıldırım güçlenir, fırtına çabuk dolar', o: v => `Çağrılan yıldırım +%${v * 6}` },
  { k: 'kal', n: 'Kalkan', ad: ['Rüzgâr', 'Bora', 'Demir girdap', 'Kasırga gözü', 'Gök kubbe', 'Kırılmaz'], d: 'Dönen kalkan daha az yıpranır', o: v => `Yıpranma -%${v * 6}` },
  { k: 'cev', n: 'Çeviklik', ad: ['Ağır adım', 'Yol eri', 'Kurt adımı', 'Rüzgâr adımı', 'Bulut adımı', 'Sleipnir'], d: 'Daha hızlı koşar, daha hızlı vurursun', o: v => `Hız +%${(v * 2.5).toLocaleString('tr')}` }];
const say = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, IZ = 70;
// yan: yan görevler (1 bitti, 2 karşına çıktı), kesif: bulunan keşifler, havuz: söylenmiş atışmalar. Hepsi kayıtla birlikte saklanır, ölünce kaybolmaz
export const gelYeni = () => ({ sv: { guc: 0, zir: 0, yil: 0, kal: 0, cev: 0 }, xp: 0, lv: 1, pt: 0, iz: [], yan: {}, kesif: {}, havuz: {} });
export const gerek = lv => 100 + 45 * (lv - 1);
// kayıttan oku: bozuk ya da eski kayıt oyunu durdurmaz
export function gelOku(o) {
  const g = gelYeni(); if (!o || typeof o !== 'object') return g; for (const d of DALLAR) if (say(o.sv?.[d.k], 0, UST)) g.sv[d.k] = Math.floor(o.sv[d.k]); if (say(o.lv, 1, 99)) g.lv = Math.floor(o.lv); if (say(o.xp, 0, 1e5)) g.xp = o.xp; if (say(o.pt, 0, 99)) g.pt = Math.floor(o.pt);
  if (Array.isArray(o.iz)) g.iz = o.iz.filter(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string').slice(-IZ).map(x => [x[0].slice(0, 60), x[1].slice(0, 90)]); if (o.yan && typeof o.yan === 'object') for (const y of YAN) if (o.yan[y.k] === 1 || o.yan[y.k] === 2) g.yan[y.k] = o.yan[y.k]; if (o.kesif && typeof o.kesif === 'object') for (const k of KESIF) if (o.kesif[k.id] === 1) g.kesif[k.id] = 1; if (o.havuz && typeof o.havuz === 'object') for (const an of new Set((SN.havuz || []).map(l => l.an))) if (o.havuz[an] === 1) g.havuz[an] = 1; return g;
}
export const gelKopya = g => ({ sv: { ...g.sv }, xp: Math.round(g.xp), lv: g.lv, pt: g.pt, iz: g.iz.map(x => [...x]), yan: { ...g.yan }, kesif: { ...g.kesif }, havuz: { ...g.havuz } });
// puanlar hero.js'teki gerçek çarpanlardan çıkar; yalnız bir vuruş türünü etkileyen yükseltmeler payı kadar sayılır. Her yükseltme en az bir puan getirir
export const gucPuan = G => { const v = G.gel.sv, u = G.hero.up; return Math.round(100 * (1 + u.dmg * .15) * (1 + v.guc * .05) * (G.hero.odin ? 1.6 : 1) * (1 + v.yil * .024 + v.cev * .015 + u.thr * .05 + u.chain * .05 + u.storm * .04 + u.ult * .04)); };
export const zirhPuan = G => { const v = G.gel.sv, u = G.hero.up, can = (120 + u.hp * 25 + v.zir * 8) / 120, hasar = (1 - v.zir * .035) * (G.hero.odin ? .72 : 1), kalkan = 1.25 / ((1.25 - u.dome * .25) * (1 - v.kal * .06)) - 1; return Math.round(100 * can / hasar * (1 + kalkan * .25 + v.cev * .012 + u.leech * .05)); };
export const izYaz = (G, t) => { const g = G.gel, l = G.endless ? 'Sonsuz fırtına' : G.label || ''; if (!g || g.iz.some(x => x[0] === l && x[1] === t)) return; g.iz.push([l, t]); if (g.iz.length > IZ) g.iz.shift(); };
// deneyim kazan; seviye atlayınca bir gelişim puanı gelir
export function xpVer(G, n) {
  const g = G.gel, h = G.hero; if (!g || !(n > 0)) return; g.xp += n; let y = 0; while (g.xp >= gerek(g.lv) && g.lv < 99) { g.xp -= gerek(g.lv); g.lv++; g.pt++; y = 1; } if (!y) return; izYaz(G, `Seviye ${g.lv}`);
  const f = () => { if (G.state !== 'play' || G.over) return; if (G.cine || G.clash) return G.after(1.5, f); G.ui.toast(`Seviye ${g.lv}: gelişim puanı kazandın`, 2.8); G.audio.sting('up'); h.heal(25); G.fx.ring(h.pos, 5, [1.5, 1.1, .5], .6); G.tut?.('gelisim'); }; G.after(.8, f);
}
export function yukselt(G, k) { const g = G.gel, d = DALLAR.find(x => x.k === k); if (!d || g.pt < 1 || g.sv[k] >= UST) return false; const o = G.hero.maxHp; g.pt--; g.sv[k]++; if (k === 'zir') { G.hero.hp += G.hero.maxHp - o; } izYaz(G, `${d.n} ${g.sv[k]}: ${d.ad[g.sv[k]]}`); G.story.put(); G.audio.play('ready'); G.audio.sting('up'); return true; }
const IC = { quake: 'Yer Yaran', whirl: 'Kasırga', blink: 'Şimşek Adımı', call: 'Göğü Çağır', beam: 'Yıldırım Işını', god: 'Tanrı Hâli' };
const pip = (n, m) => `<i class="pp">${[...Array(m)].map((_, i) => `<b class="${i < n ? 'd' : ''}"></b>`).join('')}</i>`;
export function gelSayfa(G) {
  const g = G.gel, h = G.hero, s = G.stat, gr = gerek(g.lv), kac = i => (BEATS[i]?.n || '').split(':')[0];
  const dal = DALLAR.map(d => { const v = g.sv[d.k], son = v >= UST; return `<div class="dl"><div><b>${d.n} <em>${v}</em></b><span>${d.ad[v]}</span></div><div>${pip(v, UST)}<small>${v ? d.o(v) : d.d}</small></div><button data-up="${d.k}" ${son || g.pt < 1 ? 'disabled' : ''} aria-label="${d.n} dalını yükselt">${son ? 'En üst' : 'Yükselt'}</button></div>`; }).join('');
  const arm = UPS.map(u => `<li class="${h.up[u.k] ? 'on' : ''}"><span>${u.n}</span>${pip(h.up[u.k], 3)}</li>`).join(''), guc = Object.keys(ABIL).map(k => `<li class="${h.ab[k] ? 'on' : ''}"><span>${IC[k] || ABIL[k].n}</span><small>${h.ab[k] ? 'Öğrenildi' : kac(ABIL[k].at)}</small></li>`).join('');
  const yan = YAN.map(y => { const r = g.yan[y.k]; return `<li class="${r === 1 ? 'on' : ''}"><span>${r ? y.ad : 'Henüz karşına çıkmadı'}</span><small>${r === 1 ? 'Tamamlandı' : r ? 'Yarım kaldı' : '…'}</small></li>`; }).join(''), sy = Object.keys(g.kesif).length, iz = g.iz.slice(-14).reverse().map(x => `<li><small>${x[0]}</small><span>${x[1]}</span></li>`).join('');
  return `<div class="gel"><header><h2>Thor'un gelişimi</h2><p>Seviye <b>${g.lv}</b></p><div class="xp"><i style="transform:scaleX(${Math.min(1, g.xp / gr).toFixed(3)})"></i></div><small>Sonraki seviyeye ${Math.max(0, Math.ceil(gr - g.xp))} deneyim</small></header>
  <div class="pu"><div><b>${gucPuan(G)}</b><span>Güç puanı</span></div><div><b>${zirhPuan(G)}</b><span>Zırh puanı</span></div><div class="${g.pt ? 'var' : ''}"><b>${g.pt}</b><span>Gelişim puanı</span></div></div>
  <section class="dal">${dal}</section>
  <section class="iki"><div><h3>Gök armağanları</h3><ul>${arm}</ul></div><div><h3>Güçler</h3><ul>${guc}</ul></div><div><h3>Yan görevler</h3><ul>${yan}<li class="${sy ? 'on' : ''}"><span>Keşifler</span><small>${sy} / ${KESIF.length}</small></li></ul></div><div><h3>Savaş izleri</h3><ul class="sv">${[['Yıkılan düşman', s.kills], ['Kusursuz kalkan', s.parry], ['Kusursuz kaçış', s.kac || 0], ['Bitirici vuruş', s.fin || 0], ['Boşaltılan yük', s.yuk || 0], ['En uzun dizi', s.maxCombo]].map(x => `<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join('')}</ul></div></section>
  <section class="iz"><h3>Yolculuğun</h3><ol>${iz || '<li><span>Yol yeni başlıyor.</span></li>'}</ol></section>
  <div class="row"><button class="pr" data-b>Tamam</button></div></div>`;
}
