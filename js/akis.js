// Hikâye akışı ekranı: on görev sırasıyla (geçilen, bulunulan, henüz açılmamış), yan görevler sunuldukları görevin altında dal olarak
// Açılmamış görevin adı, özeti ve yeri sayfaya hiç yazılmaz (öğe incelense de görünmez)
import { PERDE, BOLUM, NO, perde, YAN } from './bolumler.js'; import { BEATS } from './story.js';
const SON = BOLUM.length, DIK = '(max-width:760px) and (orientation:portrait)', cl = (v, a, b) => Math.max(a, Math.min(b, v));
const az = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// en: ulaşılan en ileri bölüm (SON = hikâye bitti), su: bulunulan bölüm (-1 = bitmiş oyun)
export function akisDurum(G) {
  const canli = !G.endless && ['play', 'pause', 'gel', 'akis', 'dead'].includes(G.state), s = G.save.akis() || (canli ? null : { beat: 0, enb: 0 }); /* kayıt yokken de açılır: bütün bölümler baştan seçilebilir */
  const i = cl(canli ? G.story.i || 0 : s.beat, 0, SON - 1), enb = s?.enb || 0, en = enb >= BEATS.length ? SON : Math.min(Math.max(i, enb), SON - 1), yan = (canli ? G.gel : s.gel)?.yan || {};
  return { canli, en, top: SON, su: !canli && s.bit ? -1 : i, yan: YAN.map(y => { const r = yan[y.k], j = NO[y.g]; /* d bitti, s karşına çıktı ama bitmedi, b henüz görülmedi, k kilitli */ return { y, j, d: r === 1 ? 'd' : r === 2 ? 's' : 'b' }; }) };
}
const ELMAS = n => `<i class="e"><svg viewBox="0 0 44 44" aria-hidden="true"><path class="hl" d="M22 1 43 22 22 43 1 22Z"/><path class="gv" d="M22 7 37 22 22 37 7 22Z"/>${n ? `<text x="22" y="26.6" text-anchor="middle">${n}</text>` : '<path class="kl" d="M18.4 21v-2.4a3.6 3.6 0 0 1 7.2 0V21M16.6 21h10.8v7H16.6Z"/>'}</svg></i>`;
const YE = '<i class="e"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="gv" d="M10 2 18 10 10 18 2 10Z"/><path class="cr" d="m7.2 7.2 5.6 5.6m0-5.6-5.6 5.6"/></svg></i>', YD = { d: 'Tamamlandı', s: 'Yarım kaldı', b: 'Henüz karşına çıkmadı', k: 'Kilitli' };
export function akisEkran(ui, kapat) {
  const G = ui.G, D = akisDurum(G); if (!D) return kapat(); const { en, su, canli } = D, hal = j => j === su ? 'b' : j < en ? 'd' : 'e' /* kilit yok: her bölüm baştan oynanabilir */, P = PERDE.map(p => ({ p, L: BOLUM.map((b, j) => j).filter(j => BOLUM[j].p === p.k) })).filter(q => q.L.length);
  const yanH = (q, n) => `<li class="ak-y ${q.d}"><button data-y="${n}">${YE}<span><b>${q.d === 'k' ? '???' : q.d === 'b' ? YD.b : q.y.ad}</b>${'ds'.includes(q.d) ? `<small>${q.d === 's' && canli && su === q.j ? 'Seni bekliyor' : YD[q.d]}</small>` : ''}</span></button></li>`;
  const bolH = j => { const b = BOLUM[j], h = hal(j), k = h === 'k', Y = D.yan.map((q, n) => q.j === j ? yanH(q, n) : '').join(''); return `<li class="ak-b ${h}${h === 'b' && j < en ? ' d' : ''}" style="--y:${Math.sin(j * 1.15 + .6).toFixed(2)}"><button class="ak-d" data-j="${j}"${h === 'b' ? ' aria-current="step"' : ''}${k ? ` aria-label="${j + 1}. sıra, kilitli"` : ''}><span class="t">${h === 'b' ? '<em>Buradasın</em>' : h === 'e' ? '<em>En ileri yerin</em>' : ''}<b>${k ? '???' : b.ad}</b>${k ? '' : `<span>${j < en ? b.konum : b.on}</span>`}</span>${ELMAS(k ? 0 : j + 1)}</button>${Y ? `<ul>${Y}</ul>` : ''}</li>`; };
  const n = ui.show(`<div class="akis"><header class="ak-ust"><div><h2>Hikâye akışı</h2><p><b>${en}</b> / ${SON} tamamlandı</p></div><nav aria-label="Görevler">${P.map((q, i) => { const ac = q.L[0] <= en, t = q.L.filter(j => j < en).length; return `<button data-p="${i}" aria-label="${ac ? `${q.p.ad}, ${q.p.alt}: ${t} / ${q.L.length}` : 'Kilitli perde'}">${q.L.map(j => `<i class="${hal(j)}${j < en ? ' d' : ''}"></i>`).join('')}</button>`; }).join('')}</nav></header>
  <div class="ak-gor"><div class="ak-yol"><svg class="ak-hat" aria-hidden="true"></svg>${P.map((q, i) => { const ac = q.L[0] <= en; return `<section class="ak-perde${ac ? '' : ' k'}" data-s="${i}"><header>${ac ? `<small>${q.p.ad}</small><h3>${q.p.alt}</h3>` : '<small>Kilitli</small><h3>???</h3>'}</header><ol>${q.L.map(bolH).join('')}</ol></section>`; }).join('')}</div></div>
  <footer class="ak-alt"><div class="ak-ay" aria-live="polite"></div><div class="row"></div></footer></div>`, true, kapat);
  const q = s => n.querySelector(s), gor = q('.ak-gor'), yol = q('.ak-yol'), hat = q('.ak-hat'), ay = q('.ak-ay'), row = q('.row'), B = [...n.querySelectorAll('.ak-d')], Yb = [...n.querySelectorAll('[data-y]')], Pb = [...n.querySelectorAll('[data-p]')], S = [...n.querySelectorAll('.ak-perde')], dik = () => matchMedia(DIK).matches;
  let sec = null, sabit = false, ta = 0, hv = 0, suruk = 0, fare = 0, fx, fy;
  // ---- hat: düğümlerin gerçek yerlerinden çizilir
  const ciz = () => {
    const R = yol.getBoundingClientRect(), dk = dik(), m = b => { const r = b.querySelector('.e').getBoundingClientRect(); return [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top]; }, N = B.map(m), f = v => v.toFixed(1); if (!R.width) return; hat.setAttribute('viewBox', `0 0 ${f(R.width)} ${f(R.height)}`); hat.style.width = R.width + 'px'; hat.style.height = R.height + 'px';
    const parca = (a, b) => { let d = ''; for (let j = a; j < b; j++) { const [x, y] = N[j], [X, Y] = N[j + 1], o = (dk ? Y - y : X - x) * .5; d += (j === a ? `M${f(x)} ${f(y)}` : '') + (dk ? `C${f(x)} ${f(y + o)} ${f(X)} ${f(Y - o)} ` : `C${f(x + o)} ${f(y)} ${f(X - o)} ${f(Y)} `) + `${f(X)} ${f(Y)}`; } return d; }, e = Math.min(en, SON - 1), gd = parca(0, e);
    hat.innerHTML = `<path class="kp" d="${parca(e, SON - 1)}"/><path class="hl" d="${gd}"/><path class="al" d="${gd}"/><path class="is" d="${gd}"/>` + Yb.map(b => { const o = D.yan[b.dataset.y], [x, y] = N[o.j], [X, Y] = m(b); return `<path class="yn ${o.d}" d="M${f(x)} ${f(y)}V${f(Y - 12)}Q${f(x)} ${f(Y)} ${f(x + 12)} ${f(Y)}H${f(X)}"/>`; }).join('');
  };
  // ---- ayrıntı
  const oyna = (j, ad, c = '') => `<button class="${c}" data-o="${j}">${ad}</button>`, tamam = '<button class="pr" data-b>Tamam</button>', durur = `${canli ? 'Bulunduğun görev yarım kalır, ilerlemen silinmez.' : 'İlerlemen silinmez.'}${en < SON ? ' Kaldığın yere buradan dönersin.' : ''}`;
  const goster = b => {
    if (!b || b === sec) return; sec?.classList.remove('sec'); sec = b; b.classList.add('sec'); let ust, ad, metin, dugme = '', not = '', c;
    if (b.dataset.y !== undefined) { const o = D.yan[b.dataset.y], a = o.d === 'k', bu = canli && su === o.j; c = o.d; ust = a ? 'Yan görev' : `Yan görev, ${BOLUM[o.j].ad}`; ad = a ? '???' : o.d === 'b' ? YD.b : o.y.ad; metin = { d: o.y.oz, s: bu ? 'Bu görevde seni bekliyor. Altın ışığı izle.' : 'Karşına çıktı ama yarım kaldı. Görevi yeniden oynarsan altın ışığı yine bulursun.', b: bu ? 'Bu görevde bir iş daha var. Çevrene bak, altın ışığı ara.' : 'Bu görevde bir iş daha var. Yeniden oynarsan karşına çıkar.', k: 'Hikâye buraya gelince açılır.' }[o.d]; if ((o.d === 's' || o.d === 'b') && !bu) { dugme = oyna(o.j, 'Görevi yeniden oyna'); not = durur; } }
    else { const j = +b.dataset.j, h = hal(j), o = BOLUM[j], p = perde(o.p); c = h; if (h === 'k') { ust = 'Kilitli'; ad = '???'; metin = 'Hikâye buraya gelince açılır.'; } else { ust = `${p.ad}, ${p.alt}`; ad = o.ad; metin = j < en ? o.oz : o.on; if (h === 'b') { ust += '. Buradasın'; if (!canli) dugme = oyna('c', 'Buradan devam et'); } else if (h === 'e') { ust += '. En ileri yerin'; dugme = oyna(j, 'Kaldığın yere dön'); } else { dugme = oyna(j, 'Bu görevi yeniden oyna'); not = durur; } } }
    ay.className = 'ak-ay ' + c; ay.innerHTML = `<small>${ust}</small><h3>${ad}</h3><p>${metin}</p>${not ? `<p class="nt">${not}</p>` : ''}`; const od = row.contains(document.activeElement); row.innerHTML = dugme + tamam; if (od) row.firstElementChild.focus({ preventScroll: true });
  };
  // düğümü görüş alanına al: ortala = klavye ve kol; fareyle yalnız kenarda kalan kayar
  const kay = (b, ortala, hiz) => { const r = b.getBoundingClientRect(), g = gor.getBoundingClientRect(), e = b.querySelector('.e')?.getBoundingClientRect() || r, k = az() ? 'auto' : hiz || 'smooth'; if (dik()) { if (ortala || r.top < g.top || r.bottom > g.bottom) gor.scrollTo({ top: gor.scrollTop + (r.top + r.bottom) / 2 - g.top - g.height * .5, behavior: k }); } else if (ortala || r.left < g.left + 24 || r.right > g.right - 24) gor.scrollTo({ left: gor.scrollLeft + e.left + r.width * .4 - g.left - g.width * .5, behavior: k }); };
  const odak = b => { document.body.classList.add('nv'); b?.focus({ preventScroll: true }); return true; };
  const perdeAc = i => { const b = B[P[i].L.find(j => j === su) ?? P[i].L[0]]; goster(b); kay(b, true); };
  // oklar ve kol: ana hatta sağ sol, dallara ve düğmelere aşağı, perde şeridine yukarı. Dikeyde sıra yukarıdan aşağı
  n.akYon = (dx, dy) => {
    const c = document.activeElement, dl = b => [...b.parentNode.querySelectorAll('[data-y]')], j = c?.dataset?.j !== undefined ? +c.dataset.j : c?.dataset?.y !== undefined ? D.yan[c.dataset.y].j : -1, act = () => odak(row.querySelector('button'));
    if (row.contains(c)) { if (dy < 0) return odak(sec); const L = [...row.children]; return dx ? odak(L[cl(L.indexOf(c) + dx, 0, L.length - 1)]) : true; }
    if (Pb.includes(c)) { if (dx) { const i = cl(Pb.indexOf(c) + dx, 0, Pb.length - 1); perdeAc(i); return odak(Pb[i]); } return dy > 0 ? odak(sec) : true; }
    if (j < 0) return odak(sec || B[Math.max(su, 0)]);
    if (dik()) { if (dx) return dx > 0 ? act() : true; const L = [...n.querySelectorAll('.ak-yol button')], i = L.indexOf(c) + dy; return i < 0 ? odak(Pb[0]) : i >= L.length ? act() : odak(L[i]); }
    if (dx) return odak(B[cl(j + dx, 0, SON - 1)]); const L = [B[j], ...dl(B[j])], i = L.indexOf(c) + dy; return i < 0 ? odak(Pb[P.findIndex(p => p.L.includes(j))]) : i >= L.length ? act() : odak(L[i]);
  };
  n.addEventListener('focusin', e => { const b = e.target.closest('[data-j],[data-y]'); if (!b) return; goster(b); kay(b, performance.now() - fare > 400); });
  // basılı tutulan Enter önce düğümü, sonra oynatma düğmesini art arda tıklamasın
  n.addEventListener('keydown', e => { if (e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) e.preventDefault(); });
  n.onclick = e => {
    if (performance.now() - suruk < 120) return; const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o;
    if (b.dataset.b !== undefined) return kapat(); if (b.dataset.p !== undefined) return perdeAc(+b.dataset.p); if (o !== undefined) { if (performance.now() - ta < 320) return; return o === 'c' ? G.startStory(G.save.get().beat, false, true) : G.bolumOyna(+o); }
    goster(b); sabit = true; if (e.detail === 0) { const a = row.querySelector('[data-o]'); if (a) { ta = performance.now(); a.focus({ preventScroll: true }); } }
  };
  // fare: üstünde duran düğüm okunur; düğmeye giderken yolda değilen düğümler ayrıntıyı değiştirmez. Tekerlek ve sürükleme akışı kaydırır
  n.addEventListener('pointermove', e => { fx = e.screenX; fy = e.screenY; });
  n.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || fx === undefined || fx === e.screenX && fy === e.screenY) return; /* akış kayınca imlecin altına gelen düğüm sayılmaz */ clearTimeout(hv); const b = e.target.closest('[data-j],[data-y]'); if (b && !gor.classList.contains('sr')) hv = setTimeout(() => { if (n.isConnected) goster(b); }, sabit ? 420 : 150); });
  n.addEventListener('pointerdown', () => { fare = performance.now(); }, true);
  gor.addEventListener('wheel', e => { if (dik() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); gor.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1); }, { passive: false });
  gor.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; const x = e.clientX, y = e.clientY, sl = gor.scrollLeft, st = gor.scrollTop; let on = false; const mv = v => { if (!on && Math.hypot(v.clientX - x, v.clientY - y) < 6) return; on = true; gor.classList.add('sr'); gor.scrollLeft = sl - (v.clientX - x); gor.scrollTop = st - (v.clientY - y); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); gor.classList.remove('sr'); if (on) suruk = performance.now(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  const bak = () => { const g = gor.getBoundingClientRect(), dk = dik(), w = dk ? g.height : g.width, sp = dk ? gor.scrollTop : gor.scrollLeft, son = (dk ? gor.scrollHeight : gor.scrollWidth) - w - sp, o = (dk ? g.top : g.left) + 2 + w * (sp < w / 2 ? sp / w : son < w / 2 ? 1 - son / w : .5); let k = 0; S.forEach((s, i) => { const r = s.getBoundingClientRect(); if ((dk ? r.top : r.left) <= o) k = i; }); Pb.forEach((b, i) => b.classList.toggle('on', i === k)); }; let rq = 0; gor.addEventListener('scroll', () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; bak(); }); }, { passive: true });
  const ilk = B[su < 0 ? SON - 1 : su]; ilk.focus({ preventScroll: true }); goster(ilk); ciz(); kay(ilk, true, 'instant'); bak(); new ResizeObserver(() => { if (n.isConnected) { ciz(); bak(); } }).observe(yol); document.fonts?.ready.then(() => n.isConnected && ciz()); 
  return n;
}
// oyun içinde yeni görev açılınca kenarda 3 saniyelik bildirim. id: BOLUM kimliği ya da sıra numarası
export function akisBildir(ui, id) {
  const b = BOLUM[NO[id] ?? id]; if (!b) return; let e = document.getElementById('akb'); if (!e) { e = document.createElement('div'); e.id = 'akb'; e.setAttribute('role', 'status'); document.body.append(e); }
  e.innerHTML = `<span>Hikâye akışı:</span> <b>${b.ad}</b>${ui.G.input.device === 'kb' ? ' ' + ui.key('akis') : ''}`; e.getAnimations().forEach(a => a.cancel()); const x = az() ? 'none' : 'translateX(22px)';
  e.classList.add('on'); const a = e.animate([{ opacity: 0, transform: x }, { opacity: 1, transform: 'none', offset: .12, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'none' }], { duration: 3000, easing: 'cubic-bezier(.2,.7,.2,1)' }); a.onfinish = a.oncancel = () => { if (!e.getAnimations().length) e.classList.remove('on'); }; // kenar okları bildirimin üstüne binmesin
}
