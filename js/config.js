/* File di configurazione: esportazione, import e copia su OneDrive (con la firma cifrata dal PIN). */

/* ---------------- file di configurazione ---------------- */
// opzioni: utente = codice utente (solo nel file esportato, mai su OneDrive); firma = firma cifrata con il PIN (solo su OneDrive)
async function cfgDati(settings, o = {}) {
  const { firmaTecnico, ...rest } = settings; // la firma in chiaro non esce mai dal dispositivo
  const cfg = { app: 'nembo', type: 'config', version: 1, createdAt: new Date().toISOString(), settings: rest, templates: {} };
  // codice utente: riconosce come tuoi i backup degli altri tuoi dispositivi; legato a nome e cognome del tecnico
  if (o.utente) { const u = await chiaveUtente(true); cfg.utente = { per: u.per, k: u.k }; }
  if (o.firma) { const f = await firmaCifra(firmaTecnico); if (f) cfg.firma = f; }
  for (const t of Object.values(TEMPLATES)) { const b = await DB.get(t.key); if (b) cfg.templates[t.key] = bufToB64(b); }
  cfg.tplSig = await tplSigTutti(); // impronte dei modelli: gli altri dispositivi capiscono se i loro sono diversi senza scaricare tutto
  return cfg;
}
async function exportConfig(settings) {
  const name = `Nembo_config_${slug(settings.tecnicoCognome || 'modello')}.json`;
  // finestra "Salva con nome" subito dopo il tocco: si può scegliere OneDrive
  let handle = null;
  if ('showSaveFilePicker' in window) {
    try { handle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Configurazione JSON', accept: { 'application/json': ['.json'] } }] }); }
    catch (e) { if (e.name === 'AbortError') return; handle = null; }
  }
  const cfg = await cfgDati(settings, { utente: true });
  const blob = new Blob([JSON.stringify(cfg, null, 1)], { type: 'application/json' });
  if (handle) {
    if (!/\.json$/i.test(handle.name)) toast('Attenzione: il file salvato non ha estensione .json');
    const w = await handle.createWritable(); await w.write(blob); await w.close();
    toast('Configurazione salvata: ' + handle.name);
  } else { downloadBlob(blob, name); toast('Configurazione salvata in Download'); }
}
/* Cosa si può prendere da una configurazione (v68): dal file si prende tutto, dall'aggiornamento tra i propri
   dispositivi si sceglie, perché nome del tecnico, firma e preferenze sono di chi usa quel dispositivo. */
const CFG_PARTI = [['modelli', 'Modelli'], ['tecnico', 'Nome del tecnico'], ['firma', 'Firma'], ['preferenze', 'Preferenze']];
const CFG_TECNICO = ['tecnicoNome', 'tecnicoCognome'];
const CFG_TUTTO = { modelli: true, tecnico: true, firma: true, preferenze: true };
// carica una configurazione (file o OneDrive). firma: 'ok' ripristinata · 'pin' PIN errato · 'senza' PIN non inserito · '' nessuna firma nel file
async function applicaConfig(cfg, current, pin, scelte) {
  if (!isObj(cfg) || cfg.app !== 'nembo' || cfg.type !== 'config') throw new Error('il file non è una configurazione di questa app');
  const sc = scelte || CFG_TUTTO;
  const tpl = {};
  if (sc.modelli) for (const [name, t] of Object.entries(TEMPLATES)) {
    if (sc.soloModelli && !sc.soloModelli.includes(t.key)) continue; // dalla pagina Modelli si sceglie modello per modello (v69)
    if (!cfg.templates || typeof cfg.templates[t.key] !== 'string') continue;
    const buf = b64ToBuf(cfg.templates[t.key]); await checkTemplate(name, buf); tpl[t.key] = buf;
  }
  for (const [k, b] of Object.entries(tpl)) { await DB.set(k, b); await tplSigSalva(k, b); }
  const { firmaTecnico, ...letti } = pulisciImpostazioni(cfg.settings) || {}; // la firma in chiaro non arriva mai da un file
  const incoming = Object.fromEntries(Object.entries(letti).filter(([k]) => CFG_TECNICO.includes(k) ? sc.tecnico : sc.preferenze));
  let firma = current.firmaTecnico || '', esito = '';
  if (cfg.firma && sc.firma) {
    if (!pin) esito = 'senza';
    else try { firma = await firmaDecifra(cfg.firma, pin); esito = 'ok'; } catch (e) { esito = 'pin'; }
  }
  const settings = { ...current, ...incoming, firmaTecnico: firma };
  if (sc.tecnico) await chiaveUtenteDaConfig(cfg.utente, settings);
  return { settings, nTpl: Object.keys(tpl).length, firma: esito };
}
async function importConfig(file, current) {
  // il nome non conta (v69): l'app OneDrive di Android a volte passa il file senza estensione; conta il contenuto
  const buf = await leggiFileScelto(file, OD.account ? 'usa «Ripristina da OneDrive» qui sotto' : '');
  let cfg;
  try { cfg = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { throw new Error('il file' + (file.name ? ' «' + file.name + '»' : '') + ' non è una configurazione valida'); }
  return applicaConfig(cfg, current);
}
/* ---------------- configurazione su OneDrive (dalla v50) ----------------
   _nembo/config/configurazione.json: impostazioni, modelli e firma cifrata con il PIN, sostituito poco dopo ogni modifica;
   _nembo/config/configurazione_AAAA-MM.json: il primo salvataggio di ogni mese, per tornare indietro dopo un errore.
   Un dispositivo salva solo se è «collegato» (stato cfg_od.ok): dopo aver ripristinato la configurazione da OneDrive,
   oppure se su OneDrive non ce n'era ancora una. Così un dispositivo nuovo non sovrascrive quella buona. */
const CFG_DIR = '_nembo/config/', CFG_PATH = CFG_DIR + 'configurazione.json';
const cfgSubs = new Set();
let cfgTimer = null;
const cfgOdStato = async () => (await DB.get('cfg_od')) || {}; // { ok, last, mese, err, nonOra, firmaRemota, visto, vistoM }
async function cfgOdSet(p) { const s = { ...(await cfgOdStato()), ...p }; await DB.set('cfg_od', s); cfgSubs.forEach(f => f(s)); return s; }
function useCfgOd() {
  const [s, setS] = useState({});
  useEffect(() => { cfgOdStato().then(setS); cfgSubs.add(setS); return () => cfgSubs.delete(setS); }, []);
  return s;
}
async function cfgDaOneDrive(path = CFG_PATH) {
  if (!path.startsWith(CFG_DIR)) throw new Error('percorso non ammesso');
  const b = await OD.getRaw(path); if (!b) return null;
  try { const c = JSON.parse(await b.text()); return isObj(c) && c.app === 'nembo' && c.type === 'config' ? c : null; } catch (e) { return null; }
}
async function cfgSuOneDrive() {
  const s = _settings;
  if (!OD.account || !navigator.onLine || s.cfgOd === false) return false;
  if (await Sync.contoCambiato()) return false; // non si scrive su un account non ancora confermato (v71)
  const st = await cfgOdStato();
  if (!st.ok) {
    if (await cfgDaOneDrive()) return false; // c'è già una configurazione: prima va ripristinata
    await cfgOdSet({ ok: true });
  }
  const cfg = await cfgDati(s, { firma: true });
  // firma non cifrabile da qui (PIN non inserito al ripristino): resta quella già su OneDrive
  if (!cfg.firma && st.firmaRemota) cfg.firma = st.firmaRemota;
  cfg.savedAt = Date.now();
  const blob = new Blob([JSON.stringify(cfg)], { type: 'application/json' });
  await OD.putRaw(CFG_PATH, blob, 'application/json');
  const mese = new Date(cfg.savedAt).toISOString().slice(0, 7);
  if (st.mese !== mese) await OD.putRaw(CFG_DIR + 'configurazione_' + mese + '.json', blob, 'application/json');
  await cfgOdSet({ ok: true, last: cfg.savedAt, mese, err: '' });
  return true;
}
/* Allineamento tra i propri dispositivi (v68): se su OneDrive c'è una configurazione più recente con modelli
   diversi da quelli di questo dispositivo, Nembo lo propone e si sceglie cosa prendere. Il file si scarica solo
   quando è cambiato davvero (si guarda prima la data dell'elemento), perché contiene anche i modelli. */
async function cfgModelliNuovi(cfg) {
  const mio = await tplSigTutti(); const out = [];
  for (const [name, t] of Object.entries(TEMPLATES)) {
    const b64 = (cfg.templates || {})[t.key]; if (typeof b64 !== 'string') continue;
    const sig = ((cfg.tplSig || {})[t.key]) || await _tplImpronta(b64ToBuf(b64));
    if (sig !== mio[t.key]) out.push(t.label || name);
  }
  return out;
}
async function cfgControllaRemota() {
  if (!OD.account || !navigator.onLine || _settings.cfgOd === false) return null;
  const st = await cfgOdStato();
  if (!st.ok) return null; // dispositivo non ancora collegato: se ne occupa il ripristino al primo avvio
  const l = await OD.list(CFG_DIR).catch(() => null); if (!l) return null;
  const f = l.find(x => x.name === 'configurazione.json'); if (!f) return null;
  if (st.vistoM === f.lastModifiedDateTime) return null;
  const cfg = await cfgDaOneDrive().catch(() => null);
  if (!cfg || !cfg.savedAt || cfg.savedAt === st.last) { await cfgOdSet({ vistoM: f.lastModifiedDateTime }); return null; }
  const modelli = await cfgModelliNuovi(cfg);
  if (!modelli.length) { await cfgOdSet({ vistoM: f.lastModifiedDateTime }); return null; }
  return { cfg, modelli, m: f.lastModifiedDateTime };
}
function cfgOdSchedule(ms = 5000) {
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(() => { cfgSuOneDrive().catch(e => { console.warn('configurazione su OneDrive', e); cfgOdSet({ err: e.message }); }); }, ms);
}
const quandoIt = t => new Date(t).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
// ripristino da OneDrive: al primo avvio (avvio = true) o da Impostazioni → File di configurazione
function CfgRestoreSheet({ cfg: cfg0, settings, setSettings, onTemplates, avvio, onClose }) {
  useBackClose(onClose);
  const [pin, setPin] = useState(''); const [busy, setBusy] = useState(false);
  // copia da ripristinare (v69): l'ultima oppure quella di inizio mese, per tornare indietro dopo un errore
  const [cfg, setCfg] = useState(cfg0); const [vers, setVers] = useState([]); const [ver, setVer] = useState(CFG_PATH);
  const [sc, setSc] = useState(CFG_TUTTO);
  useEffect(() => { cfgVersioniOd().then(setVers).catch(e => console.warn('copie della configurazione', e)); }, []);
  const scegliVer = async p => {
    setVer(p); if (p === CFG_PATH) { setCfg(cfg0); return; }
    setBusy(true);
    try { const c = await cfgDaOneDrive(p); if (c) setCfg(c); else toast('Copia non leggibile'); } catch (e) { fail('Copia non letta da OneDrive', e); }
    setBusy(false);
  };
  const quando = cfg.savedAt ? quandoIt(cfg.savedAt) : fmtD(String(cfg.createdAt || '').slice(0, 10));
  const nModelli = Object.values(TEMPLATES).filter(t => typeof (cfg.templates || {})[t.key] === 'string').length;
  const niente = !CFG_PARTI.some(([k2]) => sc[k2]);
  const nonOra = () => { if (avvio) cfgOdSet({ nonOra: Date.now() }); onClose(); };
  const go = async () => {
    if (sc.firma && cfg.firma && pin && !pinOk(pin)) { toast('Il PIN ha 6 cifre'); return; }
    setBusy(true);
    try {
      const res = await applicaConfig(cfg, settings, pin, sc);
      await cfgOdSet({ ok: true, nonOra: null, err: '', firmaRemota: res.firma === 'ok' ? null : cfg.firma || null });
      setSettings(res.settings); onTemplates && onTemplates();
      toast(res.firma === 'pin' ? 'PIN non corretto: la firma non è stata ripristinata, il resto sì.'
        : res.firma === 'senza' ? 'Configurazione ripristinata senza la firma'
        : `Configurazione ripristinata${res.nTpl ? ' con ' + res.nTpl + ' modelli' : ''}`);
      onClose();
    } catch (e) { fail('Configurazione non ripristinata', e); }
    setBusy(false);
  };
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && nonOra()}><div class="sheet" role="dialog" aria-label="Configurazione su OneDrive">
    <div class="sheet-grab"></div>
    <div class="sheet-nav"><button class="btn link" onClick=${nonOra}>Non ora</button><b>Configurazione</b><span></span></div>
    <div class="sheet-body">
      <p class="lead lead-gap">Su OneDrive c'è la tua configurazione del ${quando}${nModelli ? ', con ' + (nModelli === 1 ? '1 modello' : nModelli + ' modelli') : ''}. Scegli cosa ripristinare.</p>
      ${vers.length > 0 && html`<div class="card tight"><label class="fld"><span>Copia</span>
        <select value=${ver} disabled=${busy} onChange=${e => scegliVer(e.target.value)}>
          <option value=${CFG_PATH}>Ultima salvata</option>
          ${vers.map(v => html`<option value=${v.path}>${v.l}</option>`)}</select></label></div>`}
      <div class="card tight mt-2">
        ${CFG_PARTI.map(([k2, l]) => html`<label class="fg-sw" key=${k2}><span><b class="fw-6">${l}</b></span>
          <${Toggle} on=${!!sc[k2]} label=${l} set=${v => setSc(x => ({ ...x, [k2]: v }))} /></label>`)}
      </div>
      ${sc.firma && cfg.firma && html`<div class="card tight mt-2"><label class="fld"><span>Inserisci il PIN della firma.</span>
        <input type="password" inputmode="numeric" autocomplete="off" maxlength="6" value=${pin} onInput=${e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label></div>`}
      <div class="stack mt-4">
        <button class="btn pri block" disabled=${busy || niente} onClick=${go}>${busy ? html`<div class="spin" />` : ''} Ripristina</button>
        <button class="btn block" disabled=${busy} onClick=${nonOra}>Non ora</button>
      </div>
    </div></div></div>`;
}
/* Aggiornamento dall'altro dispositivo (v68): si sceglie cosa prendere e si conferma. */
function CfgAggiornaSheet({ nuova, settings, setSettings, onTemplates, onClose }) {
  useBackClose(onClose);
  const { cfg, modelli, m } = nuova;
  const [sc, setSc] = useState({ modelli: true, tecnico: false, firma: false, preferenze: false });
  const [pin, setPin] = useState(''); const [busy, setBusy] = useState(false);
  const quando = cfg.savedAt ? quandoIt(cfg.savedAt) : '';
  const niente = !CFG_PARTI.some(([k]) => sc[k]);
  const chiudi = async () => { await cfgOdSet({ vistoM: m, visto: cfg.savedAt }); onClose(); };
  const go = async () => {
    if (sc.firma && cfg.firma && pin && !pinOk(pin)) { toast('Il PIN ha 6 cifre'); return; }
    setBusy(true);
    try {
      const res = await applicaConfig(cfg, settings, pin, sc);
      await cfgOdSet({ vistoM: m, visto: cfg.savedAt, err: '' });
      setSettings(res.settings); onTemplates && onTemplates();
      toast(res.firma === 'pin' ? 'PIN non corretto: la firma non è stata aggiornata, il resto sì.'
        : res.nTpl ? `Aggiornati ${res.nTpl === 1 ? 'il modello' : res.nTpl + ' modelli'}` : 'Configurazione aggiornata');
      onClose();
    } catch (e) { fail('Configurazione non aggiornata', e); }
    setBusy(false);
  };
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && chiudi()}><div class="sheet" role="dialog" aria-label="Aggiornamento dalla configurazione">
    <div class="sheet-grab"></div>
    <div class="sheet-nav"><button class="btn link" onClick=${chiudi}>Non ora</button><b>Modelli aggiornati</b><span></span></div>
    <div class="sheet-body">
      <p class="lead lead-gap">Su OneDrive c'è una configurazione più recente${quando ? ' del ' + quando : ''}, salvata da un altro dei tuoi dispositivi. Scegli cosa prendere.</p>
      <div class="card tight">
        <div class="lock">${modelli.length === 1 ? 'Modello diverso da quello qui' : 'Modelli diversi da quelli qui'}: ${modelli.join(', ')}</div>
        ${CFG_PARTI.map(([k, l]) => html`<label class="fg-sw" key=${k}><span><b class="fw-6">${l}</b></span>
          <${Toggle} on=${!!sc[k]} label=${l} set=${v => setSc(x => ({ ...x, [k]: v }))} /></label>`)}
      </div>
      ${sc.firma && cfg.firma && html`<div class="card tight mt-2"><label class="fld"><span>PIN della firma</span>
        <input type="password" inputmode="numeric" autocomplete="off" maxlength="6" value=${pin} onInput=${e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label></div>`}
      <div class="stack mt-4">
        <button class="btn pri block" disabled=${busy || niente} onClick=${go}>${busy ? html`<div class="spin" />` : ''} Aggiorna</button>
        <button class="btn block" disabled=${busy} onClick=${chiudi}>Non ora</button>
      </div>
    </div></div></div>`;
}
function PinSheet({ onClose }) {
  useBackClose(onClose);
  const [a, setA] = useState(''), [b, setB] = useState(''), [busy, setBusy] = useState(false);
  const cifre = v => v.replace(/\D/g, '').slice(0, 6);
  const ok = pinOk(a) && a === b;
  const save = async () => {
    if (!ok) { toast(pinOk(a) ? 'I due PIN non coincidono' : 'Il PIN ha 6 cifre'); return; }
    setBusy(true);
    try { await pinImposta(a); await cfgOdSet({ firmaRemota: null }); cfgOdSchedule(1000); toast('PIN salvato'); onClose(); }
    catch (e) { fail('PIN non salvato', e); }
    setBusy(false);
  };
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && onClose()}><div class="sheet" role="dialog" aria-label="PIN della firma">
    <div class="sheet-grab"></div>
    <div class="sheet-nav"><button class="btn link" onClick=${onClose}>Annulla</button><b>PIN della firma</b><span></span></div>
    <div class="sheet-body">
      <p class="lead lead-gap">Scegli un PIN di 6 cifre per proteggere la firma su OneDrive. Ti servirà solo per ripristinarla.</p>
      <div class="card tight"><div class="grid2">
        <label class="fld"><span>PIN</span><input type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" value=${a} onInput=${e => setA(cifre(e.target.value))} /></label>
        <label class="fld"><span>Ripeti il PIN</span><input type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" value=${b} onInput=${e => setB(cifre(e.target.value))} /></label>
      </div></div>
      <button class="btn pri block mt-4" disabled=${busy || !ok} onClick=${save}>Salva il PIN</button>
    </div></div></div>`;
}
// Impostazioni → File di configurazione: salvataggio su OneDrive, PIN e ripristino
function CfgOdCard({ settings, set, onRestore }) {
  const st = useCfgOd();
  const [pinSet, setPinSet] = useState(null), [pinOpen, setPinOpen] = useState(false), [, force] = useState(0);
  useEffect(() => OD.subscribe(() => force(x => x + 1)), []);
  useEffect(() => { pinImpostato().then(setPinSet); }, [pinOpen]);
  if (!OD.configured(settings)) return null;
  const on = settings.cfgOd !== false;
  return html`<div class="card">
    <label class="fg-sw"><span><b class="fw-6">Salva su OneDrive</b><br /><small class="lock">Impostazioni, modelli e firma restano nella cartella dell'app. Su un dispositivo nuovo li ritrovi accedendo con Microsoft.</small></span>
      <${Toggle} on=${on} label="Salva su OneDrive" set=${v => { set({ cfgOd: v }); if (v) cfgOdSchedule(1000); }} /></label>
    ${!OD.account ? html`<p class="lead mt-2 mb-0">Accedi con Microsoft in Impostazioni → OneDrive per attivarlo.</p>` : html`
      ${on && html`<div class="lock mt-2">${st.last ? 'Ultimo salvataggio: ' + quandoIt(st.last) : st.ok ? '' : 'Su OneDrive c’è una configurazione: ripristinala per collegare questo dispositivo.'}</div>`}
      ${st.err && html`<div class="notice err">${st.err}</div>`}
      ${on && settings.firmaTecnico && pinSet === false && html`<p class="lead mt-3 mb-0">Scegli un PIN di 6 cifre per proteggere la firma su OneDrive. Ti servirà solo per ripristinarla.</p>`}
      ${on && settings.firmaTecnico && pinSet !== null && html`<button class="btn block mt-2" onClick=${() => setPinOpen(true)}><${Icon} n="lock" s=${17} /> ${pinSet ? 'Cambia il PIN della firma' : 'Scegli il PIN della firma'}</button>`}
      <button class="btn block mt-2" onClick=${onRestore}><${Icon} n="share" s=${17} /> Ripristina da OneDrive</button>`}
    ${pinOpen && html`<${PinSheet} onClose=${() => setPinOpen(false)} />`}
  </div>`;
}

/* Copie mensili della configurazione su OneDrive (v69): [{ path, l }] dalla più recente. */
async function cfgVersioniOd() {
  if (!OD.account || !navigator.onLine) return [];
  const RE = /^configurazione_(\d{4})-(\d{2})\.json$/;
  return (await OD.list(CFG_DIR)).map(f => [f.name, RE.exec(f.name)]).filter(x => x[1])
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([n, m]) => ({ path: CFG_DIR + n, l: 'Inizio di ' + new Date(+m[1], +m[2] - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) }));
}
/* Impostazioni → Modelli → «Prendi da OneDrive» (v69): i modelli si prendono dalla configurazione su OneDrive,
   senza passare dal selettore di file del telefono. Si sceglie modello per modello. */
function CfgModelliCard({ settings, setSettings, onTemplates }) {
  const [, force] = useState(0); const [busy, setBusy] = useState(false); const [cfg, setCfg] = useState(null);
  useEffect(() => OD.subscribe(() => force(x => x + 1)), []);
  if (!OD.configured(settings) || !OD.account) return null;
  const cerca = async () => {
    if (!navigator.onLine) { toast('Sei offline: riprova quando c\'è rete'); return; }
    setBusy(true);
    try { const c = await cfgDaOneDrive(); if (c) setCfg(c); else toast('Su OneDrive non c’è ancora una configurazione: salvala da un dispositivo che ha i modelli'); }
    catch (e) { fail('Modelli non letti da OneDrive', e); }
    setBusy(false);
  };
  return html`<div class="card">
    <p class="lead mt-0 mb-0">I modelli sono anche nella tua configurazione su OneDrive. Se dal telefono non riesci a sceglierli, prendili da lì.</p>
    <button class="btn block mt-3" disabled=${busy} onClick=${cerca}>${busy ? html`<div class="spin" />` : html`<${Icon} n="share" s=${17} />`} Prendi da OneDrive</button>
    ${cfg && html`<${CfgModelliSheet} cfg=${cfg} settings=${settings} setSettings=${setSettings} onTemplates=${onTemplates} onClose=${() => setCfg(null)} />`}
  </div>`;
}
function CfgModelliSheet({ cfg, settings, setSettings, onTemplates, onClose }) {
  useBackClose(onClose);
  const [righe, setRighe] = useState(null); const [sel, setSel] = useState({}); const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    const mio = await tplSigTutti(); const out = [], on = {};
    for (const t of Object.values(TEMPLATES)) {
      const b64 = (cfg.templates || {})[t.key]; if (typeof b64 !== 'string') continue;
      const sig = ((cfg.tplSig || {})[t.key]) || await _tplImpronta(b64ToBuf(b64));
      const st = !mio[t.key] ? 'manca' : sig === mio[t.key] ? 'uguale' : 'diverso';
      out.push({ t, st }); on[t.key] = st !== 'uguale';
    }
    setRighe(out); setSel(on);
  })().catch(e => { fail('Modelli non letti', e); onClose(); }); }, []);
  const scelti = Object.keys(sel).filter(k => sel[k]);
  const quando = cfg.savedAt ? quandoIt(cfg.savedAt) : '';
  const go = async () => {
    setBusy(true);
    try {
      const res = await applicaConfig(cfg, settings, '', { modelli: true, soloModelli: scelti });
      setSettings(res.settings); onTemplates && onTemplates();
      toast(res.nTpl === 1 ? 'Modello preso da OneDrive' : res.nTpl + ' modelli presi da OneDrive');
      onClose();
    } catch (e) { fail('Modelli non presi da OneDrive', e); }
    setBusy(false);
  };
  const ST = { manca: ['Non è su questo dispositivo', 'var(--danger)'], diverso: ['Diverso da quello qui', 'var(--warn)'], uguale: ['Uguale a quello qui', 'var(--ok)'] };
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && onClose()}><div class="sheet" role="dialog" aria-label="Modelli da OneDrive">
    <div class="sheet-grab"></div>
    <div class="sheet-nav"><button class="btn link" onClick=${onClose}>Annulla</button><b>Modelli da OneDrive</b><span></span></div>
    <div class="sheet-body">
      <p class="lead lead-gap">Modelli della configurazione salvata${quando ? ' il ' + quando : ''}. Scegli quali prendere.</p>
      ${righe === null ? html`<div class="spin" />` : !righe.length ? html`<div class="notice">Nella configurazione su OneDrive non ci sono modelli.</div>` : html`<div class="card tight">
        ${righe.map(({ t, st }) => html`<label class="fg-sw" key=${t.key}><span><b class="fw-6">${t.label}</b><br /><small class="lock" style=${'color:' + ST[st][1]}>${ST[st][0]}</small></span>
          <${Toggle} on=${!!sel[t.key]} label=${t.label} set=${v => setSel(x => ({ ...x, [t.key]: v }))} /></label>`)}
      </div>`}
      <div class="stack mt-4">
        <button class="btn pri block" disabled=${busy || !scelti.length} onClick=${go}>${busy ? html`<div class="spin" />` : ''} ${scelti.length > 1 ? 'Prendi ' + scelti.length + ' modelli' : 'Prendi il modello'}</button>
        <button class="btn block" disabled=${busy} onClick=${onClose}>Annulla</button>
      </div>
    </div></div></div>`;
}
