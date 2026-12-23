/* OneDrive tramite Microsoft Graph.
   Permesso delegato Files.ReadWrite.AppFolder: l'app legge e scrive solo nella propria cartella
   (OneDrive › App › nome registrato in Entra ID per questa app). Non vede il resto del OneDrive e non cancella nulla.
   - cartelle leggibili per attività: "Carica su OneDrive" (foto, PDF, dati.json)
   - cartella _nembo/: copia per la sincronizzazione tra dispositivi (vedi sync.js) */

const OD = (() => {
  const SCOPES = ['User.Read', 'Files.ReadWrite.AppFolder'];
  const ROOT = 'https://graph.microsoft.com/v1.0/me/drive/special/approot';
  const MAX_SIZE = 60 * 1048576;
  const BACKUP_DIR = '_nembo/backup/', BACKUP_MAX = 2048 * 1048576; // i backup ZIP completi superano facilmente i 60 MB
  let pca = null, account = null, initP = null, cfgKey = '', lastError = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(f => f());

  const isGuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v || '');
  const configured = s => !!s && isGuid(s.msClientId) && isGuid(s.msTenantId);
  const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');

  function init(s) {
    if (!configured(s) || !window.msal) return Promise.resolve(null);
    const key = s.msClientId + '|' + s.msTenantId;
    if (initP && cfgKey === key) return initP;
    cfgKey = key; account = null;
    initP = (async () => {
      pca = new msal.PublicClientApplication({
        auth: { clientId: s.msClientId, authority: 'https://login.microsoftonline.com/' + s.msTenantId, redirectUri: redirectUri(), navigateToLoginRequestUrl: false },
        cache: { cacheLocation: 'localStorage' },
      });
      await pca.initialize();
      try {
        const r = await pca.handleRedirectPromise();
        if (r && r.account) account = r.account;
      } catch (e) { lastError = describe(e); }
      if (!account) account = pca.getAllAccounts()[0] || null;
      emit();
      return account;
    })();
    return initP;
  }

  function describe(e) {
    const m = (e && (e.errorMessage || e.message)) || String(e);
    if (/AADSTS65001|consent/i.test(m)) return 'Serve il consenso amministratore per l\'app: chiedi all\'IT di concederlo.';
    if (/AADSTS50011|redirect/i.test(m)) return 'L\'indirizzo dell\'app non corrisponde all\'URI di reindirizzamento registrato.';
    if (/AADSTS50105|assigned/i.test(m)) return 'Il tuo utente non è abilitato a questa app.';
    return m.split('\n')[0].slice(0, 200);
  }

  async function login() { lastError = null; await pca.loginRedirect({ scopes: SCOPES, prompt: 'select_account' }); }
  async function logout() {
    const a = account; account = null; emit();
    try { await pca.logoutRedirect({ account: a, postLogoutRedirectUri: redirectUri() }); } catch (e) { console.warn(e); }
  }
  // silent: per la sincronizzazione automatica, mai una pagina di accesso non richiesta
  async function token(opt = {}) {
    if (!account) throw new Error('non sei collegato a OneDrive (Impostazioni → OneDrive → Accedi)');
    try { return (await pca.acquireTokenSilent({ scopes: SCOPES, account })).accessToken; }
    catch (e) {
      // Oltre a "serve interazione", su Chrome Android il rinnovo silenzioso avviene in un iframe nascosto
      // che spesso va in timeout o viene bloccato: anche in quei casi serve un nuovo accesso.
      const code = (e && (e.errorCode || e.code)) || '';
      const needLogin = (window.msal && e instanceof msal.InteractionRequiredAuthError)
        || /monitor_window_timeout|timed_out|iframe|no_tokens_found|login_required|consent_required|interaction_required/i.test(code + ' ' + (e && e.message));
      if (needLogin && opt.silent) { const err = new Error('accesso a Microsoft da rinnovare'); err.code = 'LOGIN'; throw err; }
      if (needLogin) {
        toast('Sessione Microsoft scaduta: ti riporto alla pagina di accesso, poi ripeti il caricamento');
        await pca.acquireTokenRedirect({ scopes: SCOPES, account });
      }
      const err = new Error(describe(e)); err.code = code || (e && e.name) || '';
      throw err;
    }
  }

  // ---- controlli sui file ----
  async function sniff(blob) {
    const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png';
    // video degli appunti (v57): MP4/MOV (box «ftyp») e WebM
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return String.fromCharCode(...b.slice(8, 10)) === 'qt' ? 'video/quicktime' : 'video/mp4';
    if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return 'video/webm';
    return null;
  }
  const EXT = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'application/json': '.json',
    [XLSX_MIME]: '.xlsx', [DOCX_MIME]: '.docx',
    'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };
  const OFFICE = new Set([XLSX_MIME, DOCX_MIME]);
  // ogni segmento del percorso: niente separatori, niente "..", niente caratteri vietati da OneDrive
  function cleanSegment(s) {
    let x = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\\/:*?"<>|#%\u0000-\u001f]+/g, '_').replace(/\s+/g, '_').replace(/^[.\s_]+|[.\s]+$/g, '');
    x = x.replace(/\.{2,}/g, '.').slice(0, 80);
    return x || 'file';
  }
  function buildPath(segments, type) {
    const segs = segments.map(cleanSegment);
    let last = segs.pop().replace(/\.[a-z0-9]{1,5}$/i, '');
    segs.push(last + EXT[type]);
    return segs.map(encodeURIComponent).join('/');
  }

  // Tempo massimo di una richiesta (v64): con poco campo una richiesta può restare appesa senza errore.
  // 30 s per la risposta più il tempo per inviare il corpo a 32 KB/s (connessione molto lenta).
  async function gFetch1(url, opt) {
    const b = opt.body, size = b && b.size != null ? b.size : (typeof b === 'string' ? b.length : 0);
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 30000 + Math.ceil(size / 32768) * 1000);
    try { return await fetch(url, { ...opt, signal: ac.signal }); }
    catch (e) {
      if (ac.signal.aborted) { const err = new Error('la rete non risponde, tempo scaduto'); err.code = 'TIMEOUT'; throw err; }
      throw e;
    } finally { clearTimeout(tm); }
  }
  /* S-01 (v70): OneDrive risponde 429 (troppe richieste) o 5xx quando è sotto carico, e con la rete del telefono
     una richiesta può cadere a metà. Prima bastava una risposta così per fermare tutta la sincronizzazione;
     ora si riprova fino a 3 volte, aspettando quanto chiede OneDrive (Retry-After, al massimo 30 s). */
  const RIPROVA = new Set([429, 500, 502, 503, 504]);
  async function gFetch(url, opt = {}) {
    for (let n = 1; ; n++) {
      let r;
      try { r = await gFetch1(url, opt); }
      catch (e) { if (e.code === 'TIMEOUT' || n >= 3 || !navigator.onLine) throw e; await new Promise(res => setTimeout(res, 2000 * n)); continue; }
      if (!RIPROVA.has(r.status) || n >= 3) return r;
      const ra = parseInt(r.headers.get('Retry-After'), 10);
      await new Promise(res => setTimeout(res, Math.min(30, ra > 0 ? ra : 2 * n * n) * 1000));
    }
  }
  // Con più invii insieme due file possono creare la stessa cartella nello stesso momento: Graph risponde 409, si riprova una volta.
  async function gFetch409(url, opt) {
    const r = await gFetch(url, opt);
    if (r.status !== 409) return r;
    await new Promise(res => setTimeout(res, 700));
    return gFetch(url, opt);
  }

  async function gErr(r) {
    let msg = r.status + ' ' + r.statusText, gcode = '';
    try { const j = await r.json(); if (j.error) { gcode = j.error.code || ''; msg = (j.error.message || msg); } } catch (e) {}
    if (r.status === 401) msg = 'autorizzazione scaduta, accedi di nuovo';
    if (r.status === 403) msg = 'accesso negato alla cartella dell\'app (' + msg + ')';
    const err = new Error(msg); err.code = 'HTTP ' + r.status + (gcode ? ' · ' + gcode : '');
    return err;
  }

  // Unico punto di scrittura: sempre sotto la cartella dell'app
  async function upload(segments, blob, { type, replace }) {
    if (!EXT[type]) throw new Error('tipo di file non ammesso');
    if (OFFICE.has(type)) {
      // i file Office sono archivi ZIP: controllo la firma PK
      const b = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
      if (!(b[0] === 0x50 && b[1] === 0x4B && b[2] === 3 && b[3] === 4)) throw new Error('il contenuto non corrisponde a un file ' + EXT[type]);
    } else if (type !== 'application/json') {
      const real = await sniff(blob);
      if (real !== type) throw new Error('il contenuto non corrisponde a un file ' + EXT[type]);
    }
    if (/^video\//.test(type) ? blob.size > VIDEO_MAX_MB * 1048576 : blob.size > MAX_SIZE) throw new Error(/^video\//.test(type) ? 'video oltre ' + Math.round(VIDEO_MAX_MB / 1024) + ' GB' : 'file oltre 60 MB');
    const path = buildPath(segments, type);
    const conflict = replace ? 'replace' : 'rename';
    const t = await token();
    if (blob.size <= 4 * 1048576) {
      const r = await gFetch409(`${ROOT}:/${path}:/content?@microsoft.graph.conflictBehavior=${conflict}`, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + t, 'Content-Type': type }, body: blob,
      });
      if (!r.ok) throw await gErr(r);
      return { path: decodeURIComponent(path), item: await r.json() };
    }
    const s = await gFetch409(`${ROOT}:/${path}:/createUploadSession`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': conflict } }),
    });
    if (!s.ok) throw await gErr(s);
    const { uploadUrl } = await s.json();
    if (!/^https:\/\/[a-z0-9.-]+\.(sharepoint\.com|microsoft\.com)\//i.test(uploadUrl)) throw new Error('indirizzo di caricamento inatteso');
    const CH = 10 * 327680; // multiplo di 320 KiB
    for (let o = 0; o < blob.size; o += CH) {
      const end = Math.min(o + CH, blob.size);
      const r = await gFetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${o}-${end - 1}/${blob.size}` }, body: blob.slice(o, end) });
      if (!r.ok && r.status !== 202) throw await gErr(r);
      if (end === blob.size) return { path: decodeURIComponent(path), item: await r.json() };
    }
  }

  /* ---- sincronizzazione: solo sotto _nembo/ della cartella dell'app ---- */
  const SYNC = '_nembo/';
  const okSync = p => typeof p === 'string' && p.startsWith(SYNC) && !p.includes('..') && /^[\w\-./]+$/.test(p);
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  // opt.onProgress(inviati, totale): avanzamento dei file grandi (backup)
  /* opt.solo (v71): scrittura condizionata. Con un eTag il file si sostituisce solo se su OneDrive è ancora quello;
     con null si crea solo se non c'è. Altrimenti errore con code 'CAMBIATO' e su OneDrive non cambia nulla. */
  let _senzaCond = false; // il browser non lascia passare If-Match: si rilegge l'eTag subito prima di scrivere
  const cambiato = () => Object.assign(new Error('il file è cambiato su OneDrive'), { code: 'CAMBIATO' });
  async function etagDi(path) {
    const r = await gFetch(`${ROOT}:/${enc(path)}?$select=eTag`, { headers: { Authorization: 'Bearer ' + await OD.token({ silent: true }) } });
    if (r.status === 404) return null;
    if (!r.ok) throw await gErr(r);
    return (await r.json()).eTag || null;
  }
  async function putSolo(path, blob, type, solo) {
    if (solo && !_senzaCond) {
      try { return await putRaw(path, blob, type, { solo }); }
      catch (e) { if (!(e instanceof TypeError) || !navigator.onLine) throw e; }
      if (await etagDi(path) !== solo) throw cambiato();
      const item = await putRaw(path, blob, type); _senzaCond = true; return item;
    }
    if (solo) { if (await etagDi(path) !== solo) throw cambiato(); return putRaw(path, blob, type); }
    return putRaw(path, blob, type, { solo: null });
  }
  async function putRaw(path, blob, type, opt = {}) {
    if (!okSync(path)) throw new Error('percorso non ammesso');
    const max = path.startsWith(BACKUP_DIR) ? BACKUP_MAX : MAX_SIZE;
    if (blob.size > max) throw new Error('file oltre ' + Math.round(max / 1048576) + ' MB');
    const t = await OD.token({ silent: true });
    const cond = opt.solo !== undefined, modo = cond && opt.solo === null ? 'fail' : 'replace', seCond = opt.solo ? { 'If-Match': opt.solo } : {};
    const errore = async r => cond && (r.status === 412 || r.status === 409) ? cambiato() : gErr(r);
    if (blob.size <= 4 * 1048576) {
      const r = await gFetch409(`${ROOT}:/${enc(path)}:/content?@microsoft.graph.conflictBehavior=${modo}`, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + t, 'Content-Type': type || 'application/octet-stream', ...seCond }, body: blob });
      if (!r.ok) throw await errore(r);
      return r.json();
    }
    const s = await gFetch409(`${ROOT}:/${enc(path)}:/createUploadSession`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...seCond },
      body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': modo } }) });
    if (!s.ok) throw await errore(s);
    const { uploadUrl } = await s.json();
    if (!/^https:\/\/[a-z0-9.-]+\.(sharepoint\.com|microsoft\.com)\//i.test(uploadUrl)) throw new Error('indirizzo di caricamento inatteso');
    const CH = 10 * 327680;
    for (let o = 0; o < blob.size; o += CH) {
      const end = Math.min(o + CH, blob.size);
      const r = await gFetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${o}-${end - 1}/${blob.size}` }, body: blob.slice(o, end) });
      if (!r.ok && r.status !== 202) throw await errore(r);
      if (opt.onProgress) opt.onProgress(end, blob.size);
      if (end === blob.size) return r.json();
    }
  }
  // elenco dei file di una cartella: [{ name, size, lastModifiedDateTime }]; cartella assente = []
  async function list(dir) {
    if (!okSync(dir)) throw new Error('percorso non ammesso');
    return elenco(dir);
  }
  // come list, ma anche per le cartelle leggibili delle attività: solo lettura, dentro la cartella dell'app (v68)
  async function elenco(dir) {
    if (typeof dir !== 'string' || dir.includes('..')) throw new Error('percorso non ammesso');
    const t = await OD.token({ silent: true });
    let url = `${ROOT}:/${enc(dir.replace(/\/$/, ''))}:/children?$select=name,size,lastModifiedDateTime,eTag&$top=999`;
    const out = [];
    while (url) {
      const r = await gFetch(url, { headers: { Authorization: 'Bearer ' + t } });
      if (r.status === 404) return out;
      if (!r.ok) throw await gErr(r);
      const j = await r.json(); out.push(...(j.value || []));
      url = j['@odata.nextLink'] && j['@odata.nextLink'].startsWith('https://graph.microsoft.com/') ? j['@odata.nextLink'] : null;
    }
    return out;
  }
  // contenuto di un file (null se non esiste): prima l'indirizzo di scaricamento, poi il file senza credenziali
  async function getRaw(path) {
    if (!okSync(path)) throw new Error('percorso non ammesso');
    const t = await OD.token({ silent: true });
    const r = await gFetch(`${ROOT}:/${enc(path)}`, { headers: { Authorization: 'Bearer ' + t } });
    if (r.status === 404) return null;
    if (!r.ok) throw await gErr(r);
    const meta = await r.json();
    const dl = meta['@microsoft.graph.downloadUrl'];
    if (!dl || !/^https:\/\/[a-z0-9.-]+\.(sharepoint\.com|microsoft\.com|live\.com|1drv\.com)\//i.test(dl)) throw new Error('indirizzo di scaricamento inatteso');
    const d = await gFetch(dl);
    if (!d.ok) throw await gErr(d);
    return d.blob();
  }

  async function me() {
    const r = await gFetch('https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName', { headers: { Authorization: 'Bearer ' + await token() } });
    if (!r.ok) throw await gErr(r);
    return r.json();
  }

  // percorso finale di un file (segmenti ripuliti ed estensione dal tipo): serve ai controlli prima del caricamento (v68)
  const percorso = (segments, type) => decodeURIComponent(buildPath(segments, type));
  /* Rinomina una cartella delle attività (v69), solo al primo livello della cartella dell'app.
     Restituisce il nome nuovo; se la cartella non c'è ancora, il nome nuovo vale da subito;
     se il nome nuovo è già usato da un'altra cartella (409) restituisce null e resta quella di prima. */
  async function rinomina(da, a) {
    const x = cleanSegment(da), y = cleanSegment(a);
    if (x === y) return y;
    const t = await token({ silent: true });
    const r = await gFetch(`${ROOT}:/${encodeURIComponent(x)}`, {
      method: 'PATCH', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: y }) });
    if (r.status === 404) return y;
    if (r.status === 409) return null;
    if (!r.ok) throw await gErr(r);
    return y;
  }
  return {
    configured, init, login, logout, token, upload, me, sniff, putRaw, putSolo, list, getRaw, elenco, percorso, rinomina, pulisci: cleanSegment,
    get account() { return account; },
    get error() { return lastError; },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
  };
})();

