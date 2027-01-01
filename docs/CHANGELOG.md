# Changelog

Formato ispirato a [Keep a Changelog](https://keepachangelog.com/it/1.1.0/). Nembo non usa SemVer: le versioni sono `nembo-vNN`, le correzioni urgenti `nembo-vNNb` (vedi [DECISIONS.md](DECISIONS.md), D-12). Il testo per gli utenti di ogni versione è in `js/novita.js`.

## [Non rilasciato]

## [nembo-v72] — 2027-01-01

### Aggiunto
- **Landing da computer** (`landing/`): pagina di presentazione a scena unica. Le stesse 170 linee compongono curve di livello, planimetria, tablet, telefono, Kanban, scheda campioni e accesso; un gesto = un passaggio. File propri, nessuna libreria, nessuna CDN, CSP con `connect-src 'self'`. Non è in `FILES`: telefoni e tablet non la scaricano.
- **Porta d'ingresso** (`js/porta.js`, primo script di `index.html` e di `landing/index.html`): dall'indirizzo di Nembo si va alla landing solo da computer, nel browser, con la rete, con la finestra di almeno 1000 px e se su quel computer non si è mai entrati in Nembo (`nembo_entrato`, oppure archivio `nembo` già presente). App installata, telefoni, tablet (anche con «Sito desktop») e ritorno dall'accesso Microsoft (`#code=…`) vanno all'app.
- **«Accedi con Microsoft» della landing** (`?accedi=1`, `accediDaLanding` in `js/app.js`): con la configurazione caricata parte l'accesso; senza, si apre Impostazioni → File di configurazione.
- Modulo «Chiedi informazioni» già pronto nella landing ma nascosto finché `CONFIG.modulo` (`landing/schermate.js`) è vuoto: manca il servizio che riceve le richieste.

## [nembo-v71] — 2026-12-23

### Corretto
- **Sincronizzazione senza perdite** (`js/sync.js`, `js/onedrive.js`, `js/core.js`):
  - S-05 Account: i registri valgono per un account solo (kv `sync_conto`). Con un account o un tenant diverso la sincronizzazione, il caricamento e la configurazione su OneDrive si fermano finché non si conferma («Usa questo account»); poi i registri si azzerano e tutto si ricarica. Prima Nembo scriveva «Tutto aggiornato» senza caricare nulla, e «Rimuovi i dati» dava le attività per salvate.
  - S-06 `OD.putSolo`: attività e lapidi si scrivono solo sopra la versione già vista (`If-Match`; `conflictBehavior=fail` se il file non c'è). Se intanto è cambiata, al giro dopo si confrontano e nasce la copia. Se il browser non lascia passare `If-Match` si rilegge l'eTag subito prima di scrivere.
  - S-07 Versioni confrontate per differenza e non per «più recente» (`Sync.daInviare`); `updatedAt` cresce sempre (`useAutosave`, `DB.salva`). Prima, con un orologio avanti, la modifica dell'altro dispositivo non partiva.
  - S-08 Modifica contro eliminazione: un'attività modificata e non ancora inviata non si elimina, resta con i suoi file e torna su OneDrive, con un avviso.
  - S-09 `DB.scambia`: ricezione, conflitto ed eliminazione scrivono solo se l'attività è ancora quella letta, nella stessa transazione. `DB.elimina` toglie l'attività e segna la lapide insieme.
  - S-10 Verifica: ciò che risulta caricato ma su OneDrive non c'è più si rimanda (attività a ogni giro, file una volta al giorno o con «Sincronizza ora»); un'attività sparita dal dispositivo senza essere stata eliminata si riprende.
  - S-11 Un solo giro alla volta anche con più schede aperte (Web Locks).

### Aggiunto
- `tools/prove-sync.py`: prove della sincronizzazione nel browser con OneDrive simulato e dati inventati.

### Documentazione
- Documenti allineati alla v70 (2026-12-23): README (OneDrive, scheda File, modelli, elenchi, file del codice), guida rapida, requisiti, architettura (`js/affianca.js`), checklist di rilascio (testi applicati ed elencati, D-13), indice. Nuove decisioni D-48 (documenti rifatti all'invio), D-49 (una cartella per attività), D-50 (modelli e configurazione da OneDrive). Nessuna modifica al codice.

## [nembo-v70] — 2026-12-18

### Corretto
- **Sincronizzazione con OneDrive più robusta** (`js/sync.js`, `js/onedrive.js`):
  - S-01 `gFetch`: fino a 3 tentativi su 429 e 5xx, con `Retry-After` (al massimo 30 s), e sulle richieste cadute con la rete attiva. Prima una sola risposta così fermava tutto il giro.
  - S-02 `Sync.run`: un'attività che non si riesce a ricevere o inviare non blocca più le altre; si riprova al giro dopo, con l'avviso «N attività non sincronizzate» e i codici. Prima un'attività in errore poteva bloccare l'invio di tutte quelle dopo, a ogni giro.
  - S-03 `DB.rec`: prima di sostituire un'attività con la versione di OneDrive si rilegge quella del dispositivo; se è cambiata durante il giro non viene sovrascritta.
  - S-04: versione dei file con l'eTag (`sync_state[id].e`) oltre all'ora di modifica, che OneDrive dà al secondo: due scritture nello stesso secondo non sembrano più la stessa versione.
- **B-01** `OdAuto.carica`: il caricamento subito non rinomina più la cartella (`odCartellaPer(…, { senzaRinomina: true })`); la rinomina resta in «Invia a OneDrive» e nella scheda File.
- **B-02** `checkTemplate`: il modello Excel della scheda campioni si prova al caricamento (foglio MASSIVI e, se c'è, ARIA); un modello senza la riga «#» viene rifiutato subito invece di dare errore in sopralluogo.

### Modificato
- **D-01** `CampiLuogo` (`js/core.js`): campi comuni dell'anagrafica in un solo componente, nello stesso ordine in DDA, Mappatura, RA, Monitoraggio aria, Verbale HSE e Sopralluogo HSE (Commessa, Cliente, Città, Indirizzo, Sito, Data, Ora e durata, Tecnico). Nel sopralluogo HSE prima venivano Sito, Indirizzo e Città, con Cliente e Commessa più in basso. La campagna radon ha campi propri e resta com'è.
- **D-02** `campioniOps`, `usePlanCampioni`, `sitiDi` (`js/campioni.js`): parti comuni della scheda Campioni di DDA e Mappatura.
- **D-03** `wrapTesto` (`pdfgen.js`): una sola funzione per andare a capo nei PDF; nelle schede aria ora si spezzano anche le parole più lunghe della riga.
- **P-01** `odCartelleCarica`: `cartelle.json` in memoria per 60 s; «Invia a OneDrive» lo rilegge sempre.
- **P-02** `fileOpen`: l'indirizzo temporaneo di un PDF aperto si libera dopo 5 minuti.

### Rimosso
- **O-01** Frasi ricorrenti e riformulazione dell'HSE (`FrasiSheet`, `RiformulaSheet`, `hsRiformula`, `HS_FRASI`, `HS_TEC_RULES`): già tolte dall'interfaccia nel redesign v56. La chiave `hs_frasi` resta sul dispositivo e non è più usata.
- **O-02, R-01** variabili mai usate (`setM`, `setImg` in `hs.js`; `stop`, `wake` in `odSync`) e la chiave `q` scritta due volte in `useFiltriAtt`.

## [nembo-v69] — 2026-12-17

### Corretto
- **Attività aperta e sincronizzazione** (`Sync.run` in `js/sync.js`): l'attività aperta sullo schermo va su OneDrive come le altre; resta ferma solo se nello stesso giro è cambiata anche su OneDrive (`rinviati`). Prima sul telefono restava ferma finché non si chiudeva, e sul PC non arrivava senza forzare l'invio.
- **File che non arriveranno** (`pullBlobs`, `pushBlobs`): i blob senza voce nel record remoto (video già caricati e tolti dal telefono) o con `grande: 1` (oltre 60 MB) non si aspettano più, e un file oltre 60 MB non blocca l'invio dell'attività. Prima l'attività sul PC restava in `sync_attesa` per sempre, con l'avviso a ogni giro.
- **PC sempre aperto** (`Sync.start`): controllo ogni 3 minuti con l'app in primo piano e un giro quando l'app va in secondo piano. Prima si sincronizzava solo tornando sulla scheda dopo 2 minuti.
- **Selettore dei file su Android** (`leggiFileScelto`, `ACCEPT_DOCX`, `ACCEPT_XLSX`, `ACCEPT_PDF` in `js/core.js`): lettura ripetuta per i file di OneDrive non ancora scaricati e messaggio chiaro; `application/octet-stream` ammesso nei modelli; la configurazione si riconosce dal contenuto anche senza `.json` nel nome.

### Aggiunto
- **Una cartella per attività su tutti i dispositivi** (`_nembo/cartelle.json`, `odCartelleCarica`, `odCartellaPer`, `odCartelleSalva`, `odCartelleAllinea`, `odCartellaRinominata`, `OD.rinomina`, `OD.pulisci` in `js/onedrive.js`): il nome della cartella è condiviso; quando cambiano codice, cliente o sito la cartella si rinomina invece di nascerne una nuova; le copie da conflitto usano la cartella dell'originale (`dati_copia.json`).
- **Revisioni dentro la cartella** (`odNomeRev`, al posto di `odGiaCaricato`): stesso nome e peso → già caricato; stesso nome e contenuto diverso → `_rev1`, `_rev2`…, senza sostituire. Vale per foto, allegati, video e planimetrie annotate (prima sostituite a ogni invio).
- **Modelli da OneDrive** (`CfgModelliCard`, `CfgModelliSheet` in `js/config.js`): in Impostazioni → Modelli, modello per modello, con lo stato (non su questo dispositivo, diverso, uguale). `applicaConfig` accetta `soloModelli`.
- **Ripristino della configurazione con scelta** (`CfgRestoreSheet`, `cfgVersioniOd`, `cfgDaOneDrive(path)`): copia (ultima o di inizio mese) e parti da prendere.
- **Avanzamento** (`SyncBar`, `syncLabel`, `.prog-bar`, `.prog-conta`, `conta` di `Progress`): caricamento su OneDrive con «Invio 12 di 30» e sotto la barra che si riempie; sincronizzazione con «Sincronizzato 60 %» mentre controlla OneDrive e «Invio 12 di 30» mentre manda le modifiche, nel menu laterale e in Impostazioni → OneDrive (con la barra).
- **Avviso sui dati del dispositivo** (`SyncCard`): se il browser non garantisce di tenere i dati (`navigator.storage.persisted()` falso), invito a installare Nembo come app.

## [nembo-v68] — 2026-12-03

### Corretto
- **Impronta dei file generati** (`fileSig`, `FILE_SKIP_HS` in `js/file.js`): nei sopralluoghi HSE comprende la chiave `schede`, che lì è il contenuto del report e non il registro delle schede congelate delle DDA. Prima il tasto restava verde dopo il sopralluogo e riapriva il file generato in precedenza.
- **Modello usato** (`tplSig`, `tplSigSalva`, `tplSigTutti` in `js/core.js`, nuova chiave kv `tpl_sig` aggiornata da Impostazioni → Modelli, dal ripristino del backup e dalla configurazione; `fileModVecchio` in `js/file.js`): ogni revisione registra l'impronta del modello con cui è stata fatta (`files[chiave][].tpl`). Il modello non entra nell'impronta dei dati, così un modello nuovo non rende da rigenerare i report già consegnati: sotto il file compare «Fatto con il modello di prima» (`small.fmod`, `--warn`) e si decide con «Rigenera».
- **Copie delle foto su OneDrive** (`odElenchiCache`, `odGiaCaricato` in `js/onedrive.js`, `OD.elenco` e `OD.percorso`): prima di caricare una foto o un allegato si guarda se nella cartella c'è già un file con lo stesso nome e la stessa dimensione; in quel caso si registra in `od_sent` e si salta. Con la rete debole un caricamento poteva arrivare a destinazione senza che la risposta tornasse, e al giro dopo OneDrive (che rinomina, non sostituisce) ne faceva una seconda copia «… 1». Vale per l'invio completo e per il caricamento subito.
- **Paragrafi con forme nel modello Word** (`hsParaInizio`, `hsParaFine`, `hsRunList`, `hsHealPara` in `js/hs-word.js`): i confini del paragrafo tengono conto dei paragrafi annidati nelle caselle di testo delle forme, e i run con `w:drawing`, `w:pict` o `mc:AlternateContent` del paragrafo sostituito si riportano nel primo paragrafo generato (`hsPara().dis`). Prima le forme ancorate ai paragrafi dei segnaposto sparivano e un segnaposto spezzato dentro un paragrafo con forme non veniva ricomposto.
- **Foto non presenti sul dispositivo** (`getBlobOd` in `js/core.js`, `syncBlobDaOneDrive` in `js/sync.js`): le immagini mancanti si riprendono da `_nembo/blobs/` e si salvano in locale; le usano `blobUrl`, `creaThumb`, `hsImage`, `photoForDoc` e `fotoMail`. `hsFotoMancanti` ferma la generazione del Word HSE con l'elenco delle foto che non si trovano, invece di lasciare celle vuote senza avviso.
- **Sincronizzazione, file non ancora caricati** (`sync_attesa` in `js/sync.js`): un'attività arrivata mentre mancavano delle immagini resta in coda e le riprende ai giri successivi, anche se la sua versione non cambia.

### Aggiunto
- **Rigenerazione all'invio** (`fileRigeneraVecchi` in `js/file.js`, chiamata da `odSyncVai`): «Carica su OneDrive» rifà i documenti già generati che risultano ambra, con il modello e i dati attuali, e sostituisce lo stesso file senza creare una revisione nuova; l'attività aperta si aggiorna tramite `recDest` (`js/core.js`) o `Sync.refresh()`. I documenti mai generati non vengono creati dall'invio.
- **Allineamento dei modelli tra i propri dispositivi** (`cfgControllaRemota`, `cfgModelliNuovi`, `CfgAggiornaSheet` in `js/config.js`): la configurazione su OneDrive porta anche `tplSig`; se la copia remota è più recente e ha modelli diversi, Nembo lo propone e si sceglie cosa prendere (modelli, nome del tecnico, firma, preferenze) con conferma. `applicaConfig` accetta le scelte; `cfg_od` tiene `visto` e `vistoM`.

### Modificato
- **Elenchi delle attività** (`ElencoRec` in `js/core.js`): con l'ordine per cliente il nome dell'immobile passa da `.grp-site` sopra la card a `.list-h` dentro la card (il componente «Elenco con titolo» della v56), con il numero delle attività; le card dei gruppi prendono `--gap` di respiro (`.elenco-rec .list`). Una card per immobile, non una per attività: le righe e i loro filetti non cambiano.

- **Disabilitato** (Rilievo, `styles.css`): `.btn`, campi, stepper, voci delle opzioni (`.opz-it`) e pulsanti file (`.fbtn`) disabilitati hanno fondo, testo e cursore propri (`--fill-soft`/`--track`, `--faint`, `not-allowed`) invece della sola opacità; lo spinner del pulsante principale disabilitato passa ai colori dei pulsanti secondari. Su visore, planimetria, fotocamera e benvenuto (superfici scure) resta l'opacità, con il cursore.
- **Contrasto sul blocco navy**: `--navy-tx` schiarito (Essenziale e Originale `#aab6d6` → `#b9c3dd`, scuro `#9fb0d8` → `#a4b4da`): sopra la luce blu passa da 4,04:1 e 4,43:1 a 4,64:1.
- **Movimento**: l'etichetta del campo sale con `transform` (scala 0,75 e spostamento) invece di animare `top` e `font-size`; il menu laterale cambia larghezza subito e le scritte entrano in dissolvenza (`snIn`), invece di animare `width` e `padding`. Con Riduci movimento nessuna animazione. Tolta la transizione del contorno di `.cerca-flash`: l'anello compare subito.
- **Etichette** (Rilievo, opzione C dell'audit): niente più maiuscolo spaziato. Titoli di sezione (`.sec-h h3`, `.grp-client`, `.td-gh`) a 17/600 in `--text`; occhielli (`.lt-eye`, `.nv-eye`, `.hc-eye`) a 13/500 in frase normale, con `::first-letter` maiuscola per i testi generati (date, «domani»); `.ag-th`, `.att-hd`, `.sn-sec` e `.who` in frase normale alla stessa misura. Firme radon: «Tecnico» e «Referente cliente» invece del maiuscolo scritto nel testo.
- **Token** (`:root`): `--vetro-1…4`, `--vetro-forte`, `--ombra-1…3`, `--ombra-modal`, `--velo-navy`, `--vw-lbl-bg` al posto di 28 colori `rgba` scritti nelle regole (blocco navy, scanner, benvenuto, visore, planimetria, ombre). Arrotondati: `.nv-img` 0,06 → 0,08, `.nv-dots` 0,35 → 0,4, `.scan-last` e `.cam-n` 0,6 → 0,55, ombra dell'interruttore 0,2 → 0,18.

## [nembo-v67] — 2026-12-01

### Aggiunto
- **Split screen dell'attività** (`PlanAff`, `PlanPane`, `PlanAffBtn` in `js/affianca.js`): nelle attività con planimetrie, da 1000 px, il pulsante icona della barra in alto apre scheda e pianta affiancate; `.frame.solo-scheda` nasconde il menu laterale e l'elenco, e `AffSplit` con `forza` disegna i due pannelli (larghezza propria, `planimetria`, predefinita al 58 % perché la pianta è la superficie di lavoro). `PlanAff` tiene acceso/spento, la pianta aperta e quanto la scheda pubblica (etichette, `altrove`, salvataggio); `PlanPane` la disegna dopo la scheda nello stesso giro, così i dati sono quelli di adesso.
- **Visore nel pannello** (`PlanViewer` con `inPane`, `.planwrap.in-pane`): lo stesso visore, appoggiato al riquadro invece che allo schermo; un `ResizeObserver` riadatta la pagina quando il pannello cambia larghezza o il tablet ruota. In `PlanList` toccare una pianta la manda al pannello (`mostra`) e la riga dice «Aperta nel pannello di fianco».
- **Ordine degli elenchi** (`ORDINI`, `useOrdine`, `OrdineSeg`, `raggruppaRec`, `ElencoRec` in `js/core.js`): controllo a segmenti Data · Cliente · Commessa in DDA, Mappature, Sopralluoghi RA, Monitoraggio aria, Sopralluoghi HSE, Verbali HSE e Fogli firme. Per data e per commessa un elenco solo senza intestazioni; per cliente i gruppi di prima (cliente e immobile, dove c'era). La scelta sta in `localStorage` (`nembo_ord_<elenco>`). Le Campagne radon restano ordinate per scadenza.


## [nembo-v66] — 2026-12-01

### Aggiunto
- **Split View** (`js/affianca.js`): un secondo pannello affiancato al contenuto da 1000 px (`useWide`). `useAffianca(sezione)` tiene scelta e larghezza in `localStorage` (`nembo_aff`, una voce per sezione); `AffBtn` è il pulsante della barra in alto (`.btn-icon` con `on` e `aria-pressed`, come la campanella: nessun selettore a pillola, Rilievo v58); `AffSplit` disegna i due pannelli (`.split-body.aff-split` con `.split-list` e `.split-detail`); `AffGrip` è la maniglia tra i due (`role="separator"` con `aria-valuenow`, bersaglio `--tap`, barra di `--sp-1`; trascinamento con fermi al 30, 40 e 50 %, frecce da tastiera, doppio clic per tornare al 36 %), che scrive `--aff-w`; `AffH` è l'intestazione del pannello, cioè il titolo di sezione `.sec-h` con il dettaglio in `.hint`. Icona `split` in `P`. Nessun componente nuovo oltre alla maniglia.
- **Programmazione + ToDo**: nella rotta `agenda` il pannello mostra `TodoView` con la nuova proprietà `pane` (stessa vista, senza il titolo grande della schermata e senza il suggerimento).

### Modificato
- **Attività** (`AttivitaView`): il dettaglio affiancato passa da `.att-split` (solo tabella) ad `AffSplit` e resta affiancato anche nel Kanban, che scorre in orizzontale nel pannello più stretto. Si spegne dal pulsante della barra in alto.


## [nembo-v65] — 2026-11-25

### Aggiunto
- **Verbale HSE, «Approvato da»**: campo `meta.approvato` in Anagrafica → Dati del report, sotto «Verificato da»; nel Word riempie il segnaposto `@@APPROVATO@@` della copertina (`vsBuildDocx`).
- **Controllo del modello** (`vsTplStato` in `js/vs-word.js`): `manca`, `vecchio` (senza `@@APPROVATO@@`) o `ok`. Con il modello vecchio, Impostazioni → Modelli mostra «Da sostituire» in ambra e l'Anagrafica del verbale un avviso; il Word si genera comunque, senza il campo.
- **Novità con presentazione**: due slide (campo nuovo e dove caricare il modello); una slide può avere `vai` come rotta completa (`{ v: 'settings', p: 'modelli' }`) e un'etichetta del tasto (`vaiL`, qui «Apri Modelli»).

## [nembo-v64] — 2026-11-24

### Modificato
- **Miniature** (`thumbUrl`, `useThumbUrl` in `js/core.js`): `Thumb`, `Thumb44`, `HsThumb` e `RpThumb` mostrano la foto ridotta a 256 px (`THUMB_LATO`), creata al momento con `shrinkImage` e tenuta solo in memoria (`thumbCache`, liberata da `cancellaBlob`); due alla volta, con la foto intera se non si riesce. `loading="lazy"` e `decoding="async"` sulle miniature. Il visualizzatore resta a piena risoluzione. Nessun dato nuovo salvato.
- **Invii su OneDrive in parallelo** (`inParallelo`, `OD_INSIEME = 3` in `js/onedrive.js`): «Invia a OneDrive» e il caricamento subito (`OdAuto`) mandano tre file alla volta. I registri `od_sent`, `od_files`, `od_log` si aggiornano uno alla volta (`odInSerie`, `odSegnaInviato`, anche in `fileMarkSent`) per non perdere voci.
- **Tempo massimo delle richieste Graph** (`gFetch`): 30 s più il tempo per il corpo a 32 KB/s; poi errore `TIMEOUT` («la rete non risponde, tempo scaduto»). Su `content` e `createUploadSession` un 409 (cartella creata nello stesso momento da un altro invio) si riprova una volta (`gFetch409`).
- **Cerca** (`js/cerca.js`): risultati calcolati 200 ms dopo l'ultima lettera (`qd`) e con `useMemo`; tag ricalcolati solo quando cambiano le attività.

## [nembo-v63b] — 2026-11-23

### Corretto
- Oggi da PC: tre colonne uguali (`repeat(3, minmax(0, 1fr))`) allineate alle tre voci del selettore BU (`.home-bu`, griglia con `gap` `--sp-4` = gap delle card più il bordo interno del selettore). Prima la terza colonna era fissa a 260–340 px e le card non coincidevano con il selettore. Nessuna voce nelle Novità.

## [nembo-v63] — 2026-11-23

### Aggiunto
- **Attività da PC** (`js/gestione.js`): voce «Attività» nel menu laterale con un elenco unico di tutte le attività di campo, vista Tabella o Kanban (`nembo_att_f`), ricerca (anche nel contenuto, con `cercaVoci`) e filtri per BU, tipo, stato e periodo. Dettaglio affiancato in sola lettura: tipo, stato, riepilogo (`riepilogoDati`), ToDo, quanto raccolto in campo con le foto, appunti, caricamento su OneDrive; «Modifica» apre l'attività.
- **Stato di avanzamento** (`AVANZ`, `avanzDi` in `js/todo.js`): Programmata, In corso, Report, Da revisionare, Inviata, Conclusa. Calcolato da data, `conclusa` e stato radon finché non si sceglie a mano (`avanzamento`, `avanzMan`). Cambiare lo stato non rende l'attività «da ricaricare» su OneDrive (`odTieniCaricata`).
- **Kanban**: sei colonne, trascinamento delle card (HTML5), contatore e barra dei ToDo, card con ToDo scaduto segnata; con ToDo aperti compare un avviso (`AvvisoSposta`) con i ToDo da spuntare e «Sposta comunque».
- **ToDo** (`type: 'todo'`): viste Oggi, 7 giorni, Tutti, Per attività e filtro per lista; inserimento rapido con riconoscimento di data, ora, `#lista`, `p1`–`p4` e `@attività` (`rapidoLeggi`); sottoattività, note, ripetizione; card ToDo nel dettaglio dell'attività e «ToDo di oggi» in Oggi; sul telefono scorrimento a sinistra con «Rimanda» ed «Elimina» (con «Annulla»); tasto Q da PC; contatore nel menu laterale.
- **ToDo predefiniti** per tipo e stato (`PREDEF_BASE`, Impostazioni → ToDo predefiniti, `todoAuto`, `todoPredef`), creati al cambio di stato con id fisso (`kv.todo_visti`, nessun ToDo per lo storico al primo avvio).
- **Programmazione → Tabella** (solo da 1000 px, `AgTabella` in `js/agenda.js`): quattro settimane modificabili sul posto (data, ora, indirizzo, città, drone, stato), «Duplica» e riga nuova.
- Icone `kanban`, `todo`, `copy`; suggerimenti `attivita` e `todo`.

### Modificato
- Tab bar del telefono: Oggi · ToDo · DDA · Mappature · RA (Radon da Oggi → Strumenti e dati, nuova riga «Campagne radon»); con la BU HSE: Oggi · ToDo · HSE · Verbali · RA.
- Oggi da PC: seconda riga con Da completare, Strumenti e dati e ToDo di oggi; la card Scadenze non si allunga più sotto la prima riga.
- `TIPI_REC` accetta `todo` (sincronizzazione, ripristino); backup ZIP e invio a OneDrive ignorano i ToDo come cartelle.

## [nembo-v62] — 2026-11-19

### Aggiunto
- Verbale HSE: Opzioni → «Dati e documenti» con «Carica file JSON» (`importVerbale` in `js/verbale.js`, `type` `vs-verbale`), «Allega PDF da consultare» e «Scarica il modello JSON» (`VS_TEMPLATE`). Il JSON compila solo i campi vuoti di anagrafica (bloccati col lucchetto, come nell'RA) e dati del report (`titolo`, `fondo`, `presenti`, `descrArea`); `planimetrie` (immagini o PDF in base64, formato dell'import RA) diventano documenti da consultare nella scheda File (`importPlanimetrie`). Nessun campo nuovo nel record: `documenti` e `meta` esistevano già.

## [nembo-v61b] — 2026-11-19

### Corretto
- Numerazione delle attività: con un solo codice del 2026 senza tre cifre finali (per esempio `VS-2026-NaN`) il progressivo diventava `NaN` e si propagava a tutte le attività create dopo. Il progressivo si calcola ora con `nextProgressivo` (`js/core.js`), che considera solo i codici `PREFISSO-ANNO-cifre`; usato da DDA, Mappatura, RA, HSE, Verbale HSE, Aria e Firme al posto di `slice(-3)`.

## [nembo-v61] — 2026-11-16

### Modificato
- Video fino a 10 minuti (`VIDEO_MAX` = 600 s) e 2 GB (`VIDEO_MAX_MB` = 2048, copre un video Full HD del telefono di 10 minuti); messaggi in minuti e GB. I video non si spezzano: OneDrive li carica già a pezzi con la sessione di caricamento.
- Impostazioni → Foto: «Risoluzione dei video» della fotocamera di Nembo, 480p · 720p · 1080p (`nembo_video_ris`, per dispositivo, 720p di serie; `VIDEO_RIS` in `js/capture.js` con risoluzione richiesta, bitrate 1 / 2,5 / 5 Mbit/s e peso indicativo 8 / 19 / 38 MB al minuto). Nella fotocamera, in alto, risoluzione e durata massima.
- Impostazioni → Foto: spiegazioni di Telefono e Nembo aggiornate (non parlano più solo degli appunti).

## [nembo-v60] — 2026-11-15

### Aggiunto
- Video ovunque ci sono le foto: tasto Video (`VideoIn` in `js/core.js`) accanto a fotocamera e galleria: campioni DDA e Mappatura, NC, aree REC, manufatti RA, punti radon e aria, osservazioni del Verbale e del sopralluogo HSE, sezioni HSE, foto di inquadramento, voci della checklist del Sintetico, galleria del report HSE, appunti.
- Fotocamera, galleria e video nel campo di testo vicino (`IcoMedia`, prop `media` di `Area`, `Appunti`, `CampFields`, `HsText`): descrizione di campioni, NC e aree REC, note di manufatti RA e punti aria, situazione rilevata del Verbale. Ordine delle icone: fotocamera, video, galleria, microfono. Dove non c'è un campo (punti radon, foto di inquadramento HSE) `PhotoStrip` mostra pulsanti «Scatta · Video · Galleria» sopra le foto (`.ph-btns`); tolti i riquadri `.addph`. L'etichetta «Foto» compare solo quando ci sono foto. I video vanno in `r.video` con `ref` (il punto) e `dove` (nome per OneDrive); si vedono sotto le foto di quel punto (`VideoRif`, `VideoList` con `ref`). Attività di destinazione: quella aperta (`vDest`, registrata da `useAutosave`).
- Campo video separato dal campo foto (`input._vid`, `consegna` in `js/capture.js`): la galleria sceglie foto e video e manda ciascuno al suo campo; la fotocamera di Nembo ha il selettore Foto · Video ovunque c'è il video e, dal tasto Video, si apre già in video.
- Campioni di terreno: sigla `S<n> <da>-<a> m` (es. «S1 0,5-1,0 m») dai campi Sondaggio, Profondità da e Profondità a (`SiglaTerreno`, `codTerreno`, `terrenoDa` in `js/campioni.js`); più campioni nello stesso sondaggio con quote diverse; il nuovo campione propone il sondaggio dell'ultimo («Nuovo campione S1»).
- `tools/aggiorna-globals.py` si ferma se lo stesso nome globale è dichiarato in due file (il secondo file non si caricherebbe).
- OneDrive: `r.video` nella cartella `video/` con il punto nel nome (`Video_AAAA-MM-GG_hhmmss_<punto>`).

### Corretto
- Appunti: con la fotocamera del telefono il tasto fotocamera apriva la galleria (Android apre la fotocamera solo se il campo accetta un tipo solo; il campo accettava foto e video). Ora il campo foto accetta solo foto e il video ha il suo tasto.
- Visore PDF: tutte le pagine, disegnate quando servono (quella aperta e le vicine, al massimo `PDF_TENUTE` = 12 in memoria); tolto il limite di 40 pagine (`PDF_MAX_PAG`). Pagine create al momento con `_virtuali` in `blobUrl`.

## [nembo-v59] — 2026-11-15

### Aggiunto
- Eliminazione con «Annulla» (`eliminaConAnnulla`, `inserisci` in `js/core.js`; D-16): campioni di DDA e Mappatura, NC, manufatti RA, punti aria, osservazioni HSE e del Verbale, foto (`PhotoStrip` con il nuovo `onRestore`, foto collegate e galleria HSE con `hsTogliFoto`, foto di inquadramento con `HS_CG_TOLTE`) spariscono subito; l'avviso offre «Annulla» per 6 s e rimette l'elemento nella sua posizione. `removeBlob` non cancella i file trattenuti (`_blobTrattenuti`): li cancella `cancellaBlob` alla scadenza o alla chiusura dell'app (`pagehide`).
- Avviso con azione: `toast(testo, { azione, onAzione, ms })`, classe `.toast.con-az` con `.toast-az`. Rilievo: gli avvisi da leggere restano in alto, quelli con un'azione (oggi «Annulla») sono in basso, sopra la barra visibile (`sopraBarre()`), vicino al pollice.
- Campo da sistemare (`segnala` in `js/core.js`): avviso, contorno `--danger` (`.errore`), oscillazione `scuoti`, vibrazione «errore», scorrimento sul campo. Usato per data e firma del tecnico nel radon, nome di chi firma, data e titolo in Programmazione.
- Vibrazione unica (`vibra(tipo)` con i pattern `VIBRA`: tocco, ok, conferma, errore) al posto delle chiamate dirette a `navigator.vibrate`; nuove vibrazioni all'avvio e alla fine della dettatura e all'avvio del video. Interruttore «Vibrazione» in Impostazioni → Aspetto e avvio (`nembo_vibra`).
- Uscite animate (`iniziaUscite` in `js/core.js`): alla chiusura di fogli, finestre e avvisi resta per un attimo una copia inerte `.esce` che scende o sfuma; nessuna modifica ai componenti.
- Rilievo § 9 Movimento e vibrazione: token `--dur-press`, `--dur-fast`, `--dur`, `--dur-slow`, `--ease-out`, `--ease-in`, `--ease-in-out`, `--ease-assesta`, `--press`, `--mv-1…3`; stato premuto su tutti i pulsanti; entrata di velo, finestra, avviso e planimetria.

### Cambiato
- Suggerimenti e primi passi si chiudono tutti con la × in alto a destra: i primi passi non hanno più «Nascondi» in fondo né «Chiudi» nella card finale. L'avviso «Solo consultazione» del Riepilogo diventa il suggerimento «Riepilogo», una volta sola. Il suggerimento «Campioni» ricorda «Annulla» nell'avviso in basso.
- Le durate scritte a mano in `styles.css` usano i token di movimento; il foglio dal basso sale con `--ease-assesta`.
- «Riduci movimento» copre anche la pulsazione del microfono, lo stato premuto, entrate, uscite e oscillazione.
- Guida dentro l'app allineata alle v56–v58 (questa parte non ha voce nelle Novità).
- Benvenuto: la prima slide cita anche i video e il caricamento subito su OneDrive.
- Suggerimenti: «Scheda File» spiega i documenti da consultare in cima; «Campioni» spiega la pianta che si apre dopo la prima foto e il tasto Planimetria.
- DECISIONS D-13 aggiornata: i testi si applicano e si mostrano.

### Corretto
- Campi foto (`ImgSlot`: foto di copertina e immagini dei report HSE e del Verbale): l'etichetta non si sovrappone più alla fotocamera. Il campo nascosto per il file faceva scattare l'etichetta interna dei campi (v56); i selettori di `.fld` escludono `input[type=file]`.

### Rimosso
- Le finestre di conferma del browser per le eliminazioni elencate sopra.

## [nembo-v58b] — 2026-11-13

### Cambiato
- «Invia a OneDrive» e «Carica su OneDrive» non generano più i documenti: `odRecordItems` carica solo le revisioni già generate dalla scheda File (`fileblob`), e la condivisione senza OneDrive (`recordFiles`) allega l'ultima revisione generata invece di creare Word, PDF ed Excel al momento (report HSE, verbale HSE, scheda radon, schede campioni, fogli firme, schede aria). Lo ZIP di backup resta com'è.
- Sopralluogo HSE senza OneDrive collegato: l'opzione si chiama «Invia a OneDrive» (prima «Invia foto e Word a OneDrive»).

## [nembo-v58] — 2026-11-13

### Aggiunto
- Caricamento subito (`OdAuto` in `js/onedrive.js`): a ogni salvataggio di un'attività (`saveRec`), al ritorno della rete e all'avvio (attività delle ultime due settimane) foto, allegati e video non ancora inviati partono in sottofondo, senza finestra, con gli stessi nomi e lo stesso registro `od_sent` di «Invia a OneDrive». I video caricati si tolgono dal telefono. «Invia a OneDrive» aspetta la fine di un caricamento in corso (`_odManuale`). Opzione «Carica subito su OneDrive» in Impostazioni → Foto (`nembo_od_auto`, attiva di serie). Sostituisce `videoCarica`/`odVideoUpload` della v57.
- «Copia nel telefono» in Impostazioni → Foto (`nembo_cam_copia`, spenta di serie): foto e video appena scattati (fotocamera del telefono o di Nembo, non quelli scelti dalla galleria) si salvano anche nella cartella Download a qualità piena (`copiaNelTelefono`), quindi compaiono nella galleria. In Nembo le foto restano ridotte a 1600 px.
- Riepilogo (`RiepCarico` in `js/riepilogo.js`): sezione «Caricamento su OneDrive» con foto, video, documenti (e aria) «k di n su OneDrive» e lo stato di ogni file generato (da generare, generato da caricare, su OneDrive); si aggiorna a ogni caricamento (`fileSubs`).
- Rilievo: token delle velature sulle superfici media (`--velo-1`, `--velo-2`, `--velo-3`, `--velo-chiaro`, `--velo-pannello`) al posto dei `rgba` scritti a mano in fotocamera, visore e scanner; selettore Foto/Video della fotocamera con il controllo a segmenti di Nembo (non più a pillola); Impostazioni → Foto con i titoli di gruppo «Fotocamera predefinita» e «Foto e video»; rosso della registrazione come eccezione alla regola dei colori.
- Programmazione, tab Attività (`AgAddSheet`): «Documenti da consultare» con `FileList`; i file vanno in `documenti` dell'attività creata, e si tolgono dal dispositivo se l'attività non viene programmata.

## [nembo-v57] — 2026-11-13

### Aggiunto
- Scheda File: in cima «Documenti da consultare» (`FileList` su `r.documenti`) per tutte le attività con la scheda File (DDA, Mappatura, RA, Radon, Aria, HSE, Verbale); PDF, foto e Word si aprono nel visore di Nembo anche senza rete. Tolti i «Documenti allegati» da Anagrafica (DDA) e Appunti (HSE): i documenti già allegati compaiono nella nuova sezione. `documenti` nei modelli di RA, Radon, Aria e Verbale; su OneDrive vanno nella cartella `documenti` per tutti i tipi.
- Video negli appunti di tutte le attività (`videoAppunti`, DDA Fase 2 `videoAppunti2`): massimo `VIDEO_MAX` = 120 s e `VIDEO_MAX_MB` = 400 MB. Fotocamera di Nembo con selettore Foto/Video negli appunti (`MediaRecorder`, 720p, ~2,5 Mbit/s, ferma da sola a 120 s, durata nel nome del file); con la fotocamera del telefono il campo accetta `image/*,video/*` e la durata si legge dai metadati. Id `v_…`: fuori da `blobIds`, quindi esclusi da backup ZIP, sincronizzazione tra dispositivi e Word. Su OneDrive nella cartella `video` dell'attività (subito se collegato e in rete, altrimenti al primo invio); dopo il caricamento il file locale si cancella e il video si apre da OneDrive (`VideoList`, `VideoPlayer`). `fileIds` = `blobIds` + `videoIds` per le eliminazioni.

### Cambiato
- Impostazioni → Foto: «Fotocamera predefinita» Telefono / Nembo (`nembo_cam` per dispositivo); «Scatti in serie» solo con Nembo. Chi aveva gli scatti in serie attivi passa a Nembo.
- Controlli «attività vuota» (`senzaAllegati`): un'attività con soli documenti o video non viene più considerata vuota.
- CSP: `media-src 'self' blob:` per riprodurre i video sul telefono.
- Sopralluogo HSE: la sezione «Appunti e allegati» diventa «Appunti».

## [nembo-v56b] — 2026-11-13

### Corretto
Correzioni urgenti dopo la v56, senza voce nelle Novità.
- Primo sopralluogo HSE: nessun committente proposto dalle Impostazioni.
- Oggi: il tasto + c'è sempre, anche nella vista HSE e senza sopralluoghi in programma.
- Scheda File uguale in tutte le attività: in HSE e Verbale la barra ha «Invia a OneDrive» come nelle attività Ambiente; il Word si genera dalla scheda File (con il controllo dei capitoli senza osservazioni) o dal Riepilogo.
- Cambio scheda con animazione: il contenuto entra dal lato verso cui si va (anche con lo scorrimento), spenta con la riduzione del movimento.
- Etichette e segnaposto uguali per gli stessi campi in tutte le anagrafiche: Commessa (es. 000/26), Cliente, Città, Indirizzo (Via e numero civico), Sito / codice immobile (Facoltativo), Data, Tecnico.

## [nembo-v56] — 2026-11-12

### Cambiato
Redesign grafico (stile e impaginazione), Rilievo v56.
- Campi: l'etichetta è dentro il campo, fa da segnaposto nel campo vuoto e sale in alto quando scrivi (animazione di 180 ms, spenta con la riduzione del movimento); campo attivo con contorno `blue` di 2 px. Solo CSS su `.fld` (`:has`, `:placeholder-shown`); `fldSegnaposto()` mette uno spazio come segnaposto ai campi che non ne hanno.
- Un campo per riga: `.grid2` con campi diventa una colonna.
- Icone nei campi di testo in colonna sul bordo destro, dall'alto fotocamera, galleria, microfono; solo l'icona in `blue`, senza fondo; microfono pieno durante la dettatura (`MicBtn`). Le foto collegate alle sezioni HSE (`FotoIn`) hanno anche la galleria.
- Appunti ovunque con il nuovo componente `Appunti` (fotocamera, galleria e dettatura dentro il campo; miniature e tag sotto): DDA Fase 1 e 2, Mappatura, RA, Radon, Aria, Verbale HSE, Firme (solo dettatura), sopralluogo HSE.
- «Note» diventano «Osservazioni» ovunque nei testi (sopralluogo HSE a note, Verbale HSE, ricerca, riepilogo, Word del verbale, Nuova attività); nel sopralluogo HSE la card Appunti è in cima alla scheda Osservazioni e sono tolti i tasti Frasi e Riformula.
- Foto degli appunti senza limite di numero (prima 10).
- Uniformità: campi con l'etichetta dentro anche in aree REC, punti da campionare, note della checklist DDA, punti aria (membrana con «Scansiona la membrana» sotto), visite e catasto HSE e Verbale, didascalia e sezione delle foto HSE, piano delle planimetrie, foglio firme (Oggetto, Note, Documento), note cliente, motivo di «Concludi»; dettatura anche in Interviste e note, descrizione REC, appunti dei momenti radon, Oggetto e Note del foglio firme, note cliente; tolte le note fisse accanto ai titoli (restano conteggi e stati); spazi scritti a mano riportati alla scala di Rilievo (`--sp-*`, `--tap`).

### Aggiunto
- Sopralluogo HSE a formato libero (`formatoLibero`): un solo «Primo sopralluogo» in Nuova attività e nella Programmazione; le osservazioni si raccolgono sempre con i capitoli dell'Esteso; Esteso o Sintetico si sceglie con il controllo a segmenti in Anagrafica e nel Riepilogo, partendo dall'ultimo usato; con il Sintetico `hsInSintetico` (in `hsNoteAOld`) porta i capitoli nei capitoli 3–7 (`HS_E2S`) e la sottosezione nel testo. I sopralluoghi creati prima restano con il loro formato.
- Riepilogo (`RiepilogoPanel` in `js/riepilogo.js`): pannello dal basso, solo consultazione, aperto da «Riepilogo» nel blocco navy dei contatori. Campioni (DDA Fase 2, Mappatura): conteggio per matrice, avvisi sui campioni senza foto e non posizionati, campioni per piano, appunti, «Genera file». Sopralluogo HSE a note: check-list, osservazioni per capitolo con le foto, appunti, «Genera report».
- Dopo la prima foto di un campione non ancora in pianta si apre la planimetria del suo piano con lo strumento Etichette e l'etichetta del campione già scelta (`dopoFoto`; `PlanViewer` con `pre`); alla chiusura si torna alla scheda Campioni.
- Schede di un'attività (`Schede`): si passa alla scheda accanto anche scorrendo a sinistra o a destra sul contenuto.
- Campioni (DDA Fase 2 e Mappatura): campi del campione uno per riga con l'etichetta dentro (Sigla, Piano, Ubicazione, Descrizione con dettatura, Data prelievo, Quantità); titoli dei piani e dei manufatti non campionati dentro la card a tutta larghezza (`.list-h`); tolti gli esempi accanto ai titoli («Codici automatici A1, A2…», «NC1, NC2…»); nuovo tasto Planimetria sopra l'elenco dei campioni, che apre la pianta del piano dell'ultimo campione (`PlanList` con `apri`).

## [nembo-v55b] — 2026-11-12

### Corretto
Ispezione (metodo Fagan) del sopralluogo HSE a note, v53–v55.
- Selezione delle note (sopralluogo e Verbale): il primo tocco dopo il tocco prolungato non va più perso (`useNoteSel` ascolta la fine del tocco sulla finestra); su PC «Seleziona»; niente menu del browser né selezione del testo durante il tocco prolungato; con il filtro attivo la selezione e «Tag (N)» valgono solo per le note visibili.
- «Non pertinente» non nasconde più le note del capitolo (Check-list e Word); l'interruttore compare solo nei capitoli senza note e la nota «Nel Word: …» solo nell'Esteso.
- Periodico da un sopralluogo a note: rosso/nero di nuovo attivo (`hsNoteAOld(r, true)` non spegne `novitaRosso`); ora, durata, stato e drone non si ereditano dal report di partenza (`hsNextYear`); i dati di Nuova attività o del piano (commessa, cliente…) valgono anche per il periodico, solo se compilati; un doppio tocco non crea due sopralluoghi; da Nuova attività il sopralluogo si apre dopo la chiusura del foglio, come per le altre attività.
- `HsDaAvviare` conserva la nota del piano (`appunti`) e i campi bloccati (`imp`).
- `DocBtn`: dopo il foglio «capitoli senza note» il Word si genera con l'attività aggiornata (prima il tasto tornava subito ambra).
- Committente proposto (`hsCommEsteso`/`hsCommSint`) non più cancellato da un campo vuoto in Nuova attività, nella Programmazione e nel piano JSON (dove non viene bloccato).
- Filtro per tag bloccato quando il tag spariva da tutte le note (sopralluogo e Verbale); ‹ › con il filtro si scambiano con la nota visibile vicina; numero della nota = ordine a schermo.
- Foto: stesso numero nel Word e nei file di OneDrive, ZIP e riepilogo (`hsFotoOrd` usa l'ordine dei capitoli); le foto delle note senza capitolo restano fuori dal Word; nota con sola foto: nessuna «Nessuna criticità rilevata» e foto collegata alla voce anche nel Sintetico; foto di una nota eliminabili (`FotoCollegate` con `togli`); dalla fotocamera della barra non resta una nota vuota se la foto non si salva.
- Riepilogo del sopralluogo a note: una voce per nota con capitolo, testo e foto.
- `pulisciRecord`: `noteSop` normalizzato (non manda più in errore l'elenco); foto come oggetti ammesse solo in `foto` dei sopralluoghi HSE.
- Programmazione: i vecchi sopralluoghi a schede senza report di partenza non mostrano più «periodico».
- Novità: le correzioni `nembo-vNNb` hanno la loro voce (`verNum` → NN.1, etichetta «vNNb»).

## [nembo-v55] — 2026-11-11

### Aggiunto
- Programmazione: «HSE · primo sopralluogo» e «HSE · periodico» (tipi `hsPrimo` e `hsPeriodico` nel piano JSON; `hsE` e `hsS` restano validi). L'attività nasce con `daScegliere` e senza formato: all'apertura `HsDaAvviare` mostra la scelta (`HsScelta`, la stessa della seconda schermata di Nuova attività). In calendario e negli elenchi il formato non compare finché non è scelto.

### Modificato
- Coerenza con Rilievo: nel sopralluogo periodico HSE lo stato delle sezioni è la barra a sinistra con la parola (`hsSecStato`), come nella Check-list; etichette per i lettori di schermo sui pulsanti ‹ › ed elimina di galleria HSE e Verbale; virgolette « » ovunque.
- «Sopralluogo» per l'attività HSE (elenco, occhiello, Opzioni, messaggi), «report» solo per il Word; «Da un sopralluogo in Nembo», «Nuovo sopralluogo periodico da questo».
- `docs/DESIGN_SYSTEM.md`: regola del pulsante a sinistra nei fogli («Annulla» o «Chiudi»).

## [nembo-v54] — 2026-11-11

### Modificato
- Solo struttura, nessuna modifica al funzionamento. `js/app.js` diviso: ZIP, ripristino e pagina Backup in `js/backup.js`; file di configurazione in `js/config.js`; Impostazioni, dati sul dispositivo e Notifiche in `js/impostazioni.js`.
- `js/hs-word.js` diviso: struttura dei formati e modello dell'attività in `js/hs-data.js`, lettura dei report precedenti in `js/hs-leggi.js`; resta il motore Word.
- Campioni e NC condivisi da DDA e Mappatura in `js/campioni.js` (prima in `js/dda.js`).
- `docs/PRD.md`: ogni criterio di accettazione ha la sua prova (tabella criterio → prova → tipo).
- README senza ripetizioni: contenuto del file di configurazione, struttura dello ZIP di backup e controlli in ingresso rimandano a `docs/DATA_MODEL.md` e `docs/PRIVACY_SECURITY.md`.

## [nembo-v53] — 2026-11-11

### Aggiunto
- Primo sopralluogo HSE a note (`js/hs-note.js`, `aNote`, `noteSop`, `np`): interfaccia del Verbale HSE con schede Anagrafica · Note · Check-list · File; tag dei capitoli del formato e, con il capitolo, delle sottosezioni (Esteso) o voci (Sintetico); gruppi automatici per capitolo.
- Check-list dei capitoli con stato verde, rosso, grigio (`hsStatoCap`, `.st-off`) e «Non pertinente»; foglio «N capitoli senza note» prima del Word (`DocBtn` con `prima`).
- Word del sopralluogo a note con il motore del formato (`hsNoteAOld`): Esteso nelle schede, Sintetico nelle annotazioni delle voci o in «Condizioni generali».
- Nuova attività HSE: «Sopralluogo HSE» con seconda schermata (`SopralluogoHse`): primo sopralluogo Esteso o Sintetico, sopralluogo periodico da Word, JSON o report in Nembo.
- Selezione di più note con tocco prolungato e «Tag (N)» (`useNoteSel`, `TagMultiSheet`), anche nel Verbale HSE; `TagPicker` con tag proposti per primi (`fissi`).

### Modificato
- Word Esteso: il testo del capitolo (`sit`) esce anche nei capitoli con sottosezioni, prima di esse; all'import «Nessuna criticità rilevata» non diventa testo.
- Anagrafica Esteso e Sintetico in componenti comuni (`HsDatiEst`, `HsAnagEst`, `HsInqEst`, `HsDatiSint`, `HsAnagSint`).

### Corretto
- Ripristino e sincronizzazione svuotavano le foto dei report HSE: `pulisciRecord` teneva solo gli id di testo e scartava gli oggetti `{ id, cap, … }`.
- «Nuovo report per il prossimo sopralluogo» copiava i file Word generati e lo stato «Conclusa» del report precedente.

### Strumenti
- `tools/aggiorna-globals.py` rigenera `globals.json` dai file caricati da `index.html` (728 nomi); `.eslintrc.cjs` con la regola `no-undef`: ESLint ora passa senza errori e segnala un nome globale mancante o rinominato prima del rilascio.
- `globals.json` aggiornato: mancavano i nomi della v50 e della v51 (`importPlanimetrie`, `importPrecedente`, `pinImposta`, `firmaCifra`…) e gli hook di Preact.
- Documentazione senza ripetizioni: la procedura di rilascio è solo in `docs/RELEASE_CHECKLIST.md`, l'elenco dei documenti da aggiornare solo in `CLAUDE.md`, le regole di Rilievo solo in `docs/DESIGN_SYSTEM.md`; il README descrive le funzioni attuali, con titoli senza numeri di versione, nell'ordine attività → funzioni comuni → OneDrive → interfaccia (la storia è in questo CHANGELOG).

## [nembo-v52] — 2026-11-10

### Aggiunto
- Report HSE Esteso: fotocamera in ogni campo «Situazione rilevata», sotto il microfono; la foto è collegata alla sezione (`foto[].ref = 'sch.<k>[.<sottosezione>]'`), le miniature sono sotto il campo, il Word riporta «ID Foto n, m» e l'import del Word ricollega le foto (`FotoIn`, `FotoCollegate`, `HS_EST_REF`).
- In Documentazione fotografica dell'Esteso: sezione collegata a ogni foto, con numero della sezione sulla miniatura.

### Documentazione
- Documentazione completa in `docs/` secondo lo schema standard: `CLAUDE.md`, `ARCHITECTURE.md`, `DATA_MODEL.md` (dizionario, enumerazioni, esempi, migrazioni), `DESIGN_SYSTEM.md`, `CHANGELOG.md`, `DECISIONS.md`, `PRD.md`, `PRIVACY_SECURITY.md`, `USER_GUIDE.md`, `RELEASE_CHECKLIST.md`.
- `ARCHITETTURA.md`, `DATI.md`, `SICUREZZA.md` rinominati in `ARCHITECTURE.md`, `DATA_MODEL.md`, `PRIVACY_SECURITY.md`.

### Modificato
- Barre in basso flottanti come la tab bar: barra azioni delle attività (`.abar`), barra della selezione (`.selbar`), barra degli strumenti delle planimetrie (`.plan-bar`); in selezione la barra dell'attività aperta accanto si nasconde.
- Distacco della tab bar dal bordo con il token `--sp-3`.

## [nembo-v51] — 2026-11-10

### Aggiunto
- Configurazione su OneDrive (`_nembo/config/`): interruttore «Salva su OneDrive», salvataggio 5 s dopo ogni modifica, copia mensile, ripristino proposto su un dispositivo nuovo (`cfgSuOneDrive`, `cfgDaOneDrive`, `CfgRestoreSheet`, `CfgOdCard`, kv `cfg_od`).
- Firma del tecnico su OneDrive cifrata con un PIN di 6 cifre (PBKDF2-SHA256 310.000 iterazioni, AES-GCM; kv `cfg_pin`).
- Backup completo su OneDrive (`_nembo/backup/`, fino a 2 GB a blocchi); la pagina Backup mostra gli ultimi 3 e li ripristina.
- Icona di sincronizzazione in Oggi al posto della campanella: verde, arancione, rossa, grigia «non collegato» (`SyncBtn`, `syncColore`, `SyncErrSheet`).
- Pallino rosso degli errori non letti sull'avatar del profilo; «Notifiche» prima voce delle Impostazioni (`.count.crit`).
- Classi `.mt-0`, `.mb-0`.
- Documentazione tecnica in `docs/` (architettura, dati, flussi, sicurezza).

### Modificato
- Proposta di Copilot (nata sulla v49) unita a mano sulla v50; margini scritti a mano sostituiti con le classi di Rilievo.

### Rimosso
- Funzione di cancellazione su OneDrive della proposta di Copilot: Nembo non cancella i backup, mostra solo gli ultimi 3.

## [nembo-v50] — 2026-11-09

### Aggiunto
- Import DDA Fase 2 (`dda-fase2`): indagine precedente di riferimento in DDA e Mappatura (`r.precedente`, `PrecSection`, «Ricampiona»); nell'RA i campioni MCA non negativi e gli NC MCA diventano manufatti.
- Planimetrie dai file JSON (`importPlanimetrie`), con origine «storica» e didascalia.
- Numerazione che prosegue dopo l'indagine precedente o le attività dello stesso immobile (`r.numerazione`, interruttore «Prosegui la numerazione»).
- «Concludi l'attività» nelle Opzioni (`r.conclusa`), con riapertura; nell'RA i manufatti senza stato restano «Non visionato».

## [nembo-v49] — 2026-11-09

### Aggiunto
- Selezione di più attività con un solo invio su OneDrive o un solo ZIP (`js/selezione.js`).
- «Dati su questo dispositivo»: togli e riporta le attività concluse già su OneDrive (kv `archiviate`).
- Originale scuro; stile e aspetto separati; Impostazioni a gruppi; Guida con benvenuto, primi passi in due fasi, suggerimenti (`js/guida.js`).
- Impronta SHA-256 dei fogli firme chiusi nel PDF; `REC_SCHEMA` e `migraRecord`.

### Modificato
- Numeri del menu laterale solo per le attività aperte (`attAperta`); PDF.js 4.10 come modulo; JSZip su richiesta; 114 `style=` sostituiti da classi.

### Sicurezza
- Nembo non si apre dentro un iframe; avviso di sincronizzazione a ogni nuovo errore.

### Rimosso
- Codice, classi e nomi vecchi dei colori non usati.

## [nembo-v48b] — 2026-11-09

### Corretto
- RA: «Manufatti dai campioni MCA» solo dallo stesso immobile (`stessoImmobile`).

## [nembo-v48] — 2026-11-03

### Aggiunto
- Allegati solo foto, PDF e .docx con controllo del contenuto; visore PDF senza script (`js/controlli.js`).
- Backup firmati con chiave del dispositivo e codice utente; stessi controlli su ripristino e sincronizzazione.
- Indicatore di stato unico (barra a sinistra); Home con card uniformi e tre colonne su PC.

### Corretto
- Aggiornamento senza copie vecchie in cache (C-02).

## [nembo-v46] — 2026-10-26

### Aggiunto
- Scheda File (`js/file.js`) con stato grigio, verde, ambra e revisioni; schede di prelievo dal modello aziendale in Excel e PDF; NC; piano delle planimetrie; tema scuro; drone; Home semplificata.

## [nembo-v45] — 2026-10-21

### Aggiunto
- Planimetrie: zoom a due dita, penna, evidenziatore, forme, testo, gomma, colori e spessori, «Solo penna»; fotocamera del telefono e galleria.

## [nembo-v44] — 2026-10-20
### Modificato
- Nuovo logo.

## [nembo-v43] — 2026-10-20
### Aggiunto
- Word del Verbale HSE dal modello `vs.docx` (`js/vs-word.js`).

## [nembo-v42] — 2026-10-20
### Aggiunto
- Barra in basso uguale in tutte le attività (`BarraAtt`), Opzioni raggruppate, riepilogo via email (`js/riepilogo.js`).

## [nembo-v41] — 2026-10-20
### Aggiunto
- Zoom nel visualizzatore foto; dati importati protetti dal lucchetto; Novità (`js/novita.js`).

## [nembo-v40] — 2026-10-19
### Aggiunto
- Anagrafica clienti (`js/clienti.js`) e foglio firme pronto alla creazione.

## [nembo-v39] — 2026-10-19
### Modificato
- Schermata di avvio e icona.

## [nembo-v38] — 2026-10-19
### Aggiunto
- Fotocamera interna con galleria; notifiche con Ricarica e Apri attività.

## Versioni precedenti

> ⚠️ Da verificare: date delle versioni fino alla v37 non registrate.

| Versione | Sintesi |
|---|---|
| v37 | Schede in tutte le attività, ultima scheda ricordata |
| v36 | Cerca su tutte le attività, per immobile, titolo, testo e tag |
| v35 | Colori dei tag, icone colorate nel menu laterale |
| v34 | «H&S» diventa «HSE»; Verbale HSE; tag sulle note |
| v33 | Programmazione: viste giorno, settimana, mese; appuntamenti |
| v32 | HSE: foto del sopralluogo precedente fuori dall'invio |
| v29–v31 | Monitoraggio aria, punti S e M, «MONITORAGGIO NON EFFETTUATO» |
| v28 | Word HSE: novità in rosso |
| v27 | Firma da immagine |
| v26 | Errori `APP-JS`, Segnala un problema, Primi passi, rimozione dei dati, `needLib` |
| v24–v25 | Correzioni (pacchetto, PDF radon) |
| v22–v23 | Programmazione con ora, durata, piano JSON, .ics, stati; RA dall'anno precedente |
| v21 | «Pratica» diventa «attività» |
| v20 | Sincronizzazione tra dispositivi (`_nembo/`) |
| v19 | Fogli firme |
| v16–v18 | Sopralluoghi HSE Esteso e Sintetico |
| v14–v15 | Restyling «Essenziale», temi, tab bar |
| v11–v13 | Mappatura, sopralluogo RA, notifiche, stato di invio, tablet a 3 colonne |
| ≤ v10 | DDA, radon con firme, scheda campioni PDF, planimetrie, backup, configurazione, OneDrive |
