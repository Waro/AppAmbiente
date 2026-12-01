/* Split View (v66): un secondo pannello affiancato al contenuto, su tablet in orizzontale e PC.
   Il pannello è per sezione e resta come lo lasci, larghezza compresa.
   Componenti di Rilievo, nessuno nuovo: si accende con il pulsante icona della barra in alto
   (`.btn-icon` con `on`, come la campanella; niente selettori a pillola, v58) e l'intestazione
   del pannello è il titolo di sezione `.sec-h`. L'unico elemento nuovo è la maniglia `.aff-grip`. */

// per sezione: valore del pannello e nome per l'etichetta del pulsante
const AFF_OPZ = {
  agenda: { v: 'todo', l: 'i ToDo' },
  attivita: { v: 'dett', l: 'il dettaglio' },
};
const AFF_FERMI = [30, 40, 50];
const AFF_MIN = 24, AFF_MAX = 60, AFF_DEF = 36;
// la planimetria è la superficie di lavoro, non il riferimento: parte più larga della scheda
const AFF_DEF_SEZ = { planimetria: 58 };
const affDef = sez => AFF_DEF_SEZ[sez] || AFF_DEF;

function affLeggi() { try { return JSON.parse(localStorage.getItem('nembo_aff') || '{}') || {}; } catch (e) { return {}; } }
function affScrivi(sez, patch) {
  const m = affLeggi(); m[sez] = { ...(m[sez] || {}), ...patch };
  try { localStorage.setItem('nembo_aff', JSON.stringify(m)); } catch (e) {}
  return m[sez];
}
// acceso o spento, e larghezza: come l'utente ha lasciato la sezione l'ultima volta
function useAffianca(sez) {
  const o = AFF_OPZ[sez];
  const leggi = () => { const x = affLeggi()[sez] || {}; return { s: x.s === undefined ? (o ? o.v : '') : x.s, w: x.w || affDef(sez) }; };
  const [st, setSt] = useState(leggi);
  useEffect(() => setSt(leggi()), [sez]);
  const setScelta = s => { affScrivi(sez, { s }); setSt(x => ({ ...x, s })); };
  const setLarg = w => { const v = Math.round(Math.min(AFF_MAX, Math.max(AFF_MIN, w))); affScrivi(sez, { w: v }); setSt(x => ({ ...x, w: v })); };
  return { scelta: st.s, larg: st.w, setScelta, setLarg };
}
// pulsante icona della barra in alto: acceso quando il pannello c'è
function AffBtn({ sez, scelta, setScelta }) {
  const o = AFF_OPZ[sez]; if (!o) return null;
  const on = scelta === o.v;
  const lab = on ? 'Chiudi il pannello affiancato' : 'Affianca ' + o.l;
  return html`<button class=${'btn-icon' + (on ? ' on' : '')} aria-pressed=${on} aria-label=${lab} title=${lab}
    onClick=${() => setScelta(on ? '' : o.v)}><${Icon} n="split" s=${20} /></button>`;
}
// maniglia tra i due pannelli: trascinamento, frecce da tastiera, doppio tocco per tornare com'era
function AffGrip({ larg, setLarg, box, sez }) {
  const muovi = e => {
    const el = box.current; if (!el) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    let p = (r.right - e.clientX) / r.width * 100;
    const f = AFF_FERMI.find(x => Math.abs(x - p) < 2.5); if (f) p = f;
    setLarg(p);
  };
  const giu = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault(); muovi(e);
  };
  const tasto = e => {
    if (e.key === 'ArrowLeft') { setLarg(larg + 2); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setLarg(larg - 2); e.preventDefault(); }
    else if (e.key === 'Home') { setLarg(affDef(sez)); e.preventDefault(); }
  };
  return html`<div class="aff-grip" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Larghezza del pannello affiancato"
    aria-valuenow=${larg} aria-valuemin=${AFF_MIN} aria-valuemax=${AFF_MAX} title="Trascina per cambiare la larghezza"
    onPointerDown=${giu} onPointerMove=${e => e.currentTarget.hasPointerCapture(e.pointerId) && muovi(e)} onDblClick=${() => setLarg(affDef(sez))} onKeyDown=${tasto}><i></i></div>`;
}
/* I due pannelli. `main` è il contenuto della sezione, `pane` quello affiancato;
   senza pannello (o su telefono e tablet in verticale) resta solo `main`. */
