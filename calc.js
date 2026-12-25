// Расчёты без интерфейса: порции, форма, вывод чисел
const SHAPES = { round: 'Круглая', rect: 'Прямоугольная', ring: 'С дыркой', muffin: 'Маффины' };
function formArea(f) {
  const c = d => Math.PI * d * d / 4;
  if (f.shape === 'rect') return f.a * f.b;
  if (f.shape === 'ring') return c(f.a) - c(f.b);
  if (f.shape === 'muffin') return c(f.a) * f.n;
  return c(f.a);
}
function formOk(f) {
  const p = v => Number.isFinite(v) && v > 0 && v <= 200;
  if (!p(f.a) || !p(f.h)) return false;
  if (f.shape === 'rect') return p(f.b);
  if (f.shape === 'ring') return p(f.b) && f.b < f.a;
  if (f.shape === 'muffin') return p(f.n) && Number.isInteger(f.n);
  return true;
}
const formFactor = (base, f) => formArea(f) * f.h / (formArea(base) * base.h);
function bakeHint(base, f) {
  const r = f.h / base.h;
  if (f.shape === 'muffin') return 'Маленькие порции пекутся быстрее. Начинай проверять после ' + Math.max(5, Math.round(base.bake * Math.min(1, r) * .6)) + ' минут.';
  if (r > 1.15) return 'Слой толще: пеки примерно ' + Math.round(base.bake * Math.min(2.5, Math.pow(r, .9))) + ' минут и убавь духовку на 10–20 °C.';
  if (r < .87) return 'Слой тоньше: начинай проверять уже через ' + Math.max(5, Math.round(base.bake * Math.pow(r, .9) * .9)) + ' минут.';
  return 'Толщина почти как в рецепте, поэтому время то же.';
}
const FR = { .25: '¼', .5: '½', .75: '¾' };
function amount(q, unit, name, k, exact) {
  if (q == null || q === '') return '';
  let v = q * k;
  if (exact) return (String(+(+q).toFixed(2)).replace('.', ',') + ' ' + (unit || '')).trim();
  if (/^яйц|^яиц|^желт/i.test(name)) v = Math.max(1, Math.round(v));
  else if (unit === 'г' || unit === 'мл') v = v < 1 ? Math.max(.1, Math.round(v * 10) / 10) : v >= 100 ? Math.round(v / 5) * 5 : v >= 10 ? Math.round(v) : Math.round(v * 2) / 2 || .5;
  else if (unit === 'шт' || unit === 'зуб.') v = Math.max(.5, Math.round(v * 2) / 2);
  else v = Math.max(.25, Math.round(v * 4) / 4);
  let u = unit;
  if (unit === 'мл' && v >= 1000) { v = Math.round(v / 50) / 20; u = 'л'; }
  if (unit === 'г' && v >= 1000) { v = Math.round(v / 50) / 20; u = 'кг'; }
  const w = Math.floor(v), f = +(v - w).toFixed(2);
  const s = FR[f] && u !== 'л' && u !== 'кг' && u !== 'г' && u !== 'мл' ? (w || '') + FR[f] : String(+v.toFixed(2)).replace('.', ',');
  return (s + ' ' + (u || '')).trim();
}
function hm(m) { const h = Math.floor(m / 60), r = m % 60; return (h ? h + ' ч ' : '') + (r ? r + ' мин' : '') || '0 мин'; }
