/* Nembo — utilità, archivio locale, componenti condivisi */
// Stessa stringa di VERSION in sw.js: aumentala insieme a quella ad ogni aggiornamento.
// Essendo dentro un file JS servito dalla cache, se l'aggiornamento automatico fallisce
// questa scritta mostra ancora la versione vecchia — è il modo per accorgersene.
// Nembo non si apre dentro una pagina di un altro sito (protezione dal clickjacking: GitHub Pages non permette frame-ancestors)
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* riquadro isolato: la pagina resta vuota */ }
  throw new Error('Nembo aperto dentro un riquadro');
}
const APP_VERSION = 'nembo-v71';

/* ---------------- aspetto: stile ("essenziale" o "originale") × modo ("auto", "chiaro" o "scuro") ----------------
   Scelta personale, salvata solo su questo dispositivo. Applicata subito, prima del disegno.
   Sull'<html>: data-theme = originale | scuro | originale-scuro (assente = Essenziale chiaro), data-mode = scuro se scuro.
   "auto" segue il tema chiaro o scuro del dispositivo e cambia insieme a lui. */
const STYLES = { essenziale: { l: 'Essenziale', ic: 'briefcase' }, originale: { l: 'Originale', ic: 'ramen' } };
const MODES = { auto: { l: 'Automatico', ic: 'contrast' }, chiaro: { l: 'Chiaro', ic: 'sun' }, scuro: { l: 'Scuro', ic: 'moon' } };
const _darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function getLook() {
  let style = null, mode = null;
  try {
    style = localStorage.getItem('nembo_style'); mode = localStorage.getItem('nembo_mode');
    if (!STYLES[style] || !MODES[mode]) {
      // dalla v48: un solo "tema" (essenziale, originale o scuro). La scelta fatta resta uguale.
      const old = localStorage.getItem('nembo_theme');
      if (old === 'originale') { style = 'originale'; mode = 'chiaro'; }
      else if (old === 'scuro') { style = 'essenziale'; mode = 'scuro'; }
      else if (old === 'essenziale') { style = 'essenziale'; mode = 'chiaro'; }
      if (old) { localStorage.setItem('nembo_style', style); localStorage.setItem('nembo_mode', mode); localStorage.removeItem('nembo_theme'); }
    }
  } catch (e) {}
  return { style: STYLES[style] ? style : 'essenziale', mode: MODES[mode] ? mode : 'auto' };
}
function isDark(look) { return look.mode === 'scuro' || (look.mode === 'auto' && !!(_darkMq && _darkMq.matches)); }
function applyLook(look) {
  const el = document.documentElement, dark = isDark(look);
  const t = look.style === 'originale' ? (dark ? 'originale-scuro' : 'originale') : (dark ? 'scuro' : '');
  if (t) el.dataset.theme = t; else delete el.dataset.theme;
  if (dark) el.dataset.mode = 'scuro'; else delete el.dataset.mode;
  // il colore della barra di sistema è il fondo del tema (--bg in styles.css)
  const m = document.querySelector('meta[name="theme-color"]'); const bg = getComputedStyle(el).getPropertyValue('--bg').trim(); if (m && bg) m.setAttribute('content', bg);
}
function setLook(patch) {
  const look = { ...getLook(), ...patch };
  try { localStorage.setItem('nembo_style', look.style); localStorage.setItem('nembo_mode', look.mode); } catch (e) {}
  applyLook(look); return look;
}

/* ---------------- vibrazione (v59) ----------------
   Un solo punto per tutte le vibrazioni, con pattern fissi per tipo di evento. Solo per eventi che contano
   (scatto, scansione, dettatura, selezione), mai su ogni tocco; sempre insieme a un segnale visivo.
   Si spegne in Impostazioni → Aspetto e avvio; la scelta vale solo su questo dispositivo (nembo_vibra). */
const VIBRA = { tocco: 18, ok: 30, conferma: 80, errore: [60, 60, 60] };
const vibraOn = () => { try { return localStorage.getItem('nembo_vibra') !== 'off'; } catch (e) { return true; } };
const setVibraOn = on => { try { if (on) localStorage.removeItem('nembo_vibra'); else localStorage.setItem('nembo_vibra', 'off'); } catch (e) {} };
function vibra(tipo) {
  if (!vibraOn() || !navigator.vibrate) return;
  try { navigator.vibrate(VIBRA[tipo] || VIBRA.ok); } catch (e) { /* senza vibrazione */ }
}
applyLook(getLook());
if (_darkMq) { const f = () => { const l = getLook(); if (l.mode === 'auto') applyLook(l); }; _darkMq.addEventListener ? _darkMq.addEventListener('change', f) : _darkMq.addListener(f); }

/* ---------------- design system (Rilievo) ----------------
   Sullo schermo si usano solo i token di styles.css (colori, testo, raggi, spazi).
   TIPO_COL: il colore di ogni tipo di attività, uguale in menu, «Nuova attività», programmazione e home.
   PRINT: i colori fissi scritti su planimetrie, PDF, Word, Excel ed email; non cambiano con il tema. */
const TIPO_COL = { dda: 'var(--t-dda)', mappatura: 'var(--t-map)', ra: 'var(--t-ra)', radon: 'var(--t-radon)', aria: 'var(--t-aria)',
  hs: 'var(--t-hse)', vs: 'var(--t-vs)', firme: 'var(--t-firme)', app: 'var(--t-app)' };
const PRINT = {
  integro: '#007e46', suscettibile: '#a45f00', danneggiato: '#be222a', nonIspez: '#6f7278', rimosso: '#5b3cb0', nc: '#52555b',
  aria: '#0a6ebd', ariaOver: '#be222a', radon: '#0061c5', rec: '#b7791f',
  terreni: '#855831', acque: '#00708e', mca: '#a21f8f', fav: '#a45f00', altro: '#0076d3',
  firma: '#0b1f6b', testo: '#1c1c1e', critico: '#be222a', carta: '#ffffff',
};
const { h, render } = preact;
const { useState, useEffect, useRef, useMemo, useCallback, useErrorBoundary } = preactHooks;
const html = htm.bind(h);

/* ---------------- utilità ---------------- */
const uid = (p = 'r') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => new Date().toISOString().slice(0, 10);

// prossimo progressivo annuale di un tipo di attività (es. VS-2026-007): ignora i codici che non seguono il formato
const nextProgressivo = (records, type, pre, y = new Date().getFullYear()) => {
  const re = new RegExp('^' + pre + '-' + y + '-(\\d+)$');
  return records.reduce((m, r) => { const k = r.type === type && re.exec(r.codice || ''); return k ? Math.max(m, parseInt(k[1], 10)) : m; }, 0) + 1;
};
const fmtD = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const addMonths = (iso, n) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const fmtN = n => n == null ? '–' : (Math.round(n * 10) / 10).toLocaleString('it-IT');

/* ---------------- IndexedDB ---------------- */
// versione del formato delle attività: ogni record la porta in «schema»; migraRecord porta i record vecchi al formato attuale
const REC_SCHEMA = 1;
function migraRecord(r) {
  if (!r || typeof r !== 'object' || r.schema >= REC_SCHEMA) return r;
  // schema 1: formato della v49 (i record precedenti hanno già questa forma, manca solo il numero)
  return { ...r, schema: REC_SCHEMA };
}
const DB = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('nembo', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('records', { keyPath: 'id' });
      d.createObjectStore('blobs', { keyPath: 'id' });
      d.createObjectStore('kv');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = (store, mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store);
    let out; const q = fn(s); if (q) q.onsuccess = () => { out = q.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  }));
  const su = (stores, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(stores, 'readwrite'); let out;
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    fn(t, v => { out = v; });
  }));
  return {
    all: () => tx('records', 'readonly', s => s.getAll()).then(L => (L || []).map(migraRecord)),
    rec: id => tx('records', 'readonly', s => s.get(id)).then(r => r ? migraRecord(r) : null), // una sola attività (v70)
    put: r => tx('records', 'readwrite', s => s.put(migraRecord(r))),
    del: id => tx('records', 'readwrite', s => s.delete(id)),
    /* Scritture che leggono e scrivono in un'unica transazione (v71): tra la lettura e la scrittura non si infila nessuno,
       nemmeno un'altra scheda aperta. */
    // salva una modifica fatta qui; updatedAt cresce sempre, anche se l'orologio è indietro. Restituisce l'attività salvata
    salva: r => su(['records'], (t, esci) => {
      const s = t.objectStore('records'), q = s.get(r.id);
      q.onsuccess = () => {
        const p = q.result ? q.result.updatedAt || 0 : 0, n = r.updatedAt || 0;
        const x = migraRecord(q.result && n < p ? { ...r, updatedAt: p + 1 } : r);
        s.put(x); esci(x);
      };
    }),
    // dalla sincronizzazione: sostituisce (r) o toglie (r = null) l'attività solo se è ancora quella letta prima
    // (atteso = updatedAt, null = non c'era). false = nel frattempo è cambiata qui, non si tocca
    scambia: (id, r, atteso) => su(['records'], (t, esci) => {
      const s = t.objectStore('records'), q = s.get(id);
      q.onsuccess = () => {
        if ((q.result ? q.result.updatedAt || 0 : null) !== atteso) { esci(false); return; }
        if (r) s.put(migraRecord(r)); else s.delete(id);
        esci(true);
      };
    }),
    // eliminazione fatta qui: l'attività sparisce e la lapide da inviare si segna insieme, o nessuna delle due
    elimina: id => su(['records', 'kv'], t => {
      t.objectStore('records').delete(id);
      const k = t.objectStore('kv'), q = k.get('sync_del');
      q.onsuccess = () => k.put({ ...(q.result || {}), [id]: Date.now() }, 'sync_del');
    }),
    // modifica un valore di kv: fn riceve quello attuale e restituisce il nuovo
    modifica: (k, fn) => su(['kv'], (t, esci) => { const s = t.objectStore('kv'), q = s.get(k); q.onsuccess = () => { const v = fn(q.result); s.put(v, k); esci(v); }; }),
    putBlob: b => tx('blobs', 'readwrite', s => s.put(b)),
    getBlob: id => tx('blobs', 'readonly', s => s.get(id)),
    delBlob: id => tx('blobs', 'readwrite', s => s.delete(id)),
    get: k => tx('kv', 'readonly', s => s.get(k)),
    set: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)),
    keys: () => tx('kv', 'readonly', s => s.getAllKeys()),
    // svuota tutto il database del dispositivo (attività, file, impostazioni, modelli)
    wipe: () => open().then(d => new Promise((res, rej) => {
      const t = d.transaction(['records', 'blobs', 'kv'], 'readwrite');
      ['records', 'blobs', 'kv'].forEach(n => t.objectStore(n).clear());
      t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    })),
  };
})();

/* Immagine o allegato dell'archivio (v68): se il file non è su questo dispositivo lo riprende dalla cartella di
   sincronizzazione su OneDrive (js/sync.js) e lo salva qui. Succede sul PC quando le foto sono state scattate
   altrove: prima restavano riquadri vuoti nelle schermate e celle vuote nei Word. Un id già cercato senza esito
   non si richiede di continuo. */
const _odMancanti = new Set();
async function getBlobOd(id) {
  if (!id) return null;
  const b = await DB.getBlob(id);
  if (b || _odMancanti.has(id)) return b || null;
  const giu = await syncBlobDaOneDrive(id).catch(() => null);
  if (!giu) _odMancanti.add(id);
  return giu;
}

