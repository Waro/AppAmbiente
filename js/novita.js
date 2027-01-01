/* Novità: cosa cambia a ogni aggiornamento. Al primo avvio dopo un aggiornamento compare il foglio delle novità
   (con una breve presentazione per gli aggiornamenti importanti); lo storico è in Impostazioni → Novità.
   Testi generici, senza dati reali: il file è pubblico. */

const NOVITA = [
  { v: 72, data: '2027-01-01', tipo: 'minore', titolo: 'Una pagina di presentazione per chi apre Nembo da PC',
    voci: [
      'Chi apre l’indirizzo di Nembo da un computer per la prima volta trova una pagina che spiega come funziona, con il tasto per accedere.',
      'Per te non cambia nulla: dove usi già Nembo si apre subito l’app, come prima. Su telefono e tablet la pagina non compare.' ] },
  { v: 71, data: '2026-12-23', tipo: 'minore', titolo: 'Sincronizzazione senza perdite',
    voci: [
      'Se telefono e PC sincronizzano la stessa attività nello stesso momento, nessuna delle due modifiche si perde: resta la più recente e l’altra diventa una copia.',
      'Se elimini un’attività su un dispositivo mentre su un altro la stavi modificando, l’attività resta, con le sue foto, e un avviso te lo dice.',
      'Le modifiche arrivano anche se l’orologio di un dispositivo è avanti o indietro.',
      'Se cambi account OneDrive, Nembo si ferma e ti chiede conferma prima di caricare. Lo trovi in Impostazioni → OneDrive.',
      'Se su OneDrive manca un’attività o una foto che era già stata caricata, Nembo la ricarica da solo.',
      'Con due schede di Nembo aperte sul PC la sincronizza una sola alla volta.' ] },
  { v: 70, data: '2026-12-18', tipo: 'minore', titolo: 'Sincronizzazione più solida',
    voci: [
      'Se OneDrive è sotto carico o la rete del telefono cade per un attimo, Nembo riprova da solo invece di fermare la sincronizzazione.',
      'Un’attività che non si riesce a sincronizzare non blocca più le altre: vanno tutte, e un avviso ti dice quali riprovare.',
      'Se modifichi un’attività mentre la sincronizzazione è in corso, la tua modifica non viene sovrascritta.',
      'Due salvataggi a pochi istanti di distanza su telefono e PC non si confondono più.',
      'Il nome della cartella su OneDrive cambia solo quando invii, non mentre stai ancora scrivendo cliente o sito.',
      'Se carichi un modello Excel della scheda campioni che non va bene, Nembo te lo dice subito e non in sopralluogo.',
      'In tutte le attività l’anagrafica ha gli stessi campi nello stesso ordine: Commessa, Cliente, Città, Indirizzo, Sito, Data, Ora e durata.' ] },
  { v: 69, data: '2026-12-17', tipo: 'minore', titolo: 'OneDrive più affidabile tra telefono e PC',
    voci: [
      'L’attività aperta sul telefono arriva sul PC anche senza chiuderla e senza forzare l’invio.',
      'Con Nembo aperto sul PC le attività arrivano da sole: un controllo ogni 3 minuti, e uno quando blocchi il telefono.',
      'I video lunghi non fermano più la sincronizzazione delle attività, e il PC non aspetta più i video già tolti dal telefono.',
      'Ogni attività ha una sola cartella su OneDrive, uguale su telefono e PC. Se aggiungi cliente o sito, la cartella cambia nome invece di crearne una nuova.',
      'Se sostituisci una foto o annoti di nuovo una planimetria, il file nuovo entra nella stessa cartella con «_rev1», «_rev2»… accanto a quello di prima. Le foto nuove si aggiungono e basta.',
      'In Impostazioni → Modelli c’è «Prendi da OneDrive»: prendi i modelli dalla tua configurazione su OneDrive, senza cercarli tra i file del telefono.',
      'Nel ripristino della configurazione scegli la copia (l’ultima o quella di inizio mese) e cosa prendere: modelli, nome del tecnico, firma, preferenze.',
      'Se il telefono non riesce a leggere un modello scelto da OneDrive, Nembo riprova e ti dice cosa fare.',
      'Mentre carichi su OneDrive vedi «Invio 12 di 30» con la barra che si riempie; durante la sincronizzazione vedi «Sincronizzato 60 %» e, mentre manda le modifiche, «Invio 12 di 30».' ] },
  { v: 68, data: '2026-12-03', tipo: 'minore', titolo: 'Report con il modello giusto, elenchi più leggibili',
    voci: [
      'Quando carichi un modello Word nuovo, i report già fatti restano come sono: sotto il file compare «Fatto con il modello di prima», e «Rigenera» lo rifà con quello caricato ora.',
      'Nei sopralluoghi HSE anche i testi delle schede contano: se li cambi dopo aver generato il Word, il tasto diventa ambra e te lo segnala.',
      '«Carica su OneDrive» rifà da solo i file ambra, con i dati e il modello di adesso, e sostituisce quelli caricati prima. I documenti mai generati restano da generare.',
      'Niente più foto doppie su OneDrive: se una foto è già nella cartella, con lo stesso nome e lo stesso peso, Nembo non ne carica una seconda copia.',
      'Le foto scattate su un altro dispositivo si recuperano da OneDrive da sole: non restano più riquadri vuoti e, se una foto non si trova, il Word non parte e Nembo ti dice quale manca.',
      'Le forme, le frecce e le caselle di testo disegnate nel modello Word restano nel report generato.',
      'Se un altro dei tuoi dispositivi carica un modello nuovo, Nembo te lo propone: scegli cosa prendere (modelli, nome del tecnico, firma, preferenze) e confermi.',
      'Negli elenchi ordinati per cliente il nome dell’immobile non sta più sopra la card ma dentro, in cima, con il numero delle attività: è lui l’inizio del blocco, e le attività sono le sue righe.',
      'Scorrendo un elenco lungo si distingue prima dove finisce un immobile e dove ne comincia un altro, e ci stanno più attività nella stessa schermata.',
      'I pulsanti e i campi che non puoi ancora usare sono grigi, non solo più chiari: si riconoscono anche al sole.',
      'Nel blocco blu scuro (prossimo sopralluogo) le scritte piccole sono un po’ più chiare e si leggono meglio sopra la luce blu.',
      'Le etichette dei campi e il menu laterale si muovono in modo più fluido sui tablet.',
      'Niente più scritte in maiuscolo: i titoli delle sezioni (Scadenze, Da completare, Appunti…) sono titoli veri, più grandi e scuri, e le piccole scritte sopra i titoli sono in minuscolo con l’iniziale maiuscola.' ] },
  { v: 67, data: '2026-12-01', tipo: 'minore', titolo: 'Split screen con la planimetria, elenchi da ordinare',
    voci: [
      'Nelle attività con planimetrie, su tablet in orizzontale e PC, il tasto con i due pannelli in alto a destra apre lo split screen: menu ed elenco si chiudono e restano la scheda a sinistra e la pianta a destra.',
      'Con lo split screen acceso la planimetria si apre nel pannello invece che a tutto schermo: scrivi sulla pianta mentre compili la scheda, e la pianta si riadatta quando sposti la linea in mezzo.',
      'Il tasto «Fine» del visore chiude la pianta e lascia aperto lo split screen; lo stesso tasto in alto a destra lo spegne e riporta menu ed elenco.',
      'Negli elenchi delle attività c’è il selettore Data · Cliente · Commessa: per data i più recenti in cima, per cliente restano i gruppi di prima (cliente e immobile), per commessa il numero più alto in cima. La scelta resta per ogni elenco.' ] },
  { v: 66, data: '2026-12-01', tipo: 'minore', titolo: 'Due pannelli affiancati su tablet e PC',
    voci: [
      'Da 1000 px (tablet in orizzontale e PC) puoi tenere due sezioni affiancate: in alto a destra il tasto con i due pannelli le accosta, e lo stesso tasto le separa.',
      'In Programmazione affianchi i ToDo: programmi a sinistra e spunti o aggiungi quello che c’è da fare a destra, senza cambiare schermata.',
      'In Attività il dettaglio resta affiancato anche nel Kanban: clicchi una card e vedi subito che cosa è stato raccolto in campo e i ToDo da spuntare prima di spostarla.',
      'La linea tra i due pannelli si trascina per cambiare la larghezza, con i fermi al 30, 40 e 50 %; un doppio clic la riporta com’era. Il pannello e la sua larghezza restano come li lasci, per ogni sezione.',
      'Sul telefono e sul tablet in verticale non cambia nulla: le schermate restano una alla volta.' ] },
  { v: 65, data: '2026-11-25', tipo: 'minore', titolo: 'Verbale HSE: «Approvato da» in copertina',
    voci: [
      'Nel Verbale HSE, in Anagrafica → Dati del report, c’è il campo «Approvato da»: finisce nella copertina del Word, sotto «Verificato da».',
      'Serve il nuovo modello Word del Verbale HSE. Vai in Impostazioni → Modelli, tocca «Sostituisci» accanto a «Modello Word Verbale HSE» e scegli il nuovo file .docx dal telefono o da OneDrive.',
      'Finché il modello è quello vecchio, in Modelli e nell’Anagrafica del verbale un avviso te lo ricorda; il Word si genera lo stesso, ma senza «Approvato da».',
      'Il modello resta solo su questo dispositivo: caricalo su ognuno che usi, oppure ricarica il file di configurazione dopo averlo aggiornato.' ],
    slides: [
      { t: 'Nuovo campo «Approvato da»', s: 'Nel Verbale HSE lo trovi in Anagrafica → Dati del report, sotto «Verificato da».', img: 'novita/v65-approvato.webp' },
      { t: 'Carica il nuovo modello', s: 'Impostazioni → Modelli → «Modello Word Verbale HSE»: tocca Sostituisci e scegli il nuovo file .docx.', img: 'novita/v65-modelli.webp', vai: { v: 'settings', p: 'modelli' }, vaiL: 'Apri Modelli' } ] },
  { v: 64, data: '2026-11-24', tipo: 'minore', titolo: 'Più veloce con tante foto',
    voci: [
      'Negli elenchi le foto si caricano in piccolo: con molti campioni le schermate scorrono meglio, soprattutto sul tablet.',
      '«Invia a OneDrive» e il caricamento subito delle foto mandano tre file alla volta: a fine giornata finisci prima.',
      'Se la rete non risponde, l’invio si ferma dopo un po’ con un errore in Notifiche, invece di restare in attesa senza fine.',
      'In Cerca i risultati arrivano appena smetti di scrivere: la digitazione è più fluida.' ] },
  { v: 63, data: '2026-11-23', tipo: 'minore', titolo: 'Attività da PC, Kanban e ToDo',
    voci: [
      'Nel menu laterale c’è «Attività»: tutte le attività in una tabella, con ricerca e filtri per BU, tipo, stato e periodo. Cliccandone una vedi a destra cosa è stato raccolto in campo, senza generare il report; «Modifica» la apre con le sue schede.',
      'Con il selettore passi alla vista Kanban: sei colonne, da Programmata a Conclusa. Trascina una card per cambiare lo stato; Programmata, In corso e Report si aggiornano anche da soli.',
      'Nuovi ToDo, come in Todoist: scrivi «domani 9 #Telefonate p1 @Via Roma» e Nembo riconosce data, ora, lista, priorità e attività. Hanno sottoattività, note e ripetizione, e li trovi anche sul telefono: nella barra in basso c’è ToDo al posto di Radon, che si apre da Oggi → Strumenti e dati.',
      'Quando un’attività cambia stato, Nembo aggiunge i suoi ToDo predefiniti: li scegli in Impostazioni → ToDo predefiniti. Se sposti un’attività con ToDo aperti, un avviso te lo ricorda.',
      'Sul telefono scorri un ToDo a sinistra per rimandarlo a domani o eliminarlo. Da PC il tasto Q apre l’inserimento rapido da qualunque schermata.',
      'In Programmazione, da PC, la vista Tabella mostra quattro settimane da modificare sul posto: data, ora, indirizzo, città, drone e stato. Duplica una riga per i giri con più immobili simili.',
      'In Oggi c’è la card «ToDo di oggi».' ] },
  { v: 62, data: '2026-11-19', tipo: 'minore', titolo: 'Verbale HSE: importa i dati da un file',
    voci: [
      'Nel Verbale HSE, in Opzioni → Dati e documenti, «Carica file JSON» compila commessa, cliente, sito, città, indirizzo e dati del report, e aggiunge planimetrie e documenti da consultare. Si compilano solo i campi vuoti: quello che hai già scritto non cambia.',
      '«Allega PDF da consultare» aggiunge uno o più PDF alla scheda File: si aprono anche senza rete durante il sopralluogo.',
      '«Scarica il modello JSON» dà il file di esempio da far preparare all’AI.' ] },
  { v: 61.1, data: '2026-11-19', tipo: 'minore', titolo: 'Numerazione delle attività corretta',
    voci: [
      'Creando molte attività di seguito, il codice non diventa più «NaN»: il numero successivo riparte sempre dall’ultimo codice valido.' ] },
  { v: 61, data: '2026-11-16', tipo: 'minore', titolo: 'Video più lunghi',
    voci: [
      'I video possono durare fino a 10 minuti, sia con la fotocamera del telefono sia con quella di Nembo.',
      'Con la fotocamera di Nembo scegli la risoluzione dei video in Impostazioni → Foto: 480p, 720p o 1080p. Più è alta, più spazio occupa il video e più tempo serve per caricarlo.' ] },
  { v: 60, data: '2026-11-15', tipo: 'minore', titolo: 'Video ovunque ci sono le foto',
    voci: [
      'Accanto alla fotocamera e alla galleria c’è il tasto Video: su campioni, manufatti, punti, osservazioni HSE e del Verbale, sezioni e voci del sopralluogo HSE e appunti. Il video resta dove l’hai fatto e va su OneDrive, nella cartella video dell’attività, con il nome del punto.',
      'Fotocamera, video e galleria sono dentro la casella di testo vicina, come negli appunti: nella descrizione del campione, nelle note del manufatto o del punto, nella situazione rilevata. Dove non c’è una casella trovi i pulsanti Scatta, Video e Galleria sopra le foto.',
      'Campioni di terreno: la sigla è S con il numero del sondaggio e la profondità, per esempio «S1 0,5-1,0 m». Scrivi sondaggio e profondità nei loro campi; più campioni dello stesso sondaggio a quote diverse hanno lo stesso numero. Il nuovo campione parte dal sondaggio dell’ultimo.',
      'La galleria sceglie insieme foto e video; nella fotocamera di Nembo passi da Foto a Video con il selettore.',
      'Negli appunti la fotocamera del telefono si apre di nuovo per scattare, non più sulla galleria.',
      'I PDF da consultare si aprono con tutte le pagine, non più solo le prime 40.' ] },
  { v: 59, data: '2026-11-15', tipo: 'minore', titolo: 'Più veloce da usare sul campo',
    voci: [
      'Campioni, manufatti, punti, osservazioni e foto si eliminano subito, senza «Sei sicuro?»: se ti sei sbagliato tocca «Annulla» nell’avviso in basso.',
      'I tasti rispondono al tocco e i fogli si aprono e si chiudono con un movimento breve.',
      'Se manca un dato, Nembo ti porta sul campo da sistemare e lo contorna di rosso.',
      'Il telefono vibra anche quando avvii o fermi la dettatura e quando inizi un video. Se non vuoi le vibrazioni, spegnile in Impostazioni → Aspetto e avvio.' ] },
  { v: 58.1, data: '2026-11-13', tipo: 'minore', titolo: 'Invio a OneDrive più rapido',
    voci: [
      '«Invia a OneDrive» carica solo quello che c’è già: foto, video, documenti e i file che hai generato. Word, PDF ed Excel li generi dalla scheda File o dal Riepilogo.' ] },
  { v: 58, data: '2026-11-13', tipo: 'minore', titolo: 'Foto e video subito al sicuro',
    voci: [
      'Foto e video partono per OneDrive appena li aggiungi, se OneDrive è collegato e c’è rete; senza rete partono quando torna.',
      'In Impostazioni → Foto puoi attivare «Copia nel telefono»: ogni foto o video che scatti resta anche nella galleria del telefono, a qualità piena.',
      'Nel Riepilogo vedi cosa è già su OneDrive: foto, video, documenti e file generati.',
      'In Programmazione, quando programmi un’attività, puoi allegare i documenti da consultare: li ritrovi nella scheda File.' ] },
  { v: 57, data: '2026-11-13', tipo: 'minore', titolo: 'Documenti da consultare e video negli appunti',
    voci: [
      'Nella scheda File di ogni attività, in cima, trovi «Documenti da consultare»: allega i PDF che ti servono durante il sopralluogo, si aprono anche senza rete.',
      'In Impostazioni → Foto scegli la fotocamera predefinita: quella del telefono o quella di Nembo; con Nembo puoi attivare gli scatti in serie.',
      'Negli appunti di tutte le sezioni puoi aggiungere anche video, al massimo di 2 minuti.',
      'I video vanno solo su OneDrive, nella cartella video dell’attività, e non entrano nel Word; dopo il caricamento non occupano spazio sul telefono.',
      'Senza OneDrive collegato il video resta sul telefono e si carica al primo invio.' ] },
  { v: 56, data: '2026-11-12', tipo: 'minore', titolo: 'Nuova grafica dei campi',
    voci: [
      'Campi più chiari: l’etichetta è dentro il campo e sale quando scrivi.',
      'Negli appunti trovi fotocamera, galleria e microfono dentro la casella.',
      'Scorri a destra o a sinistra per cambiare scheda.',
      'Nei campioni il tasto Planimetria apre la pianta senza aggiungere campioni.',
      'Nel sopralluogo HSE le note si chiamano osservazioni.',
      'Dal blocco blu dei contatori apri il Riepilogo: tutto il sopralluogo in sola lettura.',
      'Dopo la prima foto di un campione si apre la pianta del suo piano, pronta per l’etichetta.',
      'Sopralluogo HSE: scegli Esteso o Sintetico quando generi il report; le osservazioni sono le stesse.' ] },
  { v: 55.1, data: '2026-11-12', tipo: 'minore', titolo: 'Correzioni al sopralluogo HSE',
    voci: [
      'Note: il primo tocco dopo il tocco prolungato seleziona la nota; sul computer c’è «Seleziona».',
      'Un capitolo con note va sempre nel Word, anche se era segnato «Non pertinente».',
      'Le foto di una nota si eliminano con la ×.',
      'Il committente proposto nelle Impostazioni resta anche quando il sopralluogo nasce da Nuova attività o dalla Programmazione.',
      'Nel periodico creato da un sopralluogo a note le righe nuove tornano rosse; data, ora e note del piano restano quelle della Programmazione.',
      'Le foto caricate su OneDrive, nello ZIP e nel riepilogo hanno lo stesso numero del Word; il riepilogo elenca le note.' ] },
  { v: 55, data: '2026-11-11', tipo: 'minore', titolo: 'HSE in Programmazione',
    voci: [
      'In Programmazione scegli se il sopralluogo HSE è un primo sopralluogo o un periodico. Il formato, o il report da cui partire, lo scegli quando apri l’attività.',
      'Nel sopralluogo periodico lo stato delle sezioni è la barra colorata a sinistra con la parola, come nella Check-list.' ] },
  { v: 54, data: '2026-11-11', tipo: 'minore', titolo: 'Riordino interno',
    voci: [
      'Riordino interno del codice: nell’uso non cambia nulla.' ] },
  { v: 53, data: '2026-11-11', tipo: 'minore', titolo: 'Sopralluogo HSE a note',
    voci: [
      'Nuova attività → «Sopralluogo HSE» → Avanti: scegli Esteso o Sintetico per il primo sopralluogo, oppure carica il Word o il JSON dell’anno precedente o parti da un report in Nembo per il sopralluogo periodico.',
      'Il primo sopralluogo funziona come il Verbale HSE: scrivi note con testo, foto e tag. I tag proposti sono i capitoli del formato; dopo il capitolo compaiono le sue sottosezioni (Esteso) o le voci della checklist (Sintetico).',
      'Le note si raggruppano da sole per capitolo. Tieni premuta una nota per selezionarne altre e dare o togliere i tag a tutte con «Tag (N)». Funziona anche nel Verbale HSE.',
      'Nuova scheda «Check-list»: ogni capitolo è verde con note, rosso senza note, grigio se non pertinente.',
      'Il Word segue il modello scelto: Nembo mette ogni nota nel suo capitolo. Tabella di rischio e risposte Sì/No/N.A. le completi nel Word.' ] },
  { v: 52, data: '2026-11-10', tipo: 'minore', titolo: 'Barre flottanti e foto per sezione',
    voci: [
      'Tutte le barre in basso sono flottanti come quella di Oggi: nelle attività, nella selezione e nelle planimetrie.',
      'Report HSE Esteso: in ogni sezione, sotto il microfono, c’è la fotocamera. La foto resta collegata alla sezione e nel Word compare «ID Foto» con il suo numero.',
      'In Documentazione fotografica scegli o cambi la sezione collegata a ogni foto.' ] },
  { v: 51, data: '2026-11-10', tipo: 'minore', titolo: 'Configurazione e backup su OneDrive',
    voci: [
      'Configurazione e firma si salvano su OneDrive e si ripristinano su un nuovo dispositivo accedendo con Microsoft. Anche i backup completi vanno direttamente su OneDrive.',
      'La firma su OneDrive è protetta da un PIN di 6 cifre: lo scegli in Impostazioni → File di configurazione e ti serve solo per ripristinarla.',
      'Nella pagina Backup trovi gli ultimi 3 backup completi su OneDrive e li ripristini con un tocco.',
      'In Oggi, al posto della campanella, l’icona della sincronizzazione: verde aggiornata, arancione da aggiornare, rossa se non riuscita, grigia se OneDrive non è collegato. Toccala per sincronizzare.',
      'Gli errori non letti sono un pallino rosso sul tuo profilo; le Notifiche sono la prima voce delle Impostazioni.' ] },
  { v: 50, data: '2026-11-09', tipo: 'minore', titolo: 'Planimetrie e Fase 2 dai documenti, attività concluse',
    voci: [
      'Nuova voce «Concludi l’attività» nelle Opzioni: chiude l’attività anche con manufatti non visionati o foto mancanti, dopo una conferma che elenca cosa manca e chiede un motivo facoltativo. L’attività riporta «Conclusa» sotto il titolo e si riapre dalle Opzioni.',
      'I file JSON preparati dai documenti (PMC, mappature, DDA Fase 1 e Fase 2) possono contenere le planimetrie: pagine o immagini con ubicazioni, sigle e perimetri. Nembo le aggiunge da sole alla sezione Planimetrie, pronte da annotare.',
      'Le planimetrie prese da un documento precedente hanno l’indicazione «Storica» e, sotto il nome, la spiegazione dei segni (es. «Fabbricato A», «S1 = sondaggio»).',
      'Nuovo import DDA Fase 2: i campioni e gli NC dell’indagine precedente compaiono in «Indagine precedente», con esito e foto. Sono di riferimento e non entrano nella scheda per il laboratorio; «Ricampiona» li aggiunge ai punti da campionare.',
      'Anche la Mappatura MCA e FAV importa l’indagine precedente (⋯ → Importa l’indagine precedente), con «Ricampiona» che crea il nuovo campione con piano, ubicazione e descrizione.',
      'I campioni integrativi proseguono la numerazione dell’indagine precedente, importata da JSON o già in Nembo per lo stesso immobile: dopo A1…A6 il primo nuovo è A7, dopo NC3 il primo NC è NC4. L’interruttore «Prosegui la numerazione» lo spegne.',
      'Lo stesso JSON di Fase 2 si può importare in un Sopralluogo RA: i campioni MCA non negativi e gli NC MCA diventano manufatti.' ] },
  { v: 49, data: '2026-11-09', tipo: 'minore', titolo: 'Selezione di più attività, Impostazioni a gruppi e Guida',
    voci: [
      'Selezione di più attività: tieni premuta un’attività negli elenchi o in «Da completare» (su PC tocca «Seleziona»), poi tocca le altre. Un solo invio su OneDrive, ognuna nella sua cartella; senza OneDrive le salvi in un unico file ZIP.',
      'Nel menu laterale su PC e tablet i numeri contano solo le attività aperte.',
      'Impostazioni → Dati su questo dispositivo: togli le attività concluse e già su OneDrive per liberare spazio, e riportale quando vuoi.',
      'Sopralluogo RA: «Manufatti dai campioni MCA» propone solo le attività dello stesso immobile.',
      'I fogli firme chiusi hanno un’impronta nel PDF, per riconoscere se il documento è stato modificato.',
      'Lettore PDF aggiornato, per planimetrie e allegati.',
      'Nembo non si apre dentro altre pagine web.',
      'L’avviso di sincronizzazione non riuscita ricompare a ogni nuovo problema.',
      'Guida: il microfono nei campi di testo usa la dettatura di Chrome, che invia l’audio ai server di Google.',
      'Lo stile Originale ha anche la versione scura.',
      'In Impostazioni → Aspetto e avvio scegli lo stile (Essenziale o Originale) e l’aspetto: Automatico, Chiaro o Scuro. Automatico segue il tema del dispositivo.',
      'La scelta che avevi già fatto resta: chi usava Scuro ritrova Essenziale scuro. Se non avevi mai scelto, Nembo ora segue il tema del dispositivo.',
      'Impostazioni a gruppi, come su iPhone: ogni voce apre la sua pagina. Su PC e tablet in orizzontale l’elenco è a sinistra e la pagina a destra.',
      'Primi passi in due fasi: «Prepara il dispositivo» e «Prova sul campo», con l’avanzamento e un messaggio quando hai finito. Ogni passo apre direttamente la pagina giusta.',
      'Al primo avvio un benvenuto in quattro schermate: l’ultima ti fa scegliere la Business Unit.',
      'Suggerimenti la prima volta che apri Programmazione, planimetrie, campioni, scheda File e dosimetri radon. In Impostazioni → Guida rivedi il benvenuto e riattivi suggerimenti e primi passi.' ] },
  { v: 48, data: '2026-11-03', tipo: 'minore', titolo: 'Allegati controllati e backup firmati',
    voci: [
      'Home: «Attività di oggi» e «Scadenze» hanno la stessa struttura di «Prossimo sopralluogo»; le scadenze sono in una sola card su fondo ambra. Su PC e tablet in orizzontale le tre card sono affiancate.',
      'Indicatore di stato uguale in tutta l’app: la barra colorata a sinistra, come nelle Notifiche. Compare anche in «Da completare», nei momenti radon, nei manufatti danneggiati, nei punti aria oltre il limite e nei fogli firme chiusi.',
      'Allegati: solo foto, PDF e Word (.docx). I PDF si aprono dentro Nembo senza eseguire script; i Word con macro o contenuti attivi non vengono accettati.',
      'Backup firmati: ogni ZIP porta la firma del dispositivo e del tuo codice utente. Al ripristino Nembo controlla firma e file e scarta quello che è stato modificato.',
      'Codice utente nel file di configurazione: esporta di nuovo la configurazione e caricala sugli altri tuoi dispositivi, così riconoscono i tuoi backup anche senza OneDrive.',
      'Anche quello che arriva dalla sincronizzazione passa gli stessi controlli.',
      'Nuovi colori dei tag, più tenui e diversi da quelli degli stati; colori di Aria, FAV, Altro e REC più leggibili.',
      'Aggiornamenti più affidabili: la nuova versione si scarica sempre per intero.' ] },
  { v: 46, data: '2026-10-26', tipo: 'maggiore', titolo: 'Scheda File, Home e tema scuro',
    voci: [
      'Nuova scheda «File» in ogni attività: schede campioni, riepiloghi, scheda radon, schede aria, Word HSE e fogli firme. Grigio da generare, verde generato (tocca per aprirlo), ambra se i dati sono cambiati dopo. «Rigenera» crea una nuova revisione senza cancellare la precedente. I file vanno anche su OneDrive.',
      'Schede di prelievo campioni e aria dal modello aziendale, in Excel e in PDF uguali: 30 campioni per foglio, dal 31° un foglio in più, numero di pagina in fondo.',
      'Campioni: Piano, Ubicazione e Descrizione. Nella scheda per il laboratorio la descrizione è «Piano - Ubicazione - Descrizione»; la quantità resta nei riepiloghi Word ed email.',
      'Il campo Piano resta attivo mentre scrivi: il campione passa al nuovo gruppo quando esci dal campo.',
      'Manufatti non campionati (NC1, NC2…) in Mappatura e DDA Fase 2, con il campione di riferimento: compaiono nei riepiloghi.',
      'Planimetrie: ogni pianta ha il suo Piano; le etichette proposte sono quelle di quel piano, le altre in fondo sotto «Altri campioni». Un’etichetta già messa su un’altra pianta non viene più proposta.',
      'Più planimetrie o foto insieme: tieni premuto il primo file e poi tocca gli altri.',
      'Tasti foto tutti della stessa misura.',
      'Home più semplice: prossimo sopralluogo, attività di oggi, «Da completare», strumenti e dati. Il tasto + in basso avvia un nuovo sopralluogo; a fine giornata compare «Giornata chiusa».',
      'Tema scuro: in Impostazioni → Aspetto e avvio scegli tra sole (Essenziale), ciotola di ramen (Originale) e luna (Scuro).',
      'Programmazione: spunta «Drone» per DDA, Mappatura e Sopralluogo RA, con l’icona del drone nel calendario e negli elenchi.',
      'Nuova icona e nuova schermata di avvio.' ],
    slides: [
      { t: 'Scheda File', s: 'Tutti i documenti dell’attività in un posto: verde generato, ambra da rigenerare.', img: 'novita/v46-file.webp' },
      { t: 'Home più semplice', s: 'Prossimo sopralluogo, attività di oggi e cose da completare. Il + in basso avvia un sopralluogo.', img: 'novita/v46-home.webp' },
      { t: 'Tema scuro', s: 'Sole, ramen o luna: scegli in Impostazioni → Aspetto e avvio.', img: 'novita/v46-tema.webp' },
    ] },
  { v: 45, data: '2026-10-21', tipo: 'maggiore', titolo: 'Planimetrie e foto',
    voci: [
      'Planimetrie: nuova modalità di spostamento più fluida e scrittura più semplice.',
      'Nuovi strumenti sulle planimetrie: penna, evidenziatore, linea, freccia, rettangolo, cerchio, testo e gomma, con colori e spessori a scelta. Le frecce indietro e avanti annullano e ripristinano.',
      '«Solo penna»: con la penna del tablet il dito sposta la pianta e non lascia segni.',
      'Foto: il tasto fotocamera apre la fotocamera del telefono, con la sua qualità e tutte le lenti. Per le foto già scattate c’è il tasto Galleria accanto.',
      'La fotocamera di Nembo, per scattare più foto di seguito, si attiva in Impostazioni → Foto.',
      'HSE: il microfono per dettare è dentro il campo di testo.',
      'HSE: le foto di anagrafica, copertina e inquadramento si possono scattare con la fotocamera.' ],
    slides: [
      { t: 'Planimetrie: disegna e scrivi', s: 'Due dita per muoverti, un dito o la penna per disegnare. Linee, frecce, forme, testo e gomma.', img: 'novita/v45-planimetrie.webp' },
      { t: 'Foto più nitide', s: 'Si scatta con la fotocamera del telefono, con tutte le sue lenti. La galleria è nel tasto accanto.', img: 'novita/v45-foto.webp' },
    ] },
  { v: 44, data: '2026-10-20', tipo: 'minore', titolo: 'Nuovo logo',
    voci: ['Nuovo logo di Nembo: icona dell’app e menu laterale.'] },
  { v: 43, data: '2026-10-20', tipo: 'minore', titolo: 'Word del Verbale HSE',
    voci: [
      'Verbale HSE: «Genera Word» compila il modello del verbale; ogni nota diventa una scheda con situazione rilevata, foto e attività di miglioramento.',
      'Nuovi campi del verbale: dati del report, descrizione dell’area, presenti, sopralluoghi precedenti, foto di copertina e inquadramento.',
      'Nelle note del verbale c’è il campo «Attività di miglioramento».',
      'Il modello si carica in Impostazioni → Modelli («Modello Word Verbale HSE»).' ] },
  { v: 42, data: '2026-10-20', tipo: 'maggiore', titolo: 'Opzioni e riepilogo via email',
    voci: [
      'In tutte le attività la barra in basso ha lo stesso schema: a sinistra planimetria o fotocamera, al centro l’azione principale, a destra ⋯ Opzioni.',
      'Opzioni raccoglie le azioni dell’attività: riepilogo via email, email al cliente, file JSON e modelli, schede campioni, foglio firme, ZIP, elimina.',
      'Riepilogo via email: testo e foto delle valutazioni da inviare con Outlook o da copiare nel messaggio, senza relazione.',
      'Sopralluogo RA: «Carica su OneDrive» al centro della barra; «Prossimo da verificare» accanto ai filtri dei manufatti.' ],
    slides: [
      { t: 'Opzioni dell’attività', s: 'Tocca ⋯ in basso a destra: tutte le azioni dell’attività in un posto solo.', img: 'novita/v42-opzioni.webp' },
      { t: 'Riepilogo via email', s: 'Valutazioni e foto pronte per un giro mail veloce: condividi con Outlook oppure copia e incolla nel messaggio.', img: 'novita/v42-riepilogo.webp' },
    ] },
  { v: 41, data: '2026-10-20', tipo: 'maggiore', titolo: 'Foto con zoom e dati protetti',
    voci: [
      'Foto con zoom: due dita o doppio tocco sul telefono, rotella o doppio clic sul PC.',
      'Dati importati protetti: si vedono come testo con un lucchetto. Tocca il lucchetto per modificarli; «Ripristina» riporta il valore importato.',
      'Sopralluogo RA: i manufatti si possono creare dai campioni MCA di una Mappatura o di una DDA Fase 2 dello stesso immobile.',
      'Anagrafica importata da file nelle DDA e negli HSE protetta allo stesso modo.',
      'Novità: a ogni aggiornamento trovi qui cosa è cambiato.' ],
    slides: [
      { t: 'Foto con zoom', s: 'Due dita o doppio tocco per ingrandire, trascina per muoverti nella foto.', img: 'novita/v41-zoom.webp' },
      { t: 'Dati importati protetti', s: 'I dati del PMC, dell’anno precedente o dei file si leggono interi e non si cambiano per sbaglio. Tocca il lucchetto per modificarli.', img: 'novita/v41-lucchetto.webp', vai: 'raList' },
      { t: 'Clienti e foglio firme', s: 'In Clienti salvi referenti e preferenze. Con il foglio firme attivo, ogni nuova attività ha il modulo pronto con campioni o manufatti.', img: 'novita/v41-clienti.webp', vai: 'cliList' },
    ] },
  { v: 40, data: '2026-10-19', tipo: 'maggiore', titolo: 'Clienti e foglio firme pronto',
    voci: [
      'Anagrafica clienti in Strumenti → Clienti, con preferenze per foglio firme e invio email.',
      'Nuova attività: cliente e spunta «Foglio firme» nei dati di partenza.',
      'Foglio firme con i dati dell’attività e l’elenco di campioni, manufatti o punti di monitoraggio.',
      'Campo «firme» nei modelli JSON della Programmazione e dell’RA.',
      'Tasto per preparare l’email al cliente.' ] },
  { v: 39, data: '2026-10-19', tipo: 'minore', titolo: 'Nuova schermata di avvio',
    voci: ['Nuova schermata di caricamento e nuova icona dell’app.'] },
  { v: 38, data: '2026-10-19', tipo: 'minore', titolo: 'Fotocamera con galleria',
    voci: [
      'Fotocamera dentro Nembo con la galleria in basso a sinistra.',
      'Notifiche di OneDrive con i tasti Ricarica e Apri attività.',
      'Ubicazioni e postazioni lunghe leggibili per intero.' ] },
];
// nembo-v55 → 55, nembo-v55b (correzione) → 55.1; nelle Novità la correzione si scrive «v55b»
const verNum = v => { const m = String(v || '').match(/(\d+)(b?)\s*$/); return m ? +m[1] + (m[2] ? 0.1 : 0) : 0; };
const vEt = x => x.v % 1 ? Math.floor(x.v) + 'b' : String(x.v);
const novitaFino = n => NOVITA.filter(x => x.v <= verNum(APP_VERSION) && x.v > n);