/* Copie su OneDrive (v68): prima di caricare una foto o un allegato si guarda se nella cartella c'è già un file con
   lo stesso nome e la stessa dimensione. Succede quando un caricamento arriva a destinazione ma la risposta si perde
   (rete debole): il registro od_sent non viene scritto e al giro dopo OneDrive, che rinomina invece di sostituire,
   ne farebbe una seconda copia «… 1». L'elenco di ogni cartella si chiede una volta sola per invio. */
function odElenchiCache() {
  const m = new Map();
  return dir => {
    if (!m.has(dir)) m.set(dir, OD.elenco(dir).then(l => new Map(l.map(f => [f.name, f.size]))).catch(() => new Map()));
    return m.get(dir);
  };
}
/* Nome del file nella cartella (v69). Stesso nome e stesso peso: è già su OneDrive, non si ricarica.
   Stesso nome ma contenuto diverso (foto sostituita, planimetria annotata di nuovo, versione di un altro dispositivo):
   il file nuovo prende «_rev1», «_rev2»… accanto a quello di prima, che non si tocca. Niente più copie «… 1» di OneDrive.
   Il nome scelto si segna subito nell'elenco, così due invii in parallelo non prendono lo stesso. */
async function odNomeRev(leggi, segs, type, size) {
  try {
    const path = OD.percorso(segs, type);
    const i = path.lastIndexOf('/'); if (i < 0) return { segs, gia: null };
    const dir = path.slice(0, i), file = path.slice(i + 1);
    const m = await leggi(dir);
    const p = file.lastIndexOf('.'), base = p > 0 ? file.slice(0, p) : file;
    for (let n = 0; n < 100; n++) {
      const cand = n ? base.slice(0, 72) + '_rev' + n : base;
      const nome = OD.percorso([cand], type);
      if (!m.has(nome)) { m.set(nome, size); return { segs: [...segs.slice(0, -1), cand], gia: null }; }
      if (m.get(nome) === size) return { segs, gia: dir + '/' + nome };
    }
  } catch (e) { console.warn('nome su OneDrive', e); }
  return { segs, gia: null };
}

