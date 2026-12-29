'use strict';
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', heart: '<path d="M12 20S4 15 4 9a4.3 4.3 0 0 1 8-2.2A4.3 4.3 0 0 1 20 9c0 6-8 11-8 11Z"/>', flag: '<path d="M6 21V4h12l-3 4 3 4H6"/>',
  home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', lock: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', fridge: '<path d="M6 3h12v18H6zM6 10h12M9 6v1M9 13v3"/>', cart: '<path d="M3 4h3l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
  me: '<path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
};
const ico = (n, f) => `<svg viewBox="0 0 24 24" class="${f ? 'f' : ''}" aria-hidden="true">${I[n]}</svg>`;
const ib = (a, n, label, on, d = '') => `<button class="ic ${on ? 'on' : ''}" data-a="${a}" ${d} aria-label="${label}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${ico(n, 1)}</button>`;

/* ---------- хранение: IndexedDB, фото лежат как ArrayBuffer (Blob в iOS портится) ---------- */
let db, S = { fav: [], want: [], cooked: {}, notes: {}, shop: [], fridge: [], forms: [], theme: 'auto', lang: '', cooker: 'oven', basket: 1, fan: false, spoon: false, avoid: [], cfg: {}, rate: {}, cols: {}, plan: {}, filt: {}, open: [] }, MY = [], PH = {}, urls = {};
const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = m => db.transaction('kv', m).objectStore('kv');
async function openDB() {
  const r = indexedDB.open('vkusy', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); db = await rq(r);
  Object.assign(S, await rq(store().get('state')) || {}); MY = await rq(store().get('my')) || []; PH = await rq(store().get('photos')) || {};
}
async function put(k, v) { try { await rq(store('readwrite').put(v, k)); return true; } catch (e) { toast('Не удалось сохранить: в телефоне мало места'); return false; } }
const save = () => put('state', S), saveMy = () => put('my', MY), savePh = () => put('photos', PH);
function photo(r) {
  if (PH[r.id]) return urls[r.id] ||= URL.createObjectURL(new Blob([PH[r.id].buf], { type: PH[r.id].type }));
  if (r.from && PH[r.from]) return photo({ id: r.from });
  return /^img\/[\w.-]+$/.test(r.img || '') ? r.img : '';
}
const dropUrl = id => { if (urls[id]) URL.revokeObjectURL(urls[id]); delete urls[id]; };
const pic = r => photo(r) ? `<img src="${photo(r)}" alt="${esc(r.name)}" loading="lazy" decoding="async">` : `<div class="noimg">${esc((r.name || '?')[0])}</div>`;
async function shrink(file) {
  const u = URL.createObjectURL(file), im = new Image();
  try { im.src = u; await im.decode(); } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); return { buf: await b.arrayBuffer(), type: 'image/jpeg' };
}
function pick(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; document.body.append(i); i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; i.click(); }

/* ---------- закрытые рецепты: только в Android (window.Ads из android.js), на сайте открыто всё ---------- */
const FREE = new Set(); { const n = {}; for (const r of RECIPES) if (r.cat.includes('quick') || (n[r.c || 'lost'] = (n[r.c || 'lost'] || 0) + 1) <= (r.c ? 10 : 3)) FREE.add(r.id); }
const locked = r => !!window.Ads && !Ads.plus && !isMy(r) && !FREE.has(r.id) && !S.open.includes(r.id);
let adBusy = '';
let hadPlus = !!window.Ads?.plus;
window.adsChanged = () => { if ($('#lock') || $('#sheet .set') || Ads.plus !== hadPlus) { hadPlus = Ads.plus; const st = $('#sheet .set'); keep(undefined, 1); if (st) A.settings(); } };
window.adDone = how => {
  const id = adBusy; adBusy = ''; if (!id) return;
  if (how === 'ok' || how === 'none') { if (!S.open.includes(id)) S.open.push(id); save(); toast(how === 'ok' ? 'Рецепт открыт навсегда' : 'Рекламы сейчас нет, поэтому рецепт открыт просто так'); if (location.hash === '#/r/' + id) { R = null; keep(0); } return; }
  toast(how === 'net' ? 'Реклама не загрузилась. Проверь интернет' : 'Досмотри рекламу до конца, и рецепт откроется'); if ($('#lock')) keep();
};
function lockPage(r) {
  const bad = avoids(r); Ads.prepare();
  app.innerHTML = H(`<div class="ph low">${pic(r)}<div class="bar">${ib('back', 'back', 'Назад')}<u></u>${ib('lfav', 'heart', 'Избранное', S.fav.includes(r.id), `data-id="${esc(r.id)}"`)}</div></div>
  <h1>${esc(r.name)}</h1><div class="meta"><span>${r.lost ? esc(r.lost.when) : CUISINES[r.c]?.name + ' кухня'}</span></div>
  ${bad.length ? `<p class="warn">В составе есть: ${bad.map(a => lc(tr(AVOID[a]))).join(', ')}</p>` : ''}
  <div class="box" id="lock"><div class="lk">${ico('lock')}<b>Рецепт пока закрыт</b></div><p>Посмотри одну рекламу, и он откроется навсегда.</p>
  <button class="btn pri" data-a="watch" data-id="${esc(r.id)}" ${adBusy ? 'disabled' : ''}>${adBusy ? 'Загружаю рекламу…' : 'Посмотреть рекламу и открыть'}</button></div>
  ${plusBox()}`);
}
const plusBox = () => `<div class="box gap"><b>Platelore Plus</b><p class="sm" style="margin:6px 0 12px">Все рецепты сразу и никакой рекламы. Платишь один раз.</p><button class="btn" data-a="buy">${Ads.price ? esc(tr('Купить за') + ' ' + Ads.price) : 'Купить Plus'}</button></div>`;

