// Політ над озером: кадр фільму залежить від прокрутки, дощ живе сам.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out = (x) => 1 - Math.pow(1 - cl(x), 3);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, N = [91, 83, 83, 83, 83, 91], ST = N.map((_, i) => N.slice(0, i).reduce((a, b) => a + b, 0)), ALL = 514;
const film = $('#film'), cv = $('#c'), cx = cv.getContext('2d'), rv = $('#r'), rx = rv.getContext('2d'), head = $('header');
const stage = $('.stage'), hint = $('#hint'), endS = $('#end'), fine = matchMedia('(hover: hover)').matches && !calm; let mx = 0, my = 0, tx = 0, ty = 0;
let port, W, H, D, vh, blobs = [], bits = [], thumbs = [], busy = new Set(), gen = 0, want = 0, how = $$('li'), tiles = $$('.tile');
const letters = (el) => { const w = el.textContent.trim().split(/ /); el.setAttribute('aria-label', el.textContent); el.innerHTML = w.map((s) => `<span aria-hidden="true">${[...s].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' '); return $$('i', el); };
const words = (el) => { el.innerHTML = el.innerHTML.trim().split(/ +/).map((s) => `<i>${s}</i>`).join(' '); return $$('i', el); };
const pack = (el) => ({ el, l: $$('[data-l]', el).flatMap(letters), w: $$('[data-w]', el).flatMap(words) });
const hero = pack($('#hero')), T = $$('.t').map(pack), F = $$('.full').map((el) => ({ el, img: $('img', el), bar: $('.bar', el) })), last = pack($('#last')), lastBtn = $('#forma'), steps = how.map((el) => ({ el, l: letters($('h3', el)), w: words($('p', el)) })), ends = $$('[data-r]').map((el) => ({ el, l: letters(el) }));
// літери проступають із темряви: a — поява 0..1, z — зникнення 0..1
const show = (p, a, z, dir = 1) => {
  const on = a > 0 && z < 1; p.el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
  const n = p.l.length; p.l.forEach((i, k) => { const e = out(a * 1.9 - (k / n) * .9), q = cl(z * 1.7 - (1 - k / n) * .7); i.style.opacity = e * (1 - q); i.style.transform = `translate3d(0,${(1 - e) * .42 - q * .3}em,0)`; const b = (1 - e) * 16 + q * 14; i.style.filter = b > .3 ? `blur(${b.toFixed(1)}px)` : 'none'; });
  const m = p.w.length; p.w.forEach((i, k) => { const e = out(a * 2.1 - .5 - (k / m) * .6), q = cl(z * 1.6 - .1); i.style.opacity = e * (1 - q); i.style.transform = `translate3d(0,${(1 - e) * .8}em,0)`; });
};
// розклад у висотах екрана: політ до екрана, зупинка, проліт крізь
const A = 1.75, B = .72, C = .45, SEG = A + B + C;
const place = (s) => { const k = Math.min(5, Math.floor(s / SEG)), u = s - k * SEG; return { k, u }; };
// кадри: спершу кожен 16-й (маленький, щоб політ працював одразу), далі всі проміжні
const url = (i) => `f3/${port ? 'p' : 'l'}/${String(i).padStart(3, '0')}.webp`;
const load = async () => {
  const p = matchMedia('(max-aspect-ratio:3/4)').matches; if (p === port) return; port = p; const g = ++gen; bits.forEach((b) => b && b.close()); thumbs.forEach((b) => b && b.close()); blobs = []; bits = []; thumbs = []; busy.clear();
  const order = [], seen = new Set(), rough = new Set(), add = (i) => { if (!seen.has(i)) { seen.add(i); order.push(i); } }; add(0); add(ALL - 1); ST.forEach((st, k) => { add(st); add(st + N[k] - 1); add(st + 2 * Math.round(N[k] / 4)); }); for (const s of [16, 8, 4, 2, 1]) { ST.forEach((st, k) => { for (let j = 0; j < N[k]; j += s) add(st + j); add(st + N[k] - 1); }); if (s === 16) order.forEach((i) => rough.add(i)); }
  let n = 0; const run = async () => { while (n < order.length && g === gen) { let at = n; if (n > 40) { let best = 1e9; for (let q = n; q < Math.min(order.length, n + 130); q++) { const d = Math.abs(order[q] - want); if (d < best) { best = d; at = q; } } } [order[n], order[at]] = [order[at], order[n]]; const i = order[n++];
    try { const b = await (await fetch(url(i))).blob(); if (g !== gen) return; blobs[i] = b; if (rough.has(i)) { const m = await createImageBitmap(b, { resizeWidth: port ? 270 : 640, resizeQuality: 'medium' }); if (g !== gen) return m.close(); thumbs[i] = m; } dirty = true; ahead(); } catch (e) { if (g === gen) await new Promise((r) => setTimeout(r, 400)); } } };
  for (let k = 0; k < 8; k++) run();
};
let dirty = true, prev = -1; const BACK = 8, FRONT = 16;
// розпаковані тримаємо лише поруч із поточним кадром, щоб не забивати пам'ять телефона
const unpack = async (i) => { if (bits[i] || busy.has(i) || !blobs[i]) return; busy.add(i); const g = gen; try { const m = await createImageBitmap(blobs[i]); if (g !== gen) return m.close(); bits[i] = m; dirty = true; } catch (e) {} finally { if (g === gen) { busy.delete(i); ahead(); } } };
const ahead = () => { for (let d = 0; d <= FRONT && busy.size < 5; d++) { if (want + d < ALL) unpack(want + d); if (d <= BACK && want - d >= 0) unpack(want - d); } bits.forEach((b, i) => { if (b && (i < want - BACK - 6 || i > want + FRONT + 6)) { b.close(); delete bits[i]; } }); };
const real = (i) => { let s0 = 0; for (const s of ST) if (s <= i) s0 = s; return (i - s0) % 2 === 0; };
const near = (i) => { for (let d = 0; d < 9; d++) { if (bits[i - d] && real(i - d)) return bits[i - d]; if (bits[i + d] && real(i + d)) return bits[i + d]; } for (let d = 0; d < 7; d++) { if (bits[i - d]) return bits[i - d]; if (bits[i + d]) return bits[i + d]; } { let k = 5; while (ST[k] > i) k--; for (let d = 0; d < N[k]; d++) { if (i - d >= ST[k] && thumbs[i - d]) return thumbs[i - d]; if (i + d < ST[k] + N[k] && thumbs[i + d]) return thumbs[i + d]; } } for (let d = 0; d < ALL; d++) { if (thumbs[i - d]) return thumbs[i - d]; if (thumbs[i + d]) return thumbs[i + d]; } };
// mix: під час руху сусідні кадри м'яко перетікають, на зупинці лишається один чіткий
const paint = (f, mix) => { let s0 = 0; for (const s of ST) if (s <= f + .001) s0 = s; const r = s0 + 2 * Math.round((f - s0) / 2); f = r + (f - r) * mix; const i = Math.floor(f + 1e-6), q = f - i; if (want !== i) { want = i; ahead(); } if (!dirty && Math.abs(f - prev) < .01) return; prev = f; dirty = false; const a = bits[i] || near(i), b = bits[i + 1]; if (!a) { dirty = true; return; }
  const put = (m, al) => { const s = Math.max(cv.width / m.width, cv.height / m.height), w = m.width * s, h = m.height * s; cx.globalAlpha = al; cx.drawImage(m, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }; put(a, 1); if (q > .03 && b && bits[i] && !ST.includes(i + 1)) put(b, q); };
const drops = Array.from({ length: innerWidth < 760 ? 80 : 130 }, (_, i) => { const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; const z = r(3) ** 2; return { x: r(1), y: r(2), z, v: 1.1 + z * 1.6, l: .025 + z * .10 }; });
const rain = (t, al) => { rx.clearRect(0, 0, rv.width, rv.height); if (al <= .01 || calm) return; rx.lineCap = 'round'; drops.forEach((d) => { const y = ((d.y + t * d.v) % 1.25) - .15, x = (d.x + y * -.035) * rv.width, h = d.l * rv.height, g = rx.createLinearGradient(0, y * rv.height, 0, y * rv.height + h); g.addColorStop(0, 'rgba(190,210,235,0)'); g.addColorStop(1, `rgba(200,218,240,${(.07 + d.z * .16) * al})`); rx.strokeStyle = g; rx.lineWidth = (.7 + d.z * 1.1) * D; rx.beginPath(); rx.moveTo(x, y * rv.height); rx.lineTo(x - h * .035, y * rv.height + h); rx.stroke(); }); };
const size = () => { const nv = $('.stage').offsetHeight; if (W === innerWidth && vh && Math.abs(nv - vh) < 3) return; W = innerWidth; D = Math.min(devicePixelRatio || 1, 1.75, Math.max(1, 1920 / Math.max(W, innerHeight))); H = innerHeight; vh = $('.stage').offsetHeight; [cv, rv].forEach((c) => { c.width = Math.round(W * D); c.height = Math.round(vh * D); }); film.style.height = (5 * SEG + A + .6 + 1) * vh + 'px'; dirty = true; load(); };
const draw = (y, t, mix = 0) => {
  const s = cl((y - film.offsetTop) / vh, 0, 5 * SEG + A + .6), { k, u } = place(s), a = cl(u / A), full = k < 5 ? u - A : -1;
  // камера сповільнюється біля тексту
  const g = u / A * 2.35, e = k === 5 ? a : a + Math.sin(a * Math.PI * 2) * .045; let fr = ST[k] + cl(e) * (N[k] - 1), under = 0;
  if (k < 5 && full > B) { under = (full - B) / C; fr = ST[k + 1]; }
  if (y < film.offsetTop + film.offsetHeight) paint(fr, mix);
  show(hero, calm ? 1 : cl((t - .35) / 1.9), k ? 1 : sm(.12, .62, g));
  const ha = calm ? 1 : cl((t - 2) / .8); hint.style.opacity = ha * (1 - (k ? 1 : sm(.02, .25, g))); 
  // легкий паралакс від миші, перед екраном зникає
  mx += (tx - mx) * .06; my += (ty - my) * .06; const am = k === 5 ? 1 - sm(.55, .9, a) : (1 - sm(.6, .93, a)) * (k ? sm(0, .2, a) : 1); cv.style.transform = am > .002 && fine ? `translate3d(${-mx * 13 * am}px,${-my * 7 * am}px,0) scale(${1 + .022 * am})` : 'none';
  if (y > film.offsetHeight) { const er = endS.getBoundingClientRect(); endS.style.setProperty('--py', cl(er.top / vh, 0, 1) * -vh * .1 + 'px'); }
  T.forEach((p, i) => { const on = i === k && full <= 0; show(p, on ? (i ? sm(.5, 1.25, g) : sm(.78, 1.4, g)) : 0, on ? sm(1.68, 2.12, g) : 1); });
  F.forEach((f, i) => { const on = i === k && u > A * .955; f.el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const z = under; f.el.style.opacity = sm(A * .955, A, u) * (1 - sm(.25, 1, z)); const b = sm(.0, .26, full) * (1 - sm(B - .18, B + .06, full)), r = f.img.naturalHeight / (f.img.naturalWidth || 1) * W, ex = Math.max(0, r - vh) / 2, bh = f.bar.offsetHeight; f.img.style.height = Math.max(r, vh) + 'px'; f.img.style.top = -ex + 'px'; f.img.style.transform = `translate3d(0,${-(ex + bh) * b}px,0) scale(${1.015 + z * z * 1.1})`; f.bar.style.transform = `translateY(${(1 - b) * 101}%)`; });
  const L = k === 5 ? u : 0; stage.style.setProperty('--sh', 1 - sm(A * .45, A * .85, L)); show(last, sm(A * .66, A + .02, L), 0); lastBtn.style.opacity = sm(A * .9, A + .1, L); lastBtn.style.transform = `translateY(${(1 - sm(A * .9, A + .1, L)) * 20}px)`;
  const cover = k < 5 ? sm(-.12, 0, full) * (1 - sm(B + .08, B + C * .8, full)) : 0; head.style.opacity = 1 - cover; head.style.setProperty('--hb', sm(-vh * .5, 0, y - film.offsetTop - film.offsetHeight + vh * .4)); head.style.pointerEvents = cover > .5 ? 'none' : ''; rain(t, y > film.offsetHeight ? 0 : k === 5 ? 1 - sm(A * .8, A, u) * .6 : 1 - cover);
  steps.forEach((s) => { const r = s.el.getBoundingClientRect(); show(s, cl((vh * .93 - r.top) / (vh * .4)), 0); });
  tiles.forEach((l, i) => { const r = l._t ??= 0, q = sm(vh * .98, vh * .74, l.offsetTop + l.offsetParent.offsetTop - y + (W > 760 ? i % 3 : i % 2) * vh * .05); if (Math.abs(r - q) > .001 || !q) { l._t = q; l.style.setProperty('--o', q); l.style.setProperty('--y', (1 - q) * 70 + 'px'); } });
  ends.forEach(({ el, l }) => { const er = el.getBoundingClientRect(), ea = cl((vh * .98 - er.top) / (vh * .42)); l.forEach((i, j) => { const q = out(ea * 1.8 - (j / l.length) * .8); i.style.opacity = q; i.style.transform = `translate3d(0,${(1 - q) * .4}em,0)`; i.style.filter = q < .98 ? `blur(${((1 - q) * 14).toFixed(1)}px)` : 'none'; }); });
};
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = e.clientX / W * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
// «Роботи» в шапці: одразу до списку, без прольоту через усе озеро
$('header nav a').addEventListener('click', (e) => { e.preventDefault(); const p = $('#more').getBoundingClientRect().top + scrollY; scrollTo(0, p); y = p; });
// назва справи загоряється на білому екрані; нікуди не надсилається, лише готує повідомлення
{ const inp = $('#sprava'), big = $('#nazva'), far = $('#nazva2'); let old = null;
  const fill = (box, s, same, w, h, maxF, unit) => {
    box.textContent = ''; let n = 0; s.split(' ').forEach((v, k) => { if (k) { box.append(' '); n++; } const g = document.createElement('span'); g.style.whiteSpace = v.length > 16 ? 'normal' : 'nowrap'; [...v].forEach((c) => { const i = document.createElement('i'); i.textContent = c; if (n < same) i.style.animation = 'none'; g.append(i); n++; }); box.append(g); });
    // найбільший розмір, за якого назва вміщається в екран
    const ws = s.split(' '), long = Math.min(16, Math.max(...ws.map((v) => v.length))); let f = Math.min(maxF, w / (long * .63));
    for (let q = 0; q < 40; q++) { let ln = 1, x = 0; ws.forEach((v) => { const l = v.length * f * .6; if (x && x + l + f * .3 > w) { ln++; x = l; } else x += l + (x ? f * .3 : 0); }); if (ln * f * 1.04 <= h) break; f *= .94; }
    box.style.fontSize = unit(f); };
  const put = () => { const s = inp.value.replace(/\s+/g, ' ').trim(); if (s === old) return; let same = 0; while (old && same < s.length && s[same] === old[same]) same++; old = s; last.el.classList.toggle('has', !!s);
    fill(big, s, same, W * (port ? .55 : .6), vh * (port ? .3 : .36), W * (port ? .15 : .105), (f) => f + 'px'); fill(far, s, same, port ? .2 : .205, port ? .4 : .13, port ? .058 : .056, (f) => `calc(var(--sw) * ${f})`);
    $$('[data-go]').forEach((a) => { a.href = 'https://t.me/Robingey' + (s ? '?text=' + encodeURIComponent(`Добрий день! У мене «${s}», цікавить сайт.`) : ''); }); };
  inp.addEventListener('input', put); $('#forma').addEventListener('submit', (e) => { e.preventDefault(); inp.blur(); }); addEventListener('resize', () => { old = null; put(); }); put(); window.__nazva = (s) => { inp.value = s; put(); }; }
let y = scrollY, t0 = 0, was = 0, hand = false;
const loop = (n) => { if (hand) return; t0 ||= n; const dt = Math.min(.1, (n - (was || n)) / 1000); was = n; y = calm ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(scrollY - y) < .4) y = scrollY; draw(y, (n - t0) / 1000, cl(Math.abs(scrollY - y) / 26)); requestAnimationFrame(loop); };
size(); addEventListener('resize', size); draw(y, 0); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(loop));
window.__kadr = async (p, t, mix = 0) => { hand = true; if (p === null) { while (Object.keys(blobs).length < ALL) await new Promise((r) => setTimeout(r, 100)); return JSON.stringify({ max: document.documentElement.scrollHeight - innerHeight, vh, SEG, A, B, how: how[0].getBoundingClientRect().top + scrollY, more: $('#more').getBoundingClientRect().top + scrollY, over: document.documentElement.scrollWidth - innerWidth }); } scrollTo(0, p); draw(p, t, mix); for (let w = 0; w < 200 && !(bits[want] && (want + 1 >= ALL || bits[want + 1])); w++) { ahead(); await new Promise((r) => setTimeout(r, 4)); } dirty = true; draw(p, t, mix); };
