# Decisioni

Una voce per decisione. Le date mancanti sono segnate: la decisione è precedente a questa raccolta.

## D-01 — PWA senza server
- **Data:** ⚠️ da verificare (prime versioni, settembre–ottobre 2026).
- **Contesto:** app di campo per un tecnico, spesso senza rete; nessuna infrastruttura dedicata.
- **Decisione:** PWA offline-first, dati in IndexedDB, codice statico su GitHub Pages.
- **Alternative scartate:** Power Apps / AppSheet (il titolare preferisce l'app su misura), backend proprio (manutenzione e dati personali su un server).
- **Conseguenze:** nessun dato centrale; ogni dispositivo è autonomo; condivisione tramite OneDrive dell'utente.

## D-02 — Preact + htm senza build
- **Data:** ⚠️ da verificare.
- **Contesto:** modifiche frequenti, anche da strumenti diversi (Claude, Copilot), senza toolchain.
- **Decisione:** Preact e htm da `vendor/`, script globali in ordine da `index.html`, `globals.json` per ESLint.
- **Alternative scartate:** React con bundler, framework con build.
- **Conseguenze:** nessun `import` tra i file; l'ordine di caricamento conta; ogni file nuovo va in `index.html` e in `FILES` di `sw.js`.

## D-03 — OneDrive solo nella cartella dell'app
- **Data:** ⚠️ da verificare (v10 circa).
- **Contesto:** consegna dei file e continuità tra dispositivi senza permessi dell'amministratore.
- **Decisione:** Microsoft Graph con `Files.ReadWrite.AppFolder` delegato.
- **Alternative scartate:** `Files.ReadWrite.All` o `Sites.Selected` (consenso dell'amministratore, accesso più ampio).
- **Conseguenze:** Nembo non vede il resto del OneDrive; la cartella dipende dal nome dell'app registrata in Entra ID.

## D-04 — Dati riservati solo nel file di configurazione
- **Data:** ⚠️ da verificare.
- **Contesto:** codice pubblico su GitHub Pages.
- **Decisione:** indirizzi, ID Microsoft, laboratori, modelli aziendali, email di supporto arrivano dal file di configurazione per utente.
- **Conseguenze:** il repository non contiene dati reali; ogni utente riceve il proprio file; gli esempi usano dati inventati.

## D-05 — Sincronizzazione con vince l'ultima modifica e copia in conflitto (v20)
- **Contesto:** stesse attività su telefono, tablet e PC.
- **Decisione:** un file per record in `_nembo/records/`, `updatedAt` più alto vince, l'altra versione diventa «· copia»; eliminazioni come lapidi.
- **Alternative scartate:** fusione campo per campo (complessa, rischio di dati incoerenti).
- **Conseguenze:** nessuna perdita silenziosa; l'utente risolve i doppioni.
- **Aggiornamento (v71):** scrittura condizionata all'eTag; tra una modifica non inviata e un'eliminazione vince la modifica; un account diverso va confermato, perché le attività potrebbero essere di un'altra persona.

## D-06 — Nembo non cancella nulla su OneDrive
- **Data:** confermata il 2026-11-10 (v51).
- **Contesto:** la proposta di Copilot cancellava i backup oltre i 3 più recenti.
- **Decisione:** nessuna funzione di cancellazione; la pagina Backup mostra gli ultimi 3.
- **Conseguenze:** lo spazio su OneDrive cresce; la pulizia è manuale.

## D-07 — Design system Rilievo (v47)
- **Contesto:** stili cresciuti per aggiunte, colori e dimensioni scritti a mano.
- **Decisione:** token unici in `styles.css`, quattro temi, un componente per funzione; nessun valore a mano.
- **Conseguenze:** ogni elemento nuovo segue Rilievo; le eccezioni si approvano e si documentano.

## D-08 — Backup firmati (v48)
- **Data:** 2026-11-03.
- **Contesto:** audit di sicurezza: un backup modificato poteva introdurre dati alterati.
- **Decisione:** impronta SHA-256 di ogni file, firma ECDSA del dispositivo e HMAC del codice utente; stessi controlli per sincronizzazione e import.
- **Conseguenze:** ripristino annullato con firma non valida; conferma per backup non firmati o di dispositivi sconosciuti.

## D-09 — La firma del tecnico resta nel backup sul dispositivo (DAT-02)
- **Data:** 2026-11-09.
- **Decisione:** il backup completo locale contiene la firma; quello su OneDrive (v51) no.
- **Conseguenze:** chi possiede lo ZIP locale ha l'immagine della firma.

## D-10 — Firma su OneDrive cifrata con PIN di 6 cifre (v51) — **aperta**
- **Data:** 2026-11-10.
- **Contesto:** ripristinare la firma su un dispositivo nuovo senza file a mano.
- **Decisione provvisoria:** AES-GCM con chiave PBKDF2 da un PIN di 6 cifre; il PIN non resta sul dispositivo.
- **Alternative:** password lunga; non salvare la firma su OneDrive.
- **Conseguenze:** protezione debole contro chi prova tutte le combinazioni sul file. Da decidere.

## D-11 — SharePoint in pausa
- **Data:** ⚠️ da verificare (ottobre 2026).
- **Contesto:** funzioni condivise (registri, magazzino) richiederebbero `Sites.Selected` e l'IT; migrazione del tenant in corso.
- **Decisione:** nessuna lettura o scrittura su SharePoint finché non riparte il progetto.

## D-12 — Versioni `nembo-vNN`
- **Contesto:** il numero di versione è anche il nome della cache del service worker.
- **Decisione:** numerazione progressiva `nembo-vNN`; correzioni urgenti `nembo-vNNb`, mai con il punto; `VERSION` (sw.js) e `APP_VERSION` (core.js) sempre uguali.
- **Alternative scartate:** SemVer (non serve a un'app senza API pubbliche).

## D-13 — Testi applicati e mostrati
- **Decisione:** dalla v57 (13/11/2026) ogni testo nuovo o modificato (interfaccia, Novità, guida, presentazione) si applica direttamente e si mostra sempre al titolare, che indica cosa cambiare; prima si proponeva e si applicava dopo l'approvazione. «Attività», mai «pratica»; mai «roba»; «essere», non «stare».

## D-15 — Primo sopralluogo HSE a note
- **Data:** 2026-11-11 (v53).
- **Contesto:** in sopralluogo il tecnico prende appunti sparsi e non riesce a seguire la checklist o a cercare ogni volta la voce da compilare.
- **Decisione:** il primo sopralluogo HSE ha l'interfaccia del Verbale HSE; i tag proposti sono i capitoli del formato scelto e, quando si usa un capitolo, le sue sottosezioni (Esteso) o voci (Sintetico). Nembo compila il Word del formato associando le note ai capitoli (`hsNoteAOld`). La tabella di rischio e le risposte Sì/No/N.A. si compilano nel Word. I sopralluoghi periodici e i report già salvati restano a schede o a checklist; il Verbale HSE resta un'attività a sé.
- **Alternative scartate:** convertire i report esistenti in note; tabella di rischio nella Check-list.
- **Conseguenze:** due interfacce HSE per lo stesso tipo `hs`, distinte da `aNote`.

## D-16 — «Annulla» al posto di «Sei sicuro?» per le eliminazioni frequenti
- **Data:** 2026-11-15 (v59).
- **Contesto:** in sopralluogo si eliminano spesso campioni, foto e osservazioni; la finestra di conferma del browser rallenta, è fuori dallo stile di Rilievo e non salva da un errore confermato per abitudine.
- **Decisione:** campioni, NC, manufatti, punti aria, osservazioni (HSE e Verbale) e foto si eliminano subito, con «Annulla» nell'avviso per 6 s (`eliminaConAnnulla` in `js/core.js`). I file restano sul dispositivo (`_blobTrattenuti`) finché l'avviso non scade, poi si cancellano; chiudendo l'app si cancellano subito. «Annulla» rimette l'elemento nella sua posizione; i campioni tornano con la loro sigla.
- **Alternative scartate:** finestra di conferma in stile Rilievo (resta un passaggio in più per ogni eliminazione); cestino dell'attività (più complesso, nessun bisogno emerso).
- **Conseguenze:** la conferma resta per ciò che non si annulla o tocca più elementi (attività intera, punti radon rinumerati, fogli firme, ripristini, svuotamenti). Chiudendo l'app entro 6 s un'eliminazione non si annulla più. Un nuovo avviso sostituisce il precedente: l'eliminazione prima non si annulla più ma resta corretta.

## D-17 — Video accanto alle foto, con un tasto proprio
- **Data:** 2026-11-15 (v60).
- **Contesto:** si chiedeva di registrare video ovunque si fanno foto. Android apre la fotocamera del telefono da una pagina web solo se il campo accetta un tipo solo (foto oppure video), senza il tasto per cambiare modalità; con foto e video insieme apre la galleria. Era la causa della fotocamera degli appunti che apriva la galleria.
- **Decisione:** fotocamera = solo foto; tasto Video separato, che apre la fotocamera in video; la galleria sceglie foto e video e li smista. Ordine dei tasti: fotocamera, video, galleria, dettatura. I tasti stanno nel campo di testo vicino (colonna di icone); dove non c'è un campo, pulsanti «Scatta · Video · Galleria» sopra le foto. Il video resta nel punto in cui è stato fatto (`r.video` con `ref`) e su OneDrive porta il nome del punto.
- **Alternative scartate:** tocco prolungato sulla fotocamera per il video (poco visibile); scelta Foto / Video a ogni tocco con la fotocamera del telefono (un tocco in più anche per le foto); tutti i video negli appunti (si perde il collegamento al punto).
- **Conseguenze:** il campo di testo con i tasti è più alto (3 o 4 icone). Se si elimina il punto, i suoi video restano in `r.video` e su OneDrive ma non si vedono più in Nembo.

## D-18 — Sigla dei campioni di terreno dal sondaggio e dalla profondità
- **Data:** 2026-11-15 (v60).
- **Contesto:** nei terreni si prelevano più campioni dallo stesso sondaggio a quote diverse; la sigla scritta a mano non era uniforme.
- **Decisione:** sigla `S<n> <da>-<a> m` (es. «S1 0,5-1,0 m») composta dai campi Sondaggio, Profondità da e Profondità a; il nuovo campione propone il sondaggio dell'ultimo con la profondità vuota. Le sigle precedenti restano; se sono già nel formato S, i campi si ricavano dalla sigla quando si modifica il campione.
- **Alternative scartate:** sigla libera come prima; nuovo sondaggio a ogni campione (più tocchi per le quote dello stesso sondaggio).
- **Conseguenze:** nessun controllo sui doppioni (stesso sondaggio e stessa profondità).

## D-14 — Unione manuale delle proposte di Copilot
- **Data:** 2026-11-10.
- **Contesto:** Copilot non legge il repository da solo e la sua proposta v51 partiva dalla v49.
- **Decisione:** a Copilot si allega sempre lo ZIP del codice attuale; le proposte si uniscono con un merge a tre vie e si ricontrollano su Rilievo.

## D-42 — Stato di avanzamento, Kanban e ToDo legati alle attività
- **Data:** 2026-11-23.
- **Contesto:** da PC Nembo serviva come gestionale: consultare quanto fatto in campo senza generare i report, revisionare, programmare e seguire cosa resta da fare.
- **Decisione:** ogni attività ha uno stato di avanzamento (Programmata, In corso, Report, Da revisionare, Inviata, Conclusa), calcolato finché non lo si sceglie a mano dal Kanban o dal dettaglio. Un solo elenco «Attività» per tutti i tipi, con il tipo come etichetta filtrabile (non un elenco per tipo). I ToDo sono record a sé collegati facoltativamente a un'attività; quando un'attività entra in uno stato si aggiungono i ToDo predefiniti per tipo e stato; spostare un'attività con ToDo aperti mostra solo un avviso. Colori di priorità dai toni dei tag, mai rosso, ambra o verde. Il dettaglio da PC è in sola lettura; «Modifica» apre le schede dell'attività.
- **Alternative scartate:** un elenco per tipo di attività (Kanban e filtri più complicati); blocco del Kanban con ToDo aperti; priorità in rosso, arancio e blu come in Todoist (si confondono con gli stati); modifica dei campi direttamente nel dettaglio (doppione delle schede, più errori).
- **Conseguenze:** nuovi campi facoltativi `avanzamento` e `avanzMan`, nuovo tipo di record `todo`, chiave `kv.todo_visti`; sul telefono ToDo prende il posto di Radon nella barra in basso (Radon da Oggi → Strumenti e dati).

## D-43 — Dati pronti per SharePoint senza cambiare l'archivio di oggi
- **Data:** 2026-11-23.
- **Contesto:** il passaggio agli elenchi SharePoint dipende dal nuovo tenant e dall'IT; intanto le funzioni da gestionale servono subito.
- **Decisione:** l'archivio resta IndexedDB sul dispositivo con la sincronizzazione su OneDrive. I nuovi dati (stato, ToDo) hanno già la forma degli elenchi SharePoint (`DATA_MODEL.md`, § 8 bis): id stabili, `updatedAt` come versione, ricerca verso l'attività. Il passaggio aggiungerà un secondo modo di salvare accanto a `sync.js`, senza toccare le schermate.
- **App nativa:** sul PC non serve; sul telefono porterebbe notifiche dei ToDo all'ora giusta e file più al sicuro, ma l'accesso Microsoft nativo richiede un URI di reindirizzamento in Entra ID: da chiedere nella call con l'IT. Fino ad allora i promemoria dei ToDo sono dentro l'app (Oggi, contatori), non notifiche di sistema.
- **Conseguenze:** nessuna migrazione dei record esistenti; quando arriverà SharePoint, le colonne Stato e Tipo e l'elenco DaFare si creano come nel § 8 bis.

## D-48 — Documenti già generati: cosa si rifà all'invio e cosa no
- **Data:** 2026-12-03 (v68).
- **Contesto:** dopo l'invio, su OneDrive restavano documenti con dati superati; un modello Word nuovo avrebbe riaperto tutti i report già consegnati.
- **Decisione:** «Carica su OneDrive» rifà i documenti già generati i cui dati sono cambiati e sostituisce lo stesso file, senza una revisione nuova; i documenti mai generati non si creano. Un modello nuovo non rende i file da rigenerare: sotto il file compare «Fatto con il modello di prima» e si decide con «Rigenera». Precisa la regola della v58b («l'invio carica solo ciò che c'è»).
- **Alternative scartate:** una revisione nuova a ogni invio (troppi file); modello dentro l'impronta dei dati (riapre tutte le attività).
- **Conseguenze:** ogni revisione registra l'impronta del modello (`tpl`); i file generati prima della v68 non la hanno.

## D-49 — Una sola cartella OneDrive per attività, con rinomina e revisioni dei file
- **Data:** 2026-12-17 (v69).
- **Contesto:** ogni dispositivo sceglieva da sé il nome della cartella: aggiungendo cliente o sito nasceva una seconda cartella. Le planimetrie annotate si sostituivano a ogni invio.
- **Decisione:** il nome della cartella è condiviso in `_nembo/cartelle.json`; se cambiano codice, cliente o sito la cartella si rinomina, solo con «Invia a OneDrive» o dalla scheda File (v70). Foto, allegati, video e planimetrie con lo stesso nome ma contenuto diverso prendono `_rev1`, `_rev2`…; le foto nuove si aggiungono e basta. I documenti della scheda File seguono D-48.
- **Alternative scartate:** cartella nuova in caso di conflitto; sostituzione dei file; eliminazione automatica delle cartelle doppie (contraria a D-06).
- **Conseguenze:** le cartelle doppie create prima della v69 si eliminano a mano; una copia da conflitto usa la cartella dell'originale, con `dati_copia.json`.

## D-50 — Modelli e configurazione tra i propri dispositivi: Nembo propone, l'utente sceglie
- **Data:** 2026-12-03 (v68), estesa il 2026-12-17 (v69).
- **Contesto:** un modello caricato su un dispositivo non arrivava sugli altri; su alcuni telefoni il selettore di Android non legge i file di OneDrive.
- **Decisione:** se su OneDrive c'è una configurazione più recente con modelli diversi, Nembo chiede cosa prendere (modelli, nome del tecnico, firma, preferenze) e poi la conferma. Nel ripristino si sceglie anche la copia; «Prendi da OneDrive» prende i singoli modelli.
- **Alternative scartate:** aggiornamento automatico senza chiedere (un modello sbagliato si propagherebbe a tutti i dispositivi).
- **Conseguenze:** la configurazione su OneDrive porta anche le impronte dei modelli (`tplSig`).

## D-51 — Landing solo da computer, nella stessa repo
- **Data:** 2027-01-01 (v72).
- **Contesto:** serviva una pagina di presentazione di Nembo. L'accesso Microsoft torna sull'indirizzo dell'app e l'URI di reindirizzamento registrato non si può cambiare; sul campo Nembo si apre da telefono e tablet, dove una pagina in più sarebbe un ostacolo.
- **Decisione:** l'app resta nella radice e la landing è in `landing/`. `js/porta.js` porta alla landing solo chi arriva da computer e su quel computer non è mai entrato; in caso di dubbio (niente memoria locale, browser senza `indexedDB.databases`, offline) si apre l'app. La landing non entra nella cache del service worker.
- **Alternative scartate:** landing nella radice e app in una sottocartella (rompe l'accesso a OneDrive, le installazioni e i dati salvati); landing mostrata a ogni avvio da PC (un passaggio in più ogni giorno per chi lavora); scelta in base alla sola larghezza dello schermo (i tablet in orizzontale superano i 1000 px).
- **Conseguenze:** una modifica alla landing non richiede una nuova `VERSION`; una modifica a `js/porta.js` sì.
