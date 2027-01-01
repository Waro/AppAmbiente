/* Nembo, landing a scena unica: il motore.
   170 linee, 7 sigle e 14 foto esistono per tutta la pagina. Ogni schermata dice solo dove devono andare:
   le posizioni si leggono dagli elementi HTML (data-l), quindi le linee combaciano a ogni larghezza. */
{
const K = S.b.length, N = S.n, NN = N * 2;
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mor = x => { x = lim(x); return x * x * (3 - 2 * x); }, ss = (a, b, x) => mor((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const caso = S.b.map((_, i) => (Math.sin(i * 127.1) * 43758.5 % 1 + 1) % 1);
const palco = $('palco'), viaggio = $('viaggio'), info = $('informazioni'), cv = $('tela'), cx = cv.getContext('2d');

/* ---------- schermate e tappe: un gesto = una tappa. Le sei attività sono sei tappe della stessa schermata ---------- */
const SC = [['inizio', 'Inizio'], ['rilievo', 'Curve di livello'], ['pianta', 'Planimetria'], ['scheda', 'Scheda, foto, pianta'], ['rete', 'Senza rete'], ['attivita', 'Attività'], ['pc', 'Da PC'], ['doc', 'Documenti'], ['accesso', 'Accesso'], ['informazioni', 'Informazioni']];
const TAPPE = SC.flatMap((_, s) => s === 5 ? [0, 1, 2, 3, 4, 5].map(v => [5, v]) : [[s, 0]]), FINE = TAPPE.length - 1, ULTIMA = CON_MODULO ? FINE : FINE - 1, prima = s => TAPPE.findIndex(t => t[0] === s);
const DURATA = 1250; // ms di un passaggio tra due schermate
viaggio.style.height = 'calc(30 * 100svh)'; // solo spazio per far scorrere il dito: la schermata la decide «tappa», non la posizione della pagina
SC.slice(0, 9).forEach(c => { const a = document.createElement('i'); a.className = 'ferma'; a.id = c[0]; viaggio.prepend(a); });
$('indice').innerHTML = SC.slice(0, CON_MODULO ? 10 : 9).map(c => `<a href="#${c[0]}" aria-label="${c[1]}" title="${c[1]}"><i></i></a>`).join('');
const EL = SC.map((_, i) => $('s' + i)), TX = EL.map(e => e?.querySelector('.tx')), UI = EL.map(e => e?.querySelector('.ui'));

/* ---------- nuvole ---------- */
const LIV = [['orizzontale', 1672, 941, [[0, 0, 1054, 559], [0, 547, 477, 285], [1129, 28, 543, 374], [560, 288, 1112, 653]]], ['verticale', 940, 1672, [[0, 0, 910, 721], [0, 1070, 454, 238], [562, 847, 378, 243], [58, 1038, 882, 634]]]];
const DIR = [[-1, -.7], [-1, .35], [1, -.5], [1, .8]], NOMI = ['1_alto_sinistra', '2_basso_sinistra', '3_alto_destra', '4_basso_destra'];
const nuv = ['cieloO', 'cieloV'].map((id, k) => { const [n, w, h, L] = LIV[k]; $(id).innerHTML = L.map((b, i) => `<div class="nu" style="left:${b[0] / w * 100}%;top:${b[1] / h * 100}%;width:${b[2] / w * 100}%;height:${b[3] / h * 100}%"><img src="img/${n}_${NOMI[i]}.webp" alt=""></div>`).join(''); return [...$(id).children]; });

/* ---------- tinte delle linee: [r, g, b, opacità, spessore] ---------- */
const stile = getComputedStyle(document.body), esa = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const TINTE = { cornice: ['#8fd0ff', 1, 1.9], card: ['#4584c8', .9, 1.2], tenue: ['#2c4a78', .8, 1], sep: ['#3a5f97', .75, 1], campo: ['#3a5f97', .9, 1.1], blu: ['#5aaee8', 1, 1.6], muro: ['#e6ecfc', 1, 2], porta: ['#8fa6d6', 1, 1], carta: ['#8fd0ff', 1, 1.6], inchiostro: ['#1c1f2b', 1, 1.5], filo: ['#c5ced8', 1, 1], nube: ['#8fd0ff', 1, 2], bordo: ['#5aaee8', 0, 1.3] };
const tinta = k => { const t = TINTE[k]; if (t) return [...esa(t[0]), t[1], t[2]]; const v = stile.getPropertyValue('--' + k).trim(); const r = /^#/.test(v) ? v : stile.getPropertyValue(v.slice(4, -1)).trim() || '#5aaee8'; return [...esa(r), .85, 1.1]; };

/* ---------- forme → spezzate → 170 pezzi da 14 punti ---------- */
function tondo(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); const p = [], A = [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]]; p.push(x + r, y); A.forEach(c => { for (let i = 0; i <= 6; i++) { const a = (c[2] + i / 6) * Math.PI / 2; p.push(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); } }); p.push(x + r, y); return p; }
const ns = 'http://www.w3.org/2000/svg', prova = document.createElementNS(ns, 'path'), memo = new Map();
function tracciato(d, passo) { // un tracciato SVG in spezzate, una per «M»
  const k = passo + d; if (memo.has(k)) return memo.get(k); const out = [];
  d.split(/(?=M)/).filter(x => x.trim()).forEach(s => { prova.setAttribute('d', s); const L = prova.getTotalLength(); if (L < .5) return; const n = Math.max(1, Math.ceil(L / passo)), p = []; for (let i = 0; i <= n; i++) { const q = prova.getPointAtLength(L * i / n); p.push(q.x, q.y); } out.push(p); }); memo.set(k, out); return out;
}
const lung = p => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; };
function forme(radice, zero, solo) {
  const o = zero.getBoundingClientRect(), F = [];
  [...(radice.matches('[data-l]') ? [radice] : []), ...radice.querySelectorAll('[data-l]')].forEach(e => {
    const so = e.closest('[data-solo]'); if (solo != null && so && +so.dataset.solo !== solo) return;
    const r = e.getBoundingClientRect(); if (r.width < 2 || (r.height < 2 && !e.dataset.f)) return; let x = r.left - o.left, y = r.top - o.top, x2 = x + r.width, y2 = y + r.height; const c = tinta(e.dataset.l), q = +e.dataset.q || 0, f = e.dataset.f;
    if (f === 'svg') { const m = e.getScreenCTM(); tracciato(e.getAttribute('d'), 6).forEach(p => F.push({ p: p.map((v, i) => i % 2 ? v * m.d + m.f - o.top : v * m.a + m.e - o.left), c, q: 0 })); return; }
    const cl = e.closest('[data-clip]'); if (cl && cl !== e) { const k = cl.getBoundingClientRect(), b = k.bottom - o.top; if (y > b - 6) return; y2 = Math.min(y2, b); }
    F.push({ p: f === 'u' ? [x, y2, x2, y2] : f === 'v' ? [x, y, x, y2] : tondo(x, y, x2 - x, y2 - y, parseFloat(getComputedStyle(e).borderTopLeftRadius) * (/%/.test(getComputedStyle(e).borderTopLeftRadius) ? r.width / 100 : 1) || 0), c, q });
  }); return F;
}
function pezzi(F) { // divide le forme in K pezzi, in proporzione alla lunghezza
  const fissi = F.reduce((a, f) => a + f.q, 0), L = F.map(f => lung(f.p)), lib = F.reduce((a, f, i) => a + (f.q ? 0 : L[i]), 0), tot = K - fissi;
  const n = F.map((f, i) => f.q || Math.max(1, Math.round(L[i] / lib * tot))); let d = K - n.reduce((a, b) => a + b, 0);
  while (d) { let b = -1, bv = d > 0 ? -1 : 1e9; F.forEach((f, i) => { if (f.q && lib || (d < 0 && n[i] < 2)) return; const v = L[i] / n[i]; if (d > 0 ? v > bv : v < bv) { bv = v; b = i; } }); if (b < 0) b = d > 0 ? 0 : n.findIndex(v => v > 1); if (b < 0) break; n[b] += Math.sign(d); d -= Math.sign(d); }
  const out = []; F.forEach((f, i) => {
    const p = f.p, pass = L[i] / n[i]; let s = 0, seg = 0, sl = Math.hypot(p[2] - p[0], p[3] - p[1]);
    for (let k = 0; k < n[i]; k++) { const a = new Float32Array(NN); for (let j = 0; j < N; j++) { const t = (k + j / (N - 1)) * pass; while (t > s + sl && seg < p.length / 2 - 2) { s += sl; seg++; sl = Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]); } const u = sl ? lim((t - s) / sl) : 0; a[j * 2] = mix(p[seg * 2], p[seg * 2 + 2], u); a[j * 2 + 1] = mix(p[seg * 2 + 1], p[seg * 2 + 3], u); } out.push({ p: a, c: f.c }); if (k < n[i] - 1) { s = 0; seg = 0; sl = Math.hypot(p[2] - p[0], p[3] - p[1]); } }
  }); return out.slice(0, K);
}
function assegna(Z, rif) { // ogni linea prende il pezzo libero più vicino a dove si trova
  const M = Z.length, D = new Float64Array(K * M), e = NN - 2, m = N - N % 2, pos = new Float32Array(K * NN), col = new Float32Array(K * 5);
  for (let i = 0; i < K; i++) { const r = i * NN; for (let j = 0; j < M; j++) { const q = Z[j].p, d1 = Math.hypot(q[0] - rif[r], q[1] - rif[r + 1]) + Math.hypot(q[e] - rif[r + e], q[e + 1] - rif[r + e + 1]), d2 = Math.hypot(q[e] - rif[r], q[e + 1] - rif[r + 1]) + Math.hypot(q[0] - rif[r + e], q[1] - rif[r + e + 1]), dm = Math.hypot(q[m] - rif[r + m], q[m + 1] - rif[r + m + 1]); D[i * M + j] = Math.round((Math.min(d1, d2) + dm) * 8) * 65536 + i * M + j; } }
  D.sort(); const pi = new Uint8Array(K), pj = new Uint8Array(M); let fatti = 0;
  for (let k = 0; k < D.length && fatti < M; k++) { const v = D[k] % 65536, i = v / M | 0, j = v % M; if (pi[i] || pj[j]) continue; pi[i] = pj[j] = 1; fatti++; metti(i, Z[j]); }
  function metti(i, z) { const q = z.p, r = i * NN, a = Math.hypot(q[0] - rif[r], q[1] - rif[r + 1]) + Math.hypot(q[e] - rif[r + e], q[e + 1] - rif[r + e + 1]), b = Math.hypot(q[e] - rif[r], q[e + 1] - rif[r + 1]) + Math.hypot(q[0] - rif[r + e], q[1] - rif[r + e + 1]); for (let j = 0; j < N; j++) { const k = (a <= b ? j : N - 1 - j) * 2; pos[r + j * 2] = q[k]; pos[r + j * 2 + 1] = q[k + 1]; } col.set(z.c, i * 5); }
  for (let i = 0; i < K; i++) if (!pi[i]) metti(i, Z[i % M]); return { p: pos, c: col };
}