// novità da mostrare a questo avvio (una volta per dispositivo); null se niente
async function novitaDaMostrare(haDati) {
  const cur = verNum(APP_VERSION);
  let seen = await DB.get('novita_vista');
  if (seen == null) {
    // prima installazione: niente novità; chi usava già Nembo vede quelle dalla v38 in poi
    if (!haDati) { await DB.set('novita_vista', cur); return null; }
    seen = 37;
  }
  if (seen >= cur) return null;
  const list = novitaFino(seen);
  await DB.set('novita_vista', cur);
  if (!list.length) return null;
  notify('new', list.length === 1 ? `Novità della versione v${vEt(list[0])}` : `Novità delle versioni v${list[list.length - 1].v}–v${vEt(list[0])}`,
    { detail: list.map(x => x.titolo).join(' · '), items: list.flatMap(x => x.voci.map(t => `v${vEt(x)} · ${t}`)) });
  return list;
}

function NovitaSheet({ list, onClose, go }) {
  useBackClose(onClose);
  const slides = (list.find(x => x.slides && x.slides.length) || {}).slides || [];
  const [k, setK] = useState(0);
  const sw = useRef(null);
  const S = slides[k];
  return html`<div class="sheet-ov" onClick=${e => e.target === e.currentTarget && onClose()}>
    <div class="sheet tall nv-sheet" role="dialog" aria-label="Novità">
      <div class="sheet-grab"></div>
      <div class="sheet-nav"><span></span><b>Novità</b><button class="btn link" style="justify-self:end" onClick=${onClose}>Chiudi</button></div>
      <div class="sheet-body">
        ${S && html`<div class="nv-show" onTouchStart=${e => { sw.current = e.touches[0].clientX; }}
            onTouchEnd=${e => { const d = e.changedTouches[0].clientX - (sw.current || 0); if (Math.abs(d) > 50) setK(x => Math.min(slides.length - 1, Math.max(0, x + (d < 0 ? 1 : -1)))); }}>
          <div class="nv-img"><img src=${S.img} alt="" /></div>
          <div class="nv-txt"><b>${S.t}</b><p>${S.s}</p></div>
          <div class="nv-nav">
            <button class="btn-icon" aria-label="Precedente" disabled=${k === 0} onClick=${() => setK(k - 1)}><${Icon} n="back" s=${20} /></button>
            <div class="nv-dots">${slides.map((_, i) => html`<i key=${i} class=${i === k ? 'on' : ''} onClick=${() => setK(i)}></i>`)}</div>
            ${k < slides.length - 1 ? html`<button class="btn-icon" aria-label="Successiva" onClick=${() => setK(k + 1)}><${Icon} n="right" s=${20} /></button>`
              : S.vai ? html`<button class="btn sm" onClick=${() => { onClose(); setTimeout(() => go(typeof S.vai === 'string' ? { v: S.vai } : S.vai), 60); }}>${S.vaiL || 'Prova'}</button>` : html`<span style="width:var(--tap)"></span>`}
          </div></div>`}
        ${list.map(x => html`<div key=${x.v}>
          <div class="sec-h"><h3>v${vEt(x)} · ${x.titolo}</h3><span class="hint">${fmtD(x.data)}</span></div>
          <div class="card tight"><ul class="nv-list">${x.voci.map((t, i) => html`<li key=${i}>${t}</li>`)}</ul></div></div>`)}
        <button class="btn pri block mt-4" onClick=${onClose}>Ho capito</button>
      </div>
    </div>
  </div>`;
}

// Impostazioni → Novità: storico e presentazione
function NovitaCard({ go }) {
  const [open, setOpen] = useState(null);
  const tutte = novitaFino(0);
  return html`<div class="card tight">
    ${tutte.slice(0, 4).map(x => html`<button class="prow nv-row" key=${x.v} onClick=${() => setOpen([x])}>
      <span class="t"><b>v${vEt(x)} · ${x.titolo}</b><small>${fmtD(x.data)} · ${x.voci.length} ${x.voci.length === 1 ? 'novità' : 'novità'}</small></span><${Icon} n="right" s=${18} /></button>`)}
    <button class="btn block mt-2" onClick=${() => setOpen(tutte)}>Tutte le novità</button>
    ${open && html`<${NovitaSheet} list=${open} go=${go} onClose=${() => setOpen(null)} />`}
  </div>`;
}


