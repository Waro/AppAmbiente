# Schemi di funzionamento

Ogni schema descrive cosa succede davvero nel codice; tra parentesi le funzioni da guardare.

## 1. Salvataggio di un'attività

```mermaid
sequenceDiagram
  actor U as Tecnico
  participant F as Scheda (useAutosave)
  participant A as App (saveRec)
  participant DB as IndexedDB
  participant S as Sync
  U->>F: modifica un campo
  F->>F: updatedAt = ora, «Salvato» diventa «…»
  Note over F: 500 ms senza altre modifiche,<br/>oppure l'app va in background
  F->>A: onSave(record)
  A->>DB: DB.put(migraRecord(record))
  A->>S: Sync.schedule() → giro tra 20 s
```

Non esiste un tasto Salva. Un record nuovo vuoto non viene salvato. Le foto vengono ridotte a 1600 px e salvate come blob (`saveImage`), il record tiene solo gli id.

## 2. Sincronizzazione tra dispositivi

```mermaid
sequenceDiagram
  participant S as Sync.run
  participant DB as IndexedDB
  participant OD as OneDrive _nembo/
  S->>S: account collegato? online? giro già in corso?
  S->>S: account uguale a sync_conto? altrimenti si ferma e chiede conferma (v71)
  S->>OD: 1. elenco records/ con eTag; ciò che manca si rimanda
  S->>OD: 2. lapidi delle attività eliminate qui (sync_del), solo se non modificate altrove
  loop per ogni file cambiato (eTag ≠ sync_state.e; voci vecchie: lastModified ≠ sync_state.m)
    OD-->>S: record remoto + elenco dei suoi blob
    S->>S: pulisciRecord (stessi controlli del ripristino)
    alt manca in locale
      S->>DB: aggiunge (scarica i blob mancanti)
    else cambiato solo il remoto
      S->>DB: sostituisce
    else cambiati entrambi
      S->>DB: vince updatedAt più alto, l'altro diventa «· copia» + notifica
    else lapide
      S->>DB: elimina se qui non è stata modificata, altrimenti resta + notifica
    end
  end
  loop attività locali con updatedAt ≠ sync_state.v (non _new, non archiviata; quella aperta sì, se non è cambiata anche su OneDrive, v69)
    S->>OD: prima i blob mancanti (sync_blobs), poi records/<id>.json (solo sopra la versione vista, If-Match)
  end
  S->>DB: sync_state, sync_last
```

Quando parte: dopo il primo caricamento, al collegamento a OneDrive, al ritorno della rete (1,5 s), al ritorno in primo piano se l'ultimo giro ha più di 2 minuti, 20 s dopo un salvataggio, 3 s dopo un'eliminazione, con «Sincronizza ora» e (v51) toccando l'icona in Oggi. Dalla v69 anche quando l'app va in secondo piano (telefono bloccato) e, con l'app in primo piano, ogni 3 minuti (PC lasciato aperto).

Robustezza (v70): `gFetch` riprova fino a 3 volte le risposte 429 e 5xx (aspettando `Retry-After`, al massimo 30 s) e le richieste cadute con la rete attiva. Un'attività che non si riesce a ricevere o inviare finisce in `falliti` e si riprova al giro dopo: le altre vanno avanti e compare l'avviso «N attività non sincronizzate» con i codici. Prima di sostituire un'attività con la versione di OneDrive si rilegge quella del dispositivo (`DB.rec`): se è cambiata durante il giro non si sovrascrive, e al giro dopo il confronto la tratta come conflitto (copia). Il caricamento subito usa la cartella già assegnata senza rinominarla (B-01); `cartelle.json` resta in memoria 60 s (P-01).

Nessuna perdita (v71): `OD.putSolo` scrive solo sopra l'eTag visto nel giro; con 412 o 409 (`CAMBIATO`) l'attività passa al giro dopo e si confronta. `DB.scambia` sostituisce o toglie un'attività solo se `updatedAt` è ancora quello letto. Una versione di OneDrive più vecchia di quella già sincronizzata (scritta da un dispositivo non aggiornato) è trattata come conflitto. Un solo giro alla volta tra le schede (`navigator.locks`, `nembo_sync`).