/* ---------- общее ---------- */
const all = () => RECIPES.concat(MY), find = id => all().find(r => r.id === id), isMy = r => MY.includes(r);
const tog = (a, id) => { const i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); return i < 0; };
let tt; function toast(t) { const e = $('#toast'); e.textContent = tr(t); e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
function sheet(h) { $('#sheet').innerHTML = H(`<div class="sh" role="dialog" aria-modal="true">${h}</div>`); $('#sheet').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
const go = h => { location.hash = h; };
const card = (r, sub) => `<button class="card" data-a="go" data-h="/r/${esc(r.id)}"><i>${pic(r)}${locked(r) ? `<u class="lc" role="img" aria-label="Закрыт">${ico('lock')}</u>` : ''}</i><b>${esc(r.name)}</b><span class="dim sm">${sub || (r.lost ? esc(r.lost.when) : locked(r) ? 'Открыть за рекламу' : r.time ? hm(r.time) : 'Мой рецепт')}</span></button>`;
const grid = a => `<div class="grid">${a.map(r => card(r)).join('')}</div>`;
const top_ = (t, x = '') => `<div class="top">${ib('back', 'back', 'Назад')}<h1>${esc(t)}</h1>${x}</div>`;
const empty = t => `<div class="empty">${t}</div>`;
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
const match = (r, q) => q.split(/\s+/).every(w => norm([r.name, CUISINES[r.c]?.name, ...(locked(r) ? [] : r.ing.map(i => i[2]))].filter(Boolean).map(x => D ? x + ' ' + tr(x) : x).join(' ')).includes(w));

/* ---------- экраны ---------- */
let R = null, cookI = 0, E = null, fq = '';
function home() {
  const cu = Object.entries(CUISINES), cats = CATS.filter(c => all().some(r => r.cat?.includes(c[0])));
  app.innerHTML = H(`<div class="top"><h1 style="font-size:34px">Platelore</h1>${ib('settings', 'set', 'Настройки')}</div>
  <div class="row"><input id="q" type="search" placeholder="Блюдо или продукт" aria-label="Поиск" autocomplete="off"><button class="btn" style="flex:none;width:auto" data-a="filters">Фильтры</button></div>
  <div id="res"></div><div id="hm"><div class="chips">${cats.map(c => `<button class="chip" data-a="go" data-h="/cat/${c[0]}">${c[1]}</button>`).join('')}</div>
  <button class="hero" data-a="go" data-h="/cat/quick"><img src="img/qrice.jpg" alt=""><span><b>Быстрое из того, что дома</b>${(n => n + ' ' + (n % 100 > 10 && n % 100 < 15 ? 'блюд' : n % 10 === 1 ? 'блюдо' : n % 10 > 1 && n % 10 < 5 ? 'блюда' : 'блюд'))(RECIPES.filter(r => r.cat.includes('quick')).length)} до 30 минут</span></button>
  <h2>Кухни</h2><div class="cu">${cu.map(([k, c]) => `<button class="hero" data-a="go" data-h="/c/${k}"><img src="${c.img}" alt=""><span><b>${c.name}</b>${RECIPES.filter(r => r.c === k).length} рецептов</span></button>`).join('')}</div>
  <div class="row gap"><button class="btn pri" data-a="lucky">Удиви меня</button><button class="btn" data-a="go" data-h="/tech">Приёмы</button></div></div>`);
}
function list(title, a) { app.innerHTML = H(top_(title) + (a.length ? grid(a) : empty('Здесь пока пусто'))); }
function load(id) {
  if (R?.id === id) return;
  const r = find(id), c = { ...structuredClone(CFG), fan: S.fan, ...(S.cfg[id] || {}) };
  if (!c.cooker) c.cooker = S.cooker === 'air' && AIR[id] ? 'air' : 'oven';
  R = { id, de: false, ...structuredClone(c) };
}
const cfgOf = () => Object.fromEntries(Object.keys(CFG).map(k => [k, R[k]]));
const cfgSave = () => { S.cfg[R.id] = cfgOf(); save(); };
const view = r => resolve(r, cfgOf(), S.basket);
const changed = r => R.k !== 1 || R.salt !== 1 || R.spicy !== 1 || R.sweet !== 1 || Object.keys(R.swap).length || R.off.length;
function qty(i, r) {
  const g = S.spoon && i.q != null ? toGrams(i.q, i.unit, i.name) : null;
  return g ? amount(g[0], 'г', i.name, 1) : amount(i.q, i.unit, i.name, 1, isMy(r) && !changed(r));
}
const avoids = r => { const h = contains(r.ing.map(i => ({ name: i[2] }))); return S.avoid.filter(a => h.includes(a)); };
function recipe(id) {
  const r = find(id); if (!r) return list('Рецепт не найден', []);
  if (locked(r)) return lockPage(r);
  load(id); const v = view(r), o = r.from && RECIPES.find(x => x.id === r.from), cooked = S.cooked[id] || 0;
  const chg = i => i.ch || (o && !o.ing.some(x => x[2] === r.ing[i.i][2] && x[0] === r.ing[i.i][0] && x[1] === r.ing[i.i][1]));
  const nu = nutrition(v.ing, v.serv), bad = S.avoid.filter(a => contains(v.ing).includes(a)), st = S.rate[id] || 0, canAir = !!AIR[id], oven = hasOven(r);
  app.innerHTML = H(`<div class="ph">${pic(r)}<div class="bar">${ib('back', 'back', 'Назад')}<u></u>${ib('fav', 'heart', 'Избранное', S.fav.includes(id))}${ib('want', 'flag', 'Хочу приготовить', S.want.includes(id))}${ib('more', 'more', 'Ещё')}</div></div>
  <h1>${esc(r.name)}</h1><div class="meta">${r.extra && !/^и /.test(r.extra) ? `<span style="flex-basis:100%">${esc(cap1(tr(r.extra)))}</span>` : ''}${v.time ? `<span>${esc(tr(hm(v.time)) + (/^и /.test(r.extra) ? ' ' + tr(r.extra) : ''))}</span>` : ''}${r.act ? `<span>руками ${hm(r.act)}</span>` : ''}${r.lvl ? `<span>${esc(r.lvl)}</span>` : ''}${cooked ? `<span>приготовлено: ${cooked}</span>` : ''}</div>
  ${r.lost ? `<span class="tag">${TRUST[r.lost.trust]}</span><p class="gap">${esc(r.lost.story)}</p>${r.lost.taste ? `<div class="box" style="margin-bottom:14px"><b>Как это было на вкус</b><p>${esc(r.lost.taste)}</p>${r.lost.label ? `<b>Что было на этикетке</b><p>${esc(r.lost.label)}</p>` : ''}</div>` : ''}` : ''}
  ${bad.length ? `<p class="warn">В составе есть: ${bad.map(a => lc(tr(AVOID[a]))).join(', ')}</p>` : ''}
  <div class="row"><button class="btn pri" data-a="go" data-h="/cook/${esc(id)}">Готовить</button><button class="btn" data-a="planadd">В план</button></div>
  <div class="box"><div class="seg" role="group" aria-label="На чём готовишь"><button data-a="cooker" data-k="oven" class="${v.air ? '' : 'on'}" aria-pressed="${!v.air}">Плита и духовка</button><button data-a="cooker" data-k="air" class="${v.air ? 'on' : ''}" aria-pressed="${v.air}">Аэрогриль</button></div>
  ${v.air ? `<p class="sm gap">${v.loads > 1 ? `Всё сразу не поместится, готовь за ${v.loads} захода. ` : 'Поместится за один раз. '}Время примерное: модели греют по-разному, поэтому проверь на пару минут раньше.</p><div class="chips wrap" style="margin-top:0">${BASKETS.map((b, i) => `<button class="chip ${S.basket === i ? 'on' : ''}" data-a="basket" data-i="${i}">Корзина ${b}</button>`).join('')}</div>` : oven ? `<div class="chips wrap"><button class="chip ${R.fan ? '' : 'on'}" data-a="fan" data-v="">Верх и низ</button><button class="chip ${R.fan ? 'on' : ''}" data-a="fan" data-v="1">Конвекция</button></div>` : ''}
  <div class="step gap"><b>Порции</b><button class="ic" data-a="serv" data-d="-1" aria-label="Меньше">−</button><output>${v.serv}</output><button class="ic" data-a="serv" data-d="1" aria-label="Больше">+</button></div>
  ${r.form && !v.air ? `<button class="btn gap" data-a="form">${R.form ? 'Форма: ' + formText(R.form) : 'Под мою форму'}</button>${R.form ? `<p class="sm gap" style="margin-bottom:0">Продуктов в ${String(+R.k.toFixed(2)).replace('.', ',')} раза от рецепта. ${bakeHint(r.form, R.form)}</p>` : ''}` : ''}
  <button class="btn gap" data-a="tune">Настроить вкус</button>${changed(r) ? '<button class="btn gap" data-a="treset">Вернуть как в рецепте</button>' : ''}</div>
  <div class="top" style="margin:28px 0 4px"><h2 style="flex:1;margin:0">Продукты</h2>${lang !== 'ru' ? '' : `<button class="chip ${R.de ? 'on' : ''}" data-a="de" aria-pressed="${R.de}">По-немецки</button>`}</div>
  ${v.ing.map(i => `<button class="ing ${i.off ? 'done' : ''}" data-a="ing" data-i="${i.i}"><span class="${chg(i) ? 'chg' : ''}">${esc(i.name)}${lang === 'ru' && R.de && i.de ? `<small>${esc(i.de)}</small>` : ''}</span><em>${i.off ? 'без него' : esc(qty(i, r))}</em></button>`).join('')}
  <button class="btn gap" data-a="toshop">Добавить в покупки</button>
  ${nu ? `<h2>В одной порции</h2><div class="nut"><span><b>≈ ${nu[0]}</b>ккал</span><span><b>${nu[1]} г</b>белки</span><span><b>${nu[2]} г</b>жиры</span><span><b>${nu[3]} г</b>углеводы</span></div>` : ''}
  <h2>Как готовить</h2>${v.steps.map((s, i) => `<div class="st"><b>${i + 1}</b><div>${esc(s.t)}${stepActs(s, r, i)}</div></div>`).join('')}
  ${r.pair?.length ? `<h2>Подходит к блюду</h2>${grid(r.pair.map(find).filter(Boolean))}` : ''}
  <h2>Моя оценка</h2><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-a="rate" data-n="${n}" class="${n <= st ? 'on' : ''}" aria-label="Оценка ${n}" aria-pressed="${n === st}">★</button>`).join('')}</div>
  <h2>Заметка</h2><textarea id="note" aria-label="Заметка" placeholder="Например: меньше соли">${esc(S.notes[id] || '')}</textarea>
  <div class="row gap"><button class="btn" data-a="cooked">Приготовлено!</button><button class="btn" data-a="mine">${isMy(r) ? 'Изменить' : 'Сделать своим'}</button></div>`);
}
function tune() {
  const r = find(R.id), has = x => r.ing.some(i => x.test(i[2])), row = (k, t, a) => `<label>${t}</label><div class="seg">${a.map(([v, n]) => `<button data-a="tset" data-k="${k}" data-v="${v}" class="${R[k] === v ? 'on' : ''}" aria-pressed="${R[k] === v}">${n}</button>`).join('')}</div>`;
  const sweet = r.cat?.some(c => ['dessert', 'drink', 'sauce'].includes(c)) && has(/^сахар/i);
  sheet(`<div class="top" style="margin:0"><h3 style="flex:1">Настроить вкус</h3>${ib('close', 'x', 'Закрыть')}</div>
  ${has(/^сол[ьи]/i) ? row('salt', 'Соль', [[.7, 'Меньше'], [1, 'Обычно'], [1.25, 'Больше']]) : ''}${has(SPICY) ? row('spicy', 'Острота', [[0, 'Без'], [.5, 'Чуть'], [1, 'Обычно'], [2, 'Остро']]) : ''}${sweet ? row('sweet', 'Сахар', [[.7, 'Меньше'], [1, 'Обычно'], [1.25, 'Больше']]) : ''}
  <label>Заменить или убрать продукт</label>${view(r).ing.map(i => `<button class="ing ${i.off ? 'done' : ''}" data-a="ing" data-i="${i.i}"><span class="${i.ch ? 'chg' : ''}">${esc(i.name)}</span><em>${i.off ? 'без него' : esc(qty(i, r))}</em></button>`).join('')}`);
}
function ingSheet(n) {
  const r = find(R.id), g = r.ing[n], v = view(r).ing[n], subs = subsOf(g[2]), w = g[1] === 'г' || g[1] === 'мл';
  sheet(`<div class="top" style="margin:0"><h3 style="flex:1">${esc(v.name)}</h3>${ib('close', 'x', 'Закрыть')}</div>${v.de && lang === 'ru' ? `<p class="dim">${esc(v.de)}</p>` : ''}
  ${v.q && !v.off && (w || g[1] === 'шт') ? `<label for="have">У меня есть, ${w ? g[1] : 'штук'}</label><div class="row"><input id="have" inputmode="decimal" value="${+v.q.toFixed(w ? 0 : 1)}"><button class="btn" style="flex:none;width:auto" data-a="have" data-i="${n}">Пересчитать всё</button></div>` : ''}
  ${subs.length ? `<label>Чем заменить</label><div class="chips wrap" style="margin-top:0"><button class="chip ${R.swap[g[2]] === undefined ? 'on' : ''}" data-a="swap" data-i="${n}" data-v="">${esc(g[2])}</button>${subs.map((s, i) => `<button class="chip ${R.swap[g[2]] === i ? 'on' : ''}" data-a="swap" data-i="${n}" data-v="${i}">${esc(s[0])}</button>`).join('')}</div>` : ''}
  <button class="btn gap" data-a="ioff" data-i="${n}">${v.off ? 'Вернуть в рецепт' : 'Готовить без него'}</button>${v.off ? '' : `<button class="btn gap" data-a="ishop" data-i="${n}">Добавить в покупки</button>`}`);
}
const stepActs = (s, r, i) => s.m || TECH[s.v] ? `<div class="act">${s.m ? `<button class="chip" data-a="timer" data-m="${+s.m}" data-n="${esc(tr(r.name) + ', ' + tr('шаг ' + (i + 1)))}">Таймер ${hm(+s.m)}</button>` : ''}${TECH[s.v] ? `<button class="chip" data-a="tech" data-v="${s.v}">Показать, как</button>` : ''}</div>` : '';
const formText = f => ({ round: `круглая ${f.a} см`, rect: `${f.a} × ${f.b} см`, ring: `с дыркой ${f.a} см`, muffin: `маффины, ${f.n} шт` })[f.shape] + `, высота ${f.h} см`;
let F;
function formSheet() {
  const r = find(R.id); F ||= { ...(R.form || r.form) };
  const inp = (k, l) => `<div><label for="f${k}">${l}</label><input id="f${k}" data-f="${k}" inputmode="decimal" value="${F[k] ?? ''}"></div>`;
  sheet(`<h3>Моя форма</h3>${S.forms.length ? `<div class="chips">${S.forms.map((f, i) => `<button class="chip" data-a="fuse" data-i="${i}">${formText(f)}</button>`).join('')}</div>` : ''}
  <div class="chips wrap">${Object.entries(SHAPES).map(([k, n]) => `<button class="chip ${F.shape === k ? 'on' : ''}" data-a="fshape" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="row">${F.shape === 'rect' ? inp('a', 'Длина, см') + inp('b', 'Ширина, см') : inp('a', F.shape === 'muffin' ? 'Ширина ячейки, см' : 'Диаметр, см')}${F.shape === 'ring' ? inp('b', 'Дырка, см') : ''}${F.shape === 'muffin' ? inp('n', 'Сколько штук') : ''}</div>
  ${inp('h', r.form.flat ? 'Толщина выпечки, см' : 'Высота формы, см')}
  <p class="dim sm gap">В рецепте: ${formText(r.form).replace('высота', r.form.flat ? 'толщина' : 'высота')}</p>
  <button class="btn pri" data-a="fok">Пересчитать</button>${R.form ? '<button class="btn gap" data-a="freset">Как в рецепте</button>' : ''}`);
}
function cook(id) {
  const r = find(id); if (!r) return go('/'); if (locked(r)) return location.replace('#/r/' + id);
  load(id); const sts = view(r).steps; cookI = Math.min(cookI, sts.length - 1); const s = sts[cookI], last = cookI === sts.length - 1;
  app.innerHTML = H(`<div class="top"><button class="ic" data-a="cookx" aria-label="Закрыть">${ico('x')}</button><b style="flex:1">${esc(r.name)}</b><button class="chip" data-a="cooking">Продукты</button></div>
  <div class="prog"><i style="width:${(cookI + 1) / sts.length * 100}%"></i></div>
  <div class="big">${'speechSynthesis' in window ? '<button class="chip" style="align-self:flex-start;margin-bottom:18px" data-a="say">Прочитать вслух</button>' : ''}<span class="dim">Шаг ${cookI + 1} из ${sts.length}</span><p>${esc(s.t)}</p>${stepActs(s, r, cookI)}</div>
  <div class="row"><button class="btn" data-a="cprev" ${cookI ? '' : 'disabled style="opacity:.35"'}>Назад</button><button class="btn pri" data-a="${last ? 'cdone' : 'cnext'}">${last ? 'Готово!' : 'Дальше'}</button></div>`);
}
const STAPLE = /^(сол[ьи]|вода$|сахар|перец чёрный|масло растительное)/i;
const needOf = r => [...new Set(r.ing.filter(i => i[2] && !i[4]).map(i => same(i[2])))].filter(n => !STAPLE.test(n));
function fridge() {
  app.innerHTML = H(`<div class="top"><h1>Что есть дома?</h1>${S.fridge.length ? '<button class="chip" data-a="fclear">Сбросить</button>' : ''}</div><input id="fq" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(fq)}"><div id="fl"></div><button class="btn pri" id="fgo" data-a="fgo" hidden></button><div id="fr"></div>`); fridgeUp();
}
function fridgeUp() {
  S.fridge = [...new Set(S.fridge.map(same))];
  const names = [...new Set([...S.fridge, ...all().flatMap(r => r.ing.map(i => same(i[2])))])].filter(n => n && !STAPLE.test(n)).sort((a, b) => tr(a).localeCompare(tr(b), lang)), hit = n => S.fridge.includes(n) || norm(tr(n)).includes(norm(fq)) || (fq.length > 2 && norm(fq).includes(norm(tr(n))));
  $('#fl').innerHTML = H(Object.keys(AISLES).map(k => { const g = names.filter(n => aisleOf(n) === k && hit(n)); return g.length ? `<h3 style="margin:22px 0 0">${AISLES[k]}</h3><div class="chips wrap" style="margin-top:10px">${g.map(n => `<button class="chip ${S.fridge.includes(n) ? 'on' : ''}" data-a="fr" data-n="${esc(n)}" aria-pressed="${S.fridge.includes(n)}">${esc(n)}</button>`).join('')}</div>` : ''; }).join(''));
  const a = all().filter(r => !avoids(r).length).map(r => { const need = needOf(r), miss = need.filter(n => !S.fridge.includes(n)); return { r, miss, have: need.length - miss.length, p: need.length ? 1 - miss.length / need.length : 0 }; }).filter(x => x.have).sort((a, b) => a.miss.length - b.miss.length || b.p - a.p);
  const near = a.filter(x => x.miss.length <= 2).length;
  $('#fgo').hidden = !a.length; $('#fgo').textContent = tr(near ? 'Показать блюда: ' + near : 'Показать похожие блюда');
  $('#fr').innerHTML = H(a.length ? `<h2>Можно приготовить</h2><div class="grid">${a.slice(0, 24).map(x => card(x.r, locked(x.r) ? tr(`есть ${x.have} из ${x.have + x.miss.length}`) : x.miss.length ? tr('Не хватает:') + ' ' + esc(lc(x.miss.slice(0, 3).map(tr).join(', '))) + (x.miss.length > 3 ? ' ' + tr(`и ещё ${x.miss.length - 3}`) : '') : 'Всё есть!')).join('')}</div>` : '');
}
function shop() {
  const g = {}; S.shop.forEach((i, n) => (g[aisleOf(i.name)] ||= []).push([i, n]));
  app.innerHTML = H(`<div class="top"><h1>Покупки</h1>${S.shop.some(i => i.done) ? '<button class="chip" data-a="sclean">Убрать купленное</button>' : ''}</div>
  <form id="sf" class="row"><input id="si" placeholder="Добавить своё" aria-label="Добавить своё"><button class="btn" style="flex:none;width:auto">Добавить</button></form>
  ${S.shop.length ? Object.keys(AISLES).filter(a => g[a]).map(a => `<h3 style="margin:24px 0 2px">${AISLES[a]}</h3>` + g[a].map(([i, n]) => `<button class="ing ${i.done ? 'done' : ''}" data-a="sdone" data-i="${n}" aria-pressed="${!!i.done}"><span>${esc(i.name)}${i.de && lang === 'ru' ? `<small>${esc(i.de)}</small>` : ''}</span><em>${esc(amount(i.q, i.unit, i.name, 1))}</em></button>`).join('')).join('') : empty('Список пуст')}`);
}
function addShop(ing) {
  for (const i of ing) { if (i.off || /^вода$/i.test(i.name)) continue; const e = S.shop.find(x => !x.done && x.name === i.name && x.unit === i.unit); if (e) { if (i.q != null) e.q = (e.q || 0) + i.q; } else S.shop.push({ name: i.name, unit: i.unit, q: i.q, de: i.de || '' }); }
}
/* план на неделю */
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const week = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return { k: dayKey(d), n: i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : d.toLocaleDateString(lang, { weekday: 'long' }), d: d.toLocaleDateString(lang, { day: 'numeric', month: 'long' }) }; });
function plan() {
  const w = week(), any = w.some(d => S.plan[d.k]?.some(find));
  app.innerHTML = H(`<div class="top"><h1>План на неделю</h1></div><div class="row"><button class="btn pri" data-a="pgen">Составить за меня</button>${any ? '<button class="btn" data-a="pshop">Всё в покупки</button>' : ''}</div>
  ${w.map(d => `<div class="box"><div class="step"><b>${cap1(tr(d.n))} <span class="dim sm" style="font-weight:400">${d.d}</span></b><button class="ic" data-a="ppick" data-k="${d.k}" aria-label="Добавить блюдо">+</button></div>${(S.plan[d.k] || []).map((id, i) => { const r = find(id); return r ? `<div class="pl"><button data-a="go" data-h="/r/${esc(id)}"><i>${pic(r)}</i><span>${esc(r.name)}<small class="dim">${locked(r) ? 'Закрыт' : r.time ? hm(r.time) : ''}</small></span></button><button class="x" data-a="pdel" data-k="${d.k}" data-i="${i}" aria-label="Убрать">×</button></div>` : ''; }).join('')}</div>`).join('')}`);
}
/* фильтры */
const FLT = [['t60', 'До часа', r => r.time && r.time <= 60], ['t120', 'До двух часов', r => r.time && r.time <= 120], ['easy', 'Легко', r => r.lvl === 'Легко'], ['air', 'Для аэрогриля', r => AIR[r.id]], ['rated', 'Моя оценка 4–5', r => S.rate[r.id] >= 4],
  ...['meat', 'nut', 'milk', 'gluten', 'egg', 'soy'].map((k, i) => ['no' + k, ['Без мяса', 'Без орехов', 'Без молочного', 'Без глютена', 'Без яиц', 'Без сои'][i], r => !contains(r.ing.map(x => ({ name: x[2] }))).some(h => h === k || k === 'meat' && h === 'fish')])];
