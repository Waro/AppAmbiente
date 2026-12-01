/* Split View (v66): un secondo pannello affiancato al contenuto, su tablet in orizzontale e PC.
   La scelta è per sezione e viene ricordata; la larghezza si trascina, con fermi al 30, 40 e 50 %.
   Il pannello a fuoco si riconosce dalla barra blu sotto la sua intestazione (`.aff-h`). */

// opzioni per sezione: [valore, etichetta]; il primo valore è quello proposto
const AFF_OPZ = {
  agenda: [['todo', 'ToDo'], ['', 'Nessuno']],
  attivita: [['dett', 'Dettaglio'], ['', 'Nessuno']],
};
const AFF_FERMI = [30, 40, 50];
const AFF_MIN = 24, AFF_MAX = 60, AFF_DEF = 36;

function affLeggi() { try { return JSON.parse(localStorage.getItem('nembo_aff') || '{}') || {}; } catch (e) { return {}; } }
function affScrivi(sez, patch) {
  const m = affLeggi(); m[sez] = { ...(m[sez] || {}), ...patch };
  try { localStorage.setItem('nembo_aff', JSON.stringify(m)); } catch (e) {}
  return m[sez];
}
// scelta e larghezza della sezione: quello che l'utente ha scelto l'ultima volta
function useAffianca(sez) {
  const opz = AFF_OPZ[sez] || [];
  const [st, setSt] = useState(() => { const s = affLeggi()[sez] || {}; return { s: s.s === undefined ? (opz[0] || [''])[0] : s.s, w: s.w || AFF_DEF }; });
  useEffect(() => { const s = affLeggi()[sez] || {}; setSt({ s: s.s === undefined ? (opz[0] || [''])[0] : s.s, w: s.w || AFF_DEF }); }, [sez]);
  const setScelta = s => { affScrivi(sez, { s }); setSt(x => ({ ...x, s })); };
  const setLarg = w => { const v = Math.round(Math.min(AFF_MAX, Math.max(AFF_MIN, w))); affScrivi(sez, { w: v }); setSt(x => ({ ...x, w: v })); };
  return { scelta: st.s, larg: st.w, setScelta, setLarg, opz };
}
// pillola con il menu a tendina, come i filtri delle Attività
function AffSel({ sez, scelta, setScelta }) {
  const opz = AFF_OPZ[sez] || [];
  if (opz.length < 2) return null;
  return html`<label class="att-flt aff-sel"><${Icon} n="split" s=${20} /><span class="sr">Pannello affiancato</span>
    <select value=${scelta} aria-label="Pannello affiancato" onChange=${e => setScelta(e.target.value)}>
      ${opz.map(([v, l]) => html`<option key=${v} value=${v}>${v ? 'Affianca: ' + l : 'Senza pannello'}</option>`)}</select></label>`;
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