/* ---------------- una cartella per attività, uguale su tutti i dispositivi (v69) ----------------
   _nembo/cartelle.json: { app, kind: 'cartelle', version, cartelle: { [id attività]: nome della cartella } }.
   Prima ogni dispositivo sceglieva il nome per conto suo (od_folders, solo in locale): se sul PC l'attività aveva
   già cliente e sito, nasceva una seconda cartella. Ora il nome si legge da qui; quello di OneDrive vince su quello
   del dispositivo, e i nomi che OneDrive non conosce ancora si aggiungono. Una copia nata da un conflitto
   (copiaDi) usa la cartella dell'originale. Se cambiano codice, cliente o sito la cartella si rinomina. */
const OD_CARTELLE = '_nembo/cartelle.json';
const cartellaOk = v => typeof v === 'string' && v.length > 0 && v.length <= 160 && !/[\\/]|\.\./.test(v);
// P-01 (v70): la copia di OneDrive vale 60 s, così il caricamento subito non la rilegge a ogni salvataggio;
// «Invia a OneDrive» la rilegge sempre (fresca)
let _odCartCache = null;
async function odCartelleCarica(opt = {}) {
  const loc = (await DB.get('od_folders')) || {};
  let rem = null;
  if (!opt.fresca && _odCartCache && Date.now() - _odCartCache.t < 60000) rem = { ..._odCartCache.rem };
  else if (OD.account && navigator.onLine) {
    try {
      const b = await OD.getRaw(OD_CARTELLE);
      if (b) { const j = JSON.parse(await b.text()); if (isObj(j) && j.app === 'nembo' && isObj(j.cartelle)) rem = j.cartelle; }
      else rem = {};
      if (rem) _odCartCache = { t: Date.now(), rem: { ...rem } };
    } catch (e) { console.warn('cartelle su OneDrive', e); }
  }
  const map = {}; let cambiato = false;
  for (const [id, v] of Object.entries(rem || {})) if (cartellaOk(v)) map[id] = v;
  for (const [id, v] of Object.entries(loc)) {
    if (!cartellaOk(v)) continue;
    if (!map[id]) { map[id] = v; if (rem) cambiato = true; } else if (map[id] !== v) cambiato = true;
  }
  return { map, cambiato, remota: !!rem };
}
async function odCartelleSalva(C) {
  await DB.set('od_folders', C.map);
  if (!C.remota || !OD.account || !navigator.onLine) return;
  await OD.putRaw(OD_CARTELLE, new Blob([JSON.stringify({ app: 'nembo', kind: 'cartelle', version: 1, cartelle: C.map, savedAt: Date.now() })], { type: 'application/json' }), 'application/json');
  _odCartCache = { t: Date.now(), rem: { ...C.map } };
  C.cambiato = false;
}
// cartella da usare per l'attività: la stessa di prima, rinominata se il nome dell'attività è cambiato
async function odCartellaPer(C, r, opt = {}) {
  const nuovo = OD.pulisci(recordLabel(r) || r.id);
  const cur = C.map[r.id];
  if (!cur) {
    C.map[r.id] = r.copiaDi && C.map[r.copiaDi] ? C.map[r.copiaDi] : nuovo;
    C.cambiato = true; return C.map[r.id];
  }
  const vecchio = OD.pulisci(cur);
  if (vecchio === nuovo || r.copiaDi || !C.remota || opt.senzaRinomina) return cur;
  let fatto = null;
  try { fatto = await OD.rinomina(vecchio, nuovo); } catch (e) { console.warn('cartella non rinominata', e); }
  if (!fatto) return cur;
  for (const [k, v] of Object.entries(C.map)) if (OD.pulisci(v) === vecchio) C.map[k] = fatto;
  C.cambiato = true;
  await odCartellaRinominata(vecchio, fatto);
  await odLog({ path: vecchio + ' → ' + fatto, size: 0 });
  return fatto;
}
// dopo la rinomina: i percorsi registrati passano al nome nuovo; i collegamenti web vecchi non vanno più, si aprono i file dal dispositivo
function odCartellaRinominata(da, a) {
  return odInSerie(async () => {
    const sent = (await DB.get('od_sent')) || {}, urls = (await DB.get('od_files')) || {};
    for (const [id, p] of Object.entries(sent)) if (typeof p === 'string' && p.startsWith(da + '/')) { sent[id] = a + p.slice(da.length); delete urls[id]; }
    await DB.set('od_sent', sent); await DB.set('od_files', urls);
  });
}
// dalla sincronizzazione: porta su OneDrive i nomi che conosce solo questo dispositivo (attività inviate prima della v69)
async function odCartelleAllinea() {
  const C = await odCartelleCarica();
  if (C.remota && C.cambiato) await odCartelleSalva(C);
}

