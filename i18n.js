'use strict';
// Язык приложения. Внутри всё хранится по-русски (по русским словам kitchen.js узнаёт продукты),
// а перевод подставляется только на выходе: H() для HTML, tr() для отдельных строк.
const LANGS = { ru: 'Русский', en: 'English', de: 'Deutsch' }, LANG = {}, MISS = new Set();
let lang = 'ru', D = null, LOW = null, BACK = null;
const NUMS = /\d+(?:[.,]\d+)?[¼½¾]?|[¼½¾]/g, CYR = /[А-Яа-яЁё]/;
// первый знакомый язык из списка языков телефона
const phoneLang = () => { const a = [...(navigator.languages || []), navigator.language || ''].map(x => x.slice(0, 2).toLowerCase()); return a.find(l => LANGS[l]) || (['be', 'kk', 'ky', 'uz', 'tg', 'hy'].includes(a[0]) ? 'ru' : 'en'); };
const lc = s => lang === 'de' ? s : s.toLowerCase();
function tr(s) {
  if (!D || !s || !CYR.test(s)) return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); const t = look(m[2]);
  if (t === undefined) { MISS.add(m[2]); return s; }
  return m[1] + t + m[3];
}
function look(s) {
  if (!CYR.test(s)) return s;
  let t = D.get(s); if (t !== undefined) return t;
  t = LOW.get(s); if (t !== undefined) return lc(t);
  const ns = s.match(NUMS);
  if (ns && (t = D.get(s.replace(NUMS, '#'))) !== undefined) { let i = 0; return t.replace(/#/g, () => lang === 'en' ? ns[i++].replace(',', '.') : ns[i++]); }
  const part = (re, sep) => { const a = s.split(re); if (a.length < 2) return; const b = a.map(look); return b.some(x => x === undefined) ? undefined : b.join(sep); };
  const p = s.indexOf(': '); if (p > 0 && (t = D.get(s.slice(0, p + 1))) !== undefined) { const r = look(s.slice(p + 2)); if (r !== undefined) return t + ' ' + r; }
  return part(/(?<=[.!?]) +/, ' ') ?? part(/, /, ', ');
}
const unesc = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[c]);
const trh = s => D && CYR.test(s) ? esc(tr(unesc(s))) : s;
const attrs = s => s.replace(/\b(aria-label|placeholder|title|alt)="([^"]*)"/g, (_, a, v) => `${a}="${trh(v)}"`);
function H(html) {
  if (!D) return html;
  return html.replace(/(<textarea[^>]*>)([\s\S]*?)<\/textarea>|<[^>]*>|[^<]+/g, (m, ta, body) => ta ? attrs(ta) + body + '</textarea>' : m[0] === '<' ? attrs(m) : trh(m));
}
// Название продукта, введённое на языке приложения -> русский ключ, если такой продукт известен
const canon = n => BACK?.get(String(n).trim().toLowerCase()) || n;
async function setLang(l) {
  if (!LANGS[l]) l = 'en';
  if (l !== 'ru' && !LANG[l]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lang/' + l + '.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  lang = l; document.documentElement.lang = l; D = LOW = BACK = null; if (l === 'ru') return;
  const L = LANG[l], d = new Map(), put = (k, v) => { if (k && v !== undefined && !d.has(k)) d.set(k, v); };
  for (const [k, v] of Object.entries(L.ui)) put(k, v);
  for (const [k, c] of Object.entries(L.cuisines)) { put(CUISINES[k].name, c[0]); put(CUISINES[k].name + ' кухня', c[1]); }
  BACK = new Map(); for (const [k, v] of Object.entries(L.ing)) { put(k, v); if (!BACK.has(v.toLowerCase())) BACK.set(v.toLowerCase(), k); }
  for (const r of RECIPES) {
    const x = L.r[r.id]; if (!x) continue; put(r.name, x[0]); r.steps.forEach((s, i) => put(s.t, x[i + 1]));
    const a = L.air[r.id]; if (a) for (const i in AIR[r.id].steps) put(AIR[r.id].steps[i].t, a[i]);
    const o = L.lost[r.id]; if (o) for (const k in o) put(r.lost[k], o[k]);
  }
  D = d; LOW = new Map([...d].map(([k, v]) => [k.toLowerCase(), v]));
}
