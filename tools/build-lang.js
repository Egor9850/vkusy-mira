// Собирает lang/en.js и lang/de.js из tools/tr и проверяет: число шагов, числа и температуры, пропуски, русские буквы
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = [...rd('index.html').matchAll(/src="([^"]+)"/g)].map(m => m[1]).filter(f => f !== 'app.js').map(rd).join('\n').replace(/'use strict';/g, '');
const { RECIPES, AIR, CUISINES } = new Function('navigator', src + '; return { RECIPES, AIR, CUISINES };')({ language: 'ru' });
const ls = f => rd(f).replace(/\r/g, '').split('\n').filter(l => l.trim()), byId = Object.fromEntries(RECIPES.map(r => [r.id, r]));
const blocks = f => { const o = {}; let k; for (const l of ls(f)) if (l[0] === '@') { const m = l.match(/^@(\S+) ?(.*)$/); if (o[m[1]]) bad.push(f + ': дважды ' + m[1]); o[k = m[1]] = { head: m[2], l: [] }; } else o[k].l.push(l); return o; };
const nums = s => (s.replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g) || []).sort().join(' '), CYR = /[А-Яа-яЁё]/;
let bad = [], miss = 0; const pairs = (s, sep) => Object.fromEntries(s.trim().split(sep).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1).trim()]; }));
const cmp = (w, ru, t) => { if (!t) return bad.push(w + ': пусто'); if (CYR.test(t)) bad.push(w + ': русские буквы: ' + t.slice(0, 70)); if (nums(ru) !== nums(t)) bad.push(w + ': числа ' + nums(ru) + ' / ' + nums(t)); if (/[|<>]/.test(t)) bad.push(w + ': лишний знак'); };
['en', 'de'].forEach((l, li) => {
  const L = { ui: {}, cuisines: {}, ing: {}, r: {}, air: {}, lost: {} };
  for (const x of ls('tools/tr/ui.txt')) { const a = x.split('|'); L.ui[a[0]] = a[li + 1]; }
  for (const x of ls('tools/tr/cuisines.txt')) { const a = x.split('|'); L.cuisines[a[0]] = [a[li + 1], li ? a[2] + (/e$/.test(a[2]) ? '' : 'e') + ' Küche' : a[1] + ' cuisine']; }
  const de = pairs(rd('tools/tr/ing.txt'), '\n'); L.ing = li ? { ...de, ...pairs(rd('tools/tr/ing.de.txt'), /[|\n]/) } : pairs(rd('tools/tr/ing.en.txt'), /[|\n]/);
  for (const k in de) if (!L.ing[k] || CYR.test(L.ing[k])) bad.push(l + ' продукт ' + k);
  const ab = blocks(`tools/tr/${l}/air.txt`); for (const id in AIR) { const o = {}; for (const x of ab[id]?.l || []) { const m = x.match(/^(\d+) (.*)$/); o[m[1]] = m[2]; } for (const i in AIR[id].steps) cmp(`${l} air ${id} ${i}`, AIR[id].steps[i].t, o[i]); L.air[id] = o; }
  const lb = blocks(`tools/tr/${l}/lost.txt`); for (const r of RECIPES) if (r.lost) { const o = {}; for (const x of lb[r.id].l) { const i = x.indexOf(' '); o[x.slice(0, i)] = x.slice(i + 1); } for (const k of ['when', 'story', 'taste', 'label']) if (r.lost[k]) { if (!o[k] || CYR.test(o[k])) bad.push(`${l} lost ${r.id} ${k}`); } L.lost[r.id] = o; }
  const ex = {}; for (const f of fs.readdirSync(path.join(root, 'tools/tr', l)).filter(f => /^r\d+/.test(f)).sort()) { const b = blocks(`tools/tr/${l}/${f}`); for (const id in b) { const r = byId[id], w = `${l} ${id}`; if (!r) { bad.push(w + ': нет такого рецепта'); continue; } if (L.r[id]) bad.push(w + ': дважды'); const [n, e] = b[id].head.split(' | '); if (!!r.extra !== !!e) bad.push(w + ': подпись'); cmp(w + ' имя', r.name, n); if (e) { cmp(w + ' подпись', r.extra, e); ex[r.extra] ??= e; } if (b[id].l.length !== r.steps.length) bad.push(`${w}: шагов ${b[id].l.length}, а надо ${r.steps.length}`); r.steps.forEach((s, i) => cmp(`${w} шаг ${i}`, s.t, b[id].l[i])); L.r[id] = [n, ...b[id].l]; } }
  Object.assign(L.ui, { ...ex, ...L.ui }); const no = RECIPES.filter(r => !L.r[r.id]); miss += no.length; console.log(l, 'переведено', RECIPES.length - no.length, 'из', RECIPES.length, no.length < 40 ? no.map(r => r.id).join(' ') : '');
  fs.mkdirSync(path.join(root, 'lang'), { recursive: true }); fs.writeFileSync(path.join(root, 'lang', l + '.js'), `LANG.${l} = ${JSON.stringify(L)};\n`);
});
console.log(bad.length ? 'ОШИБКИ ' + bad.length + '\n' + bad.slice(0, 60).join('\n') : 'Ошибок нет'); process.exitCode = bad.length || miss ? 1 : 0;