/* ---------------- sincronizzazione di un record ---------------- */
// Foto e allegati: caricati una volta sola (registro per id). PDF e dati.json: sostituiti a ogni invio.
async function odRecordItems(r, settings) {
  const s = settings || _settings;
  const items = [];
  const photo = (id, dir, name) => id && items.push({ blobId: id, segs: [dir, name], kind: 'blob' });
  if (r.type === 'ra') {
    r.manufatti.forEach(m => m.foto.forEach((f, k) => photo(f, 'foto', `${m.codice || 'manufatto'}_${k + 1}`)));
  } else if (r.type === 'hs') {
    // le foto del sopralluogo precedente non vanno su OneDrive (sono già nel report dell'anno scorso)
    hsFotoOrd(r).filter(p => p.g !== 'prev').forEach((p, k) => photo(p.id, 'foto', `${String(k + 1).padStart(3, '0')}${p.cap ? '_' + p.cap.slice(0, 40) : ''}`));
    (r.cgFoto || []).forEach((o, k) => photo(o.id, 'immagini', `inquadramento_${k + 1}`));
    Object.entries(r.img || {}).forEach(([k, v]) => photo(v, 'immagini', k));
  } else if (r.type === 'radon') {
    r.punti.forEach((p, i) => p.foto.forEach((f, k) => photo(f, 'foto', `R${i + 1}_${k + 1}`)));
    r.rapporti.forEach(d => photo(d.blobId, 'rapporti', d.nome));
  } else if (r.type === 'vs') {
    vsPhotos(r).forEach(x => photo(x.id, 'note', x.name));
    Object.entries(r.img || {}).forEach(([k, v]) => v && photo(v, 'immagini', k));
  } else if (r.type === 'firme' || r.type === 'aria' || r.type === 'app' || r.type === 'todo') {
    // solo fogli firme / monitoraggio aria: aggiunti sotto
  } else {
    r.recs.forEach(x => x.foto.forEach((f, k) => photo(f, 'foto', `${x.nome}_${k + 1}`)));
    MATS.forEach(m => r.campioni[m.k].forEach(c => (c.foto || []).forEach((f, k) => photo(f, 'foto', `${m.l}_${c.codice || 'campione'}_${k + 1}`))));
    ncOf(r).forEach(x => (x.foto || []).forEach((f, k) => photo(f, 'foto', `${x.codice}_${k + 1}`)));
  }
  (r.documenti || []).forEach(d => photo(d.blobId, 'documenti', d.nome));
  (r.fotoAppunti || []).forEach((f, k) => photo(f, 'foto', `Appunti_${k + 1}`));
  (r.fotoAppunti2 || []).forEach((f, k) => photo(f, 'foto', `Appunti_Fase2_${k + 1}`));
  // video degli appunti: caricati una volta sola, poi tolti dal telefono
  [...(r.videoAppunti || []), ...(r.videoAppunti2 || [])].forEach(v => v && v.id && items.push({ kind: 'video', blobId: v.id, segs: ['video', v.nome || v.id] }));
  // video fatti accanto alle foto (v60): nel nome il punto in cui sono stati fatti (campione, nota, punto…)
  (r.video || []).forEach(v => v && v.id && items.push({ kind: 'video', blobId: v.id, segs: ['video', (v.nome || v.id) + (v.dove ? '_' + v.dove : '')] }));
  // planimetrie: la versione annotata viene rigenerata a ogni modifica, quindi va sostituita (non è nel registro "una volta sola")
  for (const p of (r.planimetrie || [])) {
    const id = p.mergedBlobId || p.blobId;
    items.push({ kind: 'pdfblob', blobId: id, segs: ['planimetrie', p.nome + (p.mergedBlobId ? '_annotata' : '')] });
  }
  ariaPhotos(r).forEach(x => photo(x.id, 'aria', x.name));
  ariaRapporti(r).forEach(d => photo(d.blobId, 'aria', d.nome));
  // documenti: solo quelli già generati dalla scheda File, così come sono (tutte le revisioni non ancora caricate).
  // Dalla v58b «Invia a OneDrive» non genera nulla: carica solo ciò che c'è.
  for (const d of recDocs(r, s)) for (const e of fileRevs(r, d)) if (e.blobId) items.push({ kind: 'fileblob', blobId: e.blobId, type: d.type, segs: fileSegs(d, e.rev) });
  const { _new, ...data } = r;
  items.push({ kind: 'json', segs: [r.copiaDi ? 'dati_copia' : 'dati'], make: async () => JSON.stringify({ app: 'nembo', version: 1, record: data }, null, 1) });
  return items;
}