let flt = [];
function filters() { app.innerHTML = H(top_('Фильтры', flt.length ? '<button class="chip" data-a="fltx">Сбросить</button>' : '') + `<div class="chips wrap">${FLT.map(f => `<button class="chip ${flt.includes(f[0]) ? 'on' : ''}" data-a="flt" data-k="${f[0]}" aria-pressed="${flt.includes(f[0])}">${f[1]}</button>`).join('')}</div><h2></h2>` + (a => a.length ? grid(a) : empty('Под все условия сразу ничего не подошло'))(all().filter(r => FLT.every(f => !flt.includes(f[0]) || f[2](r))))); }
function mine() {
  const s = (t, a) => a.length ? `<h2>${t}</h2>${grid(a)}` : '', g = a => a.map(find).filter(Boolean);
  app.innerHTML = H(`<div class="top"><h1>Моё</h1>${ib('settings', 'set', 'Настройки')}</div>${E ? '<button class="btn gap" style="margin:0 0 10px" data-a="go" data-h="/edit">Продолжить начатый рецепт</button>' : ''}<div class="row"><button class="btn pri" data-a="new">Написать рецепт</button><button class="btn" data-a="paste">Вставить текст</button></div>
  ${s('Мои рецепты', MY)}${Object.entries(S.cols).map(([n, a]) => s(esc(n), g(a))).join('')}${s('Избранное', g(S.fav))}${s('Хочу приготовить', g(S.want))}${s('Уже готовилось', g(Object.keys(S.cooked)))}`);
}
function tech() { app.innerHTML = H(top_('Приёмы') + Object.entries(TECH).map(([k, t]) => `<button class="ing" data-a="tech" data-v="${k}"><span><b>${t.name}</b><small>${RECIPES.filter(r => r.steps.some(s => s.v === k)).map(r => r.name).join(', ')}</small></span><em>${t.e - t.s} сек</em></button>`).join('')); }
const UNITS = ['г', 'мл', 'шт', 'ч. л.', 'ст. л.', 'зуб.', ''];
function edit() {
  if (!E) return go('/my');
  app.innerHTML = H(`<div class="top">${ib('eback', 'back', 'Назад')}<h1>${E.old ? 'Изменить' : 'Новый рецепт'}</h1></div>
  <button class="hero" data-a="ephoto">${E.ph ? `<img src="${E.phu ||= URL.createObjectURL(new Blob([E.ph.buf], { type: E.ph.type }))}" alt="">` : photo(E.r) ? `<img src="${photo(E.r)}" alt="">` : ''}<span><b style="font-size:21px">${E.ph || photo(E.r) ? 'Заменить фото' : 'Добавить фото'}</b></span></button>
  <label for="en">Название</label><input id="en" data-e="name" value="${esc(E.r.name)}">
  <div class="row"><div><label for="ec">Раздел</label><select id="ec" data-e="cat">${CATS.map(c => `<option value="${c[0]}" ${E.r.cat?.[0] === c[0] ? 'selected' : ''}>${c[1]}</option>`).join('')}</select></div><div><label for="es">Порций</label><input id="es" data-e="serv" inputmode="numeric" value="${E.r.serv}"></div><div><label for="et">Минут</label><input id="et" data-e="time" inputmode="numeric" value="${E.r.time || ''}"></div></div>
  <h2>Продукты</h2>${E.r.ing.map((g, i) => `<div class="ed"><input inputmode="decimal" aria-label="Количество" data-i="${i}" data-k="0" value="${esc(g[0] ?? '')}"><select aria-label="Мера" data-i="${i}" data-k="1">${UNITS.map(u => `<option ${u === g[1] ? 'selected' : ''} value="${u}">${u || 'по вкусу'}</option>`).join('')}</select><input aria-label="Продукт" data-i="${i}" data-k="2" value="${esc(tr(g[2]))}"><button class="x" data-a="eri" data-i="${i}" aria-label="Убрать продукт">×</button></div>`).join('')}<button class="btn" data-a="eai">Добавить продукт</button>
  <h2>Шаги</h2>${E.r.steps.map((s, i) => `<div class="eds"><textarea aria-label="Шаг ${i + 1}" data-s="${i}" data-k="t">${esc(s.t)}</textarea><input aria-label="Минут" placeholder="мин" inputmode="numeric" data-s="${i}" data-k="m" value="${esc(s.m || '')}"><button class="x" data-a="ers" data-i="${i}" aria-label="Убрать шаг">×</button></div>`).join('')}<button class="btn" data-a="eas">Добавить шаг</button>
  <button class="btn pri" style="margin-top:28px" data-a="esave">Сохранить</button>${E.old ? '<button class="btn bad gap" data-a="edel">Удалить рецепт</button>' : ''}`);
}
function startEdit(r, old) { E = { r: structuredClone(r), old, base: JSON.stringify(r) }; go('/edit'); }
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };

