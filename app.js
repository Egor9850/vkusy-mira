'use strict';
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', heart: '<path d="M12 20S4 15 4 9a4.3 4.3 0 0 1 8-2.2A4.3 4.3 0 0 1 20 9c0 6-8 11-8 11Z"/>', flag: '<path d="M6 21V4h12l-3 4 3 4H6"/>',
  home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', fridge: '<path d="M6 3h12v18H6zM6 10h12M9 6v1M9 13v3"/>', cart: '<path d="M3 4h3l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
  me: '<path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
};
const ico = (n, f) => `<svg viewBox="0 0 24 24" class="${f ? 'f' : ''}" aria-hidden="true">${I[n]}</svg>`;
const ib = (a, n, label, on, d = '') => `<button class="ic ${on ? 'on' : ''}" data-a="${a}" ${d} aria-label="${label}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${ico(n, 1)}</button>`;

/* ---------- хранение: IndexedDB, фото лежат как ArrayBuffer (Blob в iOS портится) ---------- */
let db, S = { fav: [], want: [], cooked: {}, notes: {}, shop: [], fridge: [], forms: [], theme: 'dark' }, MY = [], PH = {}, urls = {};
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
const pic = r => photo(r) ? `<img src="${photo(r)}" alt="${esc(r.name)}">` : `<div class="noimg">${esc((r.name || '?')[0])}</div>`;
async function shrink(file) {
  const u = URL.createObjectURL(file), im = new Image();
  try { im.src = u; await im.decode(); } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); return { buf: await b.arrayBuffer(), type: 'image/jpeg' };
}
function pick(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; document.body.append(i); i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; i.click(); }

