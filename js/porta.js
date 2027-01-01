/* Porta d'ingresso (v72): decide tra la landing (landing/) e l'app. Primo script delle due pagine, prima di tutto il resto.
   La landing si vede solo da computer, nel browser, con la rete, e finché su quel computer non si è mai entrati in Nembo.
   Telefoni, tablet, app installata e chi usa già Nembo vanno sempre dritti all'app: in caso di dubbio si apre l'app. */
(() => {
  if (window.top !== window.self) return; // rinnovo silenzioso di MSAL in un iframe, o pagina incorporata: ci pensa core.js
  const landing = document.currentScript.dataset.pagina === 'landing';
  const leggi = k => { try { return localStorage.getItem(k); } catch (e) { return 'no'; } }; // senza memoria: app
  const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* senza memoria */ } };
  const ua = navigator.userAgent, tocco = navigator.maxTouchPoints > 0;
  // un tablet Android con «Sito desktop» si presenta come Linux, un iPad come Mac: li tradisce il tocco
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (tocco && /Macintosh|Linux|X11|CrOS/i.test(ua));
  const computer = !mobile && (/Windows/.test(ua) || matchMedia('(any-hover: hover) and (any-pointer: fine)').matches); // anche i portatili Windows con lo schermo touch
  if (landing) { // indirizzo della landing aperto da telefono o tablet
    if (!computer) location.replace('../');
    return;
  }
  const entrato = () => scrivi('nembo_entrato', '1');
  const installata = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const inArrivo = location.hash.length > 1 || location.search.length > 1; // ritorno dall'accesso Microsoft (#code=…) o «Accedi» della landing
  if (installata || inArrivo) return entrato();
  if (!computer || innerWidth < 1000 || !navigator.onLine || leggi('nembo_entrato')) return;
  const mostra = () => { scrivi('nembo_landing', '1'); location.replace('landing/'); };
  if (leggi('nembo_landing')) return mostra();
  // prima volta con questa versione: chi usa già Nembo ha già l'archivio sul dispositivo
  if (!window.indexedDB || !indexedDB.databases) return entrato();
  indexedDB.databases().then(l => (l.some(d => d.name === 'nembo') ? entrato() : mostra()), entrato);
})();