Cambio di account (v71): `Sync.contoCambiato` confronta `sync_conto` con l'account collegato; `Sync.accettaConto` azzera `sync_state`, `sync_blobs`, `sync_attesa`, `od_sent`, `od_synced`, `od_files`, `od_folders`, `cfg_od`. Le attività in `archiviate` sono solo sull'account di prima.

File che non arriveranno (v69): un blob senza voce in `blobs` del record remoto (l'altro dispositivo non l'aveva più, come i video già caricati e tolti dal telefono) o con `grande: 1` (oltre 60 MB, resta solo nella cartella leggibile) non si aspetta e non tiene l'attività in `sync_attesa`. In invio, un file oltre 60 MB non ferma più l'attività.

Avanzamento (v69): `state.fase` (`giu` ricezione, `su` invio) con `done` e `total`; `syncLabel` mostra «Sincronizzato 60 %» (controllo di OneDrive) o «Invio 12 di 30» (invio delle modifiche) nel menu laterale e in Impostazioni → OneDrive, con la barra `SyncBar` sotto. Il caricamento su OneDrive mostra «Invio 12 di 30» sopra la barra (`conta` di `Progress`).
Icona in Oggi (v51): verde se l'ultimo giro riuscito ha meno di 24 ore, arancione se è più vecchio o offline, rossa se non è riuscito o l'accesso va rinnovato, grigia se OneDrive non è collegato.

## 3. Invio a OneDrive (cartelle leggibili)

```mermaid
flowchart LR
  A["Invia a OneDrive<br/>(barra, Opzioni, selezione di più attività)"] --> B{account e rete?}
  B -- no --> Z["condivisione di Android a gruppi di 10<br/>o file ZIP"]
  B -- sì --> R["fileRigeneraVecchi: i documenti ambra<br/>si rifanno con modello e dati attuali<br/>e sostituiscono lo stesso file (v68)"]
  R --> C["odRecordItems: foto, allegati, video,<br/>file già generati, planimetrie, dati.json<br/>(l'invio non crea documenti nuovi, v58b)"]
  C --> D{file già inviato?<br/>od_sent}
  D -- foto/allegato/video già inviato --> E[salta]
  D -- no, o documento --> F["controllo del tipo reale (sniff)<br/>≤ 4 MB: PUT · oltre: sessione a blocchi"]
  F --> G["od_synced[id] = { t, ok }<br/>barra verde · ambra se modificata dopo · rossa se incompleta"]
  F -- errore --> H["Notifiche con codice HTTP · Graph,<br/>Ricarica e Apri attività"]
```

