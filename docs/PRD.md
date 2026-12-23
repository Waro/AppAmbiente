# Requisiti di prodotto

## Obiettivo

Trasformare il sopralluogo in documento: raccogliere sul campo dati, foto, planimetrie e firme delle attività ambientali e HSE, anche senza rete, e produrre i documenti da consegnare (PDF, Excel, Word) senza ricopiare nulla in ufficio.

## Utenti

| Utente | Uso |
|---|---|
| Tecnico ambientale (titolare dell'app) | tutte le attività, su telefono, tablet e PC |
| Colleghi delle BU Ambiente e HSE | stesse funzioni, con il proprio file di configurazione |
| Clienti e referenti | non usano l'app: firmano sul dispositivo del tecnico e ricevono i documenti |

## Flussi principali

1. **Preparazione**: installazione, file di configurazione, firma, accesso a OneDrive (o ripristino della configurazione da OneDrive).
2. **Programmazione**: attività da piano JSON preparato con Claude o a mano; stati confermato, in attesa, da programmare, annullato.
3. **Sopralluogo**: apertura dell'attività, compilazione per schede, foto, planimetrie annotate, fogli firme.
4. **Documenti**: scheda File, generazione e rigenerazione con revisioni.
5. **Consegna**: invio a OneDrive in cartelle leggibili, riepilogo via email, email al cliente.
6. **Continuità**: sincronizzazione tra dispositivi, backup firmati, configurazione e modelli su OneDrive.
7. **Gestione da PC** (v63): tabella e Kanban delle attività, ToDo, Programmazione in tabella, due pannelli affiancati (v66).

## Requisiti funzionali

| Area | Requisito |
|---|---|
| DDA | Fase 1 (uso del sito, checklist, aree REC con GPS, interviste) e Fase 2 (campioni per matrice, NC, risultati vs CSC, indagine precedente) nella stessa attività |
| Mappatura MCA e FAV | campioni e NC con codici automatici, schede per il laboratorio |
| Sopralluogo RA | manufatti da anno precedente, JSON, campioni MCA o a mano; stati DM 06/09/1994; incarico; monitoraggio aria facoltativo |
| Monitoraggio aria | punti S e M, metodiche SEM, MOCF, FAV, scheda di prelievo e riepilogo esiti |
| Campagne radon | tre momenti con firme, dosimetri per piano letti con la fotocamera, esiti, scheda PDF |
| HSE | osservazioni con i tag dei capitoli, report Esteso o Sintetico scelto alla generazione, dal modello Word aziendale; periodico dall'anno precedente; Verbale HSE a osservazioni |
| Comuni | planimetrie annotate, foto, appunti dettati, tag, Cerca, Clienti, fogli firme, Concludi l'attività, selezione multipla |
| Gestione | stato di avanzamento, Kanban, ToDo con predefiniti per tipo e stato, elenchi ordinabili per data, cliente o commessa |
| OneDrive | una cartella per attività uguale su tutti i dispositivi; file sostituiti conservati come `_revN`; avanzamento visibile; un errore su un'attività non ferma le altre |
| Dati | offline completo; sincronizzazione; backup firmati; dati importati protetti; nessuna perdita senza conferma |
| Sicurezza | nessun dato reale nel codice; controlli su tutto ciò che entra; permessi minimi |
| Interfaccia | Rilievo, quattro temi, telefono, tablet e PC, contrasto 4,5:1, bersagli 44 px |

## Fuori ambito

- Server o database centrale; gestione condivisa su SharePoint (in pausa).
- BU Sicurezza (prevista, senza attività).
- Pubblicazione su store; iOS come piattaforma principale (mancano scanner e scelta della cartella).
- Calcoli normativi oltre a quelli presenti (CSC, limiti aria, media radon).

## Criteri di accettazione

Ogni criterio ha la sua prova: si esegue prima di ogni rilascio, insieme alla [checklist di rilascio](RELEASE_CHECKLIST.md).

| Criterio | Prova | Tipo |
|---|---|---|
| Ogni attività si compila e genera il suo documento senza rete | Regressione Playwright: una attività per tipo creata con le funzioni dell'app, documenti della scheda File generati; avvio offline con il service worker attivo | automatica |
| Una modifica su un dispositivo arriva sugli altri al giro successivo, senza perdere la versione in conflitto | Graph simulato: invio, sincronizzazione con conflitto (copia della versione perdente) ed eliminazione | automatica |
| Un backup alterato non viene ripristinato | Ripristino di uno ZIP con un file modificato e con firma non corrispondente: annullato e riportato nelle Notifiche | automatica |
| Nessun errore in console nelle prove di regressione | Raccolta di `pageerror` e `console.error` in tutte le prove | automatica |
| Quattro temi leggibili | Schermate nei quattro temi su telefono, tablet e PC; contrasto 4,5:1 | automatica (schermate) e a vista |
| Nessun dato reale nel repository | Ricerca di nomi, domini, indirizzi e ID in codice, commenti, esempi e messaggi di commit | automatica (`grep`) |
| I testi dell'interfaccia sono visti dal titolare | Testi nuovi applicati ed elencati a ogni versione: il titolare indica cosa cambiare (D-13) | manuale |
| I nomi globali esistono tutti | `tools/aggiorna-globals.py` e ESLint `no-undef` senza errori | automatica |
| Fotocamera, scanner e installazione funzionano | Prova su un dispositivo Android reale | manuale |

> ⚠️ Da verificare: gli script delle prove automatiche non sono nel repository; vivono nelle sessioni di lavoro e usano solo dati inventati. Portarli in `tools/prove/` li renderebbe ripetibili da chiunque.
