# Architettura

Nembo è una **PWA offline-first** senza server: tutto gira nel browser del dispositivo e i dati restano in IndexedDB.
OneDrive (cartella dell'app, via Microsoft Graph) è facoltativo: serve per consegnare i file, sincronizzare i dispositivi,
tenere la configurazione e i backup. Il codice è pubblico su GitHub Pages; dati, modelli e configurazione non lo sono mai.

## 1. Vista d'insieme

```mermaid
flowchart LR
  subgraph Dispositivo["Dispositivo (Chrome Android, PC, tablet)"]
    SW["Service worker<br/>sw.js · cache offline"]
    UI["Interfaccia<br/>Preact + htm, script globali"]
    IDB[("IndexedDB «nembo»<br/>records · blobs · kv")]
    LS[("localStorage<br/>preferenze del dispositivo")]
    UI <--> IDB
    UI <--> LS
    SW -. serve i file dell'app .-> UI
  end
  subgraph Pages["GitHub Pages (pubblico)"]
    CODE["index.html, js/, styles.css,<br/>vendor/, fonts/, icons/"]
  end
  subgraph M365["Microsoft 365 dell'utente"]
    ENTRA["Entra ID<br/>accesso MSAL"]
    OD[("OneDrive › App › Nembo<br/>Files.ReadWrite.AppFolder")]
  end
  CFG["File di configurazione<br/>Nembo_config_Cognome.json<br/>(dati riservati, mai su GitHub)"]
  CODE -->|prima apertura e aggiornamenti| SW
  UI -->|login delegato| ENTRA
  UI <-->|Graph: carica, sincronizza,<br/>configurazione, backup| OD
  CFG -->|Carica .json| UI
```

- **Nessun backend**: niente database centrale, niente login obbligatorio. Ogni utente ha la sua configurazione.
- **OneDrive solo nella cartella dell'app**: Nembo non vede il resto del OneDrive e non cancella nulla.
- **Codice pubblico**: nessun indirizzo, ID, nome di persona, cliente o laboratorio nel codice. Tutto passa dal file di configurazione.

## 2. Struttura delle cartelle

| Cartella o file | Contenuto |
|---|---|
| `index.html` | pagina unica: CSP, ordine di caricamento degli script, contenitore dell'app |
| `sw.js` | service worker: `VERSION`, elenco `FILES` messo in cache |
| `manifest.webmanifest` | manifest della PWA (nome, icone, orientamento) |
| `styles.css` | token di Rilievo (inizio file) e stili dei componenti |
| `pdfgen.js` | compilazione dei PDF con pdf-lib |
| `js/` | codice dell'app, script globali (§ 4) |
| `landing/` | pagina di presentazione, solo da computer (v72): `index.html`, `motore.js` (linee, passaggi, gesti), `schermate.js` (contenuto), `tracciati.js` (nuvole, curve di livello, pianta), `rilievo.css` (token), `img/`; fuori dalla cache del service worker |
| `vendor/` | librerie incluse: Preact, hooks, htm, MSAL, signature_pad, pdf-lib, PDF.js 4.10, JSZip, ExcelJS, docx |
| `fonts/` | IBM Plex Sans e Mono (woff2) |
| `icons/`, `splash/` | icone e schermate di avvio |
| `novita/` | immagini delle presentazioni delle Novità |
| `globals.json` | funzioni globali per ESLint |
| `docs/` | questa documentazione |

Fuori dal repository: file di configurazione, modelli aziendali, backup, audit, backlog, sorgenti di guida e presentazione.

## 3. Livelli

```mermaid
flowchart TB
  A["Shell e navigazione<br/>app.js: App, SideNav, TabBar · impostazioni.js · backup.js · config.js"]
  B["Schermate delle attività<br/>dda · mappatura · ra · radon · aria · hs · verbale · firme · clienti · agenda · cerca · home"]
  C["Funzioni condivise<br/>plan.js (planimetrie) · file.js (scheda File) · riepilogo.js · selezione.js · guida.js · novita.js"]
  D["Documenti<br/>pdfgen.js (PDF) · office.js (Excel/Word) · hs-word.js · hs-leggi.js · vs-word.js"]
  E["Dati, controlli e rete<br/>core.js (DB, foto, componenti, versione) · controlli.js (verifiche, firme) · onedrive.js (Graph) · sync.js"]
  F["Librerie in vendor/<br/>Preact, hooks, htm, MSAL, signature_pad; su richiesta: pdf-lib, PDF.js 4.10, JSZip, ExcelJS, docx"]
  A --> B --> C --> D --> E --> F
  A --> E
  B --> E
```

## 4. Moduli

Tutti i file sono **script globali** caricati in ordine da `index.html` (nessun `import`, nessuna build).
Ogni file usa le funzioni dei file caricati prima; `globals.json` le elenca per ESLint.

| Ordine | File | Ruolo |
|---|---|---|
| 1 | `vendor/preact.min.umd.js`, `hooks.umd.js`, `htm.umd.js` | Rendering (componenti con `html\`…\``) |
| 2 | `vendor/signature_pad.umd.min.js`, `msal-browser.min.js` | Firma a schermo, accesso Microsoft |
| 3 | `pdfgen.js` | PDF con pdf-lib: scheda radon, schede campioni, fogli firme, schede aria |
| 4 | `js/core.js` | Versione, controllo anti-iframe, tema, `DB` (IndexedDB), foto, `needLib`, componenti base, `TIPO_COL`, `PRINT`, `migraRecord` |
| 4b | `js/affianca.js` | Due pannelli affiancati (`AffSplit`, `AffBtn`, v66) e split screen dell'attività con la planimetria (`PlanAff`, `PlanPane`, v67), da 1000 px |
| 5 | `js/capture.js` | Scanner codici a barre, firma a schermo intero, fotocamera interna (Foto · Video), galleria, smistamento di foto e video |
| 6 | `js/plan.js` | Planimetrie: visualizzatore PDF.js, strumenti di disegno, etichette, PDF annotato, import da JSON |
| 7 | `js/office.js` | Excel (ExcelJS, JSZip sul modello) e Word (docx) |
| 8 | `js/campioni.js`, `js/dda.js`, `js/mappatura.js`, `js/radon.js`, `js/ra.js` | Attività ambientali, import e indagine precedente; campioni e NC condivisi da DDA e Mappatura in `campioni.js` (v54) |
| 9 | `js/hs-data.js`, `js/hs-word.js`, `js/hs-leggi.js`, `js/hs.js`, `js/hs-note.js` | Sopralluogo HSE: dati fissi e modello dell'attività, motore Word, lettura dei report precedenti (v54), report a schede e checklist, sopralluogo a note (v53) |
| 10 | `js/verbale.js`, `js/vs-word.js` | Verbale HSE |
| 11 | `js/clienti.js`, `js/novita.js`, `js/guida.js`, `js/riepilogo.js`, `js/cerca.js` | Clienti, Novità, guida, riepilogo email, ricerca |
| 12 | `js/firme.js`, `js/aria.js`, `js/file.js` | Fogli firme, monitoraggio aria, scheda File |
| 13 | `js/controlli.js` | Verifica allegati, pulizia dei dati in ingresso, firma dei backup, PIN della firma, impronta dei fogli |
| 14 | `js/selezione.js` | Selezione di più attività |
| 15 | `js/agenda.js` | Programmazione, piano JSON, .ics |
| 16 | `js/onedrive.js` | `OD` (MSAL + Graph), caricamento per attività, stato di invio |
| 17 | `js/sync.js` | Sincronizzazione tra dispositivi (`_nembo/`) |
| 18 | `js/todo.js`, `js/gestione.js` | Stato di avanzamento (`AVANZ`, `avanzDi`), ToDo (record `todo`, inserimento rapido, predefiniti per tipo e stato); elenco «Attività» da PC: tabella, Kanban, dettaglio in sola lettura (v63) |
| 18b | `js/home.js` | Oggi, Nuova attività, `attAperta`, `daCompletare`, ToDo di oggi |
| 19 | `js/backup.js`, `js/config.js`, `js/impostazioni.js` | ZIP, ripristino e pagina Backup; file di configurazione e copia su OneDrive; Impostazioni, dati sul dispositivo e Notifiche (v54, prima in `app.js`) |
| 20 | `js/app.js` | `App`: stato globale, sincronizzazione dalla Home, navigazione, avvio |

```mermaid
flowchart LR
  app[app.js] --> home[home.js]
  app --> sync[sync.js] --> od[onedrive.js]
  app --> imp["impostazioni.js · config.js · backup.js"] --> ctl[controlli.js]
  home --> forms["dda / mappatura / ra / radon / aria / hs / verbale / firme"]
  forms --> plan[plan.js]
  forms --> file[file.js] --> docs["pdfgen.js · office.js · hs-word.js · vs-word.js"]
  forms --> core[core.js]
  sync --> ctl
  od --> core
  ctl --> core
  plan --> core
```

## 5. Avvio

```mermaid
sequenceDiagram
  participant B as Browser
  participant SW as Service worker
  participant A as App (app.js)
  participant DB as IndexedDB
  participant OD as OneDrive
  B->>SW: richiesta index.html
  SW-->>B: dalla cache (cache-first)
  B->>A: carica gli script in ordine, core.js applica stile e aspetto
  A->>DB: DB.all() (passa da migraRecord), settings, lastBackup, modelli
  A->>A: Novità da mostrare? Benvenuto (solo senza dati)? Promemoria radon
  A->>OD: OD.init(settings) con ID applicazione e tenant della configurazione
  alt account collegato
    A->>OD: configurazione su OneDrive: proponi il ripristino o tienila aggiornata
    A->>OD: se un altro dispositivo ha modelli diversi, proponi cosa prendere (v68)
    A->>A: Sync.start(): primo giro di sincronizzazione
  end
  A-->>B: Oggi
```

- Prima di tutto `js/porta.js` decide tra app e landing (v72, D-51); non dichiara nomi globali.
- Prima del disegno `core.js` applica stile e aspetto (`nembo_style`, `nembo_mode`) e blocca l'apertura dentro un iframe.
- Il service worker risponde dalla cache; un aggiornamento arriva al secondo avvio (nuova `VERSION` in `sw.js`).

## 6. Navigazione

Stato `route = { v, id?, p?, from? }` in `App`; il tasto Indietro (Android e browser) passa da `Back` (pila di funzioni) e `history`.

| Rotta | Schermata |
|---|---|
| `home` | Oggi |
| `attivita`, `todo` | Attività (tabella e Kanban) e ToDo (v63); `attivita` solo dal menu laterale |
| `ddaList` → `dda`, `mappaturaList` → `mappatura`, `raList` → `ra`, `radonList` → `radon`, `ariaList` → `aria` | Elenchi e schede Ambiente |
| `hsList` → `hs`, `vsList` → `vs` | HSE |
| `firmeList` → `firme`, `cliList` → `cli`, `agenda`, `cerca`, `backup` | Strumenti |
| `settings` (con `p` = pagina), `notifiche` | Impostazioni e Notifiche |

- **Sotto 1000 px**: tab bar in basso, una schermata alla volta, barra «‹ Padre» nelle schermate figlie.
- **Da 1000 px**: menu laterale, elenco e scheda affiancati (`DETAIL_OF`), barra in alto con Cerca, + e campanella.
- **Notifiche** (v51): in Oggi l'icona di sincronizzazione prende il posto della campanella; gli errori non letti sono un pallino rosso sul profilo (avatar in Oggi, profilo nel menu laterale) e «Notifiche» è la prima voce delle Impostazioni. Nelle altre schermate la campanella resta.

## 7. Stato e salvataggio

- `App` tiene `allRecs` (tutti i record), `records` (solo attività), `todos` (ToDo, v63), `settings`, `route`. `useTodoPredef` guarda i cambi di stato delle attività e aggiunge i ToDo predefiniti.
- Verso SharePoint (D-43): il salvataggio passa sempre da `saveRec`/`removeRec` e dalla sincronizzazione; un secondo modo di salvare (elenchi SharePoint) si aggiungerà lì, senza toccare le schermate.
- Ogni scheda usa `useAutosave`: ogni modifica aggiorna `updatedAt`, salva dopo 500 ms (e subito se l'app va in background) con `saveRec` → `DB.put` → `Sync.schedule()`.
- Attività aperta (v60): `useAutosave` registra l'attività in `_vDest` già al primo disegno; `vDest()` la restituisce ai componenti che non ricevono `up`, come il tasto Video (`VideoIn`), che salva in `r.video` con `ref` = punto in cui è stato fatto.
- `recDest(id)` (v68) prende dalla stessa pila l'attività aperta per aggiornarla dall'esterno: la usa l'invio su OneDrive quando rigenera un documento non più aggiornato (`fileRigeneraVecchi`); se non è aperta, `DB.put` più `Sync.refresh()`.
- Le impostazioni si salvano a ogni modifica (`setSettings`); dalla v51 anche la configurazione su OneDrive, 5 s dopo.
- Richieste a Graph ripetute fino a 3 volte su 429 e 5xx, con `Retry-After` (v70, `gFetch`); timeout di 30 s più 1 s ogni 32 KB inviati.
- Invii su OneDrive tre alla volta (`inParallelo`, `OD_INSIEME`, v64); i registri `od_sent`, `od_files`, `od_log` si scrivono uno alla volta (`odInSerie`). Ogni richiesta Graph ha un tempo massimo (`gFetch`, 30 s più il corpo a 32 KB/s).
- Miniature delle foto negli elenchi create al momento a 256 px e tenute solo in memoria (`thumbUrl`, v64).
- Immagini e allegati mancanti sul dispositivo ripresi da `_nembo/blobs/` quando servono (`getBlobOd`, `syncBlobDaOneDrive`, v68); gli id cercati senza esito non si richiedono di continuo.
- Store reattivi leggeri con `subscribe`: `Sync`, `OD`, `Sel` (selezione), notifiche, configurazione su OneDrive.

## 8. Librerie e offline

- Tutto in `vendor/` e `fonts/`, **nessuna CDN**; la CSP lo impone.
- Le librerie pesanti si caricano quando servono: `needLib('pdflib' | 'pdfjs' | 'jszip' | 'exceljs' | 'docx')`. PDF.js 4.10 è un modulo ES (`import()`), con il worker in `vendor/pdfjs.worker.min.mjs`.
- `sw.js` mette in cache tutti i file elencati in `FILES`: ogni file nuovo va aggiunto lì.
- Visore PDF (v60, `PdfViewer` in `js/controlli.js`): le pagine sono immagini create al momento (`_virtuali` in `blobUrl`), una per volta, solo per la pagina aperta e le vicine; in memoria al massimo `PDF_TENUTE` = 12 pagine, le altre si ridisegnano quando ci si torna. Nessun limite di pagine.
- Foto e video (v60): il campo foto accetta solo foto e il video ha il suo campo (`input._vid`), perché Android apre la fotocamera del telefono solo se il campo accetta un tipo solo; galleria e fotocamera di Nembo smistano foto e video con `consegna` (`js/capture.js`).

CSP (in `index.html`):
`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' https://login.microsoftonline.com https://graph.microsoft.com https://*.sharepoint.com; frame-src https://login.microsoftonline.com; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`

## 9. Integrazioni esterne

| Servizio | Uso | Autenticazione |
|---|---|---|
| Microsoft Entra ID | accesso dell'utente | MSAL Browser, flusso SPA con PKCE, redirect; ID applicazione e tenant dal file di configurazione |
| Microsoft Graph (OneDrive) | invio, sincronizzazione, configurazione, backup nella cartella dell'app (`me/drive/special/approot`) | token delegato `User.Read`, `Files.ReadWrite.AppFolder`, `offline_access`; rinnovo silenzioso, poi redirect |
| GitHub Pages | pubblicazione del codice statico | nessuna (pagina pubblica) |
| Riconoscimento vocale di Chrome | dettatura nei campi | gestito dal browser; l'audio va a Google (segnalato nella Guida) |

Nessun altro servizio: niente CDN, font esterni, analytics o tracciamento.
Flusso dei dati delle operazioni principali (salvataggio, sincronizzazione, invio, backup, configurazione, import, generazione dei file, aggiornamento): [FLUSSI.md](FLUSSI.md).

## 10. Interfaccia: Rilievo

- Token all'inizio di `styles.css`: colori dei quattro temi (Essenziale e Originale, chiaro e scuro), `--fs-*`, `--r-*`, `--sp-*`, `--sh-*`, `--t-*`.
- `TIPO_COL` (colore per tipo di attività) e `PRINT` (colori fissi di stampa) in `core.js`.
- Niente valori scritti a mano nel CSS o negli `style=`: classi `mt-*`, `mb-*`, `lead-gap`, `grow`… e token.
- Dettaglio dei token e dei componenti: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- Componenti documentati in Rilievo: pulsanti, card, blocco navy, avvisi, righe, campi, badge, indicatore di stato, scheda File, selezione, impostazioni a gruppi, suggerimenti, primi passi, sincronizzazione.

## 11. Test

- Server locale (`python3 -m http.server`) e Playwright con Chromium; `service_workers='block'` per i test di interfaccia.
- Dati di prova creati con le funzioni dell'app (`newDda`, `newRa`, `DB.put`…), solo inventati.
- Prima di un rilascio: nessun errore in console; quattro temi; telefono, tablet verticale e orizzontale, PC; selezione; offline con il service worker attivo; import di prova; Graph simulato per sincronizzazione e backup.

## 12. Rilascio

Ramo della versione → prove → merge in `main` (GitHub Pages). La procedura completa è in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