/* ---------- misura: dove va ogni linea, sigla e foto in ogni schermata ---------- */
let W = 0, H = 0, hS = 1, vert = false, T = [], TA = [], AN = [], vista = 0, pronto = false;
const TK = [...CAMP.map(c => c[0]), ...FOTO.map((_, i) => 'P' + (i + 1))];
$('pezzi').innerHTML = CAMP.map(c => `<b class="sigla" style="background:${c[4] === 'fav' ? '#985805' : '#a21f8f'}">${c[0]}</b>`).join('') + FOTO.map(f => `<img class="foto" src="img/f${f}.webp" alt="" width="64" height="64">`).join(''); const tk = [...$('pezzi').children];
const fai = (s, rif, solo) => assegna(pezzi(s === 9 ? forme($('mod').hidden ? $('inv') : $('mod'), info) : forme(EL[s], palco, solo)), rif);
function ancore(s) {
  const e = EL[s], o = palco.getBoundingClientRect(), A = {}; if (!e) return A; const met = (k, r) => A[k] = { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, s: k[0] === 'P' ? r.width / 64 : r.height / 27 };
  e.querySelectorAll('[data-tk]').forEach(a => { const r = a.getBoundingClientRect(), cl = a.closest('[data-clip]'); if (r.width > 1 && !(cl && r.bottom > cl.getBoundingClientRect().bottom + 4)) met(a.dataset.tk, r); }); const t = e.querySelector('[data-tutti]'); if (t) A.tutti = met('tutti', t.getBoundingClientRect()); return A;
}
function nuvole() { // bordi delle nuvole sullo schermo, come lo sfondo «cover» ×1,1
  const A = vert ? S.av : S.ao, ra = vert ? 940 / 1672 : 1672 / 941, aw = Math.max(W, H * ra) * 1.1, ah = aw / ra, ax = (W - aw) / 2, ay = (H - ah) / 2; return A.map(a => Float32Array.from(a, (v, i) => i % 2 ? ay + v / 1000 * ah : ax + v / 1000 * aw));
}
let sagoma; // il segno di Nembo in linee
const segno = (e, z, passo) => { const r = e.getBoundingClientRect(), o = z.getBoundingClientRect(), k = r.width / 1262; return sagoma.map(p => ({ p: p.map((v, i) => v * k + (i % 2 ? r.top - o.top : r.left - o.left)), c: tinta('nube'), q: 0 })); };
let misure = '', fitto = 2, media = 16; // telefoni lenti: tela meno fitta e niente alone, così il passaggio resta fluido
const tela = () => { const d = Math.min(fitto, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
function misura() {
  const m = [cv, palco, info].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }).join(); if (m === misure) return; misure = m;
  const r = cv.getBoundingClientRect(); W = r.width; H = r.height; hS = palco.getBoundingClientRect().height; vert = W / H <= 1; TX.forEach(e => { if (e) { e.style.transform = ''; e._v = null; } }); tela(); tween.clear();
  const nb = nuvole(), b0 = tinta('bordo'); T[0] = { p: new Float32Array(K * NN), c: new Float32Array(K * 5) }; nb.forEach((a, i) => { T[0].p.set(a, i * NN); T[0].c.set(b0, i * 5); });
  const o = palco.getBoundingClientRect(), g = $('pia2').getBoundingClientRect(), gx = g.left - o.left, gy = g.top - o.top; T[2] = { p: new Float32Array(K * NN), c: new Float32Array(K * 5) };
  S.c.forEach((a, i) => { for (let j = 0; j < NN; j += 2) { T[2].p[i * NN + j] = gx + a[j] / 1000 * g.width; T[2].p[i * NN + j + 1] = gy + a[j + 1] / 1000 * g.width; } T[2].c.set([230, 236, 252, 1, S.cw[i] * (vert ? .75 : 1.1)], i * 5); });
  T[3] = fai(3, T[2].p); const z4 = [...segno($('nvl'), palco), ...forme($('coda'), palco)]; T[4] = assegna(pezzi(z4), T[3].p);
  let p = T[4].p; for (let i = 0; i < 6; i++) { TA[i] = fai(5, p, i); p = TA[i].p; } T[5] = TA[vista]; T[6] = fai(6, TA[5].p); T[7] = fai(7, T[6].p);
  const lu = nb.map((a, i) => [lung(a), i]).sort((a, b) => b[0] - a[0]).slice(0, 110).map(x => ({ p: nb[x[1]], c: b0 })), lo = pezziN(segno($('lg8'), palco), K - lu.length); T[8] = assegna([...lu, ...lo], T[7].p); T[9] = CON_MODULO ? fai(9, T[8].p) : T[8];
  for (let s = 0; s < 10; s++) AN[s] = ancore(s); if (!pronto) { pronto = true; try { history.scrollRestoration = 'manual'; } catch (_) {} const n = perNome(location.hash); riparti(n < 0 ? 0 : n); } else if (!giro) assesta(); chiedi();
}
const pezziN = (F, n) => { const z = pezzi(F), o = []; if (F.length >= n) return z.filter((_, i) => i % Math.ceil(K / n) === 0).slice(0, n); const L = F.map(f => lung(f.p)), t = L.reduce((a, b) => a + b, 0); // meno pezzi, più lunghi
  F.forEach((f, i) => { const k = Math.max(1, Math.round(L[i] / t * n)); for (let a = 0; a < k && o.length < n; a++) { const q = new Float32Array(NN); for (let j = 0; j < N; j++) { const pt = punto(f.p, L[i] * (a + j / (N - 1)) / k); q[j * 2] = pt[0]; q[j * 2 + 1] = pt[1]; } o.push({ p: q, c: f.c }); } }); while (o.length < n) o.push(o[o.length % F.length]); return o; };