Caricamento subito (v58, `OdAuto`): a ogni salvataggio dell'attività, al ritorno della rete e all'avvio, foto, allegati e video non ancora inviati partono in sottofondo (stesso registro `od_sent`, quindi l'invio completo li salta); «Invia a OneDrive» aspetta che finisca. Video degli appunti (v57): dopo il caricamento il file sul telefono si cancella (`removeBlob`) e il video si apre dal link di OneDrive.

Con la selezione (v49) le attività scelte partono in un solo invio, ognuna nella sua cartella; senza OneDrive diventano un unico ZIP (`exportRecords`).

Rigenerazione all'invio (v68): prima di preparare l'elenco, i documenti già generati che risultano ambra — dati cambiati dopo la generazione — si rifanno con il modello e i dati attuali e tengono lo stesso nome, senza creare una revisione; l'attività aperta si aggiorna da sola. Un modello nuovo non rende i file ambra: i report già fatti restano come sono, con la nota «Fatto con il modello di prima». I documenti mai generati restano da generare dalla scheda File.

Una cartella per attività (v69): il nome si legge da `_nembo/cartelle.json`, uguale su tutti i dispositivi (`odCartelleCarica`, `odCartellaPer`, `odCartelleSalva`); i nomi che conosceva solo un dispositivo (`od_folders`) si aggiungono, anche dalla sincronizzazione (`odCartelleAllinea`). Se codice, cliente o sito cambiano, la cartella su OneDrive si rinomina (`OD.rinomina`, PATCH del nome; se il nome nuovo è già usato resta quello di prima). Una copia nata da un conflitto usa la cartella dell'originale, con `dati_copia.json`.

Revisioni nella cartella (v69, `odNomeRev`): foto, allegati, video e planimetrie annotate con lo stesso nome e lo stesso peso di un file già presente non si ricaricano; con lo stesso nome ma contenuto diverso il file nuovo prende `_rev1`, `_rev2`… e quello di prima resta. Le foto nuove si aggiungono con il loro nome. I documenti della scheda File tengono le loro revisioni (`fileSegs`) e `dati.json` si sostituisce.

Copie delle foto (v68): prima di caricare una foto o un allegato, se nella cartella c'è già un file con lo stesso nome e la stessa dimensione, il file si considera caricato (si registra in `od_sent` e si salta), così una risposta persa con la rete debole non porta a una seconda copia «… 1».

## 4. Backup e ripristino

```mermaid
flowchart TB
  subgraph Backup
    B1["Crea backup completo<br/>(con OneDrive: Salva su OneDrive)"] --> B2["buildZip: cartelle leggibili,<br/>impronta SHA-256 di ogni file, manifest.json"]
    B2 --> B3["firma.json: firma del dispositivo (ECDSA)<br/>+ firma del codice utente"]
    B3 --> B4{"OneDrive collegato e online? (v51)"}
    B4 -- sì --> B5["_nembo/backup/Nembo_backup_….zip<br/>(senza firma del tecnico)"]
    B4 -- no --> B6[Download / Salva con nome]
  end
  subgraph Ripristino
    R1["ZIP scelto o uno degli ultimi 3 su OneDrive"] --> R2{firma}
    R2 -- non corrisponde --> RX[annullato]
    R2 -- assente o dispositivo sconosciuto --> R3[chiede conferma]
    R2 -- valida --> R4
    R3 --> R4["ogni file: impronta e tipo reale;<br/>ogni record: pulisciRecord"]
    R4 --> R5["sostituisce solo i record più vecchi;<br/>scartati e alterati nelle Notifiche"]
    R5 --> R6{impostazioni e modelli?}
    R6 -- conferma --> R7[pulisciImpostazioni, checkTemplate, salva]
  end
```

## 5. Configurazione su OneDrive (v51)

```mermaid
stateDiagram-v2
  [*] --> NonCollegato
  NonCollegato --> Controllo: accesso a Microsoft
  Controllo --> Proposta: su OneDrive c'è già una configurazione
  Controllo --> Collegato: non c'è → la prima copia la salva questo dispositivo
  Proposta --> Collegato: Ripristina (PIN facoltativo per la firma)
  Proposta --> Rimandato: Non ora
  Rimandato --> Proposta: Impostazioni → File di configurazione → Ripristina da OneDrive
  Collegato --> Collegato: ogni modifica a impostazioni o modelli → salva dopo 5 s,\nprima copia del mese anche in configurazione_AAAA-MM.json
```

- Interruttore «Salva su OneDrive» in Impostazioni → File di configurazione (`settings.cfgOd`, attivo di default).
- Un dispositivo salva solo se è «collegato» (`cfg_od.ok`): così uno nuovo non sovrascrive la configurazione buona.
- La firma va su OneDrive solo cifrata: AES-GCM con chiave PBKDF2 (310.000 iterazioni) dal PIN di 6 cifre. Sul dispositivo resta la chiave non esportabile, mai il PIN. Se al ripristino il PIN manca o è sbagliato, la firma remota resta quella e il resto viene ripristinato.
- Il codice utente non va su OneDrive; resta nel file di configurazione esportato.
- Ripristino (v69): si sceglie la copia (l'ultima o quella di inizio mese, `cfgVersioniOd`) e cosa prendere (modelli, nome del tecnico, firma, preferenze). In Impostazioni → Modelli, «Prendi da OneDrive» (`CfgModelliCard`, `CfgModelliSheet`) prende i modelli dalla configurazione modello per modello, senza il selettore di file del telefono.
- File scelti dal telefono (v69, `leggiFileScelto`): due nuovi tentativi se la lettura fallisce o dà 0 byte (file di OneDrive non ancora scaricato su Android), poi un messaggio che dice cosa fare; il selettore dei modelli accetta anche `application/octet-stream`; la configurazione si riconosce dal contenuto, non dall'estensione.

## 6. Import dai documenti

```mermaid
flowchart LR
  P["Documento (PMC, relazione, email)"] -->|prompt di Nembo_Prompt.txt| C[Claude o Copilot] --> J[file JSON]
  J --> T{type}
  T -- nembo-programmazione --> A["agendaJson: un'attività per riga,<br/>duplicati saltati, RA ripresi dall'anno prima"]
  T -- ra-mappatura --> R["importRa: manufatti nuovi + planimetrie"]
  T -- vs-verbale --> V["importVerbale (v62): anagrafica e dati del report nei campi vuoti,<br/>planimetrie → documenti da consultare"]
  T -- dda-fase1 --> D1["importDda: solo campi vuoti, lucchetto"]
  T -- dda-fase2 --> D2{dove}
  D2 -- DDA / Mappatura --> P2["importPrecedente: r.precedente,<br/>numerazione, rinumera i campioni non bloccati"]
  D2 -- RA --> R2["campioni MCA non negativi e NC MCA → manufatti"]
  A & R & V & D1 & P2 & R2 --> PL["importPlanimetrie: immagini → PDF di una pagina,<br/>nomi già presenti saltati"]
```

Numerazione che prosegue (v50): `precBase` prende il numero più alto tra indagine importata e attività in Nembo dello stesso immobile (`precNembo`, `stessoImmobile`); i nuovi campioni partono da lì, salvo `numerazione: "nuova"` o interruttore spento.

## 6b. Sopralluogo HSE (v53)

```mermaid
flowchart TD
  N["Nuova attività → Sopralluogo HSE → Avanti"] --> T{scelta}
  T -- "Primo sopralluogo: Esteso o Sintetico" --> E["sopralluogo a note (aNote)"]
  T -- "Carica Word o JSON" --> L["hsLeggiFile → hsApplyImport<br/>formato dal file"]
  T -- "Da un report in Nembo" --> Y["hsNextYear<br/>(da un sopralluogo a note: hsNoteAOld)"]
  L & Y --> S["report a schede (Esteso) o checklist (Sintetico),<br/>nero e rosso come prima"]
  E --> NT["Note: tag dei capitoli del formato;<br/>con il capitolo compaiono le sottosezioni o le voci"]
  NT --> CL["Check-list: verde N note · rosso Senza note ·<br/>grigio Non pertinente"]
  CL --> W{"Genera Word"}
  W -- "capitoli rossi" --> SH["foglio «N capitoli senza note»:<br/>Non pertinente · Aggiungi una nota · Genera lo stesso"]
  W -- "nessun rosso" --> WD["hsNoteAOld → motore Word del formato"]
  SH --> WD
```

- Esteso: le note vanno nella scheda del capitolo (prima quelle senza sottosezione, poi le sottosezioni); sezioni senza note e capitoli non pertinenti riportano «Nessuna criticità rilevata»; la tabella di rischio resta vuota.
- Sintetico: nota con capitolo e voce → annotazioni della voce; nota con il solo capitolo → «Condizioni generali» come «Capitolo: testo»; risposte Sì/No/N.A. e azioni vuote.
- Le foto seguono l'ordine dei capitoli; «ID Foto» (Esteso) e la voce collegata (Sintetico) vengono dalla nota.

Dalla v56 il primo sopralluogo nasce a formato libero (`formatoLibero`): Nuova attività → Sopralluogo HSE → *Primo sopralluogo*; le osservazioni usano i capitoli dell'Esteso e il modello (Esteso o Sintetico) si sceglie in Anagrafica o nel Riepilogo. Generando il Sintetico, `hsNoteAOld` chiama `hsInSintetico`: capitolo dell'Esteso → capitolo 3–7 (`HS_E2S`), sottosezione nel testo («Sottosezione: testo»), poi il motore di sempre (osservazione con il solo capitolo → «Condizioni generali»).

## 6c. Campioni e Riepilogo (v56)

```mermaid
flowchart TD
  C["Scheda Campioni: nuovo campione"] --> F["prima foto del campione"]
  F -- "non in pianta e planimetrie presenti" --> P["si apre la pianta del suo piano<br/>(PlanList apri, PlanViewer pre: strumento Etichette, etichetta scelta)"]
  F -- "già in pianta o nessuna planimetria" --> C
  P --> E["tocco: etichetta; disegno e appunti"] --> X["Fine: torna alla scheda Campioni"]
  B["tasto Planimetria sopra l'elenco"] --> P2["pianta del piano dell'ultimo campione,<br/>senza aggiungere campioni"]
  S["Riepilogo nel blocco navy"] --> R["RiepilogoPanel dal basso, solo consultazione:<br/>matrici, avvisi senza foto e non in pianta, campioni per piano, appunti"]
  R --> G["Genera file → scheda File"]
```

Nel sopralluogo HSE a note il Riepilogo mostra check-list, osservazioni per capitolo con le foto e appunti; in fondo «Genera report» (lo stesso `DocBtn` della barra).

## 6d. Eliminazione con «Annulla» (v59)

```mermaid
flowchart TD
  T["tocco su Elimina (campione, NC, manufatto, punto aria, osservazione, foto)"] --> V["l'elemento sparisce subito<br/>i suoi file restano trattenuti sul dispositivo"]
  V --> A["avviso «… eliminato» con Annulla, 6 s"]
  A -- "Annulla" --> R["l'elemento torna nella sua posizione<br/>(campioni rinumerati come prima)"]
  A -- "scade o chiudi l'app" --> C["i file vengono cancellati dal dispositivo"]
```

Un campo da sistemare (data o firma del radon, nome di chi firma, data e titolo in Programmazione) passa da `segnala()`: avviso, campo contornato di rosso, vibrazione «errore», scorrimento sul campo.

## 7. Scheda File

```mermaid
stateDiagram-v2
  [*] --> Grigio: documento possibile (recDocs)
  Grigio --> Verde: Genera → blob salvato, files[chiave] = { t, sig, rev, blobId, tpl }
  Verde --> Ambra: i dati da cui dipende cambiano (fileSig ≠ sig)
  Ambra --> Verde: Rigenera → nuova revisione _revN, la precedente resta
  Verde --> Verde: tocco → apre il file
```

Dopo la generazione della scheda campioni i codici MCA/FAV restano bloccati (`congelati`). I file generati vanno su OneDrive subito o al prossimo invio.

## 8. Attività aperte, concluse e «Da completare»

```mermaid
flowchart TB
  R[attività] --> X{annullata o conclusa?}
  X -- sì --> C[chiusa]
  X -- no --> T{tipo}
  T -- radon --> TR{terminata?}
  T -- RA --> TA{tutti i manufatti valutati e caricata?}
  T -- fogli firme --> TF{tutti i fogli chiusi?}
  T -- altre --> TO{dati raccolti e su OneDrive senza modifiche?}
  TR & TA & TF & TO -- sì --> C
  TR & TA & TF & TO -- no --> A[aperta: conta nel menu laterale]
```

«Concludi l'attività» (v50) salva `conclusa = { il, motivo, mancanze }`: l'attività esce da «Da completare» e dai numeri del menu anche con foto o manufatti mancanti; nell'RA i manufatti senza stato restano «Non visionato». Si riapre dalle Opzioni.

## 8b. Stato di avanzamento, Kanban e ToDo (v63)

```mermaid
flowchart LR
  P[Programmata] -->|data arrivata| C[In corso] -->|Concludi attività| R[Report] -->|a mano| V[Da revisionare] -->|a mano| I[Inviata] -->|a mano| F[Conclusa]
```

- Finché nessuno lo sceglie, lo stato si calcola (`avanzBase`): Report con `conclusa`, Programmata con la data futura, altrimenti In corso; per il radon dallo stato della campagna. Dal Kanban (trascinando) o dal dettaglio si sceglie a mano (`avanzMan`): da lì vale quello.
- Al cambio di stato `useTodoPredef` confronta `kv.todo_visti` e crea i ToDo predefiniti del tipo per quello stato (id fisso, niente doppioni tra dispositivi). Al primo avvio registra gli stati senza creare nulla.
- Spostare un'attività con ToDo aperti apre l'avviso con i ToDo da spuntare: «Annulla» o «Sposta comunque». Non blocca mai.
- Cambiare lo stato aggiorna `updatedAt` (si sincronizza) ma non rende l'attività «da ricaricare» su OneDrive (`odTieniCaricata`): i file non cambiano.
- ToDo: fatto un ToDo ricorrente nasce il successivo; eliminare un ToDo non chiede conferma (avviso con «Annulla»).

## 8c. Due pannelli affiancati (v66)

1. Da 1000 px (`useWide`) le sezioni con un abbinamento previsto (`AFF_OPZ`: Programmazione → ToDo, Attività → dettaglio) mostrano il pulsante del pannello affiancato nella barra in alto (`AffBtn`).
2. La scelta e la larghezza si leggono e si scrivono in `localStorage` alla voce `nembo_aff`, una per sezione: rientrando, la sezione si riapre come l'hai lasciata.
3. `AffSplit` disegna contenuto, maniglia e pannello; la maniglia scrive `--aff-w` sul contenitore (fermi al 30, 40 e 50 %).
4. Senza pannello scelto, e sotto i 1000 px, resta solo il contenuto: sul telefono e sul tablet in verticale le schermate restano una alla volta e il dettaglio delle Attività torna nel foglio dal basso.

## 8d. Split screen dell'attività (v67)

1. L'attività aperta ha almeno una planimetria: nella barra in alto compare il pulsante dello split screen (solo da 1000 px).
2. Acceso, `PlanAff.on` nasconde il menu laterale e l'elenco (`.frame.solo-scheda`): restano la scheda e il pannello della pianta, con la maniglia in mezzo.
3. La scheda pubblica in `PlanAff` la pianta scelta, le etichette e il salvataggio; `PlanPane` disegna `PlanViewer` con `inPane`. Le annotazioni si salvano come sempre, alla chiusura della pianta.
4. Cambiando attività o spegnendo il pulsante, lo split screen si chiude e tornano menu ed elenco.

## 9. Aggiornamento dell'app

```mermaid
sequenceDiagram
  participant G as GitHub Pages (main)
  participant SW as Service worker
  participant A as App
  G-->>SW: nuova sw.js (VERSION diversa)
  SW->>G: scarica tutti i FILES con cache: reload
  SW->>SW: nuova cache, skipWaiting, cancella le vecchie
  Note over A: al secondo avvio gira la nuova versione
  A->>A: novitaDaMostrare: voci di NOVITA dopo novita_vista
  A->>A: migraRecord sui record se REC_SCHEMA è cresciuto
```

## 10. Notifiche

Esiti e errori dei caricamenti, promemoria radon, copie da conflitto, Novità ed errori dell'app (`APP-JS`) vanno in `kv.notifiche` (ultime 200, scritte in coda). Gli errori non letti diventano il pallino rosso sul profilo (v51) e la campanella nelle schermate interne; la pagina Notifiche ha i filtri Tutte · Errori · Esiti, «Ricarica», «Apri attività» e «Copia dettagli».