/* ---------- общее ---------- */
const all = () => RECIPES.concat(MY), find = id => all().find(r => r.id === id), isMy = r => MY.includes(r);
const tog = (a, id) => { const i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); return i < 0; };
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
function sheet(h) { $('#sheet').innerHTML = `<div class="sh" role="dialog" aria-modal="true">${h}</div>`; $('#sheet').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
const go = h => { location.hash = h; };
const card = (r, sub) => `<button class="card" data-a="go" data-h="/r/${esc(r.id)}"><i>${pic(r)}</i><b>${esc(r.name)}</b><span class="dim sm">${sub || (r.time ? hm(r.time) : 'Мой рецепт')}</span></button>`;
const grid = a => `<div class="grid">${a.map(r => card(r)).join('')}</div>`;
const top_ = (t, x = '') => `<div class="top">${ib('back', 'back', 'Назад')}<h1>${esc(t)}</h1>${x}</div>`;
const empty = t => `<div class="empty">${t}</div>`;
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
const match = (r, q) => q.split(/\s+/).every(w => norm(r.name + ' ' + (CUISINES[r.c]?.name || '') + ' ' + r.ing.map(i => i[2]).join(' ')).includes(w));

/* ---------- экраны ---------- */
let R = null, cookI = 0, E = null, fq = '';
function home() {
  const cu = Object.entries(CUISINES), cats = CATS.filter(c => all().some(r => r.cat?.includes(c[0])));
  app.innerHTML = `<div class="top"><h1 style="font-size:34px">Вкусы мира</h1>${ib('settings', 'set', 'Настройки')}</div>
  <input id="q" type="search" placeholder="Блюдо или продукт" aria-label="Поиск" autocomplete="off">
  <div id="res"></div><div id="hm"><div class="chips">${cats.map(c => `<button class="chip" data-a="go" data-h="/cat/${c[0]}">${c[1]}</button>`).join('')}</div>
  <h2>Кухни</h2>${cu.map(([k, c]) => `<button class="hero" data-a="go" data-h="/c/${k}"><img src="${c.img}" alt=""><span><b>${c.name}</b>${RECIPES.filter(r => r.c === k).length} рецептов</span></button>`).join('')}
  <div class="row gap"><button class="btn pri" data-a="lucky">Удиви меня</button><button class="btn" data-a="go" data-h="/tech">Приёмы</button></div>
  <h2>Утерянное</h2>${RECIPES.filter(r => r.lost).map(r => `<button class="hero" data-a="go" data-h="/r/${r.id}"><img src="${photo(r)}" alt=""><span><b>${r.name}</b>${r.lost.when}</span></button>`).join('')}</div>`;
}
function list(title, a) { app.innerHTML = top_(title) + (a.length ? grid(a) : empty('Здесь пока пусто')); }
function recipe(id) {
  const r = find(id); if (!r) return list('Рецепт не найден', []);
  if (R?.id !== id) R = { id, k: 1, form: null, de: false };
  const k = R.k, o = r.from && RECIPES.find(x => x.id === r.from), chg = i => o && !o.ing.some(x => x[2] === i[2] && x[0] === i[0] && x[1] === i[1]);
  const n = Math.max(1, Math.round((r.serv || 1) * k)), cooked = S.cooked[id] || 0;
  app.innerHTML = `<div class="ph">${pic(r)}<div class="bar">${ib('back', 'back', 'Назад')}<u></u>${ib('fav', 'heart', 'Избранное', S.fav.includes(id))}${ib('want', 'flag', 'Хочу приготовить', S.want.includes(id))}${ib('more', 'more', 'Ещё')}</div></div>
  <h1>${esc(r.name)}</h1><div class="meta">${r.time ? `<span>${hm(r.time)}${r.extra ? ' ' + esc(r.extra) : ''}</span>` : ''}${r.act ? `<span>руками ${hm(r.act)}</span>` : ''}${r.lvl ? `<span>${esc(r.lvl)}</span>` : ''}${cooked ? `<span>приготовлено: ${cooked}</span>` : ''}</div>
  ${r.lost ? `<span class="tag">${TRUST[r.lost.trust]}</span><p class="gap">${esc(r.lost.story)}</p>` : ''}
  <button class="btn pri" data-a="go" data-h="/cook/${esc(id)}">Готовить</button>
  <div class="box"><div class="step"><b>Порции</b><button class="ic" data-a="serv" data-d="-1" aria-label="Меньше">−</button><output>${n}</output><button class="ic" data-a="serv" data-d="1" aria-label="Больше">+</button></div>
  ${r.form ? `<button class="btn gap" data-a="form">${R.form ? 'Форма: ' + formText(R.form) : 'Под мою форму'}</button>${R.form ? `<p class="sm gap" style="margin-bottom:0">Продуктов в ${String(+k.toFixed(2)).replace('.', ',')} раза от рецепта. ${bakeHint(r.form, R.form)}</p>` : ''}` : ''}</div>
  <div class="top" style="margin:28px 0 4px"><h2 style="flex:1;margin:0">Продукты</h2><button class="chip ${R.de ? 'on' : ''}" data-a="de" aria-pressed="${R.de}">По-немецки</button></div>
  ${r.ing.map(i => `<div class="ing"><span class="${chg(i) ? 'chg' : ''}">${esc(i[2])}${R.de && i[3] ? `<small>${esc(i[3])}</small>` : ''}</span><em>${esc(amount(i[0], i[1], i[2], k, isMy(r) && k === 1))}</em></div>`).join('')}
  <button class="btn gap" data-a="toshop">Добавить в покупки</button>
  <h2>Как готовить</h2>${r.steps.map((s, i) => `<div class="st"><b>${i + 1}</b><div>${esc(s.t)}${stepActs(s, r, i)}</div></div>`).join('')}
  ${r.pair?.length ? `<h2>Подходит к блюду</h2>${grid(r.pair.map(find).filter(Boolean))}` : ''}
  <h2>Заметка</h2><textarea id="note" aria-label="Заметка" placeholder="Например: меньше соли">${esc(S.notes[id] || '')}</textarea>
  <div class="row gap"><button class="btn" data-a="cooked">Приготовлено!</button><button class="btn" data-a="mine">${isMy(r) ? 'Изменить' : 'Сделать своим'}</button></div>`;
}
const stepActs = (s, r, i) => s.m || TECH[s.v] ? `<div class="act">${s.m ? `<button class="chip" data-a="timer" data-m="${+s.m}" data-n="${esc(r.name)}, шаг ${i + 1}">Таймер ${hm(+s.m)}</button>` : ''}${TECH[s.v] ? `<button class="chip" data-a="tech" data-v="${s.v}">Показать, как</button>` : ''}</div>` : '';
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
  const r = find(id); if (!r) return go('/');
  if (R?.id !== id) R = { id, k: 1, form: null, de: false };
  cookI = Math.min(cookI, r.steps.length - 1); const s = r.steps[cookI], last = cookI === r.steps.length - 1;
  app.innerHTML = `<div class="top"><button class="ic" data-a="cookx" aria-label="Закрыть">${ico('x')}</button><b style="flex:1">${esc(r.name)}</b><button class="chip" data-a="cooking">Продукты</button></div>
  <div class="prog"><i style="width:${(cookI + 1) / r.steps.length * 100}%"></i></div>
  <div class="big"><span class="dim">Шаг ${cookI + 1} из ${r.steps.length}</span><p>${esc(s.t)}</p>${stepActs(s, r, cookI)}</div>
  <div class="row"><button class="btn" data-a="cprev" ${cookI ? '' : 'disabled style="opacity:.35"'}>Назад</button><button class="btn pri" data-a="${last ? 'cdone' : 'cnext'}">${last ? 'Готово!' : 'Дальше'}</button></div>`;
}
const STAPLE = /^(соль|вода$|сахар|перец чёрный|масло растительное)/i;
function fridge() {
  app.innerHTML = `<div class="top"><h1>Что есть дома?</h1>${S.fridge.length ? '<button class="chip" data-a="fclear">Сбросить</button>' : ''}</div><input id="fq" type="search" placeholder="Найти продукт" aria-label="Найти продукт" value="${esc(fq)}"><div id="fl"></div><div id="fr"></div>`; fridgeUp();
}
function fridgeUp() {
  const names = [...new Set(all().flatMap(r => r.ing.map(i => i[2])))].filter(n => n && !STAPLE.test(n)).sort((a, b) => a.localeCompare(b, 'ru'));
  $('#fl').innerHTML = `<div class="chips wrap">${names.filter(n => S.fridge.includes(n) || norm(n).includes(norm(fq))).map(n => `<button class="chip ${S.fridge.includes(n) ? 'on' : ''}" data-a="fr" data-n="${esc(n)}" aria-pressed="${S.fridge.includes(n)}">${esc(n)}</button>`).join('')}</div>`;
  const a = all().map(r => { const need = [...new Set(r.ing.map(i => i[2]))].filter(n => n && !STAPLE.test(n)), miss = need.filter(n => !S.fridge.includes(n)); return { r, miss, have: need.length - miss.length, p: need.length ? 1 - miss.length / need.length : 0 }; }).filter(x => x.have).sort((a, b) => b.p - a.p);
  $('#fr').innerHTML = a.length ? `<h2>Можно приготовить</h2><div class="grid">${a.map(x => card(x.r, x.miss.length ? 'Не хватает: ' + esc(x.miss.slice(0, 3).join(', ').toLowerCase()) + (x.miss.length > 3 ? ` и ещё ${x.miss.length - 3}` : '') : 'Всё есть!')).join('')}</div>` : '';
}
function shop() {
  app.innerHTML = `<div class="top"><h1>Покупки</h1>${S.shop.some(i => i.done) ? '<button class="chip" data-a="sclean">Убрать купленное</button>' : ''}</div>
  <form id="sf" class="row"><input id="si" placeholder="Добавить своё" aria-label="Добавить своё"><button class="btn" style="flex:none;width:auto">Добавить</button></form><div class="gap">
  ${S.shop.length ? S.shop.map((i, n) => `<button class="ing ${i.done ? 'done' : ''}" data-a="sdone" data-i="${n}" aria-pressed="${!!i.done}"><span>${esc(i.name)}${i.de ? `<small>${esc(i.de)}</small>` : ''}</span><em>${esc(amount(i.q, i.unit, i.name, 1))}</em></button>`).join('') : empty('Список пуст')}</div>`;
}
function mine() {
  const s = (t, a) => a.length ? `<h2>${t}</h2>${grid(a)}` : '', g = a => a.map(find).filter(Boolean);
  app.innerHTML = `<div class="top"><h1>Моё</h1>${ib('settings', 'set', 'Настройки')}</div>${E ? '<button class="btn gap" style="margin:0 0 10px" data-a="go" data-h="/edit">Продолжить начатый рецепт</button>' : ''}<button class="btn pri" data-a="new">Написать рецепт</button>
  ${s('Мои рецепты', MY)}${s('Избранное', g(S.fav))}${s('Хочу приготовить', g(S.want))}${s('Уже готовил(а)', g(Object.keys(S.cooked)))}`;
}
function tech() { app.innerHTML = top_('Приёмы') + Object.entries(TECH).map(([k, t]) => `<button class="ing" data-a="tech" data-v="${k}"><span><b>${t.name}</b><small>${RECIPES.filter(r => r.steps.some(s => s.v === k)).map(r => r.name).join(', ')}</small></span><em>${t.e - t.s} сек</em></button>`).join(''); }
const UNITS = ['г', 'мл', 'шт', 'ч. л.', 'ст. л.', 'зуб.', ''];
function edit() {
  if (!E) return go('/my');
  app.innerHTML = `<div class="top">${ib('eback', 'back', 'Назад')}<h1>${E.old ? 'Изменить' : 'Новый рецепт'}</h1></div>
  <button class="hero" data-a="ephoto">${E.ph ? `<img src="${E.phu ||= URL.createObjectURL(new Blob([E.ph.buf], { type: E.ph.type }))}" alt="">` : photo(E.r) ? `<img src="${photo(E.r)}" alt="">` : ''}<span><b style="font-size:21px">${E.ph || photo(E.r) ? 'Заменить фото' : 'Добавить фото'}</b></span></button>
  <label for="en">Название</label><input id="en" data-e="name" value="${esc(E.r.name)}">
  <div class="row"><div><label for="ec">Раздел</label><select id="ec" data-e="cat">${CATS.map(c => `<option value="${c[0]}" ${E.r.cat?.[0] === c[0] ? 'selected' : ''}>${c[1]}</option>`).join('')}</select></div><div><label for="es">Порций</label><input id="es" data-e="serv" inputmode="numeric" value="${E.r.serv}"></div><div><label for="et">Минут</label><input id="et" data-e="time" inputmode="numeric" value="${E.r.time || ''}"></div></div>
  <h2>Продукты</h2>${E.r.ing.map((g, i) => `<div class="ed"><input inputmode="decimal" aria-label="Количество" data-i="${i}" data-k="0" value="${esc(g[0] ?? '')}"><select aria-label="Мера" data-i="${i}" data-k="1">${UNITS.map(u => `<option ${u === g[1] ? 'selected' : ''} value="${u}">${u || 'по вкусу'}</option>`).join('')}</select><input aria-label="Продукт" data-i="${i}" data-k="2" value="${esc(g[2])}"><button class="x" data-a="eri" data-i="${i}" aria-label="Убрать продукт">×</button></div>`).join('')}<button class="btn" data-a="eai">Добавить продукт</button>
  <h2>Шаги</h2>${E.r.steps.map((s, i) => `<div class="eds"><textarea aria-label="Шаг ${i + 1}" data-s="${i}" data-k="t">${esc(s.t)}</textarea><input aria-label="Минут" placeholder="мин" inputmode="numeric" data-s="${i}" data-k="m" value="${esc(s.m || '')}"><button class="x" data-a="ers" data-i="${i}" aria-label="Убрать шаг">×</button></div>`).join('')}<button class="btn" data-a="eas">Добавить шаг</button>
  <button class="btn pri" style="margin-top:28px" data-a="esave">Сохранить</button>${E.old ? '<button class="btn bad gap" data-a="edel">Удалить рецепт</button>' : ''}`;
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
  if ($('#timers').children.length !== T.length) $('#timers').innerHTML = T.map(t => `<div class="tm"><span>${esc(t.n)}</span><b></b><button class="ic" data-a="tx" data-id="${t.id}" aria-label="Убрать таймер">${ico('x')}</button></div>`).join('');
  T.forEach((t, i) => { const s = Math.max(0, Math.ceil((t.end - now) / 1000)), e = $('#timers').children[i]; e.querySelector('b').textContent = s ? (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') : 'Готово!'; e.classList.toggle('end', !s); if (!s && now - (t.b || 0) > 4000 && (t.c = (t.c || 0) + 1) <= 8) { t.b = now; beep(); } });
}
setInterval(tick, 500);
let wl; async function wake(on) { try { if (on && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } else if (!on && wl) await wl.release(); } catch { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (location.hash.startsWith('#/cook/')) wake(true); } });

/* ---------- копия данных ---------- */
const b64 = b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const dump = () => JSON.stringify({ app: 'vkusy', v: 1, state: S, my: MY, photos: Object.fromEntries(Object.entries(PH).map(([k, p]) => [k, { type: p.type, b: b64(p.buf) }])) });
async function backup() {
  const f = new File([dump()], 'vkusy-mira-' + new Date().toISOString().slice(0, 10) + '.json', { type: 'application/json' });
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
  let d; try { d = parseDump(await f.text()); } catch { return toast('Это не копия «Вкусов мира»'); }
  R_ = d; sheet(`<h3>Восстановить копию?</h3><p class="gap">В копии моих рецептов: ${d.my.length}. Всё, что сейчас сохранено в телефоне, заменится.</p><button class="btn pri" data-a="rok">Заменить</button><button class="btn gap" data-a="close">Отмена</button>`);
}
let R_;

/* ---------- действия ---------- */
const A = {
  go: d => go(d.h), back: () => history.length > 1 ? history.back() : go('/'), close: closeSheet,
  lucky: () => { const a = RECIPES.filter(r => !r.lost); go('/r/' + a[Math.random() * a.length | 0].id); },
  fav: () => { toast(tog(S.fav, R.id) ? 'В избранном' : 'Убрано из избранного'); save(); keep(); },
  want: () => { toast(tog(S.want, R.id) ? 'Добавлено в «Хочу приготовить»' : 'Убрано из «Хочу приготовить»'); save(); keep(); },
  serv: d => { const r = find(R.id), n = Math.max(1, Math.min(50, Math.round(r.serv * R.k) + +d.d)); R.k = n / r.serv; R.form = null; keep(); },
  de: () => { R.de = !R.de; keep(); },
  form: () => { F = null; formSheet(); }, fshape: d => { F.shape = d.k; if (d.k === 'rect') F.b ||= F.a; if (d.k === 'ring') F.b = Math.min(F.b || 8, F.a / 2); if (d.k === 'muffin') { F.n ||= 12; if (F.a > 12) F.a = 7; } formSheet(); },
  fuse: d => { F = { ...S.forms[d.i] }; formSheet(); },
  fok: () => { if (!formOk(F)) return toast('Проверь размеры формы'); const r = find(R.id), keys = { round: 'ah', rect: 'abh', ring: 'abh', muffin: 'anh' }[F.shape], f = { shape: F.shape }; for (const k of keys) f[k] = F[k]; R.form = f; R.k = formFactor(r.form, f); if (!S.forms.some(x => formText(x) === formText(f))) { S.forms.unshift(f); S.forms.length = Math.min(8, S.forms.length); save(); } closeSheet(); keep(); },
  freset: () => { R.form = null; R.k = 1; closeSheet(); keep(); },
  toshop: () => { const r = find(R.id); for (const i of r.ing) { if (/^вода$/i.test(i[2])) continue; const q = i[0] == null ? null : i[0] * R.k, e = S.shop.find(x => !x.done && x.name === i[2] && x.unit === i[1]); if (e) e.q = q == null ? e.q : (e.q || 0) + q; else S.shop.push({ name: i[2], unit: i[1], q, de: i[3] || '' }); } save(); toast('Добавлено в покупки'); },
  timer: d => { sound(); T.push({ id: Date.now(), n: d.n, end: Date.now() + d.m * 60000 }); tick(); }, tx: d => { T = T.filter(t => t.id != d.id); $('#timers').innerHTML = ''; tick(); },
  tech: d => { const t = TECH[d.v]; sheet(`<div class="top"><h3 style="flex:1">${t.name}</h3>${ib('close', 'x', 'Закрыть')}</div>${navigator.onLine ? `<iframe class="vid" title="${t.name}" src="https://www.youtube-nocookie.com/embed/${t.yt}?start=${t.s}&end=${t.e}&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : empty('Для видео нужен интернет')}`); },
  cooked: () => { S.cooked[R.id] = (S.cooked[R.id] || 0) + 1; S.want = S.want.filter(x => x !== R.id); save(); toast('Отлично! Записано'); keep(); },
  more: () => { const r = find(R.id); sheet(`<h3>${esc(r.name)}</h3><button class="btn gap" data-a="phnew">Заменить фото</button>${PH[r.id] && !isMy(r) ? '<button class="btn gap" data-a="phdel">Вернуть обычное фото</button>' : ''}<button class="btn gap" data-a="mine">${isMy(r) ? 'Изменить рецепт' : 'Сделать своим'}</button><button class="btn gap" data-a="close">Закрыть</button>`); },
  phnew: () => pick('image/*', async f => { try { const p = await shrink(f); PH[R.id] = p; dropUrl(R.id); await savePh(); closeSheet(); keep(); } catch { toast('Не получилось открыть фото'); } }),
  phdel: () => { delete PH[R.id]; dropUrl(R.id); savePh(); closeSheet(); keep(); },
  mine: () => { closeSheet(); const r = find(R.id); if (isMy(r)) return startEdit(r, true); const c = structuredClone(r); c.id = 'my-' + Date.now(); c.from = r.id; delete c.lost; c.name = r.name + ', мой вариант'; startEdit(c, false); },
  new: () => startEdit({ id: 'my-' + Date.now(), name: '', cat: ['main'], serv: 2, time: null, ing: [[null, 'г', '', '']], steps: [{ t: '' }] }, false),
  eback: () => { if (JSON.stringify(E.r) === E.base && !E.ph) return A.back(); sheet('<h3>Выйти без сохранения?</h3><button class="btn pri gap" data-a="close">Остаться</button><button class="btn bad gap" data-a="eout">Выйти</button>'); }, eout: () => { closeSheet(); E = null; A.back(); },
  eai: () => { E.r.ing.push([null, 'г', '', '']); keep(); }, eri: d => { E.r.ing.splice(d.i, 1); keep(); }, eas: () => { E.r.steps.push({ t: '' }); keep(); }, ers: d => { E.r.steps.splice(d.i, 1); keep(); },
  ephoto: () => pick('image/*', async f => { try { E.ph = await shrink(f); E.phu = null; keep(); } catch { toast('Не получилось открыть фото'); } }),
  esave: async () => {
    const r = structuredClone(E.r); r.name = r.name.trim(); r.ing = r.ing.filter(i => i[2].trim()); r.steps = r.steps.filter(s => s.t.trim());
    if (!r.name) return toast('Напиши название'); if (!r.ing.length) return toast('Добавь хотя бы один продукт'); if (!r.steps.length) r.steps = [{ t: 'Приготовь по своему вкусу.' }];
    r.serv = Math.max(1, Math.round(r.serv || 1)); if (r.time) r.time = Math.round(r.time);
    const i = MY.findIndex(x => x.id === r.id); i < 0 ? MY.unshift(r) : MY[i] = r; if (E.ph) { PH[r.id] = E.ph; dropUrl(r.id); if (!await savePh()) return; }
    if (!await saveMy()) return; navigator.storage?.persist?.(); E = null; R = null; toast('Сохранено'); location.replace('#/r/' + r.id);
  },
  edel: () => sheet('<h3>Удалить рецепт?</h3><p class="gap">Вернуть его будет нельзя.</p><button class="btn bad" data-a="edelok">Удалить</button><button class="btn gap" data-a="close">Отмена</button>'),
  edelok: () => { const id = E.r.id; MY = MY.filter(r => r.id !== id); delete PH[id]; dropUrl(id); S.fav = S.fav.filter(x => x !== id); S.want = S.want.filter(x => x !== id); delete S.cooked[id]; delete S.notes[id]; saveMy(); savePh(); save(); E = null; closeSheet(); location.replace('#/my'); },
  cnext: () => { cookI++; keep(0); }, cprev: () => { if (cookI) cookI--; keep(0); }, cookx: () => A.back(), cdone: () => { const id = R.id; cookI = 0; S.cooked[id] = (S.cooked[id] || 0) + 1; S.want = S.want.filter(x => x !== id); save(); toast('Приятного аппетита!'); location.replace('#/r/' + id); },
  cooking: () => { const r = find(R.id); sheet(`<div class="top"><h3 style="flex:1">Продукты</h3>${ib('close', 'x', 'Закрыть')}</div>${r.ing.map(i => `<div class="ing"><span>${esc(i[2])}</span><em>${esc(amount(i[0], i[1], i[2], R.k, isMy(r) && R.k === 1))}</em></div>`).join('')}`); },
  fr: d => { tog(S.fridge, d.n); save(); fridgeUp(); }, fclear: () => { S.fridge = []; save(); keep(); },
  sdone: d => { S.shop[d.i].done = !S.shop[d.i].done; save(); keep(); }, sclean: () => { S.shop = S.shop.filter(i => !i.done); save(); keep(); },
  settings: () => sheet(`<div class="top"><h3 style="flex:1">Настройки</h3>${ib('close', 'x', 'Закрыть')}</div><button class="btn" data-a="theme">${S.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</button><button class="btn gap" data-a="backup">Сохранить копию</button><button class="btn gap" data-a="restore">Восстановить из копии</button><p class="dim sm gap" style="margin-bottom:0">В копии твои рецепты, фото, заметки и списки.</p>`),
  theme: () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); theme(); A.settings(); }, backup, restore: () => pick('.json,application/json', restore),
  rok: async () => { Object.assign(S, R_.st); MY = R_.my; Object.keys(urls).forEach(dropUrl); PH = R_.ph; await save(); await saveMy(); await savePh(); R = null; closeSheet(); theme(); route(); toast('Копия восстановлена'); }
};
function theme() { document.documentElement.dataset.theme = S.theme === 'light' ? 'light' : 'dark'; $('meta[name=theme-color]').content = S.theme === 'light' ? '#fbf5ec' : '#1b1512'; }
document.addEventListener('click', e => { if (e.target.id === 'sheet') return closeSheet(); const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'sf') { const v = $('#si').value.trim(); if (v) { S.shop.unshift({ name: v, unit: '', q: null }); save(); keep(); $('#si').focus(); } } });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q') { const q = norm(t.value.trim()); $('#hm').hidden = !!q; const a = q ? all().filter(r => match(r, q)) : []; $('#res').innerHTML = q ? `<div class="gap">${a.length ? grid(a) : empty('Ничего не нашлось')}</div>` : ''; }
  else if (t.id === 'fq') { fq = t.value; fridgeUp(); }
  else if (t.id === 'note') { t.value.trim() ? S.notes[R.id] = t.value : delete S.notes[R.id]; save(); }
  else if (d.f) F[d.f] = num(t.value) ?? NaN;
  else if (d.e) E.r[d.e] = d.e === 'cat' ? [t.value] : d.e === 'name' ? t.value : num(t.value);
  else if (d.s !== undefined) d.k === 'm' ? E.r.steps[d.s].m = num(t.value) || undefined : E.r.steps[d.s].t = t.value;
  else if (d.k !== undefined && d.i !== undefined && E) { E.r.ing[d.i][d.k] = d.k === '0' ? num(t.value) : t.value; if (d.k === '2') E.r.ing[d.i][3] = ''; }
});