const punto = (p, t) => { for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (t <= l || i === p.length - 2) { const u = l ? lim(t / l) : 0; return [mix(p[i - 2], p[i], u), mix(p[i - 1], p[i + 1], u)]; } t -= l; } };

/* ---------- ricomposizione dentro una schermata (scelta di un'attività, card spostata…) ---------- */
const tween = new Map(), bufA = [new Float32Array(K * NN), new Float32Array(K * 5)], bufB = [new Float32Array(K * NN), new Float32Array(K * 5)];
function verso(s, nuova, dur = 760) { const q = posa(s, bufB); tween.set(s, { p: Float32Array.from(q.p), c: Float32Array.from(q.c), t: performance.now(), d: fermo.matches ? 1 : dur }); T[s] = nuova; chiedi(); }
const ricomponi = s => { AN[s] = ancore(s); verso(s, fai(s, posa(s, bufB).p)); };
// in viaggio le linee seguono un vento comune (stesso campo per tutte) e si incurvano appena: niente scarabocchi
const onda = (x, y, l, w, i, j, am) => { const a = Math.min(am, l * .28) * w, c = Math.sin(Math.PI * j / (N - 1)) * (caso[i] - .5) * a * .5, e = am / 90; return [Math.sin(y * .0062 / e + 1.3) * a * .8 + c, Math.cos(x * .0048 / e) * a * .7 + c]; };
let qv = 0; const fiR = () => .62 - .35 * lim(qv, 0, 2.2);
function posa(s, buf) {
  if (s === 1) { // rilievo in prospettiva: gira mentre si scorre
    const te = 1.02, ct = Math.cos(te), st = Math.sin(te), fi = fiR(), cf = Math.cos(fi), sf = Math.sin(fi), sb = vert ? W * 1.28 : Math.min(W * .92, hS * 1.5), bx = W / 2, by = hS * (vert ? .68 : hS < 520 ? .98 : .88), [p, c] = buf;
    for (let i = 0; i < K; i++) { const b = S.b[i], z = S.bz[i] * .3, q2 = S.bz[i]; for (let j = 0; j < NN; j += 2) { const a = b[j] / 1000, e = b[j + 1] / 1000, x1 = a * cf - e * sf, y1 = a * sf + e * cf, k = 1 / (1 - y1 * .5); p[i * NN + j] = bx + x1 * k * sb; p[i * NN + j + 1] = by + (y1 * ct - z * st) * k * sb; } c[i * 5] = 90 + q2 * 50; c[i * 5 + 1] = 174 + q2 * 30; c[i * 5 + 2] = 232; c[i * 5 + 3] = 1; c[i * 5 + 4] = 1.3 + q2 * .7; } return { p, c };
  }
  const w = tween.get(s), t = T[s]; if (!w) return t; const f = (performance.now() - w.t) / w.d; if (f >= 1) { tween.delete(s); return t; } const [p, c] = buf;
  for (let i = 0; i < K; i++) { const v = mor((f - caso[i] * .3) / .7), o = Math.sin(Math.PI * v), r = i * NN, dx = t.p[r + 12] - w.p[r + 12], dy = t.p[r + 13] - w.p[r + 13]; for (let j = 0; j < N; j++) { const k = r + j * 2, u = o > .001 ? onda(w.p[k], w.p[k + 1], Math.hypot(dx, dy), o, i, j, 46) : [0, 0]; p[k] = mix(w.p[k], t.p[k], v) + u[0]; p[k + 1] = mix(w.p[k + 1], t.p[k + 1], v) + u[1]; } for (let j = 0; j < 5; j++) c[i * 5 + j] = mix(w.c[i * 5 + j], t.c[i * 5 + j], v); } return { p, c };
}

