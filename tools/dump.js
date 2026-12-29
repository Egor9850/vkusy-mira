// Тексты для перевода: node tools/dump.js ing | lost | air | r <файл кухни>
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = [...rd('index.html').matchAll(/src="([^"]+)"/g)].map(m => m[1]).filter(f => f !== 'app.js').map(rd).join('\n').replace(/'use strict';/g, '');
const navigator = { language: 'ru' };
new Function('navigator', 'args', 'rd', src + `
const [mode, a] = args;
if (mode === 'ing') { const m = new Map(); for (const r of RECIPES) for (const i of r.ing) m.set(i[2], i[3]); for (const s of SUBS) for (const x of s[1]) if (!m.has(x[0])) m.set(x[0], x[1]); for (const k in AIR) for (const v of Object.values(AIR[k].ing || {})) if (Array.isArray(v) && !m.has(v[2])) m.set(v[2], v[3]); for (const s of SAME) if (!m.has(s[1])) m.set(s[1], '??'); console.log([...m].map(([k, v]) => k + '=' + v).join('\\n')); }
if (mode === 'lost') { for (const r of RECIPES) if (r.lost) console.log(r.id, JSON.stringify(r.lost)); console.log([...new Set(RECIPES.map(r => r.extra).filter(Boolean))]); }
if (mode === 'air') for (const k in AIR) console.log('@' + k + '\\n' + Object.entries(AIR[k].steps).map(([i, s]) => i + ' ' + s.t).join('\\n'));
if (mode === 'r') { const own = new Set([...(a === 'data' ? rd('data.js') : rd('recipes/' + a + '.js')).matchAll(/id: '([\\w-]+)'/g)].map(m => m[1])); for (const r of RECIPES) if (own.has(r.id)) console.log('@' + r.id + ' ' + r.name + (r.extra ? ' | ' + r.extra : '') + '\\n' + r.steps.map(s => s.t).join('\\n')); }
`)(navigator, process.argv.slice(2), rd);
