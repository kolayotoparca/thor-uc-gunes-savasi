// Yeni haritaların kaydı. Her mekân kendi modülünde durur; dünya (world.js) haritaları ve kurucuları buradan okur.
// Modül sözleşmesi: DEF = { <harita kimliği>: harita tanımı }, kur(W, grup, kayit, def) -> set nesnesi, isteğe bağlı ZEMIN = { tür: GLSL }.
import { ZEMIN_EK } from './materials.js';
import * as sehir from './sehir.js'; import * as golge from './golge.js'; import * as lab from './lab.js'; import * as fabrika from './fabrika.js'; import * as kale from './kale.js'; import * as asgardEk from './asgardEk.js';
export const SIRA = ['sehir', 'sehir617', 'golge', 'lab', 'fabrika', 'kale', 'taht']; // harita 7 … 13
export const HARITA = Object.fromEntries(SIRA.map((id, i) => [id, 7 + i])); HARITA.kiyi = 6;
export const SET = {};
for (const m of [sehir, golge, lab, fabrika, kale]) { Object.assign(ZEMIN_EK, m.ZEMIN || {}); for (const id in m.DEF) SET[id] = m; }
Object.assign(ZEMIN_EK, asgardEk.ZEMIN || {});
export const DEFLER = SIRA.map(id => ({ id, ...SET[id].DEF[id] }));
export const asgardEkKur = asgardEk.kur;
