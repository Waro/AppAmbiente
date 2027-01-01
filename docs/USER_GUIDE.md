# Guida rapida

La guida completa (41 pagine, con schermate) è il PDF `Nembo_Guida_utente.pdf`, fuori dal repository. Qui i passi essenziali.

## Installazione

1. Apri l'indirizzo dell'app con **Chrome** su Android o PC. Da PC, la prima volta, trovi la pagina di presentazione: tocca **Accedi** (v72).
2. Menu ⋮ → **Installa app** (oppure il tasto «Installa app» in Oggi). Da installata funziona offline.
3. Impostazioni → **File di configurazione** → **Carica .json** con il file ricevuto.
4. Tocca il tuo nome in Impostazioni e salva la **firma** (a schermo o da immagine).
5. Impostazioni → **OneDrive** → **Accedi** con l'account aziendale.

Su un secondo dispositivo collega prima OneDrive: se c'è già la tua configurazione, Nembo propone di ripristinarla (la firma con il PIN).

## Operazioni principali

| Per… | Fai così |
|---|---|
| Nuova attività | + in Oggi o nell'elenco → tipo → cliente e luogo |
| Programmare | Programmazione → tocca una fascia → attività (con i documenti da consultare) o appuntamento; oppure **Carica JSON** con il piano preparato da Claude |
| Compilare | schede in alto (Anagrafica, contenuto, File, Firme), anche scorrendo a destra o a sinistra; si salva da sola. L'etichetta è dentro il campo e sale quando scrivi |
| Foto | fotocamera, video e galleria sono icone dentro la casella di testo vicina (descrizione, note, situazione rilevata), sopra il microfono; dove non c'è una casella, pulsanti **Scatta · Video · Galleria** sopra le foto. La galleria sceglie foto e video già fatti; il video (al massimo 10 minuti; con la fotocamera di Nembo la risoluzione si sceglie in Impostazioni → Foto) resta sotto le foto di quel punto e va solo su OneDrive. In Impostazioni → Foto scegli la fotocamera: Telefono o Nembo (con gli scatti in serie); foto e video vanno subito su OneDrive; con «Copia nel telefono» restano anche nella galleria |
| Campioni di terreno (v60) | sigla automatica «S1 0,5-1,0 m»: scrivi il numero del sondaggio e la profondità da–a in metri; per un'altra quota dello stesso sondaggio tocca **Nuovo campione S1** e cambia solo la profondità |
| Planimetrie | cartina a sinistra nella barra → aggiungi PDF → disegna ed etichetta → Fine. Nei campioni: tasto **Planimetria** sopra l'elenco; dopo la prima foto di un campione la pianta del suo piano si apre da sola con l'etichetta pronta |
| Appunti | fotocamera, galleria, video e microfono dentro la casella, in colonna a destra; foto senza limite; video fino a 10 minuti, che vanno solo su OneDrive |
| Riepilogo | tocca **Riepilogo** nel blocco blu dei contatori (Campioni, Osservazioni HSE): pannello di sola consultazione con avvisi e stato del caricamento su OneDrive, poi Genera file o Genera report |
| Fogli firme | scheda Firme o ⋯ Opzioni → Prepara il foglio firme → passa il telefono → Chiudi |
| Documenti | scheda **File**: in cima i documenti da consultare (Allega PDF, si aprono anche senza rete); sotto i file da generare: grigio da generare, verde generato, ambra da rigenerare |
| Tenere la pianta di fianco (v67) | tablet in orizzontale o PC, attività con planimetrie: tasto con i due pannelli in alto a destra. In Programmazione affianca i ToDo, in Attività il dettaglio (v66) |
| Ordinare un elenco (v67) | selettore **Data · Cliente · Commessa** sopra l'elenco |
| Prendere un modello da OneDrive (v69) | Impostazioni → **Modelli** → **Prendi da OneDrive** → scegli quali |
| Modelli e file vecchi (v68) | se cambi i testi dopo aver generato, il file diventa ambra e **Carica su OneDrive** lo rifà da solo; se invece hai caricato un modello nuovo, i report già fatti restano come sono e sotto il file c'è la nota «Fatto con il modello di prima»: li rifai tu con **Rigenera**. Se una foto del report non è su questo dispositivo, Nembo prova a riprenderla da OneDrive e, se non la trova, ferma la generazione e ti dice quale manca |
| Consegnare | **Invia a OneDrive** al centro della barra; ⋯ Opzioni → Riepilogo via email |
| Sopralluogo HSE | + → **Sopralluogo HSE** → Avanti → **Primo sopralluogo** (Esteso o Sintetico lo scegli in Anagrafica o nel Riepilogo, prima di generare il report), oppure Word, JSON o un report in Nembo (periodico) |
| Osservazioni HSE | scheda **Osservazioni**: appunti in cima; scrivi, detta, fotografa; dai il tag del capitolo e poi quello della sottosezione o voce; tieni premuta un'osservazione (su PC «Seleziona») per taggarne più insieme; la × sulla miniatura elimina la foto |
| Check-list HSE | scheda **Check-list**: verde con osservazioni, rosso senza osservazioni, grigio non pertinente |
| Vedere il lavoro da PC (v63) | menu laterale → **Attività**: cerca e filtra, clicca una riga per vedere a destra cosa è stato raccolto, **Modifica** per aprire l'attività; il selettore passa al **Kanban**, dove trascini le card per cambiare lo stato |
| ToDo (v63) | **ToDo** (nella barra in basso sul telefono, nel menu da PC): scrivi «domani 9 #Telefonate p1 @Via Roma» e Invio; scorri a sinistra per rimandare o eliminare; da PC il tasto **Q** apre l'inserimento da qualunque schermata |
| ToDo automatici | Impostazioni → **ToDo predefiniti**: per ogni tipo di attività scegli i ToDo da aggiungere quando entra in uno stato |
| Programmare da PC | Programmazione → **Tabella**: modifica le righe sul posto, **Duplica** per un immobile simile, riga in fondo per una nuova attività |
| Più attività insieme | tieni premuta una riga (su PC «Seleziona»), tocca le altre → Carica su OneDrive |
| Chiudere con mancanze | ⋯ Opzioni → **Concludi l'attività** (si riapre dalle Opzioni) |
| Backup | Backup → **Salva su OneDrive** (o Crea backup completo senza OneDrive) |
| Errori | pallino rosso sul profilo → Impostazioni → **Notifiche** → Ricarica o Copia dettagli |