function AffSplit({ sez, aff, main, pane, vuoto, forza }) {
  const box = useRef(null);
  if (!pane || !aff || (!forza && !aff.scelta)) return main;
  return html`<div class="split-body aff-split" ref=${box} style=${'--aff-w:' + aff.larg + '%'}>
    <div class="split-list aff-col">${main}</div>
    <${AffGrip} larg=${aff.larg} setLarg=${aff.setLarg} box=${box} sez=${sez} />
    <div class="split-detail aff-col">${pane || html`<div class="split-empty"><b>${(vuoto || [])[0]}</b>${(vuoto || [])[1]}</div>`}</div></div>`;
}
// intestazione di un pannello: il titolo di sezione di Rilievo, con il dettaglio come `.hint`
function AffH({ occhiello, sotto }) {
  return html`<div class="sec-h mt-0"><h3>${occhiello}</h3>${sotto && html`<span class="hint">${sotto}</span>`}</div>`;
}

/* ---------------- Planimetria affiancata (v67) ----------------
   Lo Split screen di un'attività: la scheda a sinistra, la pianta a destra, senza menu né elenco.
   L'elenco delle planimetrie resta nella scheda (`PlanList`); con lo Split screen acceso, toccarne una
   non apre più la pianta a tutto schermo ma la mette nel pannello, che la disegna con lo stesso visore. */
const PlanAff = (() => {
  let on = false, planId = null, ctx = null; // ctx: etichette, pianta e salvataggio pubblicati dalla scheda
  const subs = new Set();
  const emit = () => subs.forEach(f => f());
  return {
    get on() { return on; },
    get planId() { return planId; },
    get ctx() { return ctx; },
    accendi(v) { on = !!v; if (!on) planId = null; emit(); },
    apri(id) { planId = id; emit(); },
    chiudi() { planId = null; emit(); },
    pubblica(c) { ctx = c; },  // la scheda si è appena ridisegnata: niente emit, ridisegna già tutto
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
})();
function usePlanAff() {
  const [, f] = useState(0);
  useEffect(() => PlanAff.subscribe(() => f(x => x + 1)), []);
  return PlanAff;
}
/* Il pannello con la pianta. Lo disegna un componente suo, dopo la scheda nello stesso giro:
   così le etichette e la pianta appena scelta sono quelle di adesso. */
function PlanPane() {
  const pa = usePlanAff();
  const c = pa.on && PlanAff.ctx;
  if (!c || !c.plan) return html`<div class="split-empty"><b>Nessuna planimetria aperta</b>Toccane una nella scheda, sotto Planimetrie.</div>`;
  return html`<div class="plan-pane"><${PlanViewer} key=${c.plan.id} inPane plan=${c.plan} labels=${c.labels} altrove=${c.altrove} pre=${c.pre}
    onChange=${c.onChange} onClose=${() => { PlanAff.chiudi(); c.onPre && c.onPre(); }} /></div>`;
}
// pulsante dello Split screen nella barra in alto dell'attività aperta
function PlanAffBtn({ on, set }) {
  const lab = on ? 'Chiudi lo split screen' : 'Split screen: scheda e planimetria affiancate';
  return html`<button class=${'btn-icon' + (on ? ' on' : '')} aria-pressed=${on} aria-label=${lab} title=${lab}
    onClick=${() => set(!on)}><${Icon} n="split" s=${20} /></button>`;
}
