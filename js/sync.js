/* Sincronizzazione tra dispositivi tramite la cartella dell'app su OneDrive (_nembo/).
   - _nembo/records/<id>.json : { app, kind: 'sync', version, record, blobs: {id: {type, name}}, savedAt }
                                 oppure, per un’attività eliminata, { app, kind: 'sync', deleted: true, id, deletedAt }
   - _nembo/blobs/<id>         : foto e allegati, uno per id (caricati una volta sola)
   Regole: vince la modifica più recente; se un’attività è cambiata su due dispositivi, l'altra versione
   diventa una copia. Un’attività eliminata sparisce ovunque, i suoi file restano su OneDrive.
   L’attività aperta sullo schermo non viene sovrascritta: si aggiorna al giro successivo.
   Dalla v71 su OneDrive si scrive solo sopra la versione che il dispositivo ha già visto (eTag), e un’attività eliminata
   da una parte e modificata dall’altra resta. */

const Sync = (() => {
  const REC = '_nembo/records/', BLOB = '_nembo/blobs/';
  let running = null, again = false, busyId = null, timer = null;
  const state = { phase: 'idle', text: '', last: null, error: null, done: 0, total: 0 };
  const subs = new Set(); const recSubs = new Set();
  const emit = () => subs.forEach(f => f({ ...state }));
  const set = patch => { Object.assign(state, patch); emit(); };
  const enabled = () => !!(OD.account && (_settings.odSync !== false));
  const kv = async (k, d) => (await DB.get(k)) || d;

  // attività eliminata qui: sparisce e la lapide si segna nella stessa scrittura (v71); parte al prossimo giro
  async function elimina(id) { await DB.elimina(id); schedule(3000); }

  // da inviare: mai inviata, tornata dopo un'eliminazione, o con una versione diversa dall'ultima sincronizzata.
  // «Diversa» e non «più recente» (v71): con l'orologio di un dispositivo avanti la modifica dell'altro non partiva mai
  const daInviare = (r, st) => !st[r.id] || !!st[r.id].deleted || (r.updatedAt || 0) !== (st[r.id].v || 0);

  /* Account OneDrive (v71). I registri (cosa è già su OneDrive) valgono per un account solo: kv sync_conto = { id }.
     Prima, cambiando account o tenant, Nembo credeva di avere già caricato tutto e scriveva «Tutto aggiornato».
     Ora si ferma e chiede: le attività potrebbero essere di un'altra persona. */
  const contoId = () => OD.account ? (OD.account.homeAccountId || OD.account.username || 'account') + '|' + (_settings.msClientId || '') : '';
  async function contoCambiato() {
    if (!OD.account) return false;
    const c = await DB.get('sync_conto'); return !!c && c.id !== contoId();
  }
  // confermato dall'utente: registri azzerati, tutto si confronta di nuovo con l'account di adesso
  async function accettaConto() {
    for (const k of ['sync_state', 'sync_blobs', 'sync_attesa', 'od_sent', 'od_synced', 'od_files', 'od_folders']) await DB.set(k, {});
    await DB.set('sync_verifica', 0); await DB.set('chiave_pubblicata', null); await DB.set('chiavi_note', []);
    const c = (await DB.get('cfg_od')) || {}; await DB.set('cfg_od', c.firmaRemota ? { firmaRemota: c.firmaRemota } : {});
    _odCartCache = null;
    await DB.set('sync_conto', { id: contoId() });
    set({ phase: 'idle', error: null }); odSyncSubs.forEach(f => f());
    return run({ manual: true });
  }
  async function fermaConto(manual) {
    set({ phase: 'conto', text: '', error: null, fase: '', done: 0, total: 0 });
    if (manual) toast('Account OneDrive diverso da prima: confermalo in Impostazioni → OneDrive');
    if (!state.avvisoConto) { state.avvisoConto = true; notify('warn', 'Account OneDrive diverso da prima', { detail: 'La sincronizzazione è ferma: le attività di questo dispositivo non sono ancora su questo account. Conferma in Impostazioni → OneDrive.' }); }
  }

  // copia di un’attività con file propri (così eliminare l'una non tocca le foto dell'altra)
  async function copia(rec, nota) {
    const map = {};
    for (const id of [...new Set(blobIds(rec))]) {
      const b = await DB.getBlob(id); if (!b) continue;
      const nid = uid('b'); await DB.putBlob({ ...b, id: nid }); map[id] = nid;
    }
    const json = JSON.stringify(rec).replace(/"(b_[^"]+)"/g, (m, id) => map[id] ? `"${map[id]}"` : m);
    const c = JSON.parse(json);
    Object.assign(c, { id: uid(rec.type || 'rec'), codice: (rec.codice || '') + ' · copia', copiaDi: rec.id, copiaNota: nota, updatedAt: Date.now() });
    delete c._new;
    await DB.put(c);
    return c;
  }

  async function pushBlobs(rec, sent, prog) {
    const metas = {}; let ok = true;
    for (const id of [...new Set(blobIds(rec))]) {
      const b = await DB.getBlob(id); if (!b) continue;
      metas[id] = { type: b.type || b.blob.type || '', name: b.name || '' };
      // oltre i 60 MB (video lunghi) il file resta solo nella cartella leggibile: non deve fermare l'invio dell'attività (v69)
      if (b.blob.size > ALLEGATO_MAX) { metas[id].grande = 1; prog(); continue; }
      if (sent[id]) continue;
      try { await OD.putRaw(BLOB + id, b.blob, metas[id].type); sent[id] = 1; await DB.set('sync_blobs', sent); }
      catch (e) { ok = false; if (e.code === 'LOGIN' || /autorizzazione|negato/i.test(e.message)) throw e; console.warn('blob', id, e); }
      prog();
    }
    return { metas, ok };
  }
  // solo: eTag della versione che questo dispositivo ha visto, null se su OneDrive non c'è (v71)
  async function pushRecord(rec, st, sent, prog, solo) {
    const { metas, ok } = await pushBlobs(rec, sent, prog);
    if (!ok) return false; // l’attività va su solo quando tutti i suoi file sono su
    const { _new, ...record } = rec;
    const item = await OD.putSolo(REC + rec.id + '.json', new Blob([JSON.stringify({ app: 'nembo', kind: 'sync', version: 1, record, blobs: metas, savedAt: Date.now() })], { type: 'application/json' }), 'application/json', solo);
    st[rec.id] = { v: rec.updatedAt || 0, m: item && item.lastModifiedDateTime, e: item && item.eTag };
    return true;
  }
  let scartati = 0; // file e attività fermati dai controlli in questo giro
  // versione del file su OneDrive (S-04, v70): l'eTag cambia a ogni scrittura; l'ora di modifica ha i soli secondi,
  // e due dispositivi che scrivono nello stesso secondo sembravano la stessa versione. Le voci salvate prima hanno solo m.
  const vers = f => ({ m: f.lastModifiedDateTime, e: f.eTag || undefined });
  const giaVisto = (s0, f) => !!s0 && (s0.e && f.eTag ? s0.e === f.eTag : s0.m === f.lastModifiedDateTime);
  // errori che fermano il giro intero: accesso da rinnovare o negato
  const fatale = e => e.code === 'LOGIN' || /autorizzazione|negato/i.test(e.message || '');
  async function pullBlobs(remote, sent) {
    let missing = 0;
    for (const id of [...new Set(blobIds(remote.record))]) {
      if (await DB.getBlob(id)) continue;
      if (!/^b_[A-Za-z0-9_]{1,60}$/.test(id)) continue;
      // file che l'altro dispositivo non aveva più (video già caricati e tolti dal telefono) o troppo grandi:
      // non arriveranno mai, quindi non si aspettano (v69). Prima l'attività restava in attesa a ogni giro.
      const meta = isObj((remote.blobs || {})[id]) ? remote.blobs[id] : null;
      if (!meta || meta.grande) continue;
      const b = await OD.getRaw(BLOB + id);
      if (!b) { missing++; continue; }
      // tipo reale del contenuto: un file non ammesso non entra nell'archivio del dispositivo
      const tipo = b.size <= ALLEGATO_MAX ? await tipoFileArrivo(b, meta) : null;
      if (!tipo) { scartati++; continue; }
      await DB.putBlob({ id, blob: new Blob([b], { type: tipo }), type: tipo, name: String(meta.name || '').slice(0, 200) });
      _odMancanti.delete(id); // arrivata adesso: le schermate possono richiederla
      sent[id] = 1;
    }
    return missing;
  }

  /* Una sola scheda alla volta (v71): due schede di Nembo aperte si sovrascrivevano i registri. */
  const conBlocco = fn => navigator.locks ? navigator.locks.request('nembo_sync', { ifAvailable: true }, l => l ? fn() : null) : fn();
  async function togliCopia(c) { for (const b of blobIds(c)) await removeBlob(b); await DB.del(c.id); }

  async function run(opts = {}) {
    if (!OD.account) { if (opts.manual) toast('Collega prima OneDrive in Impostazioni'); return; }
    if (!navigator.onLine) { set({ phase: 'offline', text: 'Offline: riprovo quando torna la rete' }); return; }
    if (running) { again = true; return running; }
    let preso = false;
    running = Promise.resolve(conBlocco(async () => {
      preso = true;
      const esito = { su: 0, giu: 0, copie: [], tolte: 0, tolteSu: 0, mancanti: 0, tenute: [] };
      scartati = 0;
      try {
        set({ phase: 'run', text: 'Controllo OneDrive…', error: null, done: 0, total: 0 });
        await OD.token({ silent: true });
        if (await contoCambiato()) { await fermaConto(opts.manual); return; }
        chiavePubblica().catch(e => console.warn('chiave', e)); // chiave pubblica di questo dispositivo, per riconoscerne i backup
        const st = await kv('sync_state', {}), sent = await kv('sync_blobs', {}), del = await kv('sync_del', {});
        // attività arrivate con qualche foto non ancora caricata dall'altro dispositivo: si riprovano a ogni giro (v68)
        const attesa = await kv('sync_attesa', {});
        const prendi = async remote => { const m = await pullBlobs(remote, sent); const rid = remote.record.id; if (m) attesa[rid] = Date.now(); else delete attesa[rid]; esito.mancanti += m; };
        // 1. cosa c'è su OneDrive
        const remoteList = (await OD.list(REC)).filter(f => /\.json$/.test(f.name));
        const remoti = new Map(remoteList.map(f => [f.name.replace(/\.json$/, ''), f]));
        const vivi = Object.keys(st).filter(id => !st[id].deleted), persi = vivi.filter(id => !remoti.has(id));
        if (!(await DB.get('sync_conto'))) {
          // prima volta con la v71: se di quanto risulta caricato qui non c'è nulla, l'account è già cambiato
          const diverso = vivi.length > 0 && persi.length === vivi.length;
          await DB.set('sync_conto', { id: diverso ? '' : contoId() });
          if (diverso) { await fermaConto(opts.manual); return; }
        }
        // Verifica (v71): quello che risulta caricato ma su OneDrive non c'è più si rimanda. Le attività a ogni giro;
        // i file una volta al giorno, con «Sincronizza ora» o se manca un'attività, perché l'elenco è lungo.
        for (const id of persi) delete st[id];
        const verifica = !!opts.manual || persi.length > 0 || Date.now() - (await kv('sync_verifica', 0)) > 864e5;
        if (verifica) {
          const su = new Set((await OD.list(BLOB)).filter(f => f.size !== 0).map(f => f.name));
          for (const id of Object.keys(sent)) if (!su.has(id)) delete sent[id];
          for (const id of su) sent[id] = 1;
          await DB.set('sync_blobs', sent);
        }
        const rinviati = new Set(), falliti = []; let visti = 0;
        const eliminata = async id => id in (await kv('sync_del', {})); // eliminata qui mentre il giro era in corso
        // 2. eliminazioni fatte qui. Se intanto un altro dispositivo l'ha modificata, l'attività non si elimina: torna (v71)
        for (const [id, t] of Object.entries(del)) {
          const chiudi = () => DB.modifica('sync_del', d => { const n = { ...(d || {}) }; if (n[id] === t) delete n[id]; return n; });
          try {
            if (await DB.rec(id)) { await chiudi(); continue; } // rimessa con «Annulla» o ripristinata da un backup
            const f = remoti.get(id), s0 = st[id];
            if (f && !giaVisto(s0, f)) {
              const b = await OD.getRaw(REC + f.name); let j = null; try { j = JSON.parse(await b.text()); } catch (e) { /* illeggibile: si elimina */ }
              if (j && j.deleted) { st[id] = { v: j.deletedAt, deleted: true, ...vers(f) }; await chiudi(); continue; }
              if (s0 && j && isObj(j.record) && (j.record.updatedAt || 0) !== s0.v) { delete st[id]; await chiudi(); esito.tenute.push(j.record.codice || id); continue; }
            }
            const item = await OD.putSolo(REC + id + '.json', new Blob([JSON.stringify({ app: 'nembo', kind: 'sync', version: 1, deleted: true, id, deletedAt: t })], { type: 'application/json' }), 'application/json', f ? f.eTag : null);
            st[id] = { v: t, deleted: true, ...vers(item) }; delete attesa[id];
            if (f) Object.assign(f, { eTag: item.eTag, lastModifiedDateTime: item.lastModifiedDateTime });
            await DB.set('sync_state', st); await chiudi(); esito.tolteSu++;
          } catch (e) {
            if (fatale(e)) throw e;
            rinviati.add(id); if (e.code === 'CAMBIATO') again = true; else falliti.push(id); console.warn('sync: eliminazione', id, e);
          }
        }
        await DB.set('sync_state', st);
        // 3. cosa arriva
        const locals = await DB.all(); const byId = Object.fromEntries(locals.map(r => [r.id, r]));
        let changed = false, avvisate = Date.now();
        // le schermate si aggiornano anche durante un giro lungo: così non si modifica una versione già sostituita (v71)
        const arrivata = () => { changed = true; if (Date.now() - avvisate > 1500) { avvisate = Date.now(); recSubs.forEach(fn => fn()); } };
        for (const f of remoteList) {
          set({ phase: 'run', fase: 'giu', done: ++visti, total: remoteList.length });
          const id = f.name.replace(/\.json$/, '');
          if (rinviati.has(id)) continue;
          const s0 = st[id];
          const arch = byId[id] ? {} : await kv('archiviate', {});
          // già visto; se mancano file, o se l'attività qui non c'è più senza essere stata tolta o eliminata, si riprende (v71)
          if (giaVisto(s0, f) && !attesa[id] && (byId[id] || s0.deleted || arch[id])) continue;
          if (arch[id]) { st[id] = { ...(s0 || {}), ...vers(f) }; continue; } // tolta da questo dispositivo: resta su OneDrive
          if (id === busyId) { rinviati.add(id); continue; }
          // S-02 (v70): un'attività che non si riesce a ricevere non ferma più le altre; si riprova al giro dopo
          try {
            set({ text: 'Scarico ' + id });
            const b = await OD.getRaw(REC + f.name); if (!b) { rinviati.add(id); continue; }
            let remote; try { remote = JSON.parse(await b.text()); } catch (e) { continue; }
            if (!remote || remote.app !== 'nembo' || remote.kind !== 'sync') continue;
            const base = s0 ? s0.v : null, L = byId[id], lV = L ? L.updatedAt || 0 : null;
            // S-03 (v70, completata nella v71): si scrive solo se qui l'attività è ancora quella letta a inizio giro
            const scambia = async r => !(await eliminata(id)) && id !== busyId && DB.scambia(id, r, lV);
            if (remote.deleted) {
              const mia = L && (base == null ? lV > remote.deletedAt : lV !== base);
              if (mia) esito.tenute.push(L.codice || id); // modificata qui e non ancora inviata: resta, con i suoi file, e torna su OneDrive
              else if (L) {
                if (!await scambia(null)) { rinviati.add(id); continue; }
                for (const bid of fileIds(L)) await removeBlob(bid);
                delete byId[id]; esito.tolte++; arrivata();
              }
              st[id] = { v: remote.deletedAt, deleted: true, ...vers(f) };
              continue;
            }
            const [R] = pulisciRecord(remote.record); if (!R || R.id !== id) { scartati++; continue; }
            const rV = R.updatedAt || 0;
            const lChanged = base == null || lV !== base, rChanged = base == null || rV !== base;
            if (!L || (rChanged && !lChanged && rV > lV)) {
              await prendi(remote);
              if (!await scambia(R)) { rinviati.add(id); continue; }
              byId[id] = R; esito.giu++; arrivata();
            } else if (lV === rV) {
              if (attesa[id]) await prendi(remote); // stessa versione, mancavano dei file: riprovo solo quelli
            } else if (rChanged) {
              // conflitto: vince la più recente, l'altra diventa una copia. Lo è anche una versione di OneDrive più vecchia
              // di quella già sincronizzata: l'ha scritta un dispositivo non ancora alla v71 sopra la nostra
              await prendi(remote);
              const when = new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' });
              if (rV > lV) {
                const c = await copia(L, `Versione di questo dispositivo, sostituita il ${when} da una modifica più recente`);
                if (!await scambia(R)) { await togliCopia(c); rinviati.add(id); continue; }
                byId[id] = R; byId[c.id] = c; esito.giu++; esito.copie.push(c.codice);
              } else {
                const c = await copia(R, `Versione di un altro dispositivo, sostituita il ${when} da una modifica più recente`);
                esito.copie.push(c.codice); byId[c.id] = c; // la mia versione parte al punto 4
              }
              st[id] = { v: rV, ...vers(f) }; await DB.set('sync_state', st); // subito: chiudendo l'app non si rifà la copia
              arrivata(); continue;
            }
            // solo locale cambiata: parte al punto 4
            st[id] = { v: rV, ...vers(f) };
          } catch (e) { if (fatale(e)) throw e; rinviati.add(id); falliti.push(byId[id] ? byId[id].codice || id : id); console.warn('sync: ricezione', id, e); }
        }
        await DB.set('sync_state', st); await DB.set('sync_blobs', sent); await DB.set('sync_attesa', attesa);
        if (changed || esito.copie.length) recSubs.forEach(fn => fn());
        // 4. cosa va su
        // anche l'attività aperta sullo schermo va su (v69): sul telefono resta spesso aperta fino a fine giornata.
        // Non va su solo se nel frattempo è cambiata anche su OneDrive: se ne occupa il giro dopo, con il confronto.
        const ora = await kv('sync_del', {});
        const inviabili = Object.values(byId).filter(r => !r._new && !rinviati.has(r.id) && !(r.id in ora));
        const toPush = inviabili.filter(r => daInviare(r, st));
        const total = toPush.reduce((a, r) => a + new Set(blobIds(r)).size + 1, 0);
        let done = 0; const prog = () => set({ fase: 'su', done: Math.min(++done, total), total, text: `Invio ${Math.min(done, total)} di ${total}` });
        for (const r of toPush) {
          // S-02 (v70): un errore su un'attività non blocca l'invio delle altre
          // v71: si scrive solo sopra la versione vista in questo giro; se intanto l'ha cambiata un altro dispositivo, al giro dopo si confrontano
          const f = remoti.get(r.id);
          try { if (await pushRecord(r, st, sent, prog, f ? f.eTag : null)) esito.su++; else falliti.push(r.codice || r.id); }
          catch (e) { if (fatale(e)) throw e; if (e.code === 'CAMBIATO') { rinviati.add(r.id); again = true; continue; } falliti.push(r.codice || r.id); console.warn('sync: invio', r.id, e); }
          prog(); await DB.set('sync_state', st);
        }
        // file che risultavano caricati ma su OneDrive non ci sono più (v71)
        if (verifica) {
          const fatte = new Set(toPush.map(r => r.id)); let tutti = true;
          for (const r of inviabili) if (!fatte.has(r.id) && blobIds(r).some(id => !sent[id])) { if (!(await pushBlobs(r, sent, () => {})).ok) { tutti = false; falliti.push(r.codice || r.id); } }
          if (tutti) await DB.set('sync_verifica', Date.now());
        }
        try { await odCartelleAllinea(); } catch (e) { console.warn('cartelle su OneDrive', e); }
        const last = Date.now(); await DB.set('sync_last', last);
        const parts = [esito.giu && `${esito.giu} ricevute`, esito.su && `${esito.su} inviate`, esito.tolte && `${esito.tolte} eliminate`, esito.tolteSu && (esito.tolteSu === 1 ? '1 eliminazione inviata' : `${esito.tolteSu} eliminazioni inviate`)].filter(Boolean);
        if (falliti.length) parts.push(falliti.length === 1 ? '1 da riprovare' : falliti.length + ' da riprovare');
        if (rinviati.size) parts.push(rinviati.size === 1 ? '1 al prossimo giro' : rinviati.size + ' al prossimo giro');
        set({ phase: 'ok', last, text: parts.length ? parts.join(', ') : 'Tutto aggiornato', done: 0, total: 0, fase: '' });
        if (esito.copie.length) notify('warn', 'Sincronizzazione: ' + (esito.copie.length === 1 ? 'un’attività era cambiata su due dispositivi' : esito.copie.length + ' attività erano cambiate su due dispositivi'), {
          detail: 'È rimasta la modifica più recente; l\'altra versione è stata salvata come copia. Controllale e cancella quella che non serve.', items: esito.copie });
        if (esito.tenute.length) notify('warn', esito.tenute.length === 1 ? 'Un’attività eliminata è rimasta' : esito.tenute.length + ' attività eliminate sono rimaste', {
          detail: 'Un dispositivo l\'ha eliminata mentre un altro la modificava. Per non perdere le modifiche Nembo l\'ha tenuta: se non serve, eliminala di nuovo.', items: esito.tenute });
        if (esito.mancanti) notify('warn', `Sincronizzazione: ${esito.mancanti} file non ancora su OneDrive`, { detail: 'Le attività sono arrivate, ma alcune foto o allegati non erano ancora stati caricati dall\'altro dispositivo. Riapri Nembo su quel dispositivo con la rete attiva: Nembo li riprende da solo al giro dopo.' });
        if (falliti.length) notify('warn', `Sincronizzazione: ${falliti.length === 1 ? '1 attività non sincronizzata' : falliti.length + ' attività non sincronizzate'}`, {
          detail: 'Le altre sono andate. Queste si riprovano da sole al prossimo giro; se l\'avviso torna, tocca «Sincronizza ora» con una rete stabile.', items: [...new Set(falliti)] });
        if (scartati) notify('warn', `Sincronizzazione: ${scartati === 1 ? '1 elemento scartato' : scartati + ' elementi scartati'} dai controlli`, { detail: 'Attività o file arrivati da OneDrive con contenuto non valido o di tipo non ammesso: non sono stati salvati su questo dispositivo.' });
        state.notified = false; // il prossimo errore automatico torna nelle Notifiche
        if (opts.manual) toast(parts.length ? 'Sincronizzato: ' + parts.join(', ') : 'Tutto già sincronizzato');
      } catch (e) {
        const login = e.code === 'LOGIN';
        set({ phase: login ? 'login' : 'err', error: login ? 'Accesso a Microsoft da rinnovare: Impostazioni → OneDrive' : e.message, text: '', fase: '', done: 0, total: 0 });
        if (opts.manual) { if (login) await OD.token().catch(() => {}); else fail('Sincronizzazione non riuscita', e); }
        else if (!login && !state.notified) { state.notified = true; notify('err', 'Sincronizzazione non riuscita', { detail: e.message, code: errCode(e) }); }
      }
    })).finally(() => {
      running = null;
      if (!preso) { // il giro lo sta facendo un'altra scheda di Nembo
        if (opts.manual) toast('Sincronizzazione già in corso in un’altra scheda');
        schedule(20000);
      } else if (again) { again = false; schedule(5000); }
    });
    return running;
  }
  function schedule(ms = 20000) {
    if (!enabled()) return;
    clearTimeout(timer); timer = setTimeout(() => run(), ms);
  }
  // avvio: al collegamento con OneDrive, al ritorno della rete e quando l'app torna in primo piano
  let started = false;
  function start() {
    if (started) return; started = true;
    DB.get('sync_last').then(t => t && set({ last: t, phase: 'ok', text: '' }));
    OD.subscribe(() => { if (enabled()) schedule(2500); });
    addEventListener('online', () => schedule(1500));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (!state.last || Date.now() - state.last > 120000)) schedule(1500);
      // telefono bloccato o app chiusa: le modifiche partono subito, invece di aspettare la prossima apertura (v69)
      if (document.visibilityState === 'hidden' && enabled() && !running) run();
    });
    // PC con Nembo sempre aperto: prima si sincronizzava solo tornando sulla scheda; ora un controllo ogni 3 minuti (v69)
    setInterval(() => {
      if (document.visibilityState === 'visible' && enabled() && !running && navigator.onLine && (!state.last || Date.now() - state.last > 170000)) run();
    }, 60000);
  }
  return {
    run, schedule, start, elimina, daInviare, contoCambiato, accettaConto, enabled,
    set busy(id) { const was = busyId; busyId = id || null; if (was && was !== busyId) schedule(4000); },
    get state() { return { ...state }; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    onRecords(f) { recSubs.add(f); return () => recSubs.delete(f); },
    refresh() { recSubs.forEach(f => f()); }, // attività cambiata fuori dalle schermate (es. file rigenerato all'invio)
  };
})();

