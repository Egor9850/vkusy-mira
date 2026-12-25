// Проверка каталога: node tools/check.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = [...rd('index.html').matchAll(/src="([^"]+)"/g)].map(m => m[1]).filter(f => f !== 'app.js').map(rd).join('\n');
new Function('require', 'root', 'rd', src + `
const fs = require('fs'), bad = [], no = (c, m) => c || bad.push(m), ids = new Set(), sw = rd('sw.js');
for (const r of RECIPES) {
  no(!ids.has(r.id), r.id + ': id повторяется'); ids.add(r.id);
  no(fs.existsSync(root + '/' + r.img), r.id + ': нет фото'); no(sw.includes(r.img.slice(4, -4)), r.id + ': фото не в sw.js');
  no(r.c === null || CUISINES[r.c], r.id + ': кухня'); r.cat.forEach(c => no(CATS.some(x => x[0] === c), r.id + ': раздел ' + c));
  for (const i of r.ing) { no(i[3], r.id + ': нет немецкого: ' + i[2]); no(foodOf(i[2]), r.id + ': нет в FOOD: ' + i[2]); no(grams(i[0], i[1], i[2]) != null, r.id + ': нет веса: ' + i[2]); no(aisleOf(same(i[2])) !== 'other', 'нет отдела: ' + same(i[2])); no(['г','мл','шт','ч. л.','ст. л.','зуб.'].includes(i[1]), r.id + ': единица ' + i[1]); for (const s of subsOf(i[2])) no(foodOf(s[0]), 'замена: ' + s[0]); }
  no(!!r.lost === r.cat.includes('lost'), r.id + ': lost и раздел не совпадают');
  no(new Set(r.ing.map(i => i[2])).size === r.ing.length, r.id + ': продукт дважды');
  (r.pair || []).forEach(p => no(RECIPES.some(x => x.id === p), r.id + ': пара ' + p)); r.steps.forEach(s => no(!s.v || TECH[s.v], r.id + ': приём'));
  const sum = r.steps.reduce((a, s) => a + (s.m || 0), 0); no(sum <= r.time * 1.25, r.id + ': таймеры ' + sum + ' > ' + r.time); no(r.act <= r.time, r.id + ': act');
  const text = r.steps.map(s => s.t).join(' ').toLowerCase(), stem = n => n.toLowerCase().split(' ')[0].slice(0, 3);
  for (const i of r.ing) if (!text.includes(stem(i[2])) && !/^(вода|соль|перец ч|масло)/i.test(i[2])) console.log('  ?', r.id, 'в шагах не назван:', i[2]);
  const v = resolve(r, CFG), n = nutrition(v.ing, v.serv); no(n && n[0] > 0 || r.id === 'kazshai', r.id + ': калории'); if (r.cat.includes('quick')) no(r.time <= 30, r.id + ': дольше 30 минут');
  console.log(r.id.padEnd(13), n.join('/').padEnd(18), sum + '/' + r.time, contains(v.ing).join(','));
}
for (const id in AIR) { const r = RECIPES.find(x => x.id === id), a = AIR[id]; for (const n in a.ing || {}) no(r.ing.some(i => i[2] === n), id + ' air: ' + n); for (const i in a.steps) no(r.steps[i], id + ' air шаг ' + i); const v = resolve(r, { ...CFG, cooker: 'air' }), t = v.steps.map(s => s.t).join(' '); no(!/духовк/i.test(t), id + ' air: осталась духовка'); const s = v.steps.reduce((x, y) => x + (y.m || 0), 0); no(s <= v.time * 1.25, id + ' air: таймеры ' + s + ' > ' + v.time); }
const home = ['Укроп','Чеснок','Яйца','Соевый соус','Свиной фарш','Лайм'], st = /^(сол[ьи]|вода$|сахар|перец чёрный|масло растительное)/i;
console.log('ИЗ ПРИМЕРА:', RECIPES.filter(r => r.ing.every(i => i[4] || st.test(same(i[2])) || home.includes(same(i[2])))).map(r => r.name).join('; '));
console.log(RECIPES.length + ' рецептов.', bad.length ? 'ОШИБКИ:\\n' + bad.join('\\n') : 'Всё в порядке'); process.exitCode = bad.length ? 1 : 0;
`)(require, root, rd);