/* ---------- таймеры ---------- */
let T = [], ac;
function sound() { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch { } }
function beep() { if (!ac) return; for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .35; o.frequency.value = 880; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); } }
function tick() {
  if (!T.length) { if ($('#timers').innerHTML) $('#timers').innerHTML = ''; return; }
  const now = Date.now();
  if ($('#timers').children.length !== T.length) $('#timers').innerHTML = H(T.map(t => `<div class="tm"><span>${esc(t.n)}</span><b></b><button class="ic" data-a="tx" data-id="${t.id}" aria-label="Убрать таймер">${ico('x')}</button></div>`).join(''));
  T.forEach((t, i) => { const s = Math.max(0, Math.ceil((t.end - now) / 1000)), e = $('#timers').children[i]; e.querySelector('b').textContent = s ? (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') : tr('Готово!'); e.classList.toggle('end', !s); if (!s && now - (t.b || 0) > 4000 && (t.c = (t.c || 0) + 1) <= 8) { t.b = now; beep(); } });
}
setInterval(tick, 500);
let wl; async function wake(on) { try { if (on && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } else if (!on && wl) await wl.release(); } catch { } }
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false }); // быстрые нажатия на iPhone не приближают экран
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (location.hash.startsWith('#/cook/')) wake(true); } });