/* File singolo ripreso da OneDrive (v68): lo usa getBlobOd quando una foto non è su questo dispositivo,
   così le schermate e i Word non restano senza immagini mentre si aspetta il giro di sincronizzazione. */
const SYNC_BLOBS_DIR = '_nembo/blobs/';
async function syncBlobDaOneDrive(id) {
  if (!OD.account || !navigator.onLine || !/^b_[A-Za-z0-9_]{1,60}$/.test(id)) return null;
  const b = await OD.getRaw(SYNC_BLOBS_DIR + id); if (!b) return null;
  const tipo = b.size <= ALLEGATO_MAX ? await tipoFileArrivo(b) : null; if (!tipo) return null;
  const rec = { id, blob: new Blob([b], { type: tipo }), type: tipo, name: '' };
  await DB.putBlob(rec);
  const sent = (await DB.get('sync_blobs')) || {}; sent[id] = 1; await DB.set('sync_blobs', sent);
  return rec;
}

function useSync() {
  const [s, setS] = useState(Sync.state);
  useEffect(() => Sync.subscribe(setS), []);
  return s;
}
function syncLabel(s) {
  // in corso (v69): «Sincronizzato 60 %» mentre controlla OneDrive, «Invio 12 di 30» mentre manda le modifiche
  if (s.phase === 'run') return !s.total ? 'Sincronizzazione…' : s.fase === 'su' ? `Invio ${s.done} di ${s.total}` : `Sincronizzato ${Math.round(s.done / s.total * 100)} %`;
  if (s.phase === 'conto') return 'Account da confermare';
  if (s.phase === 'login') return 'Accesso da rinnovare';
  if (s.phase === 'err') return 'Sincronizzazione non riuscita';
  if (s.phase === 'offline') return 'Offline';
  if (s.last) return 'Sincronizzato ' + new Date(s.last).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return '';
}