let _progress = () => {};
function Progress() {
  const [p, setP] = useState(null);
  _progress = setP;
  if (!p) return null;
  const pct = p.total ? Math.round(p.done / p.total * 100) : 0;
  return html`<div class="ov"><div class="modal" role="status" aria-live="polite">
    <h4>${p.title}</h4><p>${p.text}</p>
    ${p.conta && html`<div class="prog-conta">${p.conta} ${p.done} di ${p.total}</div>`}
    <div class="prog-bar" role="progressbar" aria-valuenow=${pct} aria-valuemin="0" aria-valuemax="100" aria-label=${p.conta || p.title}><div style=${'width:' + pct + '%'}></div></div>
    ${!p.conta && html`<div class="lock mt-2">${p.done} / ${p.total}</div>`}
    ${p.onStop && html`<button class="btn block mt-3" onClick=${p.onStop}>Interrompi</button>`}
  </div></div>`;
}

// Con gli invii in parallelo (v64) i registri su IndexedDB (od_sent, od_files, od_log) si aggiornano uno alla volta:
// due letture e scritture sovrapposte perderebbero una voce, e il file verrebbe ricaricato con un altro nome.
let _odCatena = Promise.resolve();
function odInSerie(fn) { const p = _odCatena.then(fn); _odCatena = p.catch(() => {}); return p; }
function odSegnaInviato(blobId, path) {
  return odInSerie(async () => { const s = (await DB.get('od_sent')) || {}; s[blobId] = path; await DB.set('od_sent', s); });
}
function odLog(entry) {
  return odInSerie(async () => {
    const log = (await DB.get('od_log')) || [];
    log.unshift({ t: Date.now(), ...entry }); await DB.set('od_log', log.slice(0, 300));
  });
}