/* ---------- копия данных ---------- */
const b64 = b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const dump = () => JSON.stringify({ app: 'vkusy', v: 1, state: S, my: MY, photos: Object.fromEntries(Object.entries(PH).map(([k, p]) => [k, { type: p.type, b: b64(p.buf) }])) });
async function backup() {
  const f = new File([dump()], 'platelore-' + new Date().toISOString().slice(0, 10) + '.json', { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function parseDump(txt) {
  const d = JSON.parse(txt); if (d.app !== 'vkusy' || !Array.isArray(d.my) || !d.state) throw 0;
  const ok = r => typeof r?.id === 'string' && /^my-[\w-]+$/.test(r.id) && typeof r.name === 'string' && Array.isArray(r.ing) && r.ing.every(i => Array.isArray(i) && typeof i[2] === 'string') && Array.isArray(r.steps) && r.steps.every(s => typeof s?.t === 'string');
  if (!d.my.every(ok)) throw 0;
  const st = {}; for (const k in S) if (d.state[k] !== undefined && typeof d.state[k] === typeof S[k] && Array.isArray(d.state[k]) === Array.isArray(S[k])) st[k] = d.state[k];
  const ph = {}; for (const [k, p] of Object.entries(d.photos || {})) if (/^[\w-]+$/.test(k)) ph[k] = { type: 'image/jpeg', buf: ub64(p.b) };
  return { st, my: d.my, ph };
}
async function restore(f) {
  let d; try { d = parseDump(await f.text()); } catch { return toast('Это не копия Platelore'); }
  R_ = d; sheet(`<h3>Восстановить копию?</h3><p class="gap">В копии моих рецептов: ${d.my.length}. Всё, что сейчас сохранено в телефоне, заменится.</p><button class="btn pri" data-a="rok">Заменить</button><button class="btn gap" data-a="close">Отмена</button>`);
}
let R_;

/* ---------- действия ---------- */
const A = {
  go: d => go(d.h), back: () => history.length > 1 ? history.back() : go('/'), close: closeSheet,
  lucky: () => { const a = RECIPES.filter(r => !r.lost && !locked(r) && !avoids(r).length); if (!a.length) return toast('Нет подходящих блюд'); go('/r/' + a[Math.random() * a.length | 0].id); },
  fav: () => { toast(tog(S.fav, R.id) ? 'В избранном' : 'Убрано из избранного'); save(); keep(); },
  lfav: d => { toast(tog(S.fav, d.id) ? 'В избранном' : 'Убрано из избранного'); save(); keep(); },
  watch: d => { if (adBusy) return; adBusy = d.id; keep(); Ads.watch(); }, buy: () => Ads.buy(), adform: () => Ads.form(),
  want: () => { toast(tog(S.want, R.id) ? 'Добавлено в «Хочу приготовить»' : 'Убрано из «Хочу приготовить»'); save(); keep(); },
  serv: d => { const r = find(R.id), n = Math.max(1, Math.min(50, Math.round(r.serv * R.k) + +d.d)); R.k = n / r.serv; R.form = null; cfgSave(); keep(); },
  cooker: d => { if (d.k === 'air' && !AIR[R.id]) return toast(isMy(find(R.id)) ? 'Для своих рецептов время аэрогриля пока не рассчитать' : 'Это блюдо в аэрогриле не приготовить'); R.cooker = d.k; if (d.k === 'air' && R.form) { R.form = null; R.k = 1; } cfgSave(); keep(); },
  basket: d => { S.basket = +d.i; save(); keep(); }, fan: d => { R.fan = !!d.v; cfgSave(); keep(); },
  tune, tset: d => { R[d.k] = +d.v; cfgSave(); keep(undefined, 1); tune(); }, treset: () => { Object.assign(R, { k: 1, form: null, salt: 1, spicy: 1, sweet: 1, swap: {}, off: [] }); cfgSave(); keep(); toast('Как в рецепте'); },
  ing: d => ingSheet(+d.i),
  have: d => { const h = num($('#have').value), v = view(find(R.id)).ing[d.i]; if (!h || !v.q) return toast('Впиши количество'); R.k = Math.min(50, Math.max(.05, R.k * h / v.q)); R.form = null; cfgSave(); closeSheet(); keep(); toast('Рецепт пересчитан'); },
  swap: d => { const n = find(R.id).ing[d.i][2]; d.v === '' ? delete R.swap[n] : R.swap[n] = +d.v; cfgSave(); keep(undefined, 1); ingSheet(+d.i); },
  ioff: d => { const n = find(R.id).ing[d.i][2], v = view(find(R.id)).ing[d.i]; if (v.off) { R.off = R.off.filter(x => x !== n); if (SPICY.test(n) && !R.spicy) R.spicy = 1; } else R.off.push(n); cfgSave(); closeSheet(); keep(); },
  ishop: d => { addShop([view(find(R.id)).ing[d.i]]); save(); closeSheet(); toast('Добавлено в покупки'); },
  rate: d => { S.rate[R.id] === +d.n ? delete S.rate[R.id] : S.rate[R.id] = +d.n; save(); keep(); },
  filters: () => go('/filters'), flt: d => { tog(flt, d.k); keep(); }, fltx: () => { flt = []; keep(); },
  planadd: () => sheet(`<h3>Когда готовим?</h3>${week().map(d => `<button class="ing" data-a="pday" data-k="${d.k}"><span>${cap1(tr(d.n))}</span><em class="dim">${d.d}</em></button>`).join('')}`),
  pday: d => { (S.plan[d.k] ||= []).push(R.id); save(); closeSheet(); toast('Добавлено в план'); },
  pdel: d => { S.plan[d.k].splice(d.i, 1); save(); keep(); },
  ppick: d => sheet(`<h3>Что готовим?</h3><div class="gap"></div>${all().filter(r => !locked(r)).map(r => `<div class="pl"><button data-a="padd" data-k="${d.k}" data-id="${esc(r.id)}"><i>${pic(r)}</i><span>${esc(r.name)}<small class="dim">${r.time ? hm(r.time) : ''}</small></span></button></div>`).join('')}`),
  padd: d => { (S.plan[d.k] ||= []).push(d.id); save(); closeSheet(); keep(); },
  pgen: () => { const main = all().filter(r => r.cat?.some(c => ['main', 'soup', 'bake', 'snack'].includes(c)) && !locked(r) && !avoids(r).length), used = week().flatMap(d => S.plan[d.k] || []); if (!main.length) return toast('Нет подходящих блюд'); let pool = [];
    for (const d of week()) { if (S.plan[d.k]?.length) continue; if (!pool.length) { pool = main.filter(r => !used.includes(r.id)); if (!pool.length) pool = [...main]; pool.sort(() => Math.random() - .5); } const r = pool.pop(); used.push(r.id); S.plan[d.k] = [r.id]; } save(); keep(); toast('Свободные дни заполнены'); },
  pshop: () => { for (const d of week()) for (const id of S.plan[d.k] || []) { const r = find(id); if (r && !locked(r)) addShop(resolve(r, (c => ({ ...c, cooker: c.cooker || S.cooker }))({ ...CFG, ...(S.cfg[id] || {}) }), S.basket).ing); } save(); toast('Продукты на неделю в покупках'); },
  col: () => sheet(`<h3>Мои подборки</h3>${Object.keys(S.cols).map((n, i) => `<button class="ing" data-a="cadd" data-i="${i}"><span>${esc(n)}</span><em>${S.cols[n].includes(R.id) ? '✓' : '+'}</em></button>`).join('')}<label for="cn">Новая подборка</label><div class="row"><input id="cn" maxlength="40" placeholder="Например: на праздник"><button class="btn" style="flex:none;width:auto" data-a="cnew">Создать</button></div>`),
  cadd: d => { const n = Object.keys(S.cols)[d.i]; tog(S.cols[n], R.id); if (!S.cols[n].length) delete S.cols[n]; save(); A.col(); },
  cnew: () => { const n = $('#cn').value.trim(); if (!n || n === '__proto__') return toast('Напиши название'); (S.cols[n] ||= []).includes(R.id) || S.cols[n].push(R.id); save(); closeSheet(); toast('Добавлено в подборку'); },
  share: async () => { const r = find(R.id), v = view(r), t = tr(r.name) + ' (' + tr(v.serv + ' порц.') + ')\n\n' + tr('Продукты') + '\n' + v.ing.filter(i => !i.off).map(i => '• ' + tr(i.name) + ': ' + tr(qty(i, r) || 'по вкусу')).join('\n') + '\n\n' + tr('Приготовление') + '\n' + v.steps.map((s, i) => i + 1 + '. ' + s.t).join('\n'), u = isMy(r) ? '' : location.href.split('#')[0].split('?')[0] + '#/r/' + r.id;
    try { if (navigator.share) await navigator.share({ title: tr(r.name), text: t, ...(u ? { url: u } : {}) }); else { await navigator.clipboard.writeText(t + (u ? '\n\n' + u : '')); toast('Рецепт скопирован'); } closeSheet(); } catch (e) { if (e.name !== 'AbortError') toast('Не получилось поделиться'); } },
  say: () => { const s = view(find(R.id)).steps[cookI]; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.t); u.lang = { ru: 'ru-RU', en: 'en-US', de: 'de-DE' }[lang]; speechSynthesis.speak(u); },
  paste: () => sheet(`<div class="top" style="margin:0"><h3 style="flex:1">Вставить рецепт текстом</h3>${ib('close', 'x', 'Закрыть')}</div><p class="dim sm gap">Скопируй рецепт с любого сайта или из сообщения. Продукты и шаги разложатся сами.</p><textarea id="pt" style="min-height:220px" aria-label="Текст рецепта"></textarea><button class="btn pri gap" data-a="pgo">Разобрать</button>`),
  pgo: () => { const p = parseRecipe($('#pt').value); for (const i of p.ing) i[2] = canon(i[2]); if (!p.ing.length && !p.steps.length) return toast('Здесь не видно рецепта'); closeSheet(); startEdit({ id: 'my-' + Date.now(), name: p.name, cat: ['main'], serv: p.serv || 2, time: null, ing: p.ing.length ? p.ing : [[null, 'г', '', '']], steps: p.steps.length ? p.steps : [{ t: '' }] }, false); E.base = ''; },
  de: () => { R.de = !R.de; keep(); },
  form: () => { F = null; formSheet(); }, fshape: d => { F.shape = d.k; if (d.k === 'rect') F.b ||= F.a; if (d.k === 'ring') F.b = Math.min(F.b || 8, F.a / 2); if (d.k === 'muffin') { F.n ||= 12; if (F.a > 12) F.a = 7; } formSheet(); },
  fuse: d => { F = { ...S.forms[d.i] }; formSheet(); },
  fok: () => { if (!formOk(F)) return toast('Проверь размеры формы'); const r = find(R.id), keys = { round: 'ah', rect: 'abh', ring: 'abh', muffin: 'anh' }[F.shape], f = { shape: F.shape }; for (const k of keys) f[k] = F[k]; R.form = f; R.k = formFactor(r.form, f); cfgSave(); if (!S.forms.some(x => formText(x) === formText(f))) { S.forms.unshift(f); S.forms.length = Math.min(8, S.forms.length); save(); } closeSheet(); keep(); },
  freset: () => { R.form = null; R.k = 1; cfgSave(); closeSheet(); keep(); },
  toshop: () => { addShop(view(find(R.id)).ing); save(); toast('Добавлено в покупки'); },
  timer: d => { sound(); T.push({ id: Date.now(), n: d.n, end: Date.now() + d.m * 60000 }); tick(); }, tx: d => { T = T.filter(t => t.id != d.id); $('#timers').innerHTML = ''; tick(); },
  tech: d => { const t = TECH[d.v]; sheet(`<div class="top"><h3 style="flex:1">${t.name}</h3>${ib('close', 'x', 'Закрыть')}</div>${navigator.onLine ? `<iframe class="vid" title="${t.name}" src="https://www.youtube-nocookie.com/embed/${t.yt}?start=${t.s}&end=${t.e}&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : empty('Для видео нужен интернет')}`); },
  cooked: () => { S.cooked[R.id] = (S.cooked[R.id] || 0) + 1; S.want = S.want.filter(x => x !== R.id); save(); toast('Отлично! Записано'); keep(); },
  more: () => { const r = find(R.id); sheet(`<h3>${esc(r.name)}</h3><button class="btn gap" data-a="share">Поделиться</button><button class="btn gap" data-a="col">В подборку</button><button class="btn gap" data-a="phnew">Заменить фото</button>${PH[r.id] && !isMy(r) ? '<button class="btn gap" data-a="phdel">Вернуть обычное фото</button>' : ''}<button class="btn gap" data-a="mine">${isMy(r) ? 'Изменить рецепт' : 'Сделать своим'}</button><button class="btn gap" data-a="close">Закрыть</button>`); },
  phnew: () => pick('image/*', async f => { try { const p = await shrink(f); PH[R.id] = p; dropUrl(R.id); await savePh(); closeSheet(); keep(); } catch { toast('Не получилось открыть фото'); } }),
  phdel: () => { delete PH[R.id]; dropUrl(R.id); savePh(); closeSheet(); keep(); },
  mine: () => { closeSheet(); const r = find(R.id); if (isMy(r)) return startEdit(r, true); const c = structuredClone(r), v = view(r); c.ing = v.ing.filter(i => !i.off).map(i => [i.q == null ? null : +i.q.toFixed(2), i.unit, i.name, i.de]); c.steps = v.steps.map(({ ch, ...s }) => ({ ...s })); c.serv = v.serv; c.time = v.time; if (R.k !== 1) delete c.form; c.id = 'my-' + Date.now(); c.from = r.id; delete c.lost; c.name = tr(r.name) + ', ' + tr('мой вариант'); startEdit(c, false); },
  new: () => startEdit({ id: 'my-' + Date.now(), name: '', cat: ['main'], serv: 2, time: null, ing: [[null, 'г', '', '']], steps: [{ t: '' }] }, false),
  eback: () => { if (JSON.stringify(E.r) === E.base && !E.ph) return A.back(); sheet('<h3>Выйти без сохранения?</h3><button class="btn pri gap" data-a="close">Остаться</button><button class="btn bad gap" data-a="eout">Выйти</button>'); }, eout: () => { closeSheet(); E = null; A.back(); },
  eai: () => { E.r.ing.push([null, 'г', '', '']); keep(); }, eri: d => { E.r.ing.splice(d.i, 1); keep(); }, eas: () => { E.r.steps.push({ t: '' }); keep(); }, ers: d => { E.r.steps.splice(d.i, 1); keep(); },
  ephoto: () => pick('image/*', async f => { try { E.ph = await shrink(f); E.phu = null; keep(); } catch { toast('Не получилось открыть фото'); } }),
  esave: async () => {
    const r = structuredClone(E.r); r.name = r.name.trim(); r.ing = r.ing.filter(i => i[2].trim()); r.steps = r.steps.filter(s => s.t.trim());
    if (!r.name) return toast('Напиши название'); if (!r.ing.length) return toast('Добавь хотя бы один продукт'); if (!r.steps.length) r.steps = [{ t: tr('Приготовь по своему вкусу.') }];
    r.serv = Math.max(1, Math.round(r.serv || 1)); if (r.time) r.time = Math.round(r.time);
    const i = MY.findIndex(x => x.id === r.id); i < 0 ? MY.unshift(r) : MY[i] = r; if (E.ph) { PH[r.id] = E.ph; dropUrl(r.id); if (!await savePh()) return; }
    if (!await saveMy()) return; navigator.storage?.persist?.(); E = null; R = null; toast('Сохранено'); location.replace('#/r/' + r.id);
  },
  edel: () => sheet('<h3>Удалить рецепт?</h3><p class="gap">Вернуть его будет нельзя.</p><button class="btn bad" data-a="edelok">Удалить</button><button class="btn gap" data-a="close">Отмена</button>'),
  edelok: () => { const id = E.r.id; MY = MY.filter(r => r.id !== id); delete PH[id]; dropUrl(id); S.fav = S.fav.filter(x => x !== id); S.want = S.want.filter(x => x !== id); delete S.cooked[id]; delete S.notes[id]; delete S.cfg[id]; delete S.rate[id]; saveMy(); savePh(); save(); E = null; closeSheet(); location.replace('#/my'); },
  cnext: () => { window.speechSynthesis?.cancel(); cookI++; keep(0); }, cprev: () => { if (cookI) cookI--; keep(0); }, cookx: () => A.back(), cdone: () => { const id = R.id; cookI = 0; S.cooked[id] = (S.cooked[id] || 0) + 1; S.want = S.want.filter(x => x !== id); save(); toast('Приятного аппетита!'); location.replace('#/r/' + id); },
  cooking: () => { const r = find(R.id); sheet(`<div class="top"><h3 style="flex:1">Продукты</h3>${ib('close', 'x', 'Закрыть')}</div>${view(r).ing.filter(i => !i.off).map(i => `<div class="ing"><span>${esc(i.name)}</span><em>${esc(qty(i, r))}</em></div>`).join('')}`); },
  fgo: () => $('#fr').scrollIntoView(),
  fr: d => { tog(S.fridge, d.n); save(); fridgeUp(); }, fclear: () => { S.fridge = []; save(); keep(); },
  sdone: d => { S.shop[d.i].done = !S.shop[d.i].done; save(); keep(); }, sclean: () => { S.shop = S.shop.filter(i => !i.done); save(); keep(); },
  settings: () => { const seg = (a, v, o) => `<div class="seg">${o.map(([k, n]) => `<button data-a="${a}" data-v="${k}" class="${String(v) === String(k) ? 'on' : ''}" aria-pressed="${String(v) === String(k)}">${n}</button>`).join('')}</div>`;
    sheet(`<div class="top set" style="margin:0"><h3 style="flex:1">Настройки</h3>${ib('close', 'x', 'Закрыть')}</div>
    ${window.Ads ? Ads.plus ? '<p class="tag gap">Platelore Plus включён</p>' : plusBox() : ''}
    <label>На чём обычно готовишь</label>${seg('gcook', S.cooker, [['oven', 'Плита и духовка'], ['air', 'Аэрогриль']])}<label>Корзина аэрогриля</label>${seg('gbask', S.basket, BASKETS.map((b, i) => [i, b]))}<label>Духовка</label>${seg('gfan', S.fan ? 1 : 0, [[0, 'Верх и низ'], [1, 'Конвекция']])}<label>Ложки</label>${seg('gspoon', S.spoon ? 1 : 0, [[0, 'Ложками'], [1, 'В граммах']])}
    <label>Не ем</label><div class="chips wrap" style="margin-top:0">${Object.entries(AVOID).map(([k, n]) => `<button class="chip ${S.avoid.includes(k) ? 'on' : ''}" data-a="gav" data-k="${k}" aria-pressed="${S.avoid.includes(k)}">${n}</button>`).join('')}</div><p class="dim sm gap">Приложение смотрит только на названия продуктов. При аллергии читай состав на упаковке.</p>
    <label>Тема</label>${seg('gtheme', S.theme, [['auto', 'Как в телефоне'], ['light', 'Светлая'], ['dark', 'Тёмная']])}<label>Язык</label>${seg('glang', lang, Object.entries(LANGS))}<button class="btn" style="margin-top:22px" data-a="backup">Сохранить копию</button><button class="btn gap" data-a="restore">Восстановить из копии</button><p class="dim sm gap" style="margin-bottom:0">В копии твои рецепты, фото, заметки, план и списки.</p><p class="sm gap" style="margin-bottom:0"><a href="https://egor9850.github.io/vkusy-mira/privacy.html#${lang}" target="_blank" rel="noopener" style="color:inherit;display:inline-block;padding:12px 0">Политика конфиденциальности</a></p>${window.Ads?.privacy ? '<button class="btn gap" data-a="adform">Настройки рекламы</button>' : ''}`); },
  gcook: d => { S.cooker = d.v; for (const c of Object.values(S.cfg)) c.cooker = null; A.gdone(); }, gbask: d => { S.basket = +d.v; A.gdone(); }, gfan: d => { S.fan = d.v === '1'; for (const c of Object.values(S.cfg)) c.fan = S.fan; A.gdone(); }, gspoon: d => { S.spoon = d.v === '1'; A.gdone(); }, gav: d => { tog(S.avoid, d.k); A.gdone(); }, glang: async d => { try { await setLang(d.v); } catch { return toast('Не получилось загрузить язык'); } S.lang = d.v; A.gdone(); }, gtheme: d => { S.theme = d.v; theme(); A.gdone(); },
  gdone: () => { save(); R = null; const y = $('.sh')?.scrollTop || 0; keep(undefined, 1); A.settings(); $('.sh').scrollTop = y; },
  backup, restore: () => pick('.json,application/json', restore),
  rok: async () => { Object.assign(S, R_.st); MY = R_.my; Object.keys(urls).forEach(dropUrl); PH = R_.ph; await save(); await saveMy(); await savePh(); R = null; closeSheet(); theme(); try { await setLang(S.lang || phoneLang()); } catch { } route(); toast('Копия восстановлена'); }
};
const dayMQ = matchMedia('(prefers-color-scheme: light)');
function theme() { const l = S.theme === 'light' || S.theme === 'auto' && dayMQ.matches; document.documentElement.dataset.theme = l ? 'light' : 'dark'; $('meta[name=theme-color]').content = l ? '#fbf5ec' : '#1b1512'; }
dayMQ.addEventListener('change', theme);
document.addEventListener('click', e => { if (e.target.id === 'sheet') return closeSheet(); const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'sf') { const v = $('#si').value.trim(); if (v) { S.shop.unshift({ name: canon(v), unit: '', q: null }); save(); keep(); $('#si').focus(); } } });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q') { const q = norm(t.value.trim()); $('#hm').hidden = !!q; const a = q ? all().filter(r => match(r, q)) : []; $('#res').innerHTML = q ? `<div class="gap">${a.length ? grid(a) : empty('Ничего не нашлось')}</div>` : ''; }
  else if (t.id === 'fq') { fq = t.value; fridgeUp(); }
  else if (t.id === 'note') { t.value.trim() ? S.notes[R.id] = t.value : delete S.notes[R.id]; save(); }
  else if (d.f) F[d.f] = num(t.value) ?? NaN;
  else if (d.e) E.r[d.e] = d.e === 'cat' ? [t.value] : d.e === 'name' ? t.value : num(t.value);
  else if (d.s !== undefined) d.k === 'm' ? E.r.steps[d.s].m = num(t.value) || undefined : E.r.steps[d.s].t = t.value;
  else if (d.k !== undefined && d.i !== undefined && E) { E.r.ing[d.i][d.k] = d.k === '0' ? num(t.value) : d.k === '2' ? canon(t.value) : t.value; if (d.k === '2') E.r.ing[d.i][3] = ''; }
});

/* ---------- маршруты ---------- */
const NAV = [['/', 'home', 'Главная'], ['/fridge', 'fridge', 'Что дома'], ['/plan', 'cal', 'План'], ['/shop', 'cart', 'Покупки'], ['/my', 'me', 'Моё']];
function route() {
  const [, p = '', id = ''] = location.hash.slice(1).split('/');
  document.body.classList.toggle('cook', p === 'cook'); wake(p === 'cook'); if (p !== 'cook') window.speechSynthesis?.cancel();
  document.body.classList.toggle('editing', p === 'edit'); window.Ads?.strip(p !== 'cook' && p !== 'edit');
  ({ c: () => list((CUISINES[id]?.name || '') + ' кухня', RECIPES.filter(r => r.c === id)), cat: () => list(CATS.find(c => c[0] === id)?.[1] || '', all().filter(r => r.cat?.includes(id))), r: () => recipe(id), cook: () => cook(id), fridge, shop, plan, filters, my: mine, tech, edit }[p] || home)();
  $('#nav').innerHTML = H(NAV.map(n => `<button class="${n[0] === '/' + p ? 'on' : ''}" data-a="go" data-h="${n[0]}">${ico(n[1])}${n[2]}</button>`).join(''));
}
const keep = y => { y ??= scrollY; route(); scrollTo(0, y); };
let pos = {}, cur = location.hash; history.scrollRestoration = 'manual';
addEventListener('scroll', () => { pos[cur] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { closeSheet(); if (!cur.startsWith('#/cook')) cookI = 0; cur = location.hash; const y = pos[cur] || 0; route(); scrollTo(0, /^#\/(c|cat)\/|^#\/?$|^$/.test(cur) ? y : 0); });
openDB().catch(() => toast('Память недоступна: свои рецепты не сохранятся')).finally(async () => { theme(); try { await setLang(S.lang || phoneLang()); } catch { } route(); });
if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) { navigator.serviceWorker.register('sw.js'); navigator.serviceWorker.ready.then(r => r.active?.postMessage('pics')); }
