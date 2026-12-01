/* Split View (v66): un secondo pannello affiancato al contenuto, su tablet in orizzontale e PC.
   La scelta è per sezione e viene ricordata; la larghezza si trascina, con fermi al 30, 40 e 50 %.
   Il pannello a fuoco si riconosce dalla barra blu sotto la sua intestazione (`.aff-h`).
   Si accende e si spegne con il pulsante icona della barra in alto (`.btn-icon` con `on`,
   come la campanella delle Notifiche): niente selettori a pillola (Rilievo, v58). */

// per sezione: valore del pannello e nome per l'etichetta del pulsante
const AFF_OPZ = {
  agenda: { v: 'todo', l: 'i ToDo' },
  attivita: { v: 'dett', l: 'il dettaglio' },
};
const AFF_FERMI = [30, 40, 50];
const AFF_MIN = 24, AFF_MAX = 60, AFF_DEF = 36;

function affLeggi() { try { return JSON.parse(localStorage.getItem('nembo_aff') || '{}') || {}; } catch (e) { return {}; } }
function affScrivi(sez, patch) {
  const m = affLeggi(); m[sez] = { ...(m[sez] || {}), ...patch };
  try { localStorage.setItem('nembo_aff', JSON.stringify(m)); } catch (e) {}
  return m[sez];
}
// acceso o spento, e larghezza: come l'utente ha lasciato la sezione l'ultima volta
function useAffianca(sez) {
  const o = AFF_OPZ[sez];
  const leggi = () => { const x = affLeggi()[sez] || {}; return { s: x.s === undefined ? (o ? o.v : '') : x.s, w: x.w || AFF_DEF }; };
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
// maniglia tra i due pannelli: trascinamento, frecce da tastiera, doppio tocco per tornare al 40 %
function AffGrip({ larg, setLarg, box }) {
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
    else if (e.key === 'Home') { setLarg(AFF_DEF); e.preventDefault(); }
  };
  return html`<button type="button" class="aff-grip" role="separator" aria-orientation="vertical" aria-label="Larghezza del pannello affiancato"
    aria-valuenow=${larg} aria-valuemin=${AFF_MIN} aria-valuemax=${AFF_MAX} title="Trascina per cambiare la larghezza"
    onPointerDown=${giu} onPointerMove=${e => e.currentTarget.hasPointerCapture(e.pointerId) && muovi(e)} onDblClick=${() => setLarg(AFF_DEF)} onKeyDown=${tasto}><i></i></button>`;
}
/* I due pannelli. `main` è il contenuto della sezione, `pane` quello affiancato;
   senza pannello (o su telefono e tablet in verticale) resta solo `main`. */
function AffSplit({ sez, aff, main, pane, vuoto }) {
  const box = useRef(null);
  if (!aff || !aff.scelta || !pane) return main;
  return html`<div class="split-body aff-split" ref=${box} style=${'--aff-w:' + aff.larg + '%'}>
    <div class="split-list aff-col">${main}</div>
    <${AffGrip} larg=${aff.larg} setLarg=${aff.setLarg} box=${box} />
    <div class="split-detail aff-col">${pane || html`<div class="split-empty"><b>${(vuoto || [])[0]}</b>${(vuoto || [])[1]}</div>`}</div></div>`;
}
// intestazione di un pannello: occhiello, dettagli e la barra blu quando il pannello è a fuoco
function AffH({ occhiello, titolo, sotto, azioni }) {
  return html`<div class="aff-h"><div class="t"><div class="sec-h"><h3>${occhiello}</h3></div>
    ${titolo && html`<b>${titolo}</b>`}${sotto && html`<small>${sotto}</small>`}</div>${azioni}</div>`;
}