/* stato di invio per attività: { [id]: { t, ok } } — t = momento dell'invio */
const odSyncSubs = new Set();
function useOdSynced() {
  const [m, setM] = useState({});
  useEffect(() => { const load = () => DB.get('od_synced').then(x => setM(x || {})); load(); odSyncSubs.add(load); return () => odSyncSubs.delete(load); }, []);
  return m;
}
// 'ok' (caricata e non più modificata) | 'stale' (modificata dopo l'invio) | 'err' (ultimo invio incompleto) | ''
function odStatus(map, r) {
  const e = map[r.id]; if (!e) return '';
  if (!e.ok) return 'err';
  return (r.updatedAt || 0) <= e.t ? 'ok' : 'stale';
}
const odCls = (map, r) => { const s = odStatus(map, r); return s ? ' od-' + s : ''; };
function OdBadge({ map, r }) {
  const s = odStatus(map, r); if (!s) return null;
  const d = new Date(map[r.id].t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' });
  if (s === 'ok') return html`<div class="od-tag ok">✓ Su OneDrive · ${d}</div>`;
  if (s === 'stale') return html`<div class="od-tag stale">Modificata dopo l'invio del ${d}: da ricaricare</div>`;
  return html`<div class="od-tag err">Invio del ${d} incompleto: vedi Notifiche</div>`;
}

// Invii su OneDrive in parallelo (v64): fino a OD_INSIEME file alla volta invece di uno.
// Con tante foto a fine giornata il tempo totale si riduce di molto; di più non conviene su rete mobile.
const OD_INSIEME = 3;
// esegue fn su ogni elemento, al massimo n alla volta; dopo un errore non ne parte nessun altro e l'errore arriva al chiamante
async function inParallelo(items, n, fn) {
  let i = 0, errore = null;
  const lavora = async () => {
    while (i < items.length && !errore) {
      const x = items[i++];
      try { await fn(x); } catch (e) { errore = errore || e; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, lavora));
  if (errore) throw errore;
}

async function odSync(records, settings) {
  if (!OD.account) { toast('Collega prima OneDrive in Impostazioni'); return; }
  if (!navigator.onLine) { toast('Sei offline: riprova quando c\'è rete'); return; }
  // un caricamento in sottofondo in corso finisce prima, così lo stesso file non parte due volte
  if (await Sync.contoCambiato()) { toast('Account OneDrive diverso da prima: confermalo in Impostazioni → OneDrive'); return; }
  _odManuale = true; if (OdAuto.corsa) await OdAuto.corsa;
  try { return await odSyncVai(records, settings); } finally { _odManuale = false; OdAuto.vai(); }
}
async function odSyncVai(records, settings) {
  let stop = false, wake = null;
  const t0 = Date.now();
  try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  // prima di partire: i documenti già generati ma non più aggiornati si rifanno con il modello e i dati attuali (v68)
  const aggiornate = [];
  for (const r0 of records) {
    const r = await fileRigeneraVecchi(r0, settings);
    if (r !== r0) { const d = recDest(r.id); if (d) d.up(() => r); else { await DB.salva(r); Sync.refresh(); } }
    aggiornate.push(r);
  }
  records = aggiornate;
  const sent = (await DB.get('od_sent')) || {};
  // cartella di ogni attività: la stessa su tutti i dispositivi, rinominata se cliente o sito sono cambiati (v69)
  const C = await odCartelleCarica({ fresca: true });
  const folders = {};
  const plan = [];
  for (const r of records) {
    folders[r.id] = await odCartellaPer(C, r);
    for (const it of await odRecordItems(r, settings)) {
      if ((it.kind === 'blob' || it.kind === 'fileblob' || it.kind === 'video') && sent[it.blobId]) continue;
      plan.push({ ...it, folder: folders[r.id], recId: r.id });
    }
  }
  try { await odCartelleSalva(C); } catch (e) { console.warn('cartelle su OneDrive', e); }
  // Verifico l'accesso una volta sola prima di iniziare: se va rinnovato, meglio fermarsi subito
  // che far fallire ogni file con lo stesso errore.
  try { await OD.token(); }
  catch (e) {
    if (wake) try { wake.release(); } catch (_) {}
    fail('OneDrive, accesso non riuscito', e, records.map(recordTitle).join(', '), records.map(r => r.id));
    return { done: 0, errors: [] };
  }
  let done = 0, errors = [];
  const leggiDir = odElenchiCache();
  const show = text => _progress({ title: 'Caricamento su OneDrive', text, conta: 'Invio', done, total: plan.length, onStop: () => { stop = true; } });
  await inParallelo(plan, OD_INSIEME, async it => {
    if (stop) return;
    show(it.folder + ' / ' + it.segs[it.segs.length - 1]);
    try {
      let blob, type, replace;
      if (it.kind === 'blob') {
        const b = await DB.getBlob(it.blobId); if (!b) { it._ok = true; done++; return; }
        // foto e PDF riconosciuti dal contenuto; Word solo se il controllo degli allegati lo ammette
        type = await OD.sniff(b.blob) || await tipoFileArrivo(b.blob, b).then(t => t === MIME_DOCX ? t : null);
        if (!type) { errors.push({ path: it.folder + '/' + it.segs.join('/'), msg: 'tipo di file non ammesso, saltato', code: 'TIPO' }); done++; return; }
        const nr = await odNomeRev(leggiDir, [it.folder, ...it.segs], type, b.blob.size);
        if (nr.gia) { sent[it.blobId] = nr.gia; await odSegnaInviato(it.blobId, nr.gia); it._ok = true; done++; return; } // già su OneDrive: non se ne fa una copia
        it.segs = nr.segs.slice(1); blob = b.blob; replace = false;
      } else if (it.kind === 'video') {
        const b = await DB.getBlob(it.blobId); if (!b) { it._ok = true; done++; return; }
        type = await OD.sniff(b.blob);
        if (!type || !/^video\//.test(type)) { errors.push({ path: it.folder + '/' + it.segs.join('/'), msg: 'formato video non riconosciuto, saltato', code: 'TIPO' }); done++; return; }
        const nr = await odNomeRev(leggiDir, [it.folder, ...it.segs], type, b.blob.size);
        if (nr.gia) { await fileMarkSent(it.blobId, { path: nr.gia }); sent[it.blobId] = nr.gia; await removeBlob(it.blobId); it._ok = true; done++; return; }
        it.segs = nr.segs.slice(1); blob = b.blob; replace = false;
      } else if (it.kind === 'fileblob') {
        const b = await DB.getBlob(it.blobId); if (!b) { it._ok = true; done++; return; }
        blob = b.blob; type = it.type; replace = true;
      } else if (it.kind === 'pdfblob') {
        const b = await DB.getBlob(it.blobId); if (!b) { it._ok = true; done++; return; }
        // planimetria annotata di nuovo: la versione nuova entra come _rev accanto a quella di prima (v69)
        const nr = await odNomeRev(leggiDir, [it.folder, ...it.segs], 'application/pdf', b.blob.size);
        if (nr.gia) { it._ok = true; done++; return; }
        it.segs = nr.segs.slice(1); blob = b.blob; type = 'application/pdf'; replace = false;
      } else if (it.kind === 'office') {
        blob = await it.make(); type = it.type; replace = true;
      } else if (it.kind === 'pdf') { blob = new Blob([await it.make()], { type: 'application/pdf' }); type = 'application/pdf'; replace = true; }
      else { blob = new Blob([await it.make()], { type: 'application/json' }); type = 'application/json'; replace = true; }
      const res = await OD.upload([it.folder, ...it.segs], blob, { type, replace });
      if (it.kind === 'blob') { sent[it.blobId] = res.path; await odSegnaInviato(it.blobId, res.path); }
      if (it.kind === 'fileblob') { await fileMarkSent(it.blobId, res); sent[it.blobId] = res.path; }
      if (it.kind === 'video') { await fileMarkSent(it.blobId, res); sent[it.blobId] = res.path; await removeBlob(it.blobId); }
      await odLog({ path: res.path, size: blob.size });
      it._ok = true;
    } catch (e) {
      errors.push({ path: it.folder + '/' + it.segs.join('/'), msg: e.message, code: errCode(e) });
      if (/autorizzazione|accedi|negato/i.test(e.message)) { stop = true; return; }
    }
    done++;
  });
  _progress(null); fileSubs.forEach(f => f());
  try { if (wake) wake.release(); } catch (e) {}
  // esito per attività: caricata solo se tutti i suoi file sono andati a buon fine
  const synced = (await DB.get('od_synced')) || {};
  for (const r of records) synced[r.id] = { t: t0, ok: plan.filter(i => i.recId === r.id).every(i => i._ok) };
  await DB.set('od_synced', synced); odSyncSubs.forEach(f => f());
  const rec = records.map(recordTitle).join(', ');
  const ok = done - errors.length;
  if (errors.length) {
    console.warn(errors);
    toast(`Caricati ${ok} file, ${errors.length} con errori: dettagli in Notifiche`);
    const codes = [...new Set(errors.map(x => x.code).filter(Boolean))];
    notify('err', `OneDrive: ${errors.length} file non caricati`, {
      record: rec, code: codes.join(', '), ids: records.filter(r => !synced[r.id].ok).map(r => r.id),
      detail: `Caricati ${ok} file su ${plan.length}. Primo errore: ${errors[0].msg}`,
      items: errors.map(x => `${x.path} — ${x.msg}${x.code ? ' [' + x.code + ']' : ''}`) });
  } else {
    const msg = stop ? `Interrotto: caricati ${done} file` : (plan.length ? `OneDrive aggiornato: ${done} file` : 'OneDrive già aggiornato: nessun file nuovo');
    toast(msg);
    notify(stop ? 'warn' : 'ok', msg, { record: rec, ids: stop ? records.filter(r => !synced[r.id].ok).map(r => r.id) : [] });
  }
  return { done, errors };
}

/* ---------------- caricamento subito di foto e video (v58) ----------------
   A ogni salvataggio di un'attività (e al ritorno della rete) le foto, gli allegati e i video non ancora inviati
   partono in sottofondo, senza finestra, se OneDrive è collegato, c'è rete e l'opzione è attiva (Impostazioni → Foto,
   per dispositivo, attiva di serie). Stessi nomi e stesso registro (od_sent) di «Invia a OneDrive», quindi l'invio
   completo non li ricarica. I video caricati si tolgono dal telefono. Errori: nessun avviso, si riprova alla volta dopo. */
const odAutoOn = () => _ls('nembo_od_auto') !== '0';
let _odManuale = false;
const OdAuto = (() => {
  const coda = new Map(); let timer = null, corsa = null;
  const metti = r => { if (!r || !r.id || !odAutoOn() || !OD.account) return; coda.set(r.id, r); clearTimeout(timer); timer = setTimeout(vai, 3000); };
  async function vai() {
    if (corsa || _odManuale || !navigator.onLine || !OD.account) return;
    if (await Sync.contoCambiato()) return; // account diverso (v71): si aspetta la conferma in Impostazioni → OneDrive
    if (corsa || _odManuale) return;
    corsa = (async () => {
      while (coda.size && navigator.onLine && !_odManuale) {
        const [id, r] = coda.entries().next().value; coda.delete(id);
        try { await carica(r); } catch (e) { console.warn('Caricamento subito non riuscito', e); }
      }
    })();
    try { await corsa; } finally { corsa = null; }
  }
  async function carica(r) {
    const sent = (await DB.get('od_sent')) || {};
    const items = (await odRecordItems(r)).filter(it => (it.kind === 'blob' || it.kind === 'video') && !sent[it.blobId]);
    if (!items.length) return;
    // B-01 (v70): qui la cartella non si rinomina. Il caricamento parte 3 s dopo ogni salvataggio e il nome
    // potrebbe essere scritto a metà; la rinomina la fanno «Invia a OneDrive» e i file della scheda File.
    const C = await odCartelleCarica();
    const folders = { [r.id]: await odCartellaPer(C, r, { senzaRinomina: true }) };
    if (C.cambiato) await odCartelleSalva(C).catch(e => console.warn('cartelle su OneDrive', e));
    const leggiDir = odElenchiCache();
    let nv = 0;
    await inParallelo(items, OD_INSIEME, async it => {
      if (!navigator.onLine || _odManuale) return;
      const b = await DB.getBlob(it.blobId); if (!b) return;
      let type = await OD.sniff(b.blob);
      if (!type && it.kind === 'blob') type = await tipoFileArrivo(b.blob, b).then(t => t === MIME_DOCX ? t : null);
      if (!type || (it.kind === 'video') !== /^video\//.test(type)) return;
      const nr = await odNomeRev(leggiDir, [folders[r.id], ...it.segs], type, b.blob.size);
      if (nr.gia) { await odSegnaInviato(it.blobId, nr.gia); return; }
      const res = await OD.upload(nr.segs, b.blob, { type, replace: false });
      await odSegnaInviato(it.blobId, res.path);
      await odLog({ path: res.path, size: b.blob.size }); fileSubs.forEach(f => f());
      if (it.kind === 'video') { await fileMarkSent(it.blobId, res); await removeBlob(it.blobId); nv++; }
    });
    if (nv) toast(nv === 1 ? 'Video caricato su OneDrive: sul telefono non occupa più spazio' : nv + ' video caricati su OneDrive: sul telefono non occupano più spazio');
  }
  return { metti, vai, get corsa() { return corsa; } };
})();

/* ---------------- sezione impostazioni ---------------- */
function OneDriveSettings({ settings, set }) {
  const [, force] = useState(0);
  const [log, setLog] = useState([]);
  const [who, setWho] = useState(null);
  useEffect(() => OD.subscribe(() => force(x => x + 1)), []);
  useEffect(() => { OD.init(settings).then(() => force(x => x + 1)); }, [settings.msClientId, settings.msTenantId]);
  useEffect(() => { DB.get('od_log').then(l => setLog((l || []).slice(0, 8))); }, []);
  useEffect(() => { if (OD.account) setWho(OD.account.name || OD.account.username); }, [OD.account]);
  const ok = OD.configured(settings);
  return html`<div class="card">
    <div class="grid2">
      <${Inp} cls="full" label="ID applicazione (client)" value=${settings.msClientId} set=${v => set({ msClientId: v.trim() })} placeholder="xxxxxxxx-xxxx-…" />
      <${Inp} cls="full" label="ID directory (tenant)" value=${settings.msTenantId} set=${v => set({ msTenantId: v.trim() })} placeholder="xxxxxxxx-xxxx-…" />
    </div>
    ${ok && html`<div class="mt-3">
      ${OD.account ? html`<div class="row"><div class="tb-grow"><div style="font-size:var(--fs-md);font-weight:600">Collegato</div><div class="lock">${who}</div></div>
          <button class="btn sm" onClick=${() => confirm('Scollegare OneDrive?') && OD.logout()}>Esci</button></div>`
        : html`<button class="btn pri block" onClick=${() => OD.login().catch(e => toast(e.message))}>Accedi con Microsoft 365</button>`}
      ${OD.error && html`<div class="notice err">${OD.error}</div>`}
      <p class="lead" style="margin:var(--sp-3) 0 0">I file vanno nella cartella dedicata all'app dentro OneDrive › App, una cartella per indagine o campagna. L'app non vede né modifica il resto del tuo OneDrive.</p>
    </div>`}
    ${log.length > 0 && html`<div class="divider"></div><div class="fld"><span>Ultimi caricamenti</span></div>
      ${log.map(l => html`<div class="lock" style="display:block;margin-top:var(--sp-1)">${new Date(l.t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · ${l.path}</div>`)}`}
  </div>`;
}