// riquadro in Impostazioni (dentro OneDrive) e in Backup
function SyncCard({ settings, set }) {
  const s = useSync();
  const [, force] = useState(0);
  useEffect(() => OD.subscribe(() => force(x => x + 1)), []);
  const [persist, setPersist] = useState(null);
  useEffect(() => { if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(setPersist).catch(() => {}); }, []);
  const [nArch, setNArch] = useState(0);
  useEffect(() => { DB.get('archiviate').then(a => setNArch(Object.keys(a || {}).length)); }, [s.phase]);
  const on = settings.odSync !== false;
  if (!OD.configured(settings)) return null;
  return html`<div class="card">
    <label class="fg-sw"><span><b class="fw-6">Sincronizza tra i dispositivi</b><br /><small class="lock">All'apertura, quando torna la rete e poco dopo ogni modifica</small></span>
      <${Toggle} on=${on} label="Sincronizzazione automatica" set=${v => { set({ odSync: v }); if (v) Sync.schedule(1000); }} /></label>
    ${OD.account ? html`<div class="sync-st ${s.phase}">${syncLabel(s)}${s.text && s.phase !== 'run' ? ' · ' + s.text : ''}</div>
        ${s.phase === 'run' && s.total > 0 && html`<${SyncBar} s=${s} />`}
        ${persist === false && html`<div class="notice">Su questo dispositivo il browser può cancellare i dati di Nembo per fare spazio o alla chiusura. Installa Nembo come app (menu del browser → Installa) e tieni attiva la sincronizzazione: se succede, le attività tornano da OneDrive.</div>`}
        ${s.error && html`<div class="notice err">${s.error}</div>`}
        ${s.phase === 'conto' && html`<div class="notice">Questo account OneDrive è diverso da quello usato prima. La sincronizzazione è ferma finché non confermi.${nArch > 0 ? ` ${nArch === 1 ? 'Un’attività tolta' : nArch + ' attività tolte'} da questo dispositivo ${nArch === 1 ? 'è' : 'sono'} solo sull’account di prima.` : ''}</div>
          <button class="btn pri block mt-3" onClick=${() => confirm('Caricare tutte le attività di questo dispositivo sull’account collegato adesso?\n\nConferma solo se l’account è tuo.') && Sync.accettaConto()}>Usa questo account</button>`}
        ${s.phase !== 'conto' && html`<button class="btn block mt-3" disabled=${s.phase === 'run'} onClick=${() => Sync.run({ manual: true })}>${s.phase === 'run' ? html`<div class="spin" />` : html`<${Icon} n="share" s=${18} />`} Sincronizza ora</button>`}`
      : html`<p class="lead" style="margin:var(--sp-2) 0 0">Accedi con Microsoft 365 qui sopra per attivarla.</p>`}
    <p class="lead" style="margin:var(--sp-3) 0 0">Su un dispositivo nuovo basta accedere: le attività arrivano da sole. Vince la modifica più recente; se un’attività è cambiata su due dispositivi, l'altra versione resta come copia. Le attività eliminate spariscono ovunque, i file restano nella cartella dell'app su OneDrive.</p>
  </div>`;
}

// barra della sincronizzazione (v69): stessa barra del caricamento su OneDrive, con la percentuale della fase in corso
function SyncBar({ s }) {
  const pct = s.total ? Math.round(s.done / s.total * 100) : 0;
  return html`<div class="prog-bar mt-2" role="progressbar" aria-valuenow=${pct} aria-valuemin="0" aria-valuemax="100" aria-label=${syncLabel(s)}><div style=${'width:' + pct + '%'}></div></div>`;
}