/* ---------- valori che inseguono un traguardo nel tempo ---------- */
const mol = { foto: [0, 0, 260], posto: [0, 0, 420], su: [0, 0, 2000], lista: [1, 1, 300] }; // ora, traguardo, durata ms
let muove = false, ult = 0, chiesto = false, mx = 0, my = 0, tx = 0, ty = 0, scena = -1;
let tappa = 0, qui = 0, giro = null, arrivo = 0, daSotto = false; // qui = schermata ferma; giro = passaggio in corso { da, a, f, v }
const op = (e, v, m = '') => { if (!e) return; v = v.toFixed(3); if (e._v !== v) { e._v = v; e.style.opacity = v; if (m) e.style.transform = m; } };
function disegna(ora) {
  chiesto = false; if (!pronto) return; const dt = Math.min(90, ora - ult || 16); ult = ora; muove = false; if (giro && giro.f > .05) { media += (dt - media) * .06; if (media > 27 && fitto > 1.25) { fitto = fitto > 1.5 ? 1.5 : 1.25; media = 18; tela(); } }
  if (coda) { muove = true; if (!giro && !occupato()) { const c = Math.sign(coda); coda -= c; avanza(c); } }
  if (giro) {
    giro.f = fermo.matches ? (giro.v > 0 ? 1 : 0) : lim(giro.f + giro.v * dt / DURATA * (coda ? 2.8 : 1)); if (giro.y) porta(mix(giro.y[0], giro.y[1], mor(giro.f * 1.15))); muove = true;
    if (giro.f === (giro.v > 0 ? 1 : 0)) { const d = giro.v > 0 ? giro.a : giro.da, y = giro.y; daSotto = (giro.v > 0 ? giro.da : giro.a) > d; qui = d; giro = null; arrivo = ora; if (y) { radice.style.overflow = ''; assesta(); } }
  }
  const s = giro ? giro.da : qui, n1 = giro ? giro.a : qui, f = giro ? giro.f : 0, verso1 = n1 > s ? 1 : -1; qv = mix(s, n1, f);
  for (const k in mol) { const m = mol[k]; if (m[0] !== m[1]) { m[0] = fermo.matches ? m[1] : m[1] > m[0] ? Math.min(m[1], m[0] + dt / m[2]) : Math.max(m[1], m[0] - dt / m[2] * 1.6); muove = true; } }
  if (tween.size) muove = true; mx += (tx - mx) * .09; my += (ty - my) * .09; if (Math.abs(tx - mx) + Math.abs(ty - my) > .004) muove = true;
  const oP = palco.getBoundingClientRect().top, oI = info.getBoundingClientRect().top, off = k => k === 9 ? oI : oP;
  copione(ora);

  /* sfondo: le nuvole si aprono e restano ai bordi */
  const via = qv < 4 ? ss(.03, .75, qv) : 1 - ss(7.25, 7.95, qv) + ss(8.2, 9, qv) * .8, vis = mix(1, vert ? .16 : .24, via);
  nuv[vert ? 1 : 0].forEach((e, i) => { const k = [26, 12, 15, 34][i], z = Math.sin(qv * 1.1 + i * 1.7) * 14 * via; e.style.transform = `translate3d(${(DIR[i][0] * via * W * (vert ? .26 : .17) - mx * k + z).toFixed(1)}px,${(DIR[i][1] * via * H * .2 - my * k * .7 + z * .6).toFixed(1)}px,0)`; e.style.opacity = vis.toFixed(3); });

  /* testi e superfici delle schermate */
  for (let i = 0; i < 9; i++) {
    const t = i === s ? 1 - ss(0, .22, f) : i === n1 ? ss(.66, .96, f) : 0, sp = (1 - t) * (i === s ? -1 : 1) * verso1 * (i ? 26 : 60);
    op(TX[i], t, `translateY(${sp.toFixed(1)}px)`); if (i) op(UI[i], i === s ? 1 - ss(0, .2, f) : i === n1 ? ss(.72, 1, f) : 0); else op($('giu'), t); }
  const att = f < .5 ? s : n1; if (att !== scena) { scena = att; EL.forEach((e, i) => e?.classList.toggle('ora', i === att)); [...$('indice').children].forEach((a, i) => a.classList.toggle('ora', i === att)); const l = att > 0 && att < 8; $('navAcc').classList.toggle('pri', l); $('navAcc').classList.toggle('glass', !l); }

  /* linee */
  cx.clearRect(0, 0, W, H); const A = posa(s, bufA), B = f > 0 ? posa(n1, bufB) : A, oA = off(s), oB = off(n1), amp = Math.min(W, H) * .11, p = new Float32Array(NN); cx.lineCap = cx.lineJoin = 'round';
  const curva = k => k < 2;
  for (let i = 0; i < K; i++) {
    const v = f > 0 ? mor((f - .04 - caso[i] * .3) / .62) : 0, r = i * NN, c = i * 5, a0 = A.c[c + 3], a1 = B.c[c + 3], w = Math.sin(Math.PI * v);
    const al = !f ? a0 : a0 < .05 && s === 0 ? a1 * ss(.01, .14, f) : a1 < .05 ? a0 * (1 - ss(.78, 1, f)) : a0 < .05 ? a1 * ss(.02, .2, f) : mix(a0, a1, v); if (al < .01) continue;
    const dx = B.p[r + 12] - A.p[r + 12], dyy = B.p[r + 13] + oB - A.p[r + 13] - oA; let fuori = true;
    for (let j = 0; j < N; j++) { const k = r + j * 2; let x = A.p[k], y = A.p[k + 1] + oA; if (v > 0) { x = mix(x, B.p[k], v); y = mix(y, B.p[k + 1] + oB, v); if (w > .001 && s) { const u = onda(x, y, Math.hypot(dx, dyy), w, i, j, amp); x += u[0]; y += u[1]; } } p[j * 2] = x; p[j * 2 + 1] = y; if (y > -20 && y < H + 20) fuori = false; } if (fuori) continue;
    cx.beginPath(); cx.moveTo(p[0], p[1]); const cur = (v > .02 && v < .98) || (v <= .02 ? curva(s) : curva(n1)); if (cur) { for (let j = 1; j < N - 1; j++) cx.quadraticCurveTo(p[j * 2], p[j * 2 + 1], (p[j * 2] + p[j * 2 + 2]) / 2, (p[j * 2 + 1] + p[j * 2 + 3]) / 2); cx.lineTo(p[NN - 2], p[NN - 1]); } else for (let j = 1; j < N; j++) cx.lineTo(p[j * 2], p[j * 2 + 1]);
    const R = mix(A.c[c], B.c[c], v), G = mix(A.c[c + 1], B.c[c + 1], v), Bl = mix(A.c[c + 2], B.c[c + 2], v), lw = mix(mix(A.c[c + 4], B.c[c + 4], v), 1.7, w * .7), lu = .16 * Math.max(w, mix(s < 2 ? 1 : .3, n1 < 2 ? 1 : .3, v)); cx.strokeStyle = `rgb(${mix(R, 130, w * .7) | 0},${mix(G, 200, w * .7) | 0},${mix(Bl, 250, w * .7) | 0})`;
    if (mix(Bl, 250, w) > 120 && lu > .03 && fitto > 1.25) { cx.globalAlpha = al * lu; cx.lineWidth = lw + 6; cx.stroke(); } cx.globalAlpha = al; cx.lineWidth = lw; cx.stroke();
  } cx.globalAlpha = 1;

  /* sigle e foto */
  const a = AN[s], b = AN[n1] || {};
  TK.forEach((k, i) => {
    const g = k[0] === 'P', n = g ? +k.slice(1) - 1 : i, sg = CAMP[n]?.[0], di = (X, z) => { const d = X[k] || (g && X[sg] && { ...X[sg], s: .1, n: 1 }) || (X.tutti && { ...X.tutti, s: .15, n: 1 }); return d && { x: d.x, y: d.y + oP, s: d.s, o: (d.n ? 0 : 1) * fattore(z, k, g, n), z }; };
    let A1 = di(a, s), B1 = f > 0 ? di(b, n1) : null; const v = f > 0 ? mor((f - .1 - (n % 7) * .035) / .62) : 0; if (!A1 && !B1) { tk[i].style.opacity = 0; return; } A1 ||= { ...B1, o: 0, s: B1.s * .4 }; if (f > 0) B1 ||= { ...A1, o: 0, s: A1.s * .3 }; else B1 = A1;
    if (A1.z === 4) sale(A1, n, oP); if (f > 0 && B1.z === 4) sale(B1, n, oP); const w = Math.sin(Math.PI * v), x = mix(A1.x, B1.x, v) + w * (B1.y - A1.y) * .16, y = mix(A1.y, B1.y, v) - w * 26, o = mix(A1.o, B1.o, A1.o < B1.o ? ss(.35, .95, v) : ss(0, .7, v)), z = mix(A1.s, B1.s, v) * (A1.b || 1);
    const e = tk[i]; e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${Math.max(.01, z).toFixed(3)})`; e.style.opacity = o.toFixed(3);
  });
  if (muove) chiedi();
}
const fattore = (z, k, g, n) => z === 5 ? mol.lista[0] : z === 3 && k === 'A5' ? mor(mol.posto[0]) : z === 3 && k === 'P5' ? mor(mol.foto[0]) : 1;
function sale(a, n, oP) { const u = mor((mol.su[0] * 1.6 - n * .043) / .55); if (!u) return; const r = AN[4].P4, c = AN[4].nube ||= (() => { const g = $('nvl').getBoundingClientRect(), o = palco.getBoundingClientRect(); return { x: g.left + g.width / 2 - o.left, y: g.top + g.height * .58 - o.top }; })(); a.x = mix(a.x, c.x, u); a.y = mix(a.y, c.y + oP, u); a.s *= mix(1, .2, u); a.o *= 1 - ss(.6, 1, u); }
function chiedi() { if (!chiesto) { chiesto = true; requestAnimationFrame(disegna); } }

/* ---------- copione: cosa succede durante la sosta ---------- */
const DES = CAMP[4][2]; let passo = -1, lettere = -1, man4 = false, inviate = -1, man6 = false;
const classe = (e, k) => { if (e.className !== k) e.className = k; };
function copione(ora) { // parte da solo all'arrivo; un gesto può passare oltre in qualsiasi momento
  const t = giro ? 0 : ora - arrivo, oltre = n => qui > n || (qui === n && daSotto && !giro);
  if (!giro && t < 3400 && (qui === 3 || qui === 4 || qui === 6)) muove = true;
  const d = qui === 3 ? (daSotto || giro && passo > 2 ? 1 : giro ? Math.max(0, lettere / DES.length * .28 + .1) : lim(t / 3200)) : oltre(3) ? 1 : 0, le = Math.round(lim((d - .1) / .28) * DES.length); if (le !== lettere) { lettere = le; $('des').textContent = DES.slice(0, le); }
  const p = giro && qui === 3 ? passo : d < .4 ? 0 : d < .58 ? 1 : d < .78 ? 2 : 3; if (p !== passo) { passo = p; [...$('passi').children].forEach((l, i) => classe(l, i < p ? 'fatto' : i === p ? 'qui' : '')); mol.foto[1] = p > 1 ? 1 : 0; mol.posto[1] = p > 2 ? 1 : 0; $('miniT').textContent = p > 1 ? 'Foto 1' : 'Nessuna foto'; const n = p > 2 ? 7 : 6; $('nP').textContent = $('nI').textContent = n; $('quanti').textContent = n + ' etichette'; muove = true; }
  if (qui !== 4) man4 = false; if (!giro && !man4) { const su = oltre(4) || qui === 4 && t > 1300; if (+su !== mol.su[1]) { rete(su); if (qui !== 4) mol.su[0] = +su; } }
  const su = mol.su[0], n = Math.min(NF, Math.floor(su * NF + .001)); $('nvl').firstChild.style.opacity = (.12 + su * .88).toFixed(3); if (n !== inviate) { inviate = n; $('staB').style.transform = `scaleX(${n / NF})`; $('staT').textContent = mol.su[1] ? n < NF ? `Invio ${Math.max(1, n)} di ${NF}` : 'Caricato su OneDrive' : n ? `Invio sospeso, ${n} di ${NF}` : NF + ' foto sul dispositivo'; }
  if (qui < 5 || qui > 7) man6 = false; if (!giro && !man6) { const dove = oltre(6) || qui === 6 && t > 1200 ? 2 : 1; if (colonna($('kc2')) !== dove) sposta($('kc2'), dove); }
}

/* ---------- passaggi ---------- */
const radice = document.documentElement, yI = () => viaggio.getBoundingClientRect().height, riposo = () => tappa ? 15 * hS : 0; // a riposo la pagina è a metà corsa: il dito ha spazio nei due versi
let libero = 0, coda = 0, ys0 = 0;
const porta = y => { ys0 = y; scrollTo({ top: y, behavior: 'instant' }); };
function assesta() { radice.classList.toggle('viaggia', tappa < FINE); porta(tappa < FINE ? riposo() : Math.max(yI(), scrollY)); }
function riparti(n) { tappa = n; giro = null; qui = TAPPE[n][0]; if (qui === 5) mostra(TAPPE[n][1], false); arrivo = performance.now(); daSotto = false; assesta(); if (n === FINE) porta(yI()); }
function vai(n) { // da dove si è alla tappa n
  n = lim(n, 0, ULTIMA); if (n === tappa || !pronto) return; const [a, v] = TAPPE[n], [, v0] = TAPPE[tappa];
  if (giro) { if (a === giro.da && giro.v > 0 || a === giro.a && giro.v < 0) { tappa = n; giro.v *= -1; if (a === 5) mostra(v, false); return chiedi(); } qui = giro.v > 0 ? giro.a : giro.da; giro = null; radice.style.overflow = ''; } // gesto contrario: torna indietro a metà strada
  tappa = n; if (a === qui) { if (a === 5 && v !== v0) { mostra(v, true); libero = performance.now() + 480; } return chiedi(); }
  if (a === 5) mostra(v, false);
  let y = null; if (a === 9 || qui === 9) { radice.classList.remove('viaggia'); radice.style.overflow = 'hidden'; if (a === 9) porta(yI() - hS); y = [scrollY, a === 9 ? yI() : yI() - hS]; } // solo qui la pagina scorre davvero, guidata
  giro = { da: qui, a, f: 0, v: 1, y }; ult = performance.now(); chiedi();
}
const occupato = () => !!giro || performance.now() < libero;
function gesto(d) { // d = +1 avanti, -1 indietro. Nessun gesto va perso: quelli fatti durante un passaggio lo accelerano e si accodano
  if (coda && Math.sign(coda) !== d) { coda = 0; if (!giro) return; }
  const g = giro && (giro.a > giro.da ? 1 : -1) * giro.v; if (!pronto || occupato() && (!giro || g === d)) { const n = tappa + coda + d; if (n >= 0 && n <= ULTIMA) coda = lim(coda + d, -3, 3); return pronto && chiedi(); }
  avanza(d);
}
const avanza = d => { const n = tappa + d; if (n >= 0 && n <= ULTIMA) vai(n); };
const inModulo = () => tappa === FINE && !giro, inCima = () => scrollY <= yI() + 2;
/* rotella e trackpad: un gesto una tappa, l'inerzia non conta */
let uw = 0, us = 0, usato = false, somma = 0, tp = 0, cima = true, cimaDa = 0;
addEventListener('wheel', e => {
  if (e.ctrlKey) return; const ora = e.timeStamp, dy = e.deltaY * (e.deltaMode ? 30 : 1), d = Math.sign(dy); if (!d || Math.abs(e.deltaX) > Math.abs(dy)) return;
  if (ora - uw > 150 || d !== us) { usato = false; somma = 0; cima = inCima(); } uw = ora; us = d; // pausa o cambio di verso: gesto nuovo
  if (!inCima()) cimaDa = 0; else cimaDa ||= ora;
  if (inModulo() && (d > 0 || !inCima())) return; e.preventDefault(); if (inModulo() && !cima && ora - cimaDa < 350) return;
  if (usato && (occupato() || ora - tp < 1000 || Math.abs(dy) < 60)) return; somma += dy; if (Math.abs(somma) < 6) return; gesto(d); usato = true; tp = ora; somma = 0;
}, { passive: false });
/* dito: la pagina scorre davvero (così l'app che la contiene non si prende il gesto), ma la posizione non conta:
   si guarda solo il verso. Niente agganci né correzioni mentre il dito o l'inerzia sono in corso */
let ty0 = 0, tx0 = 0, giu = false, fatto = true, quiete = 0;
function dito(d) { if (fatto || inModulo() && (d > 0 || !cima)) return; fatto = true; gesto(d); }
addEventListener('touchstart', e => { giu = true; clearTimeout(quiete); fatto = e.touches.length > 1; ty0 = e.touches[0].clientY; tx0 = e.touches[0].clientX; cima = inCima(); if (tappa && tappa < FINE && !giro?.y && Math.abs(scrollY - riposo()) > 9 * hS) porta(riposo()); ys0 = scrollY; }, { passive: true });
addEventListener('touchmove', e => { if (e.touches.length > 1) { fatto = true; return; } const dy = ty0 - e.touches[0].clientY, dx = tx0 - e.touches[0].clientX; if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) dito(Math.sign(dy)); }, { passive: true });
['touchend', 'touchcancel'].forEach(t => addEventListener(t, e => { giu = e.touches.length > 0; calma(); }, { passive: true }));
addEventListener('scroll', () => { if (!giro?.y) { const d = scrollY - ys0; if (Math.abs(d) > hS * .04) dito(Math.sign(d)); calma(); } if (qui === 9) chiedi(); }, { passive: true });
function calma() { clearTimeout(quiete); quiete = setTimeout(() => { if (giu || giro?.y) return; if (tappa < FINE) { if (Math.abs(scrollY - riposo()) > 1) porta(riposo()); } else if (scrollY < yI() - 2) scrollTo({ top: yI(), behavior: fermo.matches ? 'instant' : 'smooth' }); }, 240); }
/* tasti */
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) return;
  if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); coda = 0; return vai(e.key === 'Home' ? 0 : ULTIMA); }
  const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d || inModulo() && (d > 0 || !inCima())) return; e.preventDefault(); gesto(d);
});
/* collegamenti interni */
const perNome = h => { const i = SC.findIndex(c => '#' + c[0] === h); return i < 0 ? h === '#privacy' && CON_MODULO ? FINE : -1 : i === 9 && !CON_MODULO ? -1 : prima(i); };
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'), n = perNome(h); if (n < 0) return; e.preventDefault(); coda = 0; if (h === '#privacy') $('privacy').open = true; try { history.replaceState(null, '', h); } catch (_) {} if (n === FINE && inModulo()) porta(yI()); else vai(n); if (a.className === 'salta') $('iNome').focus({ preventScroll: true }); });
addEventListener('hashchange', () => { const n = perNome(location.hash); if (n >= 0) { assesta(); vai(n); } });

function rete(su) { if (+su === mol.su[1]) return; mol.su[1] = +su; inviate = -1; $('int').setAttribute('aria-checked', su); $('intT').textContent = su ? 'Rete presente' : 'Rete assente'; muove = true; }
$('int').onclick = () => { man4 = true; rete(!mol.su[1]); chiedi(); };
function mostra(v, anima) { const pr = vista; vista = v; mol.lista[1] = v ? 0 : 1; if (!anima) mol.lista[0] = mol.lista[1]; [...$('el').children].forEach((l, i) => l.firstElementChild.setAttribute('aria-pressed', i === v)); document.querySelectorAll('.pag').forEach((e, i) => e.classList.toggle('on', i === v)); $('scelta').firstChild.textContent = ATT[v][2]; $('scelta').lastChild.textContent = ATT[v][3]; if (pr === v) return; if (anima) verso(5, TA[v], 820); else { tween.delete(5); T[5] = TA[v]; } }
$('scelta').innerHTML = `<b>${ATT[0][2]}</b>${ATT[0][3]}`;
$('el').onclick = e => { const b = e.target.closest('button'); coda = 0; if (b) vai(prima(5) + +b.dataset.solo); };
$('fog').onclick = e => { const r = $('fog').getBoundingClientRect(); let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (!e.detail) { x = .5; y = .8; } DOVE.A5 = [lim(x, .03, .97), lim(y, .04, .96)]; const a = $('fog').querySelector('[data-tk=A5]'); a.style.left = DOVE.A5[0] * 100 + '%'; a.style.top = DOVE.A5[1] * 100 + '%'; AN[3] = ancore(3); mol.posto[0] = .35; if (passo < 3) { mol.posto[0] = 0; arrivo = performance.now() - 2600; } if (navigator.vibrate) try { navigator.vibrate(30); } catch (_) {} chiedi(); };

/* kanban: la card cambia stato, le linee si ricompongono */
const colonna = b => [...$('kb').children].indexOf(b.closest('li')), conta = () => [...$('kb').children].forEach(l => l.querySelector('em').textContent = l.lastElementChild.children.length); conta();
function sposta(b, d) {
  const tutte = [...document.querySelectorAll('.kc')], pr = tutte.map(k => k.getBoundingClientRect()); $('kb').children[d].lastElementChild.prepend(b); conta(); if (pronto) ricomponi(6);
  if (!fermo.matches) tutte.forEach((k, j) => { const r = k.getBoundingClientRect(), x = pr[j].left - r.left, y = pr[j].top - r.top; if (x || y) { k.style.zIndex = k === b ? 3 : 1; k.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.3,1.1,.5,1)' }); } });
}
$('kb').onclick = e => { const b = e.target.closest('.kc'); if (!b) return; man6 = true; const d = (colonna(b) + 1) % COL.length; sposta(b, d); $('kbS').textContent = `${b.querySelector('b').textContent}: ${COL[d][0]}`; b.focus({ preventScroll: true }); };
$('fl').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.w) return; b.dataset.w = 1; const m = b.querySelector('em'); m.innerHTML = '<i class="gira"></i>'; setTimeout(() => { delete b.dataset.w; b.className = 'ok'; m.textContent = 'Generato'; }, fermo.matches ? 0 : 700); };

/* ---------- accesso e modulo ---------- */
$('entra').addEventListener('click', () => { try { localStorage.setItem('nembo_entrato', '1'); } catch (_) {} }); // da qui in poi l'indirizzo di Nembo apre l'app
const linea = () => $('off').style.display = navigator.onLine === false ? 'block' : 'none'; addEventListener('online', linea); addEventListener('offline', linea); linea();
const REG = { iNome: v => v.trim().length > 1, iEmail: v => /^\S+@\S+\.\S{2,}$/.test(v.trim()), iMess: v => v.trim().length > 2 };
const esamina = i => { const e = $(i), ok = REG[i](e.value), c = e.parentNode.classList.contains('ko'); e.parentNode.classList.toggle('ko', !ok); e.setAttribute('aria-invalid', !ok); if (c === ok) ricomponi(9); return ok; };
Object.keys(REG).forEach(i => { $(i).addEventListener('blur', () => $(i).value && esamina(i)); $(i).addEventListener('input', () => { if ($(i).parentNode.classList.contains('ko')) { $(i).parentNode.classList.remove('ko'); $(i).removeAttribute('aria-invalid'); ricomponi(9); } }); });
$('mod').onsubmit = async e => {
  e.preventDefault(); const no = Object.keys(REG).filter(i => !esamina(i)); if (no.length) return $(no[0]).focus();
  const b = $('bInvia'), posta = $('iEmail').value.trim(), dati = Object.fromEntries(new FormData($('mod'))); b.disabled = true; b.innerHTML = '<i class="gira"></i>Invio in corso'; $('errI').textContent = '';
  try { if (CONFIG.modulo) { const r = await fetch(CONFIG.modulo, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati) }); if (!r.ok) throw 0; } else await new Promise(r => setTimeout(r, 700)); }
  catch (_) { $('errI').textContent = 'Invio non riuscito. Il testo è ancora qui: controlla la rete e riprova.'; ricomponi(9); return; } finally { b.disabled = false; b.textContent = 'Invia richiesta'; }
  $('invH').textContent = CONFIG.modulo ? 'Richiesta inviata' : 'Modulo compilato'; $('invT').textContent = CONFIG.modulo ? `La risposta arriverà a ${posta}.` : `È una prova: nessun messaggio è stato spedito. Nella versione definitiva la risposta arriverà a ${posta}.`;
  $('mod').reset(); $('mod').hidden = true; $('inv').hidden = false; ricomponi(9); $('inv').focus({ preventScroll: true });
};
$('bAltra').onclick = () => { $('inv').hidden = true; $('mod').hidden = false; ricomponi(9); $('iNome').focus(); };
$('privacy').addEventListener('toggle', () => ricomponi(9)); const pv = () => { if (location.hash === '#privacy') $('privacy').open = true; }; addEventListener('hashchange', pv); document.querySelectorAll('[href="#privacy"]').forEach(a => a.addEventListener('click', () => $('privacy').open = true)); pv();

/* ---------- avvio ---------- */
async function avvia() {
  try { const t = new DOMParser().parseFromString(await (await fetch('img/nuvola.svg')).text(), 'image/svg+xml'), ps = [...t.querySelectorAll('path')], pz = [ps[0], ps[ps.length - 1]]; sagoma = pz.flatMap(e => { const m = (e.closest('[transform]')?.getAttribute('transform') || '').match(/-?[\d.]+/g) || [0, 0]; return tracciato(e.getAttribute('d'), 14).map(p => p.map((v, i) => v + +m[i % 2])); }); }
  catch (_) { sagoma = [tondo(120, 300, 1020, 480, 240)]; }
  try { await document.fonts.ready; } catch (_) {} misura(); let att; const ro = new ResizeObserver(() => { clearTimeout(att); att = setTimeout(misura, 120); }); ro.observe(palco); ro.observe(cv); ro.observe(info);
}
if (matchMedia('(hover:hover)').matches && !fermo.matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (qv < .8 || Math.abs(qv - 8) < .6) chiedi(); }, { passive: true });
// da tastiera: il fuoco porta alla sua schermata
addEventListener('focusin', e => { const c = e.target.closest?.('.sc'); if (!c || !e.target.matches(':focus-visible')) return; const i = EL.indexOf(c); palco.scrollTop = 0; if (i >= 0 && i !== TAPPE[tappa][0]) vai(prima(i)); });
avvia();
}