/* ---------- маршруты ---------- */
const NAV = [['/', 'home', 'Главная'], ['/fridge', 'fridge', 'Холодильник'], ['/shop', 'cart', 'Покупки'], ['/my', 'me', 'Моё']];
function route() {
  const [, p = '', id = ''] = location.hash.slice(1).split('/');
  document.body.classList.toggle('cook', p === 'cook'); wake(p === 'cook');
  document.body.classList.toggle('editing', p === 'edit');
  ({ c: () => list((CUISINES[id]?.name || '') + ' кухня', RECIPES.filter(r => r.c === id)), cat: () => list(CATS.find(c => c[0] === id)?.[1] || '', all().filter(r => r.cat?.includes(id))), r: () => recipe(id), cook: () => cook(id), fridge, shop, my: mine, tech, edit }[p] || home)();
  $('#nav').innerHTML = NAV.map(n => `<button class="${n[0] === '/' + p ? 'on' : ''}" data-a="go" data-h="${n[0]}">${ico(n[1])}${n[2]}</button>`).join('');
}
const keep = y => { y ??= scrollY; route(); scrollTo(0, y); };
let pos = {}, cur = location.hash; history.scrollRestoration = 'manual';
addEventListener('scroll', () => { pos[cur] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { closeSheet(); if (!cur.startsWith('#/cook')) cookI = 0; cur = location.hash; const y = pos[cur] || 0; route(); scrollTo(0, /^#\/(c|cat)\/|^#\/?$|^$/.test(cur) ? y : 0); });
openDB().catch(() => toast('Память недоступна: свои рецепты не сохранятся')).finally(() => { theme(); route(); });
if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) navigator.serviceWorker.register('sw.js');