## Sincronizzazione

L'icona in alto in Oggi è verde (aggiornata), arancione (da aggiornare o offline), rossa (non riuscita), grigia (OneDrive non collegato). Toccala per sincronizzare. Vince la modifica più recente; un conflitto crea una copia «· copia». Se elimini un'attività che un altro dispositivo stava modificando, resta e un avviso te lo dice.

Se cambi account OneDrive la sincronizzazione si ferma: conferma in Impostazioni → OneDrive con «Usa questo account». Prima di cambiare account riporta sul dispositivo le attività tolte (Impostazioni → Dati su questo dispositivo).

Parte da sola all'apertura, al ritorno della rete, poco dopo ogni modifica, quando blocchi il telefono e ogni 3 minuti con Nembo aperto (v69). Anche l'attività aperta arriva sugli altri dispositivi. Se un'attività non si sincronizza, le altre vanno avanti e un avviso ne riporta il codice (v70).

Su OneDrive ogni attività ha una sola cartella (v69): se aggiungi cliente o sito, all'invio la cartella cambia nome. Una foto sostituita o una pianta annotata di nuovo entra con `_rev1`, `_rev2`… accanto a quella di prima.

## Domande frequenti

| Problema | Cosa fare |
|---|---|
| Non vedo sul PC le attività del telefono | stesso account su entrambi, «Sincronizza tra i dispositivi» attivo, poi tocca l'icona di sincronizzazione |
| Un avviso dice «N attività non sincronizzate» | le altre sono a posto: Nembo riprova da solo al giro dopo. Se l'avviso torna, segnala il codice dell'attività |
| Su OneDrive ci sono due cartelle della stessa attività | sono di prima della v69: controlla quale è completa ed elimina l'altra a mano, Nembo non cancella nulla |
| Il telefono non legge un modello scelto da OneDrive | Impostazioni → Modelli → **Prendi da OneDrive** |
| Nembo rifiuta il modello Excel della scheda campioni | manca il foglio MASSIVI o la riga «#»: usa il modello aziendale originale (v70) |
| Sotto un file c'è «Fatto con il modello di prima» | il report è valido: **Rigenera** solo se lo vuoi con il modello nuovo |
| L'app mostra una versione vecchia | chiudi e riapri: l'aggiornamento si attiva al secondo avvio (Impostazioni → Info app) |
| Un campo non si modifica | ha il lucchetto: è importato, tocca il lucchetto per sbloccarlo |
| Un allegato non viene accettato | solo foto, PDF e Word .docx; i .doc vanno salvati come .docx |
| Il ripristino dice che la firma non corrisponde | il backup è stato modificato: usa un altro backup |
| Il numero nel menu è basso | conta solo le attività aperte |
| La sessione Microsoft è scaduta | Impostazioni → OneDrive → Accedi |

I prompt per preparare i file JSON con Claude o Copilot sono in `Nembo_Prompt.txt`, fuori dal repository.