// URL delle immagini salvate (cache in memoria)
const urlCache = new Map();
// immagini create al momento (pagine dei PDF, v60): id → funzione che restituisce l'immagine; una sola alla volta per id
const _virtuali = new Map(), _inCorso = new Map();
async function blobUrl(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  if (_virtuali.has(id)) {
    if (!_inCorso.has(id)) _inCorso.set(id, _virtuali.get(id)().then(b => { _inCorso.delete(id); if (!b || !_virtuali.has(id)) return null; const u = URL.createObjectURL(b); urlCache.set(id, u); return u; }, () => { _inCorso.delete(id); return null; }));
    return _inCorso.get(id);
  }
  const b = await getBlobOd(id); if (!b) return null;
  const u = URL.createObjectURL(b.blob); urlCache.set(id, u); return u;
}
function useBlobUrl(id) {
  const [u, setU] = useState(urlCache.get(id) || null);
  useEffect(() => { let on = true; blobUrl(id).then(x => on && setU(x)); return () => { on = false; }; }, [id]);
  return u;
}
// Miniature (v64): negli elenchi le foto si mostrano ridotte a THUMB_LATO px, create al momento e tenute solo in memoria.
// Una foto da 1600 px decodificata per un riquadro da 44 px occupa circa 10 MB: con decine di campioni il tablet rallenta.
// Al massimo due miniature in preparazione insieme; se non si riesce a crearla si usa la foto intera.
const THUMB_LATO = 256;
const thumbCache = new Map(), _thumbP = new Map(), _thumbCoda = [];
let _thumbAttivi = 0;
function thumbUrl(id) {
  if (!id) return Promise.resolve(null);
  if (thumbCache.has(id)) return Promise.resolve(thumbCache.get(id));
  if (_virtuali.has(id)) return blobUrl(id);
  if (!_thumbP.has(id)) _thumbP.set(id, new Promise(res => { _thumbCoda.push({ id, res }); _thumbAvanti(); }));
  return _thumbP.get(id);
}
function _thumbAvanti() {
  while (_thumbAttivi < 2 && _thumbCoda.length) {
    const { id, res } = _thumbCoda.shift(); _thumbAttivi++;
    creaThumb(id).catch(() => null)
      .then(u => u || blobUrl(id)).catch(() => null)
      .then(u => { _thumbP.delete(id); res(u); _thumbAttivi--; _thumbAvanti(); });
  }
}
async function creaThumb(id) {
  const b = await getBlobOd(id);
  if (!b || !/^image\//.test(b.type || (b.blob && b.blob.type) || '')) return null;
  const small = await shrinkImage(b.blob, THUMB_LATO);
  if (!small) return null;
  const u = URL.createObjectURL(small); thumbCache.set(id, u); return u;
}
function useThumbUrl(id) {
  const [u, setU] = useState(thumbCache.get(id) || null);
  useEffect(() => { let on = true; thumbUrl(id).then(x => on && setU(x)); return () => { on = false; }; }, [id]);
  return u;
}
async function removeBlob(id) {
  if (_blobTrattenuti.has(id)) return; // eliminazione con «Annulla» in corso: la cancella eliminaConAnnulla alla scadenza
  await cancellaBlob(id);
}
async function cancellaBlob(id) {
  if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
  if (thumbCache.has(id)) { URL.revokeObjectURL(thumbCache.get(id)); thumbCache.delete(id); }
  await DB.delBlob(id);
}
// inserisce x in posizione i (fuori dall'elenco: in fondo); serve a rimettere un elemento dov'era
const inserisci = (l, i, x) => { const a = (l || []).slice(); a.splice(i >= 0 && i <= a.length ? i : a.length, 0, x); return a; };

/* ---------------- eliminazione con «Annulla» (v59) ----------------
   Per gli elementi che si eliminano spesso (campioni, NC, manufatti, punti, osservazioni, foto) niente «Sei sicuro?»:
   l'elemento sparisce subito e l'avviso in alto offre «Annulla» per qualche secondo.
   togli() lo toglie dal record, rimetti() lo rimette dov'era. Le foto e i file (blobs) restano sul dispositivo
   finché l'avviso non scade, così «Annulla» li ritrova; poi vengono cancellati come prima. */
const ANNULLA_MS = 6000;
const _blobTrattenuti = new Set();
const _annullaInCorso = new Map();
function eliminaConAnnulla({ msg, togli, rimetti, blobs = [] }) {
  const id = uid('ann');
  blobs.forEach(b => _blobTrattenuti.add(b));
  togli();
  const libera = () => blobs.forEach(b => _blobTrattenuti.delete(b));
  const scade = async () => {
    _annullaInCorso.delete(id); libera();
    for (const b of blobs) { try { await cancellaBlob(b); } catch (e) { /* già cancellato */ } }
  };
  const timer = setTimeout(scade, ANNULLA_MS);
  _annullaInCorso.set(id, { timer, scade });
  toast(msg, { azione: 'Annulla', ms: ANNULLA_MS, onAzione: () => {
    if (!_annullaInCorso.has(id)) return;
    clearTimeout(timer); _annullaInCorso.delete(id); libera(); rimetti(); toast('Ripristinato');
  } });
}
// chiudendo l'app i file in attesa vengono cancellati subito
addEventListener('pagehide', () => { for (const x of [..._annullaInCorso.values()]) { clearTimeout(x.timer); x.scade(); } });
// attività senza documenti da consultare né video (v57): serve ai controlli «attività vuota»
const senzaAllegati = r => !(r.documenti || []).length && !(r.videoAppunti || []).length && !(r.videoAppunti2 || []).length && !(r.video || []).length;
// tutti gli id di file contenuti in un record
function blobIds(obj, out = []) {
  if (typeof obj === 'string') { if (obj.startsWith('b_')) out.push(obj); }
  else if (Array.isArray(obj)) obj.forEach(x => blobIds(x, out));
  else if (obj && typeof obj === 'object') Object.values(obj).forEach(x => blobIds(x, out));
  return out;
}
// video degli appunti (v57): id v_…, fuori da blobIds (quindi fuori da backup ZIP e sincronizzazione tra dispositivi)
function videoIds(obj, out = []) {
  if (typeof obj === 'string') { if (obj.startsWith('v_')) out.push(obj); }
  else if (Array.isArray(obj)) obj.forEach(x => videoIds(x, out));
  else if (obj && typeof obj === 'object') Object.values(obj).forEach(x => videoIds(x, out));
  return out;
}
// tutto ciò che occupa spazio sul dispositivo: da usare quando si elimina un'attività
const fileIds = obj => [...blobIds(obj), ...videoIds(obj)];

// foto ridimensionata (lato lungo 1600 px, JPEG)
// Riduce la foto a maxSide px sul lato lungo e libera subito la memoria dell'originale
// (su Android, con molte foto di fila, la memoria trattenuta rallenta tutto il browser).
async function shrinkImage(file, maxSide) {
  let bmp = null, fallbackUrl = null;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { fallbackUrl = URL.createObjectURL(file); bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = fallbackUrl; }); }
  try {
    const w = bmp.width, h = bmp.height, k = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    c.width = c.height = 0;
    return out;
  } finally {
    if (bmp && bmp.close) bmp.close();
    if (fallbackUrl) URL.revokeObjectURL(fallbackUrl);
  }
}
async function saveImage(file, maxSide = 1600) {
  const blob = await shrinkImage(file, maxSide);
  const id = uid('b');
  await DB.putBlob({ id, blob, type: 'image/jpeg', name: (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg' });
  return id;
}
async function saveFile(file) {
  const id = uid('b');
  await DB.putBlob({ id, blob: file, type: file.type || 'application/octet-stream', name: file.name || 'file' });
  return id;
}

function getPosition() {
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      p => res({ lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) }),
      () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
}

/* ---------------- condivisione / download ---------------- */
// Chrome richiede un tocco recente per aprire la condivisione: se la preparazione è stata lunga
// mostro un pulsante "Condividi" che fornisce un nuovo tocco.
let _shareAsk = null;
function askShare(info) { return new Promise(res => _shareAsk ? _shareAsk({ ...info, res }) : res(false)); }
async function shareFiles(files, title, opts = {}) {
  // files: [{blob, name}]
  const fs = files.map(f => new File([f.blob], f.name, { type: f.blob.type || 'application/octet-stream' }));
  if (navigator.canShare && navigator.canShare({ files: fs })) {
    if (opts.ask || (navigator.userActivation && !navigator.userActivation.isActive)) {
      const ok = await askShare({ title, n: fs.length, size: fs.reduce((a, f) => a + f.size, 0), label: opts.label });
      if (!ok) return 'cancel';
    }
    try { await navigator.share({ files: fs, title }); return 'shared'; }
    catch (e) { if (e.name === 'AbortError') return 'cancel'; console.warn('share', e); }
  }
  if (opts.noDownload) return 'failed';
  for (const f of files) downloadBlob(f.blob, f.name);
  return 'downloaded';
}
function ShareAsk() {
  const [q, setQ] = useState(null);
  _shareAsk = setQ;
  if (!q) return null;
  const done = v => { setQ(null); q.res(v); };
  return html`<div class="ov" onClick=${e => e.target === e.currentTarget && done(false)}><div class="modal" role="dialog">
    <h4>${q.label || 'File pronti'}</h4>
    <p>${q.n} ${q.n === 1 ? 'file' : 'file'} · ${(q.size / 1048576).toFixed(1)} MB. Nella condivisione scegli OneDrive e la cartella di destinazione.</p>
    <div class="row"><button class="btn grow" onClick=${() => done(false)}>Annulla</button>
      <button class="btn pri" style="flex:2" onClick=${() => done(true)}><${Icon} n="share" s=${17} /> Condividi</button></div>
  </div></div>`;
}
// «Concludi l'attività»: conferma esplicita, con l'elenco di ciò che manca e un motivo facoltativo
let _concAsk = null;
function askConcludi(info) { return new Promise(res => _concAsk ? _concAsk({ ...info, res }) : res(null)); }
function ConcludiAsk() {
  const [q, setQ] = useState(null); const [motivo, setMotivo] = useState('');
  _concAsk = x => { setMotivo(''); setQ(x); };
  if (!q) return null;
  const done = v => { setQ(null); q.res(v); };
  return html`<div class="ov" onClick=${e => e.target === e.currentTarget && done(null)}><div class="modal" role="dialog" aria-label="Concludi l'attività">
    <h4>Concludere l'attività?</h4>
    <p>${q.mancanze.length ? 'Restano ' + q.mancanze.join(', ') + '. ' : ''}Nembo non la segnalerà più come incompleta. Potrai riaprirla dalle Opzioni.</p>
    <label class="fld mb-2"><span>Motivo (facoltativo)</span><textarea rows="2" placeholder="es. copertura non accessibile" value=${motivo} onInput=${e => setMotivo(e.target.value)}></textarea></label>
    <div class="row"><button class="btn" style="flex:1" onClick=${() => done(null)}>Annulla</button>
      <button class="btn pri" style="flex:2" onClick=${() => done({ motivo: motivo.trim() })}><${Icon} n="check" s=${17} /> Concludi</button></div>
  </div></div>`;
}
// cosa manca a un'attività (per la conferma di «Concludi l'attività»)
function mancanzeDi(r) {
  const out = []; const n = (k, s, p) => k + ' ' + (k === 1 ? s : p);
  if (r.type === 'ra') { const k = r.manufatti.filter(m => !m.stato).length; if (k) out.push(n(k, 'manufatto non visionato', 'manufatti non visionati')); }
  if (r.type === 'aria' || (r.type === 'ra' && r.aria && r.aria.attivo)) { try { const R = ariaRiepilogo(r); if (R.tot - R.chiusi > 0) out.push(n(R.tot - R.chiusi, 'punto di monitoraggio aperto', 'punti di monitoraggio aperti')); } catch (e) { /* senza monitoraggio */ } }
  // nell'RA contano le foto dei manufatti visionati (come nel riepilogo in alto); quelli non visionati sono già nell'elenco
  const ph = photoItems(r), miss = r.type === 'ra' ? r.manufatti.filter(m => m.stato && !(m.foto || []).length).length : ph.tot - ph.ok;
  if (miss > 0) out.push(r.type === 'hs' ? 'nessuna foto' : n(miss, 'elemento senza foto', 'elementi senza foto'));
  if (!out.length && !recDone({ ...r, conclusa: null })) out.push('nessun dato raccolto');
  return out;
}
function bufToB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToBuf(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

/* ---------------- tasto indietro Android ---------------- */
const Back = (() => {
  const stack = []; let skip = 0;
  window.addEventListener('popstate', () => {
    if (skip > 0) { skip--; return; }
    const f = stack.pop(); if (f) f();
  });
  return {
    push(fn) { history.pushState({ n: stack.length + 1 }, ''); stack.push(fn); },
    // chiusura dall'interfaccia: rimuove la voce e riallinea la cronologia
    pop(fn) { const i = stack.lastIndexOf(fn); if (i < 0) return; stack.splice(i, 1); skip++; history.back(); },
  };
})();
function useBackClose(onClose) {
  const ref = useRef(onClose); ref.current = onClose;
  useEffect(() => {
    const f = () => ref.current();
    Back.push(f);
    return () => Back.pop(f);
  }, []);
}

/* ---------------- toast ---------------- */
let _toast = () => {};
/* Uscite animate (v59): quando un foglio dal basso, una finestra o un avviso si chiude, al suo posto resta per un attimo
   una copia inerte che scende o sfuma (classe .esce, Rilievo: Movimento). I componenti si chiudono come prima;
   con «Riduci movimento» del dispositivo la copia non si crea. */
const USCITE = '.sheet-ov, .ov:not(.vid-ov), .toast';
const _menoMoto = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
function iniziaUscite() {
  new MutationObserver(ms => {
    if (_menoMoto && _menoMoto.matches) return;
    for (const m of ms) for (const n of m.removedNodes) {
      if (n.nodeType !== 1 || !n.matches(USCITE) || n.classList.contains('esce')) continue;
      const c = n.cloneNode(true); c.classList.add('esce'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
      c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      document.body.appendChild(c);
      const via = () => c.remove(); c.addEventListener('animationend', e => e.target === c && via()); setTimeout(via, 400);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
if (document.body) iniziaUscite(); else addEventListener('DOMContentLoaded', iniziaUscite);

/* Campo da sistemare (v59): l'avviso dice cosa manca, il campo si contorna di rosso e oscilla un attimo,
   il telefono vibra (errore) e la pagina ci porta sopra. Il rosso sparisce al primo tocco o alla prima lettera. */
function segnala(sel, msg) {
  toast(msg); vibra('errore');
  const el0 = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el0) return;
  const el = el0.closest('.fld') || el0;
  el.classList.remove('scuoti'); void el.offsetWidth; el.classList.add('errore', 'scuoti');
  el.scrollIntoView({ behavior: _menoMoto && _menoMoto.matches ? 'auto' : 'smooth', block: 'center' });
  const ok = () => { el.classList.remove('errore', 'scuoti'); ['input', 'click', 'change'].forEach(k => el.removeEventListener(k, ok)); };
  ['input', 'click', 'change'].forEach(k => el.addEventListener(k, ok));
  const f = el.matches('input,textarea,select') ? el : el.querySelector('input,textarea,select'); if (f && !f.disabled) f.focus({ preventScroll: true });
}

// distanza dal fondo dello schermo della barra in basso visibile (azioni, selezione, tab bar, planimetria); null se non c'è
function sopraBarre() {
  let top = Infinity;
  document.querySelectorAll('.abar, .selbar, .tabbar, .plan-bar').forEach(b => {
    if (b.closest('.esce')) return;
    const r = b.getBoundingClientRect(); if (r.height && r.bottom > 0 && r.top < innerHeight && getComputedStyle(b).visibility !== 'hidden') top = Math.min(top, r.top);
  });
  return top === Infinity ? null : Math.max(0, Math.round(innerHeight - top));
}

// toast(testo) oppure toast(testo, { azione, onAzione, ms }): con l'azione (es. «Annulla») l'avviso resta più a lungo
const toast = (t, o) => _toast(t, o);
function Toast() {
  const [t, setT] = useState(null); const tm = useRef();
  _toast = (x, o = {}) => { setT({ x, o, k: Date.now() }); clearTimeout(tm.current); tm.current = setTimeout(() => setT(null), o.ms || (o.azione ? ANNULLA_MS : 2600)); };
  if (!t) return null;
  const az = () => { clearTimeout(tm.current); setT(null); t.o.onAzione && t.o.onAzione(); };
  // Rilievo: l'avviso da leggere è in alto; quello con un'azione è in basso, sopra la barra visibile, vicino al pollice
  const sopra = t.o.azione ? sopraBarre() : null;
  return html`<div key=${t.k} class=${'toast' + (t.o.azione ? ' con-az' : '')} style=${sopra ? '--toast-basso:calc(' + sopra + 'px + var(--sp-2))' : ''} role="status"><span>${t.x}</span>
    ${t.o.azione && html`<button class="toast-az" onClick=${az}>${t.o.azione}</button>`}</div>`;
}

/* ---------------- icone ---------------- */
/* ---------------- Ordine degli elenchi (v67) ----------------
   L'utente sceglie come ordinare le attività: per data (le più recenti in cima), per cliente
   (raggruppate come prima, cliente e immobile) o per numero di commessa. La scelta resta per elenco. */
const ORDINI = [['data', 'Data'], ['cliente', 'Cliente'], ['commessa', 'Commessa']];
function useOrdine(elenco) {
  const k = 'nembo_ord_' + elenco;
  const [o, setO] = useState(() => { try { return localStorage.getItem(k) || 'data'; } catch (e) { return 'data'; } });
  return [o, v => { try { localStorage.setItem(k, v); } catch (e) {} setO(v); }];
}
function OrdineSeg({ ord, set }) {
  return html`<div class="seg mb-2" role="tablist" aria-label="Ordina le attività">
    ${ORDINI.map(([k, l]) => html`<button key=${k} role="tab" aria-selected=${ord === k} class=${ord === k ? 'on' : ''} onClick=${() => set(k)}>${l}</button>`)}</div>`;
}
/* Dalla lista alla struttura che gli elenchi disegnano: [{ c (cliente), siti: [{ s (immobile), rs }] }].
   Ogni immobile è una card, con il suo nome dentro (`list-h`) e le attività come righe.
   Per data e per commessa è un elenco solo, senza intestazioni; per cliente restano cliente e immobile. */
function raggruppaRec(list, ord, conSito = true) {
  const perData = (a, b) => (b.data || '').localeCompare(a.data || '');
  if (ord === 'commessa') {
    const rs = list.slice().sort((a, b) => String(b.commessa || '').localeCompare(String(a.commessa || ''), 'it', { numeric: true }) || perData(a, b));
    return [{ c: '', siti: [{ s: '', rs }] }];
  }
  if (ord !== 'cliente') return [{ c: '', siti: [{ s: '', rs: list.slice().sort(perData) }] }];
  const g = {};
  list.slice().sort(perData).forEach(r => {
    const c = r.cliente || 'Senza cliente', s = conSito ? placeLabel(r) : '';
    ((g[c] = g[c] || {})[s] = g[c][s] || []).push(r);
  });
  return Object.keys(g).sort((a, b) => a.localeCompare(b, 'it')).map(c => ({ c, siti: Object.entries(g[c]).map(([s, rs]) => ({ s, rs })) }));
}
// un elenco raggruppato: le intestazioni compaiono solo quando servono (ordine per cliente)
function ElencoRec({ list, ord, card, conSito = true }) {
  return raggruppaRec(list, ord, conSito).map(({ c, siti }) => html`<div class="elenco-rec" key=${c || 'tutti'}>
    ${c && html`<div class="grp-client">${c}</div>`}
    ${siti.map(({ s, rs }) => html`<div class="list" key=${s || 'tutti'}>
      ${s && html`<div class="list-h"><b>${s}</b><span>${rs.length}</span></div>`}
      ${rs.map(card)}</div>`)}</div>`);
}

const P = {
  leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6',
  image: 'M4 5h16v14H4ZM4 16l4.5-4.5 4 4 3-3L20 17M15.5 8.5h.01',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM21 21l-4.35-4.35',
  radon: 'M12 12.65m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M7.2 4.34A9.6 9.6 0 0 1 16.8 4.34L14.15 8.93A4.3 4.3 0 0 0 9.85 8.93ZM21.6 12.65A9.6 9.6 0 0 1 16.8 20.96L14.15 16.37A4.3 4.3 0 0 0 16.3 12.65ZM7.2 20.96A9.6 9.6 0 0 1 2.4 12.65L7.7 12.65A4.3 4.3 0 0 0 9.85 16.37Z',
  kanban: 'M4 4h5v16H4ZM15 4h5v10h-5Z', split: 'M4 5h16v14H4ZM15 5v14', copy: 'M8 8h12v12H8ZM4 16V4h12', todo: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  plus: 'M12 5v14M5 12h14', back: 'M15 18l-6-6 6-6', chev: 'M6 9l6 6 6-6', right: 'M9 18l6-6-6-6',
  video: 'M16 13l5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 10.5M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
  camera: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3zM12 13m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  air: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8',
  scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10.5 8v8M14 8v8M17 8v8',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  archive: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
  collapse: 'M11 17l-5-5 5-5M18 17l-5-5 5-5', expand: 'M13 17l5-5-5-5M6 17l5-5-5-5',
  today: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 14h3v3H8z',
  building: 'M4 21V5l8-3v19M12 9h8v12M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2M2 21h20',
  nav: 'M3 11l18-8-8 18-2-8-8-2z', check: 'M5 12l5 5 9-10', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3', stop: 'M6 6h12v12H6z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', spark: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  helmet: 'M2 18h20v2H2zM4 18v-2a8 8 0 0 1 16 0v2M10 6.3V11M14 6.3V11M12 8v-3', x: 'M6 6l12 12M18 6 6 18', bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  note: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8 9h8M8 13h5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', sign: 'M3 17c3-4 5-9 7-9s-1 9 2 9 3-5 5-5 2 3 4 3M3 21h18',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', hl: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4',
  line: 'M5 19 19 5', arrow: 'M5 19 19 5M10 5h9v9', rect: 'M4 6h16v12H4z', circle: 'M3 12a9 8 0 1 0 18 0a9 8 0 1 0-18 0', text: 'M5 6V4h14v2M12 4v16M9 20h6',
  eraser: 'M7 21h13M5.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8.5l-3-3a1 1 0 0 1 0-1.4zM10 11l5 5', tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  drone: 'M10 10h4v4h-4zM10 10 7.6 7.6M14 10l2.4-2.4M10 14l-2.4 2.4M14 14l2.4 2.4M3 5.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 5.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M3 18.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 18.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  briefcase: 'M3 8h18v12H3zM8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18',
  contrast: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 8h5M12 12h6M12 16h5',
  ramen: 'M3 12h18a9 7.5 0 0 1-18 0zM9 21h6M13 11.5 17 3M15.5 11.5 21 4.5M6 9c0-1.2 1.2-1.2 1.2-2.4S6 5.4 6 4.2M9.5 9c0-1.2 1.2-1.2 1.2-2.4S9.5 5.4 9.5 4.2',
  sync: 'M21 12a9 9 0 0 1-15.4 6.4L3 16M3 12a9 9 0 0 1 15.4-6.4L21 8M21 3v5h-5M3 21v-5h5',
  torch: 'M9 2h6v4l-2 3v13h-2V9L9 6z', trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6', paper: 'M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5',
};
const Icon = ({ n, s = 20, w = 2 }) => html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[n]} /></svg>`;

/* ---------------- campi form ---------------- */
/* Dati importati (PMC, anno precedente, mappatura, file JSON o Word): si vedono come testo con un lucchetto.
   Toccando il lucchetto il campo si sblocca; se lo cambi, sotto resta il valore di partenza con «Ripristina».
   imp = valore importato (undefined = campo libero). Gli originali sono in rec.imp / manufatto.imp. */
const impOf = (o, k) => (o && o.imp && Object.prototype.hasOwnProperty.call(o.imp, k) ? o.imp[k] : undefined);
// registra come importati i campi non vuoti di src (chiavi elencate), con un prefisso facoltativo
function markImp(target, src, keys, pre = '') {
  const m = { ...(target.imp || {}) }; let n = 0;
  for (const k of keys) { const v = src[k]; if (v != null && String(v).trim() !== '') { m[pre + k] = String(v); n++; } }
  if (n) target.imp = m; return target;
}
const markImpSelf = (o, keys) => markImp(o, o, keys);
const IMP_ANAG = ['commessa', 'cliente', 'citta', 'indirizzo', 'sito', 'insegna', 'provincia', 'incaricoDal', 'incaricoAl'];
function useLock(imp, value, type) {
  const [open, setOpen] = useState(false); const ref = useRef();
  const locked = imp !== undefined && !open;
  const changed = imp !== undefined && String(value ?? '') !== String(imp);
  const show = v => (type === 'date' ? fmtD(v) : v) || '—';
  const unlock = () => { setOpen(true); setTimeout(() => { const el = ref.current; if (el) { el.focus(); try { const n = String(el.value).length; el.setSelectionRange(n, n); } catch (e) { /* data */ } } }, 30); };
  return { locked, changed, show, unlock, ref, open, lock: () => setOpen(false) };
}
function LockView({ label, value, L, cls = '', req }) {
  return html`<div class=${'fld lockf ' + (req ? 'req ' : '') + cls}><span>${label}</span>
    <div class="lockv"><span class="t">${L.show(value)}</span>
      <button type="button" class="lockb" aria-label=${'Sblocca ' + (label || 'il campo')} title="Dato importato: tocca per modificarlo" onClick=${L.unlock}><${Icon} n="lock" s=${15} /></button></div>
    ${L.changed && html`<small class="impd">Modificato</small>`}</div>`;
}
const ImpNote = ({ L, imp, set }) => L.changed ? html`<small class="impd">Valore importato: «${L.show(imp)}» <button type="button" class="btn link sm" onClick=${() => { set(imp); L.lock(); }}>Ripristina</button></small>` : null;
/* D-01 (v70): campi dell'anagrafica comuni a tutte le attività, nello stesso ordine ovunque:
   Commessa, Cliente, Città, Indirizzo, Sito, Data, Ora e durata, Tecnico. Prima erano copiati in sei schermate
   e nel sopralluogo HSE l'ordine era diverso. clienti/siti: suggerimenti; req: cliente obbligatorio;
   drone: spunta Drone nella programmazione; tecnico: false dove il report ha già «Redatto da» (HSE). */
function CampiLuogo({ r, up, clienti, siti, req, drone, tecnico = true }) {
  const dl = 'dl-cli-' + r.type, ds = 'dl-siti-' + r.type;
  return html`<${Inp} cls="full" label="Commessa" placeholder="es. 000/26" value=${r.commessa} set=${v => up({ commessa: v })} imp=${impOf(r, 'commessa')} />
      <${Inp} label="Cliente" req=${req} list=${clienti ? dl : undefined} value=${r.cliente} set=${v => up({ cliente: v })} imp=${impOf(r, 'cliente')} />
      <${Inp} label="Città" value=${r.citta} set=${v => up({ citta: v })} imp=${impOf(r, 'citta')} />
      <${Inp} cls="full" label="Indirizzo" placeholder="Via e numero civico" value=${r.indirizzo} set=${v => up({ indirizzo: v })} imp=${impOf(r, 'indirizzo')} />
      <${Inp} label="Sito / codice immobile" placeholder="Facoltativo" list=${siti ? ds : undefined} value=${r.sito} set=${v => up({ sito: v })} imp=${impOf(r, 'sito')} />
      <${Inp} label="Data" type="date" value=${r.data} set=${v => up({ data: v })} />
      <${OraDurata} ora=${r.ora} durata=${r.durata} stato=${r.stato} tipo=${r.type} drone=${drone ? r.drone : undefined} set=${p => up(p)} />
      ${tecnico && html`<${Inp} label="Tecnico" value=${r.tecnico} set=${v => up({ tecnico: v })} />`}
      ${clienti && html`<datalist id=${dl}>${clienti.map(c => html`<option value=${c} />`)}</datalist>`}
      ${siti && html`<datalist id=${ds}>${siti.map(c => html`<option value=${c} />`)}</datalist>`}`;
}
function Inp({ label, value, set, type = 'text', disabled, placeholder, list, req, cls = '', inputmode, imp }) {
  const L = useLock(imp, value, type);
  if (L.locked) return html`<${LockView} label=${label} value=${value} L=${L} cls=${cls} req=${req} />`;
  return html`<label class=${'fld ' + (req ? 'req ' : '') + cls}><span>${label}</span>
    <input ref=${L.ref} type=${type} value=${value ?? ''} disabled=${disabled} placeholder=${placeholder || ' '} list=${list} inputmode=${inputmode}
      onInput=${e => set(e.target.value)} /><${ImpNote} L=${L} imp=${imp} set=${set} /></label>`;
}
// campo di una riga che va a capo e cresce col testo (ubicazioni lunghe leggibili sul telefono)
function growFit(el) { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; } }
function InpGrow({ label, value, set, disabled, placeholder, cls = '', list, imp }) {
  const L = useLock(imp, value);
  useEffect(() => growFit(L.ref.current), [value, L.locked]);
  useEffect(() => { const f = () => growFit(L.ref.current); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (L.locked) return html`<${LockView} label=${label} value=${value} L=${L} cls=${cls} />`;
  return html`<label class=${'fld ' + cls}>${label && html`<span>${label}</span>`}
    <textarea ref=${L.ref} class="grow" rows="1" disabled=${disabled} placeholder=${placeholder || ' '} value=${value ?? ''}
      onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
      onInput=${e => { set(e.target.value.replace(/\n/g, ' ')); growFit(e.target); }}></textarea><${ImpNote} L=${L} imp=${imp} set=${set} /></label>`;
}
// media (v60): { onFoto, resto, vref, vdove } → fotocamera, galleria e video nel campo (IcoMedia)
function Area({ label, value, set, rows = 3, disabled, placeholder, cls = '', imp, media }) {
  const L = useLock(imp, value);
  if (L.locked) return html`<${LockView} label=${label} value=${value} L=${L} cls=${cls} />`;
  if (media && !disabled) return html`<div class=${'fld ' + cls}><span>${label}</span><div class="mic-wrap">
    <textarea ref=${L.ref} rows=${rows} placeholder=${placeholder || ' '} value=${value || ''} onInput=${e => set(e.target.value)}></textarea>
    <div class="ico-col"><${IcoMedia} ...${media} /></div></div><${ImpNote} L=${L} imp=${imp} set=${set} /></div>`;
  return html`<label class=${'fld ' + cls}><span>${label}</span>
    <textarea ref=${L.ref} rows=${rows} disabled=${disabled} placeholder=${placeholder || ' '} value=${value || ''} onInput=${e => set(e.target.value)}></textarea><${ImpNote} L=${L} imp=${imp} set=${set} /></label>`;
}

/* ---------------- foto ---------------- */
function Thumb({ id, onRemove, onOpen }) {
  const u = useThumbUrl(id);
  return html`<div class="ph">${u && html`<img src=${u} alt="Foto" loading="lazy" decoding="async" onClick=${() => onOpen && onOpen()} />`}
    ${onRemove && html`<button class="x" aria-label="Elimina foto" onClick=${onRemove}>×</button>`}</div>`;
}
// onRestore(id, posizione): rimette la foto tolta con «Annulla» (v59). Senza onRestore resta la conferma.
// vref, vdove (v60): accanto alle foto il tasto Video; i video vanno in r.video con ref = vref e si vedono sotto le foto
function PhotoStrip({ ids = [], max = 10, onAdd, onRemove, onRestore, readonly, gallery, labelOf, noAdd, vref, vdove }) {
  const inp = useRef(); const [busy, setBusy] = useState(false); const [view, setView] = useState(null);
  const P = useRef(); P.current = { onRemove, onRestore }; // «Annulla» usa i gestori dell'ultimo disegno
  const togli = id => {
    if (!onRestore) { if (confirm('Eliminare la foto?')) onRemove(id); return; }
    const pos = ids.indexOf(id);
    eliminaConAnnulla({ msg: 'Foto eliminata', blobs: [id], togli: () => P.current.onRemove(id), rimetti: () => P.current.onRestore(id, pos) });
  };
  const gal = gallery && gallery.length ? gallery : ids;
  const conV = vref != null && !readonly && !!vDest(); // i video del punto si vedono anche quando i tasti sono nel campo di testo
  const pick = async e => {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
    setBusy(true);
    try { const list = files.slice(0, max - ids.length), out = []; for (const [i, f] of list.entries()) { if (list.length > 1) setBusy(`${i + 1}/${list.length}`); out.push(await saveImage(f)); } if (out.length) await onAdd(out); }
    catch (err) { fail('Foto non salvata', err); }
    setBusy(false);
  };
  // v60: senza campo di testo vicino, i tasti sono pulsanti sopra le foto (Scatta · Video · Galleria); noAdd: i tasti sono nel campo
  const add = !readonly && !noAdd, puo = ids.length < max;
  return html`${add && html`<div class=${'row ph-btns' + (ids.length ? ' mb-2' : '')}>
      ${puo && html`<button class="btn sm grow" disabled=${!!busy} onClick=${() => camOpen(inp.current)}>${busy ? html`<div class="spin" />${typeof busy === 'string' ? ' ' + busy : ''}` : html`<${Icon} n="camera" s=${16} /> Scatta`}</button>`}
      ${conV && html`<${VideoIn} fotoRef=${inp} vref=${vref} dove=${vdove} cls="btn sm grow" s=${16} testo="Video" />`}
      ${puo && html`<button class="btn sm grow" disabled=${!!busy} aria-label="Scegli dalla galleria" onClick=${() => galOpen(inp.current)}><${Icon} n="image" s=${16} /> Galleria</button>`}</div>
      <input ref=${inp} type="file" accept="image/*" capture="environment" multiple hidden onChange=${pick} />`}
    ${ids.length > 0 && html`<div class="photos">
    ${ids.map(id => html`<${Thumb} key=${id} id=${id} onOpen=${() => setView(Math.max(0, gal.indexOf(id)))} onRemove=${readonly ? null : () => togli(id)} />`)}</div>`}
    ${view !== null && html`<${Viewer} ids=${gal} index=${view} labelOf=${labelOf} onClose=${() => setView(null)} />`}
    ${conV && html`<${VideoRif} vref=${vref} />`}`;
}
/* Fotocamera, galleria e video dentro un campo di testo (v60), nella colonna di icone sul bordo destro.
   onFoto(ids): foto salvate; resto: quante foto si possono ancora aggiungere; vref, vdove: come in PhotoStrip. */
function IcoMedia({ onFoto, resto = Infinity, vref, vdove }) {
  const inp = useRef(); const [busy, setBusy] = useState(false);
  const pick = async e => {
    const fs = [...e.target.files].filter(f => !isVideo(f)); e.target.value = ''; if (!fs.length) return;
    const list = fs.slice(0, Math.max(0, resto));
    if (list.length < fs.length) toast(resto > 0 ? 'Puoi aggiungere ancora ' + resto + ' foto' : 'Hai già il numero massimo di foto');
    if (!list.length) return;
    setBusy(true); const out = [];
    for (const f of list) { try { out.push(await saveImage(f)); } catch (err) { fail('Foto non salvata', err); } }
    setBusy(false); if (out.length) await onFoto(out);
  };
  return html`<button type="button" class="cam-in" aria-label="Scatta una foto" title="Scatta una foto" disabled=${busy} onClick=${() => camOpen(inp.current)}>${busy ? html`<div class="spin" />` : html`<${Icon} n="camera" s=${22} />`}</button>
    ${vref != null && vDest() && html`<${VideoIn} fotoRef=${inp} vref=${vref} dove=${vdove} cls="vid-in" s=${22} />`}
    <button type="button" class="gal-in" aria-label="Scegli dalla galleria" title="Scegli dalla galleria" disabled=${busy} onClick=${() => galOpen(inp.current)}><${Icon} n="image" s=${22} /></button>
    <input ref=${inp} type="file" accept="image/*" capture="environment" multiple hidden onClick=${e => e.stopPropagation()} onChange=${pick} />`;
}
// Visualizzatore a schermo intero: scorri a destra/sinistra (o usa frecce e tastiera) per le altre foto.
// Zoom: due dita o doppio tocco sul telefono, rotella o doppio clic sul PC; con la foto ingrandita si trascina per muoversi.
function Viewer({ ids, index = 0, onClose, labelOf }) {
  useBackClose(onClose);
  const n = ids.length;
  const [i, setI] = useState(Math.min(Math.max(index, 0), n - 1));
  const [dx, setDx] = useState(0);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [anim, setAnim] = useState(true);
  const box = useRef(); const zr = useRef(z); zr.current = z;
  const P = useRef(new Map()); const g = useRef(null); const lastTap = useRef({ t: 0, x: 0, y: 0 }); const moved = useRef(false);
  const go = d => setI(x => Math.min(n - 1, Math.max(0, x + d)));
  useEffect(() => { setZ({ s: 1, x: 0, y: 0 }); }, [i]);
  useBlobUrl(ids[i]);                       // fa ridisegnare il componente quando l'immagine è pronta
  const src = urlCache.get(ids[i]) || null; // letta direttamente: niente foto "vecchia" che resta a schermo
  useEffect(() => { blobUrl(ids[i - 1]); blobUrl(ids[i + 1]); }, [i]); // precarica le vicine
  useEffect(() => {
    const k = e => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [n]);
  // coordinate rispetto al centro dello schermo
  const rel = e => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2, w: r.width, h: r.height }; };
  const clamp = q => {
    const s = Math.min(6, Math.max(1, q.s)); if (s <= 1.01) return { s: 1, x: 0, y: 0 };
    const r = box.current.getBoundingClientRect(), mx = (s - 1) * r.width / 2, my = (s - 1) * r.height / 2;
    return { s, x: Math.max(-mx, Math.min(mx, q.x)), y: Math.max(-my, Math.min(my, q.y)) };
  };
  const zoomAt = (m, s1) => { const q = zr.current; const k = s1 / q.s; return clamp({ s: s1, x: m.x - (m.x - q.x) * k, y: m.y - (m.y - q.y) * k }); };
  const down = e => {
    if (e.target.closest('button')) return;
    box.current.setPointerCapture && box.current.setPointerCapture(e.pointerId);
    P.current.set(e.pointerId, rel(e)); setAnim(false); moved.current = false;
    const pts = [...P.current.values()];
    if (pts.length === 2) { const [a, b] = pts; g.current = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z: zr.current }; }
    else if (pts.length === 1) g.current = { start: pts[0], z: zr.current, lock: null };
  };
  const move = e => {
    if (!P.current.has(e.pointerId)) return;
    P.current.set(e.pointerId, rel(e));
    const G = g.current; if (!G) return;
    const pts = [...P.current.values()];
    if (G.pinch && pts.length >= 2) {
      const [a, b] = pts, d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s1 = Math.min(6, Math.max(1, G.z.s * d / G.d)), k = s1 / G.z.s;
      setZ(clamp({ s: s1, x: m.x - (G.m.x - G.z.x) * k, y: m.y - (G.m.y - G.z.y) * k })); moved.current = true; return;
    }
    if (pts.length !== 1 || G.pinch) return;
    const p = pts[0], ddx = p.x - G.start.x, ddy = p.y - G.start.y;
    if (Math.abs(ddx) > 6 || Math.abs(ddy) > 6) moved.current = true;
    if (G.z.s > 1) { setZ(clamp({ s: G.z.s, x: G.z.x + ddx, y: G.z.y + ddy })); return; }
    if (G.lock === null && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) G.lock = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y';
    if (G.lock === 'x') setDx((ddx > 0 && i === 0) || (ddx < 0 && i === n - 1) ? ddx / 3 : ddx); // resistenza ai bordi
  };
  const up = e => {
    const had = P.current.get(e.pointerId); P.current.delete(e.pointerId); setAnim(true);
    const G = g.current;
    if (G && G.pinch) { if (P.current.size === 1) { const p = [...P.current.values()][0]; g.current = { start: p, z: zr.current, lock: 'pan' }; } else g.current = null; return; }
    g.current = null;
    if (G && G.lock === 'x' && G.z.s === 1) { if (dx < -60) go(1); else if (dx > 60) go(-1); }
    setDx(0);
    // doppio tocco: ingrandisce dove tocchi, oppure torna alla foto intera
    if (had && !moved.current && e.pointerType !== 'mouse') {
      const now = Date.now(), L = lastTap.current;
      if (now - L.t < 300 && Math.hypot(had.x - L.x, had.y - L.y) < 30) { setZ(zr.current.s > 1 ? { s: 1, x: 0, y: 0 } : zoomAt(had, 2.5)); lastTap.current = { t: 0, x: 0, y: 0 }; moved.current = true; }
      else lastTap.current = { t: now, x: had.x, y: had.y };
    }
  };
  const wheel = e => { e.preventDefault(); const m = rel(e); setAnim(false); setZ(zoomAt(m, zr.current.s * Math.exp(-e.deltaY * 0.0022))); };
  const dbl = e => { e.preventDefault(); const m = rel(e); setAnim(true); setZ(zr.current.s > 1 ? { s: 1, x: 0, y: 0 } : zoomAt(m, 2.5)); };
  useEffect(() => { const el = box.current; el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel); }, [i]);
  // tocco sullo sfondo (fuori dalla foto) chiude, solo con la foto intera e senza trascinare
  // (con il pointer capture il clic arriva sempre allo sfondo: controllo cosa c'è davvero sotto il dito)
  const click = e => { const el = document.elementFromPoint(e.clientX, e.clientY); if (el === box.current && !moved.current && zr.current.s === 1 && e.detail < 2) setTimeout(() => { if (zr.current.s === 1 && !moved.current) onClose(); }, 260); };
  const label = labelOf && labelOf(ids[i]);
  const stop = e => e.stopPropagation();
  return html`<div class=${'viewer' + (z.s > 1 ? ' zoomed' : '')} ref=${box} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} onDblClick=${dbl} onClick=${click}>
    <div class="vw-top" onClick=${stop}>
      ${n > 1 && html`<span class="vw-pill">${i + 1} / ${n}</span>`}
      ${label && html`<span class="vw-pill vw-lbl">${label}</span>`}
      ${z.s > 1 && html`<button class="vw-pill vw-zoom" onClick=${() => { setAnim(true); setZ({ s: 1, x: 0, y: 0 }); }}>${Math.round(z.s * 10) / 10}× · Foto intera</button>`}
      <button class="vw-x" aria-label="Chiudi" onClick=${onClose}>×</button>
    </div>
    ${src && html`<img key=${ids[i]} src=${src} alt="Foto ingrandita" draggable="false"
      style=${`transform:translate(${z.x + dx}px,${z.y}px) scale(${z.s});transition:${anim && !P.current.size ? 'transform .2s ease' : 'none'}`} />`}
    ${n > 1 && z.s === 1 && html`<button class="vw-nav l" aria-label="Foto precedente" disabled=${i === 0} onClick=${e => { stop(e); go(-1); }}><${Icon} n="back" s=${24} /></button>
      <button class="vw-nav r" aria-label="Foto successiva" disabled=${i === n - 1} onClick=${e => { stop(e); go(1); }}><${Icon} n="right" s=${24} /></button>`}
  </div>`;
}

/* ---------------- allegati (documenti) ---------------- */
// Solo foto, PDF e Word (.docx), controllati in js/controlli.js. Foto e PDF si aprono nel visore di Nembo, Word con l'app Word.
function FileList({ items = [], onAdd, onRemove, label = 'Allega documento', nota = 'Foto, PDF e Word (.docx)' }) {
  const inp = useRef(); const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState(null); const [img, setImg] = useState(null);
  const open = it => apriAllegato(it, { pdf: setPdf, img: setImg }).catch(e => fail('Allegato non aperto', e));
  const pick = async e => {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
    setBusy(true);
    for (const f of files) {
      try {
        const a = await allegato(f);
        const blobId = uid('b'); await DB.putBlob({ id: blobId, blob: a.blob, type: a.type, name: a.name });
        onAdd({ id: uid('d'), nome: a.name, blobId, ...(a.script ? { script: true } : {}) });
        if (a.script) toast(a.name + ': contiene script, in Nembo si apre senza eseguirli');
      } catch (err) {
        if (err.code === 'ALLEGATO') { toast(err.message); notify('warn', 'Allegato non accettato', { detail: err.message, code: 'ALLEGATO' }); }
        else fail('Allegato non salvato', err);
      }
    }
    setBusy(false);
  };
  return html`<div class="stack">
    ${items.map(it => html`<div class="row" key=${it.id}>
      <span class="sq plain"><${Icon} n="file" s=${18} /></span>
      <button class="tb-grow" style="background:none;border:0;text-align:left;font-size:var(--fs-md);padding:0" onClick=${() => open(it)}><div>${it.nome}</div>
        ${it.script && html`<small class="lock">Contiene script: in Nembo si apre senza eseguirli</small>`}</button>
      <button class="x" aria-label="Rimuovi" onClick=${() => { if (confirm('Rimuovere ' + it.nome + '?')) onRemove(it); }}>×</button></div>`)}
    <button class="btn dashed" disabled=${busy} onClick=${() => inp.current.click()}>${busy ? html`<div class="spin" />` : html`<${Icon} n="paper" s=${17} />`} ${label}</button>
    <div class="lock" style="margin:calc(-1 * var(--sp-1)) var(--sp-1) 0">${nota}</div>
    <input ref=${inp} type="file" accept=${ALLEGATI_ACCEPT} multiple hidden onChange=${pick} />
    ${pdf && html`<${PdfViewer} blob=${pdf.blob} nome=${pdf.nome} onClose=${() => setPdf(null)} />`}
    ${img && html`<${Viewer} ids=${[img]} onClose=${() => setImg(null)} />`}
  </div>`;
}

/* ---------------- salvataggio automatico ---------------- */
const _vDest = []; const vDest = () => _vDest[_vDest.length - 1] || null;
// attività aperta su questa schermata: serve per aggiornarla dall'esterno (es. un file rigenerato durante l'invio, v68)
const recDest = id => _vDest.find(d => { const r = d.rec(); return r && r.id === id; }) || null;
function useAutosave(initial, onSave) {
  const [rec, setRec] = useState(initial);
  const t = useRef(); const latest = useRef(initial); const dirty = useRef(false);
  const [saved, setSaved] = useState(true);
  const flush = () => { clearTimeout(t.current); if (dirty.current) { dirty.current = false; onSave(latest.current); setSaved(true); } };
  const update = useCallback(fn => {
    setRec(prev => {
      const next = typeof fn === 'function' ? fn(prev) : { ...prev, ...fn };
      next.updatedAt = Math.max(Date.now(), ((prev && prev.updatedAt) || 0) + 1); // cresce sempre, anche con l'orologio indietro (v71)
      latest.current = next; dirty.current = true; setSaved(false);
      clearTimeout(t.current); t.current = setTimeout(flush, 500);
      return next;
    });
  }, []);
  // attività aperta: i video fatti accanto alle foto (VideoIn, v60) vanno in r.video di questa attività.
  // Registrata già al primo disegno, così le schede figlie vedono subito il tasto Video.
  const vd = useRef(null);
  if (!vd.current && initial && initial.id && TIPI_REC.includes(initial.type)) { vd.current = { rec: () => latest.current, up: update }; _vDest.push(vd.current); }
  useEffect(() => () => { const i = _vDest.indexOf(vd.current); if (i >= 0) _vDest.splice(i, 1); }, []);
  useEffect(() => {
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); flush(); };
  }, []);
  return [rec, update, saved];
}

/* ---------------- impostazioni ---------------- */
const DEFAULT_SETTINGS = {
  tecnicoNome: '', tecnicoCognome: '', firmaTecnico: '',
  prelevatoDa: '', verificatoDa: '', emailReferti: '',
  labNome: '', labR1: '', labR2: '', offerta: '', offertaRev: '',
  mcaCodice: '', mcaDesc: '', favCodice: '', favDesc: '',
  livelloRif: 300, buDefault: 'ambiente',
  ariaCampionatori: [], ariaTaratura: '', ariaProfili: {}, // monitoraggio aria
  supportEmail: '', // destinatario di "Segnala un problema" (solo nel file di configurazione)
  // valori proposti nei nuovi sopralluoghi HSE (restano nel file di configurazione, mai nel codice)
  firmeEnte: '', firmeModelli: [], odSync: true, durate: {},
  hsCommEsteso: '', hsCommSint: '', hsVerificato: '', hsApprovato: '', hsFirma: '', hsDeveloper: '', hsPropertyManager: '', hsProcuratore: '', hsTecnici: '',
  msClientId: '', msTenantId: '',
  cfgOd: true, // configurazione, modelli e firma salvati anche su OneDrive (_nembo/config/)
  todoAuto: true, todoPredef: {}, // ToDo predefiniti per tipo e stato (v63); vuoto = valori di partenza (PREDEF_BASE)
};

// I modelli PDF non sono nel codice pubblicato: si caricano una volta dalle Impostazioni
const TEMPLATES = {
  'radon.pdf': { key: 'tpl_radon', label: 'Scheda raccolta dati radon (PDF compilabile)', bu: 'ambiente' },
  'scheda_campioni.pdf': { key: 'tpl_scheda', label: 'Schede di prelievo campioni massivi e aria (PDF)', bu: 'ambiente' },
  'scheda_campioni.xlsx': { key: 'tpl_scheda_xlsx', label: 'Schede di prelievo campioni massivi e aria (Excel)', bu: 'ambiente', xlsx: true },
  'hs_esteso.docx': { key: 'tpl_hs_esteso', label: 'Modello Word HSE Esteso', bu: 'hs', docx: true },
  'hs_sintetico.docx': { key: 'tpl_hs_sintetico', label: 'Modello Word HSE Sintetico', bu: 'hs', docx: true },
  'vs.docx': { key: 'tpl_vs', label: 'Modello Word Verbale HSE', bu: 'hs', docx: true },
};
async function loadTemplate(name) {
  const t = TEMPLATES[name];
  const bytes = t && await DB.get(t.key);
  if (!bytes) throw new Error('carica prima il modello "' + (t ? t.label : name) + '" nelle Impostazioni');
  return new Uint8Array(bytes);
}
/* Impronta dei modelli caricati (v68): kv «tpl_sig» = { [chiave del modello]: impronta }.
   Entra nell'impronta dei file generati (js/file.js), così con un modello nuovo i file fatti con quello vecchio
   risultano da rigenerare invece di essere riaperti. Serve in forma sincrona durante il disegno: la copia in memoria
   si carica all'avvio e si aggiorna a ogni modello salvato. */
let _tplSig = {};
const tplSig = key => _tplSig[key] || '';
// impronte di tutti i modelli presenti (le calcola per quelli caricati prima della v68)
const _tplImpronta = async b => { try { return (await sha256(b)).slice(0, 12); } catch (e) { return ''; } }; // senza crypto.subtle si resta senza impronta
async function tplSigTutti() {
  const cur = (await DB.get('tpl_sig')) || {}; let cambiato = false;
  for (const t of Object.values(TEMPLATES)) {
    const b = await DB.get(t.key);
    if (b && !cur[t.key]) { cur[t.key] = await _tplImpronta(b); cambiato = true; }
    else if (!b && cur[t.key]) { delete cur[t.key]; cambiato = true; }
  }
  if (cambiato) await DB.set('tpl_sig', cur);
  _tplSig = cur; return cur;
}
async function tplSigSalva(key, bytes) {
  const h = bytes ? await _tplImpronta(bytes) : '';
  _tplSig = { ...((await DB.get('tpl_sig')) || {}), [key]: h };
  await DB.set('tpl_sig', _tplSig);
  return h;
}
/* File scelto dal selettore di sistema (v69). Su Android, con i file di OneDrive, il file a volte non è ancora sul
   telefono: la lettura fallisce o restituisce 0 byte, e su alcuni telefoni succede spesso. Si riprova due volte
   dando tempo all'app OneDrive di scaricarlo, poi si spiega cosa fare invece di un errore tecnico. */
async function leggiFileScelto(f, aiuto) {
  for (let i = 0; i < 3; i++) {
    try { const b = await f.arrayBuffer(); if (b.byteLength) return b; } catch (e) { console.warn('lettura del file scelto', e); }
    await new Promise(r => setTimeout(r, 1500));
  }
  throw new Error('il file non si legge. Se è su OneDrive, il telefono non l’ha ancora scaricato: aprilo una volta nell’app OneDrive (o segnalo come disponibile offline) e riprova' + (aiuto ? ', oppure ' + aiuto : ''));
}
// selettore dei modelli: anche «application/octet-stream», il tipo che l'app OneDrive di Android dà spesso ai file non ancora scaricati
const ACCEPT_DOCX = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/octet-stream';
const ACCEPT_XLSX = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream';
const ACCEPT_PDF = 'application/pdf,.pdf,application/octet-stream';
async function checkTemplate(name, bytes) {
  if (/\.docx$/.test(name)) return hsCheckTemplate(name, bytes);
  if (/\.xlsx$/.test(name)) {
    await needLib('jszip'); const z = await JSZip.loadAsync(bytes).catch(() => null); const wb = z && z.file('xl/workbook.xml') && await z.file('xl/workbook.xml').async('string');
    if (!wb || !/name="[^"]*MASSIVI/i.test(wb)) throw new Error('non è il modello Excel atteso (serve il foglio MASSIVI, e ARIA per il monitoraggio dell\'aria)');
    /* B-02 (v70): si prova subito la compilazione, senza campioni, come in sopralluogo; prima un modello senza la riga «#»
       passava qui e l'errore usciva solo generando la scheda. Contano solo gli errori del modello, non quelli dei dati vuoti. */
    const fogli = /name="[^"]*ARIA/i.test(wb) ? ['massivi', 'aria'] : ['massivi'];
    for (const k of fogli) {
      try { await schedeXlsx(bytes, k, { campioni: [], punti: [], lab: {}, analisi: {} }); }
      catch (e) { if (/intestazione|manca il foglio/.test(e.message || '')) throw new Error('foglio ' + k.toUpperCase() + ': ' + e.message); }
    }
    return;
  }
  await needLib('pdflib');
  const doc = await PDFLib.PDFDocument.load(bytes);
  if (name === 'radon.pdf') {
    const names = doc.getForm().getFields().map(f => f.getName());
    if (doc.getPageCount() !== 2 || !names.includes('Commessa') || !names.includes('Fase 1_20'))
      throw new Error('non è il modulo radon compilabile atteso (2 pagine con i campi R1–R20)');
  } else if (![1, 2].includes(doc.getPageCount())) throw new Error('le schede di prelievo devono avere 1 pagina (solo massivi) o 2 pagine (massivi e aria)');
}

/* ---------------- luoghi: città e indirizzo prima del codice sito ---------------- */
// Solo città + indirizzo (stringa vuota se mancano entrambi)
function placeAddr(r) {
  const ind = (r.indirizzo || '').trim(), cit = (r.citta || '').trim();
  if (ind && cit && !ind.toLowerCase().includes(cit.toLowerCase())) return `${cit} · ${ind}`;
  return ind || cit;
}
// Etichetta per gli elenchi: indirizzo, poi il sito come ripiego
function placeLabel(r) { return placeAddr(r) || (r.sito || '').trim() || 'Indirizzo da indicare'; }
// Per i documenti (PDF, Excel, Word): sito e indirizzo, quelli presenti
function placeDoc(r) { return [(r.sito || '').trim(), placeAddr(r)].filter(Boolean).join(' – '); }

/* ---------------- notifiche: storico di esiti ed errori ---------------- */
const NOTIF_MAX = 200;
const notifSubs = new Set();
// codice errore leggibile: quello esplicito, un codice Microsoft (AADSTS…) o lo stato HTTP
function errCode(e) {
  if (!e) return '';
  if (e.code) return String(e.code);
  if (e.errorCode) return String(e.errorCode);
  const msg = String(e.message || e);
  const a = /\b(AADSTS\d+)\b/.exec(msg); if (a) return a[1];
  const h = /^(\d{3})\b/.exec(msg); if (h) return 'HTTP ' + h[1];
  return e.name && e.name !== 'Error' ? e.name : '';
}
// level: 'ok' | 'warn' | 'err'
// le scritture sono in coda: due notifiche nello stesso istante non si sovrascrivono
let notifQ = Promise.resolve();
function notify(level, title, opt = {}) {
  const n = { id: uid('n'), t: Date.now(), level, title, detail: opt.detail || '', code: opt.code || '', record: opt.record || '', ids: opt.ids || [], items: (opt.items || []).slice(0, 100), read: false };
  notifQ = notifQ.then(async () => {
    const list = (await DB.get('notifiche')) || [];
    list.unshift(n);
    await DB.set('notifiche', list.slice(0, NOTIF_MAX));
    notifSubs.forEach(f => f());
  }).catch(e => console.warn('notifica non salvata', e));
  return notifQ;
}
// errore mostrato a schermo e registrato nelle notifiche
function fail(title, e, record, ids) {
  toast(title + ': ' + (e && e.message || e));
  notify('err', title, { detail: String(e && e.message || e), code: errCode(e), record, ids });
  if (e) console.error(e);
}
function useNotifiche() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const load = () => DB.get('notifiche').then(l => setList(l || []));
    load(); notifSubs.add(load); return () => notifSubs.delete(load);
  }, []);
  return list;
}
function notifMarkRead() {
  notifQ = notifQ.then(async () => {
    const l = (await DB.get('notifiche')) || [];
    if (l.some(n => !n.read)) { await DB.set('notifiche', l.map(n => ({ ...n, read: true }))); notifSubs.forEach(f => f()); }
  }).catch(e => console.warn(e));
  return notifQ;
}
function notifClear() { notifQ = notifQ.then(async () => { await DB.set('notifiche', []); notifSubs.forEach(f => f()); }).catch(e => console.warn(e)); return notifQ; }

/* ---------------- librerie caricate solo quando servono ---------------- */
// Excel, Word, lettura e scrittura PDF pesano più di 2 MB: all'avvio non servono.
// I file restano nella cache del service worker, quindi funzionano anche offline.
const LIBS = {
  exceljs: ['vendor/exceljs.min.js', () => window.ExcelJS],
  docx: ['vendor/docx.umd.min.js', () => window.docx],
  // PDF.js 4.x è un modulo ES: si carica con import() (stessa origine, permesso dalla CSP)
  pdfjs: ['vendor/pdfjs.min.mjs', () => window.pdfjsLib, 'module'],
  pdflib: ['vendor/pdf-lib.min.js', () => window.PDFLib],
  jszip: ['vendor/jszip.min.js', () => window.JSZip],
};
const libP = {};
function needLib(k) {
  const [src, get, kind] = LIBS[k];
  if (get()) return Promise.resolve(get());
  if (!libP[k] && kind === 'module') libP[k] = import(new URL(src, document.baseURI).href)
    .then(m => { window.pdfjsLib = m; return m; })
    .catch(() => { delete libP[k]; throw Object.assign(new Error('libreria ' + k + ' non caricata: riapri l\'app con la rete attiva'), { code: 'LIB-LOAD' }); });
  if (!libP[k]) libP[k] = new Promise((res, rej) => {
    const el = document.createElement('script'); el.src = src; el.async = true;
    el.onload = () => get() ? res(get()) : rej(Object.assign(new Error('libreria ' + k + ' non disponibile'), { code: 'LIB-LOAD' }));
    el.onerror = () => { delete libP[k]; el.remove(); rej(Object.assign(new Error('libreria ' + k + ' non caricata: riapri l\'app con la rete attiva'), { code: 'LIB-LOAD' })); };
    document.head.appendChild(el);
  });
  return libP[k];
}

/* ---------------- errori dell'app ---------------- */
// Gli errori non gestiti (bug) finiscono nelle Notifiche con codice APP-JS, senza ripetizioni.
const appErr = { seen: new Map(), n: 0, toasted: false };
function reportAppError(e, where) {
  try {
    const msg = String((e && e.message) || e || 'errore sconosciuto');
    if (/ResizeObserver loop|^Script error\.?$/i.test(msg)) return;
    const now = Date.now(); const last = appErr.seen.get(msg);
    if (last && now - last < 60000) return;
    appErr.seen.set(msg, now); if (++appErr.n > 15) return;
    const stack = String((e && e.stack) || '').split('\n').slice(0, 5).map(l => l.trim()).join('\n');
    const page = (location.hash || '').slice(0, 60);
    notify('err', 'Errore dell\'app', { code: 'APP-JS', detail: [msg, stack && stack !== msg ? stack : '', where, 'Schermata: ' + (page || 'Oggi') + ' · ' + APP_VERSION].filter(Boolean).join('\n') });
    if (!appErr.toasted) { appErr.toasted = true; toast('Si è verificato un errore: i dettagli sono nelle Notifiche'); }
  } catch (x) { console.warn(x); }
}
addEventListener('error', ev => reportAppError(ev.error || ev.message, ev.filename ? ev.filename.split('/').pop() + ':' + ev.lineno : ''));
addEventListener('unhandledrejection', ev => reportAppError(ev.reason));

/* ---------------- segnala un problema ---------------- */
function deviceInfo() {
  const ua = navigator.userAgent;
  const os = /Android [\d.]+/.exec(ua)?.[0] || (/iPhone|iPad/.test(ua) ? 'iOS ' + ((/OS ([\d_]+)/.exec(ua) || [])[1] || '').replace(/_/g, '.') : /Windows NT [\d.]+/.exec(ua)?.[0] || /Mac OS X [\d_]+/.exec(ua)?.[0]?.replace(/_/g, '.') || (/Linux/.test(ua) ? 'Linux' : 'sistema non riconosciuto'));
  const br = /Edg\/[\d]+/.exec(ua)?.[0] || /Chrome\/[\d]+/.exec(ua)?.[0] || /Version\/[\d.]+ .*Safari/.test(ua) && 'Safari' || 'browser non riconosciuto';
  const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'installata' : 'nel browser';
  return `${os} · ${br} · ${screen.width}×${screen.height} · app ${inst}`;
}
async function issueText() {
  const list = ((await DB.get('notifiche')) || []).filter(n => n.level === 'err').slice(0, 5);
  const errs = list.map(n => `- ${new Date(n.t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · ${n.title}${n.code ? ' · ' + n.code : ''}${n.detail ? '\n  ' + String(n.detail).split('\n')[0].slice(0, 200) : ''}`);
  return ['Descrivi qui cosa stavi facendo e cosa è successo:', '', '', '', '— Dati tecnici (non modificare) —',
    'Versione: ' + APP_VERSION, 'Dispositivo: ' + deviceInfo(), 'Data: ' + new Date().toLocaleString('it-IT'),
    'Ultimi errori:', ...(errs.length ? errs : ['nessuno'])].join('\n');
}
async function reportIssue(settings) {
  const body = (await issueText()).slice(0, 1800);
  const to = (settings && settings.supportEmail) || '';
  location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent('Nembo · segnalazione (' + APP_VERSION + ')')}&body=${encodeURIComponent(body)}`;
}
async function copyIssue() {
  try { await navigator.clipboard.writeText(await issueText()); toast('Segnalazione copiata: incollala in un messaggio'); } catch (e) { toast('Copia non riuscita'); }
}


/* ---------------- foto negli appunti ---------------- */
function NotePhotos({ rec, field = 'fotoAppunti', up, noAdd }) {
  const ids = rec[field] || [];
  const tk = field === 'fotoAppunti' ? 'tagAppunti' : 'tag' + field.slice(4); // tag degli appunti
  return html`<div class="mt-3"><${PhotoStrip} ids=${ids} max=${Infinity} noAdd=${noAdd}
    onAdd=${add => up(p => ({ ...p, [field]: [...(p[field] || []), ...add] }))}
    onRemove=${async id => { await removeBlob(id); up(p => ({ ...p, [field]: (p[field] || []).filter(f => f !== id) })); }}
    onRestore=${(id, i) => up(p => ({ ...p, [field]: inserisci(p[field], i, id) }))} />
    <${TagPicker} tags=${rec[tk] || []} set=${t => up({ [tk]: t })} /></div>`;
}

/* ---------------- appunti (v56) ----------------
   Campo con l'etichetta dentro e, in colonna sul bordo destro, fotocamera, galleria e microfono (Rilievo: Campo).
   foto = campo delle foto degli appunti (null: solo dettatura). Le miniature e i tag restano sotto il campo. */
function IcoFoto({ inp, onVideos }) {
  return html`<button type="button" class="cam-in" aria-label="Scatta una foto" title="Scatta una foto" onClick=${() => camOpen(inp.current)}><${Icon} n="camera" s=${22} /></button>
    ${onVideos && html`<${VideoIn} fotoRef=${inp} onVideos=${onVideos} cls="vid-in" s=${22} />`}
    <button type="button" class="gal-in" aria-label="Scegli dalla galleria" title="Scegli dalla galleria" onClick=${() => galOpen(inp.current)}><${Icon} n="image" s=${22} /></button>`;
}
function Appunti({ rec, up, k = 'appunti', foto = 'fotoAppunti', rows = 4, label = 'Appunti', placeholder, nudo, disabled, media }) {
  const inp = useRef();
  const [on, toggle] = useDictation(() => rec[k] || '', v => up({ [k]: v }));
  // video solo negli appunti delle attività (v57)
  const vf = rec && rec.type && rec.id ? { fotoAppunti: 'videoAppunti', fotoAppunti2: 'videoAppunti2' }[foto] : null;
  const add = e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) addFiles(fs); };
  const addFiles = async fs => {
    const out = [], vid = []; // foto degli appunti senza limite di numero (v56)
    for (const f of fs) {
      if (isVideo(f)) {
        if (!vf) { toast('Qui puoi aggiungere solo foto'); continue; }
        try { vid.push(await salvaVideo(f)); } catch (err) { if (err.code === 'VIDEO') toast(err.message); else fail('Video non salvato', err); }
        continue;
      }
      try { out.push(await saveImage(f)); } catch (err) { fail('Foto non salvata', err); }
    }
    if (out.length) up(p => ({ ...p, [foto]: [...(p[foto] || []), ...out] }));
    if (vid.length) up(p => ({ ...p, [vf]: [...(p[vf] || []), ...vid] })); // su OneDrive: OdAuto al salvataggio
  };
  const campo = html`<div class="fld"><span>${label}</span>
    <div class="mic-wrap"><textarea rows=${rows} disabled=${disabled} placeholder=${placeholder || ' '} value=${rec[k] || ''} onInput=${e => up({ [k]: e.target.value })}></textarea>
      ${!disabled && html`<div class="ico-col">${foto && html`<${IcoFoto} inp=${inp} onVideos=${vf ? addFiles : null} />`}${!foto && media && html`<${IcoMedia} ...${media} />`}<${MicBtn} rec=${on} toggle=${toggle} /></div>`}</div></div>
    ${foto && html`<input ref=${inp} type="file" accept="image/*" capture="environment" multiple hidden onChange=${add} />
      <${NotePhotos} rec=${rec} field=${foto} up=${up} noAdd />`}
    ${vf && html`<${VideoList} rec=${rec} field=${vf} up=${up} />`}`;
  return nudo ? campo : html`<div class="card">${campo}</div>`;
}
/* ---------------- video degli appunti (v57) ----------------
   r.videoAppunti (DDA Fase 2: r.videoAppunti2) = [{ id: 'v_…', nome, durata, t }]. Massimo VIDEO_MAX secondi e VIDEO_MAX_MB.
   Non vanno nel Word, nel backup ZIP né nella sincronizzazione tra dispositivi: solo su OneDrive (cartella «video»
   dell'attività). Dopo il caricamento il file sul telefono si cancella e il video si apre da OneDrive. */
const isVideo = f => /^video\//.test(f.type || '') || /\.(mp4|m4v|mov|webm|3gp)$/i.test(f.name || '');
function videoDurata(f) {
  return new Promise(res => {
    const u = URL.createObjectURL(f), v = document.createElement('video');
    const fine = d => { URL.revokeObjectURL(u); v.removeAttribute('src'); res(d); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => fine(v.duration); v.onerror = () => fine(NaN); setTimeout(() => fine(NaN), 8000);
    v.src = u;
  });
}
const videoErr = m => Object.assign(new Error(m), { code: 'VIDEO' });
async function salvaVideo(f) {
  if (f.size > VIDEO_MAX_MB * 1048576) throw videoErr('Video troppo grande: massimo ' + Math.round(VIDEO_MAX_MB / 1024) + ' GB');
  // i video registrati da Nembo hanno la durata nel nome (i WebM non la riportano); per gli altri la legge il telefono
  const m = /^video_\d+_(\d+)s\.(mp4|webm)$/.exec(f.name || '');
  const d = m ? +m[1] : await videoDurata(f);
  if (isFinite(d) && d > VIDEO_MAX + 1) throw videoErr('Video troppo lungo: massimo ' + Math.round(VIDEO_MAX / 60) + ' minuti');
  const t = Date.now(), dt = new Date(t), p2 = n => String(n).padStart(2, '0');
  const nome = `Video_${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}_${p2(dt.getHours())}${p2(dt.getMinutes())}${p2(dt.getSeconds())}`;
  const id = uid('v');
  await DB.putBlob({ id, blob: f, type: f.type || 'video/mp4', name: nome });
  return { id, nome, durata: isFinite(d) ? Math.round(d) : 0, t };
}
// ref (v60): solo i video fatti in quel punto (r.video)
function VideoList({ rec, field, up, ref }) {
  const L = (rec[field] || []).filter(v => ref == null || v.ref === ref); const od = useOdFiles(); const [play, setPlay] = useState(null);
  if (!L.length) return null;
  const apri = async v => {
    const b = await DB.getBlob(v.id);
    if (b && b.blob) { setPlay({ url: URL.createObjectURL(b.blob), nome: v.nome }); return; }
    const u = od.urls[v.id];
    if (!navigator.onLine) { toast('Il video è su OneDrive: per vederlo serve la rete'); return; }
    if (u && /^https:\/\//.test(u)) { window.open(u, '_blank', 'noopener'); return; }
    toast('Il video è su OneDrive, nella cartella video dell\'attività');
  };
  const chiudi = () => { URL.revokeObjectURL(play.url); setPlay(null); };
  const togli = async v => {
    if (!confirm('Togliere ' + v.nome + (ref == null ? ' dagli appunti' : '') + '?' + (od.sent[v.id] ? ' Su OneDrive resta.' : ''))) return;
    await removeBlob(v.id); up(p => ({ ...p, [field]: (p[field] || []).filter(x => x.id !== v.id) }));
  };
  return html`<div class="stack mt-3">${L.map(v => html`<div class="row" key=${v.id}>
      <span class="sq plain"><${Icon} n="video" s=${18} /></span>
      <button class="row-apri" onClick=${() => apri(v)}><div>${v.nome}${v.durata ? ' · ' + fmtDurata(v.durata) : ''}</div>
        <small class="lock">${od.sent[v.id] ? 'Su OneDrive' : OD.account ? 'Sul telefono: da caricare su OneDrive' : 'Sul telefono: collega OneDrive per caricarlo'}</small></button>
      <button class="x" aria-label=${'Togli ' + v.nome} onClick=${() => togli(v)}>×</button></div>`)}
    ${play && html`<${VideoPlayer} url=${play.url} nome=${play.nome} onClose=${chiudi} />`}</div>`;
}
/* ---------------- video accanto alle foto (v60) ----------------
   Tasto Video con il suo campo (solo video, così la fotocamera del telefono si apre in modalità video). fotoRef: il campo
   foto vicino, a cui il campo video si collega (input._vid) per galleria e fotocamera di Nembo. Senza onVideos i video
   vanno in r.video dell'attività aperta con ref = vref e dove = testo per il nome del file su OneDrive. */
async function salvaVideoRif(files, ref, dove) {
  const d = vDest(); if (!d) return;
  const out = [];
  for (const f of files) {
    if (!isVideo(f)) { toast('Qui puoi aggiungere solo video'); continue; }
    try { out.push({ ...(await salvaVideo(f)), ref, dove: dove || '' }); } catch (err) { if (err.code === 'VIDEO') toast(err.message); else fail('Video non salvato', err); }
  }
  if (out.length) { d.up(p => ({ ...p, video: [...(p.video || []), ...out] })); toast(out.length === 1 ? 'Video aggiunto' : out.length + ' video aggiunti'); }
}
function VideoIn({ fotoRef, vref, dove, onVideos, cls, s = 20, testo }) {
  const inp = useRef();
  useEffect(() => { const f = fotoRef && fotoRef.current; if (f) f._vid = inp.current; return () => { if (f && f._vid === inp.current) f._vid = null; }; });
  const got = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; if (onVideos) onVideos(fs); else salvaVideoRif(fs, vref, dove); };
  return html`<button type="button" class=${cls} aria-label="Registra un video" title="Registra un video" onClick=${() => camOpen(inp.current)}><${Icon} n="video" s=${s} />${testo ? ' ' + testo : ''}</button>
    <input ref=${inp} type="file" accept="video/*" capture="environment" hidden onClick=${e => e.stopPropagation()} onChange=${got} />`;
}
function VideoRif({ vref }) { const d = vDest(); return d ? html`<${VideoList} rec=${d.rec()} field="video" up=${d.up} ref=${vref} />` : null; }
function VideoPlayer({ url, nome, onClose }) {
  useBackClose(onClose);
  return html`<div class="ov vid-ov" role="dialog" aria-label=${nome} onClick=${onClose}>
    <video src=${url} controls autoplay playsinline onClick=${e => e.stopPropagation()}></video>
    <button class="vw-x" aria-label="Chiudi" onClick=${onClose}>×</button></div>`;
}
// campi senza segnaposto: uno spazio come segnaposto, così l'etichetta resta dentro il campo vuoto (Rilievo: Campo)
function fldSegnaposto() {
  let t = 0;
  const sel = '.fld > input:not([placeholder]), .fld > input[placeholder=""], .fld > textarea:not([placeholder]), .fld > textarea[placeholder=""], .fld .mic-wrap textarea:not([placeholder]), .fld .mic-wrap textarea[placeholder=""]';
  const run = () => { t = 0; document.querySelectorAll(sel).forEach(el => el.setAttribute('placeholder', ' ')); };
  new MutationObserver(() => { if (!t) t = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true });
  run();
}

/* ---------------- tag delle note ----------------
   Un tag è un testo breve. Quelli già usati in qualunque attività (campi "tag…") vengono proposti. */
function collectTags(o, cnt = {}) {
  if (Array.isArray(o)) o.forEach(x => collectTags(x, cnt));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
    if (/^tag/.test(k) && Array.isArray(v)) v.forEach(t => { if (typeof t === 'string' && t.trim()) { const key = t.trim(); cnt[key] = (cnt[key] || 0) + 1; } });
    else if (v && typeof v === 'object') collectTags(v, cnt);
  }
  return cnt;
}
// colore del tag: gli 8 token --tag-1 … --tag-8 di Rilievo (toni smorzati, lontani dai colori di stato e dei tipi).
// Ogni tag ha il suo colore: si parte dal nome e, se il colore è già preso da un altro tag, si passa al successivo;
// oltre gli 8 tag i colori si ripetono (sempre dentro la tavolozza).
const TAG_PAL = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `var(--tag-${i})`);
let _tagCol = {};
const tagHash = t => { let h = 2166136261; for (const ch of String(t).toLowerCase()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
function setTagList(list) {
  const used = new Set(); _tagCol = {};
  [...list].sort((a, b) => a.localeCompare(b, 'it')).forEach(t => {
    let k = tagHash(t) % TAG_PAL.length, n = 0;
    while (used.has(k) && n < TAG_PAL.length) { k = (k + 1) % TAG_PAL.length; n++; }
    if (n < TAG_PAL.length) used.add(k); else k = tagHash(t) % TAG_PAL.length;
    _tagCol[t.toLowerCase()] = TAG_PAL[k];
  });
}
function tagColor(t) { return _tagCol[String(t).toLowerCase()] || TAG_PAL[tagHash(t) % TAG_PAL.length]; }
const tagStyle = (t, on) => { const c = tagColor(t); return on ? `background:color-mix(in srgb, ${c} 75%, #000);color:var(--on-dark)` : `background:color-mix(in srgb, ${c} 16%, var(--card));color:${c}`; };
async function knownTags() { const cnt = collectTags(await DB.all()); const L = Object.keys(cnt); setTagList(L); return L.sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b, 'it')); }
// fissi: tag proposti sempre per primi (i capitoli del report HSE)
function TagPicker({ tags = [], set, label = 'Tag', fissi = [] }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [known, setKnown] = useState([]);
  useEffect(() => { if (open) knownTags().then(setKnown); }, [open]);
  const has = t => tags.some(x => x.toLowerCase() === t.toLowerCase());
  const addT = t => { t = (t || '').trim().replace(/^#/, ''); if (!t || has(t)) { setQ(''); return; } if (!known.some(x => x.toLowerCase() === t.toLowerCase())) { const L = [...known, t]; setKnown(L); setTagList(L); } set([...tags, t]); setQ(''); };
  const qq = q.trim().toLowerCase(), isF = t => fissi.some(f => f.toLowerCase() === t.toLowerCase());
  const fis = fissi.filter(t => !has(t) && (!qq || t.toLowerCase().includes(qq)));
  const sugg = known.filter(t => !has(t) && !isF(t) && (!qq || t.toLowerCase().includes(qq))).slice(0, 12);
  const nuovo = q.trim() && !known.some(t => t.toLowerCase() === qq) && !isF(q.trim()) && !has(q.trim());
  return html`<div class="tags">
    <div class="tags-row">${tags.map(t => html`<span class="tag" key=${t} style=${tagStyle(t)}>#${t}<button aria-label=${'Togli il tag ' + t} onClick=${() => set(tags.filter(x => x !== t))}>×</button></span>`)}
      <button class="tag add" onClick=${() => setOpen(o => !o)}>${open ? 'Chiudi' : '+ ' + label}</button></div>
    ${open && html`<div class="tags-pick">
      <input class="inp" value=${q} placeholder="Scrivi un tag o scegline uno" onInput=${e => setQ(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); addT(q); } }} />
      ${fis.length > 0 && html`<div class="tags-row mb-2">${fis.map(t => html`<button class="tag sugg" key=${t} style=${'color:' + tagColor(t)} onClick=${() => addT(t)}>#${t}</button>`)}</div>`}
      <div class="tags-row">${nuovo && html`<button class="tag new" onClick=${() => addT(q)}>Crea «${q.trim()}»</button>`}
        ${sugg.map(t => html`<button class="tag sugg" key=${t} style=${'color:' + tagColor(t)} onClick=${() => addT(t)}>#${t}</button>`)}
        ${!sugg.length && !fis.length && !nuovo && html`<span class="lock">${known.length ? 'Nessun altro tag' : 'Ancora nessun tag: scrivine uno'}</span>`}</div></div>`}
  </div>`;
}

/* ---------------- componenti dello stile "Essenziale" ---------------- */
// Titolo grande: occhiello, titolo, sottotitolo e pulsanti a destra. cls "top" = nascosto su tablet in orizzontale (c'è la barra superiore)
function LargeTitle({ eye, title, sub, acts, top }) {
  return html`<div class=${'lt' + (top ? ' top' : '')}><div class="lt-row"><div>
    ${eye && html`<div class="lt-eye">${eye}</div>`}<div class="lt-title">${title}</div>${sub && html`<div class="lt-sub">${sub}</div>`}</div>
    ${acts && html`<div class="lt-acts">${acts}</div>`}</div></div>`;
}
// Intestazione delle schede di dettaglio (stessa sul telefono e nel pannello affiancato)
function DetailHead({ eye, title, sub, saved, onClose, conclusa }) {
  return html`<div class="dh"><div>
      <div class="lt-eye">${eye}${conclusa && ' · Conclusa'}${saved !== undefined && html` · <span class="saved">${saved ? 'Salvato' : 'Salvataggio…'}</span>`}</div>
      <div class="dh-title">${title}</div>${sub && html`<div class="dh-sub">${sub}</div>`}
      ${conclusa && html`<div class="dh-sub">Conclusa il ${fmtD(conclusa.il)}${conclusa.motivo ? ' · ' + conclusa.motivo : ''}${(conclusa.mancanze || []).length ? ' · ' + conclusa.mancanze.join(', ') : ''}</div>`}</div>
    ${onClose && html`<button class="btn-icon" aria-label="Chiudi" onClick=${onClose}><${Icon} n="x" s=${18} /></button>`}</div>`;
}
// Anello di avanzamento in SVG (p da 0 a 1)
function Ring({ p = 0, size = 96, w = 9, color = 'var(--blue)', track, children }) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, p || 0));
  return html`<svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} style="transform:rotate(-90deg);display:block" aria-hidden="true">
    <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" style=${'stroke:' + (track || `color-mix(in srgb, ${color} 14%, transparent)`)} stroke-width=${w} />
    ${v > 0 && html`<circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" style=${'stroke:' + color} stroke-width=${w} stroke-linecap="round" stroke-dasharray=${`${c * v} ${c}`} />`}${children}</svg>`;
}
function Toggle({ on, set, label }) {
  return html`<button class=${'tgl' + (on ? ' on' : '')} role="switch" aria-checked=${!!on} aria-label=${label} onClick=${() => set(!on)}></button>`;
}
function Stepper({ n, dec, inc, label, min = 0 }) {
  return html`<div class="stp" role="group" aria-label=${label}>
    <button aria-label="Togli" disabled=${n <= min} onClick=${dec}>−</button><b>${n}</b><button aria-label="Aggiungi" onClick=${inc}>+</button></div>`;
}
// Barra azioni in fondo alla scheda: 1 secondario + 1 primario
// Schede di un'attività (Anagrafica, contenuto, Firme). Nembo ricorda l'ultima aperta per ogni tipo;
// la ricerca porta alla scheda giusta con l'evento nembo-goto ("tab:chiave" oppure l'id di un elemento, tramite i prefissi di map).
function useSchede(type, keys, isNew, map = {}) {
  const [t, setT] = useState(() => {
    if (isNew) return keys[0];
    try { const v = localStorage.getItem('nembo_tab_' + type); if (keys.includes(v)) return v; } catch (e) { /* senza memoria */ }
    return keys[1] || keys[0];
  });
  const set = k => { setT(k); try { localStorage.setItem('nembo_tab_' + type, k); } catch (e) { /* senza memoria */ } };
  useEffect(() => {
    const h = e => { const a = String(e.detail || ''); const k = a.startsWith('tab:') ? a.slice(4) : (Object.entries(map).find(([p]) => a.startsWith(p)) || [])[1]; if (k && keys.includes(k)) setT(k); };
    addEventListener('nembo-goto', h); return () => removeEventListener('nembo-goto', h);
  }, [keys.join()]);
  return [keys.includes(t) ? t : keys[0], set];
}
function Schede({ tabs, value, set }) {
  const ref = useRef();
  // cambio scheda: il contenuto nuovo entra dal lato verso cui si va (anche con lo scorrimento)
  const pick = k => {
    if (k === value) return;
    const c = ref.current && ref.current.closest('.content'), i = tabs.findIndex(x => x.k === value), j = tabs.findIndex(x => x.k === k);
    if (c) { c.classList.remove('sl-l', 'sl-r'); void c.offsetWidth; c.classList.add(j > i ? 'sl-l' : 'sl-r'); clearTimeout(c._sl); c._sl = setTimeout(() => c.classList.remove('sl-l', 'sl-r'), 400); }
    set(k); if (c) c.scrollTop = 0;
  };
  // scorrimento laterale sul contenuto: passa alla scheda accanto (non su campi, planimetrie, fogli o elenchi che scorrono di lato)
  const st = useRef(); st.current = { tabs, value, pick };
  useEffect(() => {
    const c = ref.current && ref.current.closest('.content'); if (!c) return;
    let p0 = null;
    const no = el => !!el.closest('input, textarea, select, canvas, .seg, .pills, .vs-filter, .tags-pick, .photos, .sheet-ov, [data-noswipe]');
    const down = e => { p0 = e.touches.length === 1 && !no(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; };
    const end = e => {
      if (!p0) return; const t = e.changedTouches[0], dx = t.clientX - p0.x, dy = t.clientY - p0.y, dt = Date.now() - p0.t; p0 = null;
      if (dt > 700 || Math.abs(dx) < 70 || Math.abs(dx) < 1.8 * Math.abs(dy)) return;
      const { tabs: T, value: v, pick: pk } = st.current; const i = T.findIndex(x => x.k === v), j = i + (dx < 0 ? 1 : -1);
      if (i >= 0 && j >= 0 && j < T.length) pk(T[j].k);
    };
    c.addEventListener('touchstart', down, { passive: true }); c.addEventListener('touchend', end, { passive: true });
    return () => { c.removeEventListener('touchstart', down); c.removeEventListener('touchend', end); };
  }, []);

  return html`<div class="seg schede" ref=${ref} role="tablist">${tabs.map(x => html`<button key=${x.k} role="tab" aria-selected=${value === x.k} class=${value === x.k ? 'on' : ''} onClick=${() => pick(x.k)}>
    ${x.l}${x.n > 0 && html`<small class="sch-n">${x.n}</small>`}</button>`)}</div>`;
}
// tasto OneDrive per la barra azioni della scheda Anagrafica
function OdBtn({ r, settings }) {
  return html`<button class="btn pri" onClick=${() => OD.account ? odSync([r], settings) : sendToOneDrive(r, settings)}><${Icon} n="share" s=${20} /> ${OD.account ? 'Carica su OneDrive' : 'Invia a OneDrive'}</button>`;
}
function ActionBar({ children }) { return html`<div class="abar">${children}</div>`; }
/* Barra in basso delle attività, uguale ovunque: a sinistra uno strumento (planimetria, fotocamera…),
   al centro l'azione principale, a destra «Opzioni» con tutte le azioni dell'attività raggruppate.
   gruppi: [[titolo, [{ ic, l, s, fn, danger, hide }]]] */
function BarraAtt({ left, center, gruppi, r, settings }) {
  const [o, setO] = useState(false);
  // il foglio è fuori dalla barra: la barra ha un filtro di sfondo che farebbe da riferimento per position: fixed
  return html`<${ActionBar}>${left || null}${center}
    <button class="btn-icon lg" aria-label="Opzioni" title="Opzioni" onClick=${() => setO(true)}><${Icon} n="more" s=${24} w=${3} /></button><//>
    ${o && html`<${OpzioniSheet} gruppi=${gruppi} r=${r} settings=${settings} onClose=${() => setO(false)} />`}`;
}
function OpzioniSheet({ gruppi, r, settings, onClose }) {
  useBackClose(onClose);
  const [riep, setRiep] = useState(false);
  // il riepilogo via email e l'email al cliente ci sono in tutte le attività
  const cli = r && typeof clienteDi === 'function' ? clienteDi(r.cliente) : null;
  const condividi = r ? [r.type !== 'firme' && { ic: 'mail', l: 'Riepilogo via email', s: 'Valutazioni e foto da inviare per email', fn: () => setRiep(true), keep: true },
    cli && cli.mail && (cli.mailA || cli.email) && { ic: 'share', l: 'Email al cliente', s: (cli.mailA || cli.email), fn: () => mailCliente(r, settings) }] : [];
  const G = [['Condividi', condividi], ...gruppi].map(([t, L]) => [t, (L || []).filter(x => x && !x.hide)]).filter(([, L]) => L.length);
  if (riep) return html`<${RiepilogoSheet} r=${r} settings=${settings} onClose=${() => { setRiep(false); onClose(); }} />`;
  const run = x => { if (x.keep) { x.fn(); return; } onClose(); setTimeout(x.fn, 80); };
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && onClose()}>
    <div class="sheet" role="dialog" aria-label="Opzioni dell'attività">
      <div class="sheet-grab"></div>
      <div class="sheet-nav"><button class="btn link" onClick=${onClose}>Chiudi</button><b>Opzioni</b><span></span></div>
      <div class="sheet-body">${G.map(([t, L], gi) => html`<div key=${t}>
        <div class="sec-h" style=${gi ? '' : 'margin-top:4px'}><h3>${t}</h3></div>
        <div class="opz">${L.map((x, i) => html`<button key=${i} class=${'opz-it' + (x.danger ? ' danger' : '')} disabled=${x.disabled} onClick=${() => run(x)}>
          <span class="opz-ic"><${Icon} n=${x.ic || 'file'} s=${19} /></span><span class="t"><b>${x.l}</b>${x.s && html`<small>${x.s}</small>`}</span></button>`)}</div></div>`)}
      </div></div></div>`;
}
// voci di archivio comuni: foglio firme, ZIP, elimina
function opzArchivio({ r, settings, onDelete, firme, elimina = 'Elimina', up }) {
  const concludi = up && (r.conclusa
    ? { ic: 'undo', l: 'Riapri l’attività', s: 'Conclusa il ' + fmtD(r.conclusa.il) + (r.conclusa.motivo ? ' · ' + r.conclusa.motivo : ''), fn: () => { if (confirm('Riaprire l’attività? Tornerà tra quelle da completare se manca qualcosa.')) { up({ conclusa: null }); toast('Attività riaperta'); } } }
    : { ic: 'check', l: 'Concludi l’attività', s: 'Anche con manufatti non visionati o foto mancanti', fn: async () => {
      const mancanze = mancanzeDi(r); const x = await askConcludi({ mancanze });
      if (x) { up({ conclusa: { il: today(), motivo: x.motivo, mancanze } }); toast('Attività conclusa'); } } });
  return ['Archivio', [
    concludi,
    firme && { ic: 'sign', l: 'Prepara il foglio firme', s: 'Con i dati dell’attività e l’elenco di campioni o manufatti', fn: firme },
    { ic: 'archive', l: 'Salva tutto in un file ZIP', fn: () => exportRecords([r], settings) },
    { ic: 'trash', l: elimina, danger: true, fn: () => onDelete(r) }]];
}
const scrollToId = id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
// Foto rapida dalla riga dell'elenco (segnaposto rosso "manca la foto")
function QuickPhoto({ onAdd, label = 'Scatta la foto' }) {
  const inp = useRef(); const [busy, setBusy] = useState(false);
  const pick = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    setBusy(true); try { await onAdd([await saveImage(f)]); } catch (err) { fail('Foto non salvata', err); } setBusy(false);
  };
  return html`<button class="ph-miss" aria-label=${label} onClick=${e => { e.stopPropagation(); camOpen(inp.current); }}>
    ${busy ? html`<div class="spin" style="border-color:var(--sep);border-top-color:var(--danger)" />` : html`<${Icon} n="camera" s=${20} />`}
    <input ref=${inp} type="file" accept="image/*" capture="environment" hidden onClick=${e => e.stopPropagation()} onChange=${pick} /></button>`;
}
function Thumb44({ id, dot }) {
  const u = useThumbUrl(id);
  return html`<span class="thumb44">${u && html`<img src=${u} alt="" loading="lazy" decoding="async" />`}${dot && html`<i class="md" style=${'background:' + dot}></i>`}</span>`;
}


