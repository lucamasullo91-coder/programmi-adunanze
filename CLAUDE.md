# CLAUDE.md — Portale della Congregazione

Istruzioni fisse per Claude quando lavora su questo repository. Leggile tutte prima di toccare il codice.
Se una regola qui è in conflitto con una richiesta, chiedi prima di procedere.

## 1. Il progetto in breve

Portale web (Google Apps Script + Foglio Google «Congregazione – dati») per la congregazione Napoli Pianura Trencia.
Lo usano Luca (proprietario) e alcuni fratelli che compilano i programmi. Sezioni:

- **Programmi adunanze** — infrasettimanale e fine settimana. Chi compila inserisce solo i nomi.
- **Turnazione reparti** — uscieri, audio/video, letteratura, territori, più le pulizie (lette dal Programma pulizie).
- **Programma pulizie** — per anno teocratico (settembre–agosto), chiave `pulizie:AAAA`.
- **Comitive**, **Espositori (OEM)**, **Sondaggio disponibilità**, **Bacheca**, **Pronto per WhatsApp**, **Appuntamenti discorsi pubblici**.

Struttura del repository:

- `portale/` — il portale: `Codice.gs` (server), `app.html`, un file `.js` per sezione, `motore-reparti.js` (proposta automatica dei turni).
- `apps-script/`, `espositori/` — script dei programmi singoli.
- `src/` → `dist/app.js` — la pagina dei Programmi adunanze (`npm run build`).
- `dati/AAAA-MM.json` — struttura di ogni mese dalla guida (parti, durate, colori, carattere). Nessun nome di persona.
- `strumenti/` — script che leggono guida e Torre di Guardia e generano `dati/`.
- `portale/pdf.js` — PDF dei fogli del portale (ogni foglio A4 → immagine → pagina), costruito da `strumenti/portale-pdf/pdf.ts` con
  `npx esbuild strumenti/portale-pdf/pdf.ts --bundle --minify --format=iife --target=es2019,safari14 --outfile=portale/pdf.js`.

I dati delle persone stanno **solo** nel Foglio Google, mai nel repository (il repository è pubblico).

## 2. Come lavorare con Luca

1. **Prima si progetta, poi si esegue.** Fai domande, proponi struttura e piano, aspetta l'ok. Solo dopo scrivi codice.
2. **Se c'è un intoppo** (fonte non raggiungibile, dato incoerente, errore), fermati e chiedi se andare avanti.
3. **Le modifiche devono funzionare al primo colpo.** Prima di dire "fatto", prova il codice e controlla i casi limite (sezione 5).
4. **Non far ripetere le regole.** Sono qui sotto. Se Luca ne stabilisce una nuova, proponi di aggiungerla a questo file.
5. **Consumi contenuti:** leggi solo i file che servono, niente riscritture complete di file grandi.
6. Lingua: italiano. Testi dell'interfaccia semplici, senza termini tecnici.

## 3. Principi di progettazione (valgono per ogni modifica)

- **Una sola fonte per ogni dato.** Ogni informazione si scrive in un solo posto, le altre sezioni la *leggono* al momento,
  non la *copiano*. Esempi: date, orari, eventi e immagini delle settimane speciali vengono dai Programmi adunanze /
  calendario; le pulizie dal Programma pulizie; chi ha parti che escludono dai reparti dai programmi adunanze.
  Una copia salvata in un'altra sezione diventa vecchia appena qualcuno modifica l'originale.
- **Dati, regole e grafica separati.** I dati nel Foglio, le regole nel codice (o nelle Impostazioni), la grafica nei CSS.
- **Chi compila vede solo il suo compito.** Il "dietro le quinte" (chiavi, collegamenti, Telegram, telefoni) resta visibile solo a Luca.
- **Gratis e senza blocchi.** Niente servizi a crediti o a pagamento. Restare nei limiti di Google Apps Script.

## 4. Regole fisse

### Programmi adunanze
- **Adunanza speciale** (es. visita della filiale): evento che *non* sostituisce l'adunanza. Tema, luogo, nota e righe
  (titolo + minuti + nome facoltativo) stanno in `<carta>:evento` con `tipo: 'Adunanza speciale'`; giorno e orario vanno
  nel Calendario come variazione `spostata` **solo per quella settimana**. Turnazione reparti e avvisi la contano come adunanza.
- **Titoli e durate di una sola adunanza** (`<carta>:ritocchi`): li può cambiare anche chi compila quell'adunanza; la guida non cambia.
  Gli orari delle parti si ricalcolano; «Ripristina come la guida» toglie tutto.
- L'intestazione del foglio («Sabato 19:30») mostra sempre l'orario abituale: un'adunanza spostata o speciale non la cambia.
- **PDF senza finestra di stampa** in tutto il portale (la stampa mette il link del portale a piè di pagina):
  Programmi adunanze ha «Scarica PDF» (tutto) e «Scegli pagine»; gli altri fogli «Prepara PDF».

### Dizionario · nomi nei Programmi adunanze
- Nei campi dei nomi (`<riga>:chi`, `:chi2`, anche `~prima`) il Foglio «Programmi adunanze – dati» conserva il **codice** della persona (F001), non il nome.
  Il nome sta solo nell'anagrafica: `valoriProgramma_()` lo rimette al suo posto (`nomiDaCodici_`), quindi pagina, PDF, bacheca,
  turnazione e immagini WhatsApp vedono sempre i nomi. Leggere il Foglio dei programmi **sempre** con `valoriProgramma_()`.
- `pa_salva` trasforma in codice ogni nome che corrisponde a una sola persona attiva (`codiceDaNome_`); un nome che non corrisponde
  a nessuno o a più persone resta testo (casella «Nomi da controllare»).
- **Scrivi e scegli:** chi compila sceglie dall'elenco (`FinestraScegli`). In cima gli abilitati alla parte (chiavi `inf:…`/`fs:…`,
  uguali in `abilitazioneDi` della pagina e `chiaveAbil_` del server); «Mostra altri» fa vedere gli altri in grigio. Scegliere un non
  abilitato è permesso: avviso a chi compila, riga nel Registro e messaggio Telegram a Luca. Congregazione dell'oratore e voci della
  Commemorazione restano testo libero.
- Nell'avviso del non abilitato c'è «Abilita … per questa parte» (`pa_abilita` → `salva`, stessi permessi e regole dell'anagrafica):
  l'abilitazione si compila mentre si fanno i programmi; Telegram avvisa solo se si salva senza abilitare.
- **Servizio «S»** = iscritto alla scuola di ministero, non ancora proclamatore: entra nelle parti dei Programmi adunanze
  (regole «tutti» e «fratelli»), non in «fratelli battezzati», reparti, OEM (`proclamatori`), comitive, gruppi di servizio e numeri
  della congregazione (`proclamatori_()`); nessuna sigla.
- **Conduttore della Torre di Guardia preimpostato:** è l'incaricato del compito «Conduttore della Torre di Guardia» in «Ruoli e gruppi»
  (una sola fonte). `valoriProgramma_()` e `partiProgrammi_` lo mettono in ogni fine settimana con adunanza e senza nome salvato
  (`predefinitiConduttore_`), quindi vale anche per turnazione, bacheca e WhatsApp. Chi compila lo cambia per una settimana; un cambio
  fatto dopo l'adunanza salva anche `~prima` (previsto ed effettivo). Quando cambia l'incaricato, `salva()` scrive il vecchio nome nelle
  settimane già passate senza nome (`fissaConduttore_`): niente attivatori a orario.
- **Suggerimenti in «scrivi e scegli»** (`suggerimentiProgrammi_`, in `pa_stato.suggerimenti`): conduttore → incaricato e assistenti in cima;
  lettore della Torre di Guardia → per equità prima chi non legge da più tempo (o mai), con «ultima volta il…» / «già in programma il…».
  Il lettore resta scelto a mano.
- **Disponibilità dal sondaggio** (`disponibilitaProgrammi_`, in `pa_stato.disponibilita`): chi non ci sarà a un'adunanza (sondaggio,
  periodi «dal… al…», assenze della turnazione: la stessa fonte della turnazione, `assentiMese_`) **non si può scegliere**: compare in rosso
  «non ci sarà» e `pa_salva` rifiuta il salvataggio (blocco totale, anche per Luca; per cambiare si corregge il sondaggio o la turnazione).
  Chi compila non vede le risposte, solo questo. Note grigie: «già in programma: …» (altra parte nella stessa adunanza, si può scegliere)
  e «non ha risposto al sondaggio». Chi era già in programma e poi dice «non ci sono» finisce nel riquadro rosso «Da sostituire» in cima.
  Sorelle e studenti di Efficaci non ricevono il sondaggio: per loro nessuna indicazione.
- Conversione dei programmi già compilati: `provaConversioneNomi()` (solo resoconto) e `convertiNomiInCodici()` (backup della scheda + conversione), dall'editor.

### Ruoli e gruppi · Chi vede cosa
- I ruoli stanno **solo** nell'anagrafica: sezioni «RUOLI NEI REPARTI» (Sorvegliante, Coordinatore del reparto, Assistente) e
  «RUOLI DEGLI ANZIANI» (una colonna per compito: Incaricato, Assistente; creata dal portale in fondo alla scheda Fratelli).
  La pagina «Ruoli e gruppi» li mostra per compito e li salva con `salva()`, come l'anagrafica.
- Il sorvegliante di un reparto e l'incaricato di un compito degli anziani sono anziani (comitato di gestione: anche servitori).
- Il **comitato di servizio** non si compila: incaricati di coordinatore del corpo degli anziani, segretario, sorvegliante del servizio.
- **Chi vede cosa** (solo Luca, Impostazione `permessi`): per ogni voce (immagini WhatsApp, fogli della bacheca) i ruoli che la vedono;
  senza scelta vale l'impostazione di prima (`vociPortale_()`). Luca vede tutto; chi compila vede sempre le immagini da confermare.
- Foglio **Gruppi di servizio**: gruppi in ordine alfabetico per cognome di chi li guida (SGS/SDG); prima lui, poi ASS, poi gli altri
  per cognome; sigla accanto al nome (es. «SGS – PR»). Foglio **Organigramma**: comitato di servizio, ruoli degli anziani, reparti.
  In bacheca va la versione pubblicata.

### Bacheca · I miei impegni
- **Agenda** (`bachecaAgenda`): tutto il pubblicato dal mese in corso a due mesi avanti, senza scegliere il mese (il menu del mese
  vale solo per la biblioteca dei programmi). In cima **Prossimo impegno** (riquadro grande nel colore della sezione, icona, «tra N giorni»),
  poi **I miei discorsi** (solo nostri oratori: tutti i discorsi futuri, anche tra molti mesi, da Appuntamenti discorsi pubblici, con
  stato confermato / da confermare), poi le settimane (Questa settimana, Prossima settimana, Settimana dal … al …).
  Gli impegni passati vanno in fondo, chiusi («Impegni passati (N)»).
- Ogni riga: a sinistra il quadrato della data (SAB / 12 / DIC) nel colore della sezione; a destra icona e intestazione in maiuscolo
  (sezione · orario), in grande cosa fai («Al PC», «Piazza Vittoria», titolo della parte), sotto i dettagli. Icone dall'archivio
  `src/icone.ts` (stile pubblicazioni). Opera pubblica: il compagno con le iniziali in un cerchietto.
- La riga dice cosa fa chi la legge, senza i nomi degli altri (eccetto l'assistente/studente della stessa parte e il compagno
  di postazione). Nomi come nei programmi (nome e cognome).
- Colori: Comitive Efficaci.
  Discorso pubblico fuori viola #521F46, Audio/Video viola, Uscieri grigio, Letteratura e territori Efficaci, Pulizie azzurro #2E75B5, Espositori #2F7F8C.
- Prima di aggiungere un nuovo tipo di impegno Luca ne decide l'aspetto.

### Turnazione reparti
- Abilitazioni dall'anagrafica. Le abilitazioni non vengono spuntate in automatico (eccezione: comitive di congregazione già spuntate per i nominati).
- Esclusi da uscieri e audio/video, *solo per quell'adunanza*:
  - infrasettimanale: presidente, discorso dei Tesori, Gemme spirituali, parti di Vita cristiana, conduttore e lettore dello studio biblico;
  - fine settimana: presidente, conduttore e lettore della Torre di Guardia.
  - Preghiere, lettura biblica ed Efficaci nel ministero **non** escludono. Letteratura, territori e pulizie restano possibili.
- Le parti si leggono dai programmi adunanze, non si segnano a mano.
- **Quando impegna ogni incarico:** coordinatore uscieri, ingresso, auditorium, parcheggio = prima, durante e dopo (il **secondo** posto dell'auditorium è libero dopo);
  letteratura e territori = dopo (prima difficilmente ci si sta); mixer e PC = prima e durante; podio e microfoni = durante; coordinatore pulizie = dopo. Due incarichi insieme solo se non si sovrappongono
  (letteratura e territori possono stare con podio, microfoni, mixer e PC; mai con gli uscieri). «Da rivedere» è diviso per tipo di conflitto.
- **Mai lo stesso ruolo alle due adunanze della settimana** (peso `RIPETE`), tranne il coordinatore uscieri: si ripete solo se non c'è nessun altro, con l'avviso.
- La proposta prova più combinazioni per circa 5 secondi e tiene la migliore (`migliore`).
- Un incarico da fermo + uno di audio/video al massimo per adunanza; stesso coordinatore uscieri per tutta la settimana
  (deve essere un nominato); niente stesso posto due settimane di fila; equità con lo storico dei tre mesi precedenti (la differenza si recupera un po' alla volta, non tutta in un mese).
- Assenze anche come periodo "dal… al…", con calcolo automatico delle adunanze saltate.
- Calendario: richiesta disponibilità il 10, promemoria il 17, scadenza il 20, proposta il 21, foglio entro il 25.

- **Badge Audio/Video** (stessa scheda, stessa grafica): compiti Podio, Microfonista, Operatore audio, Operatore video (parole scelte da Luca il 24 dic 2026), colori diversi dagli uscieri.
- **Badge degli uscieri** (scheda «Badge», `badge.js`, Impostazione `badge:uscieri`): uno per compito, mai per persona. Grafica approvata il 23 dic 2026: congregazione in maiuscolo
  spaziato con filetto oro, USCIERE grande, fascia colorata in basso con icona e compito. Misura e copie si scelgono nella scheda; foglio A4 a grandezza reale.

### Pulizie
- Si compilano solo nel Programma pulizie (Luca e il coordinatore del reparto Pulizie). La turnazione le mostra e la proposta le rispetta.
- **Due gruppi insieme (dal 4 gennaio 2027):** ogni riga ha `g` e `g2`; altrove (turnazione, fogli) il testo è «A + B» (`gruppiPulTesto_`).
- **Coordinatore e referente per adunanza:** `c`/`r` = stessa persona alle due adunanze; `cI`/`cF`, `rI`/`rF` = persone diverse (infrasettimanale, fine settimana).
  `normalizzaPul_` tiene una sola forma; per leggere usare sempre `pulA_(e, ruolo, 'I'|'F')` sul server e `chiA` nella pagina, mai `e.c` da solo.
- **Con due gruppi insieme il referente non c'è** (il server lo toglie, fogli e immagini non mostrano la riga; sul foglio della turnazione le righe sono «Gruppi» e «Coordinatore»). Con un gruppo solo deve essere di quel gruppo, altrimenti resta vuoto. Per il coordinatore è preferibile, ma non obbligatorio: i gruppi senza coordinatore
  sono coperti a rotazione dai coordinatori del reparto Pulizie.
- **Crea la turnazione** (`motore-pulizie.js`, salva con `pu_applica`): gruppi tutti con tutti (un abbinamento si ripete solo quando sono finiti gli altri),
  a giri (nessuno torna finché non hanno pulito tutti), mai due settimane di fila; il primo giro segue l'ordine dell'elenco (di partenza quello del calendario); nomi e numero dei gruppi si scrivono nel pannello (possono non essere ancora in anagrafica).
  Prima l'anteprima, poi «Applica». Il Programma pulizie propone **solo i gruppi**: i coordinatori che ci sono restano.
- **Coordinatori:** li propone la **Turnazione reparti** («Proponi tutto», `M.postoPulizie`), uno per adunanza, con sondaggio, assenze ed equità di tutti gli
  altri turni (contano nel totale del mese e nello storico); di preferenza di un gruppo di turno. Si vedono e si cambiano nella scheda Turni, ma si salvano
  solo nel Programma pulizie (`pu_coordinatori`, `cambioPulizia`): una sola fonte. Niente proposta con «Tutta la congregazione», senza gruppi o con un nome scritto a mano.
- **Chi pulisce va all'audio/video:** chi è di un gruppo di turno (`ctx().diTurno`) non fa di preferenza uscieri, letteratura e territori, che durano dopo
  l'adunanza (tranne il secondo posto dell'auditorium). È una preferenza forte (`pesoPulizie`), non un divieto (con due gruppi resterebbero posti vuoti): se non c'è altri il posto si copre e compare in cima a «Da rivedere».
- **Agosto:** pulisce «Tutta la congregazione» (scritto in `g`, niente `g2`, coordinatori o referenti): fuori dalla turnazione e dall'equità.
  Conta la data dell'adunanza infrasettimanale (la settimana del 30 agosto 2027 ha le adunanze a settembre: gruppi normali).
- La turnazione pubblicata porta con sé le pulizie di quel momento (`repartiDaPubblicare_`), anche se il Programma pulizie non è pubblicato.
- Se chi è in servizio alle pulizie risulta assente a quell'adunanza, compare sempre un avviso.
- I gruppi vengono dall'anagrafica; da gennaio 2027 possono cambiare.
- **Pulizie generali della Sala** (scheda «Generali della Sala», Impostazione `sala:programma`, `SALA_BASE_`): ogni sabato una congregazione, sempre nell'ordine
  Masseria · Provinciale · Monti · Trencia · Centro, con tre lavori a rotazione. Un sabato saltato fa scorrere i turni dopo; un cambio «solo questa settimana» no.
  È l'**unica fonte della data** della nostra pulizia generale (dal 4 gen 2027): `conSala_` la mette nel programma pulizie quando si legge, non si salva nelle righe
  (`gs` = gruppo ancora da scegliere: nelle immagini WhatsApp non la fa nessuno finché non si sceglie). Gruppo in `gg`: uno, o due scritti «A + B» (`gruppiGen_`).
  Fogli: «Tutto l'anno» (un A4) e «Dettagliato» (4 pagine, lavori delle schede E-2/E-3). Sui fogli gli eventi compaiono **solo** se quel sabato la Sala non si usa
  (assemblea, congresso); Commemorazione e altri eventi no.
  Gruppo consigliato (`consigli`): chi ne ha fatte meno nell'anno, poi chi non la fa da più tempo, mai uno di turno dopo le adunanze quella settimana.

### Comitive
- Equità rispetto alle disponibilità date sul totale del mese. Chi dà una sola disponibilità ha la priorità ed entra comunque.
- Una comitiva annullata o spostata resta in grigio con il motivo.
- Giorno, ora e luogo di una comitiva si cambiano dal programma (solo quella settimana o da lì in poi): il cambio va nelle
  variazioni del Calendario (`tipo: 'cambiata'`), la chiave della comitiva resta quella originale (conduttore e offerte restano).
- **Comitive fisse** (Calendario → Comitive di congregazione): ognuna ha «dal» e «fino al» facoltativi (`comitivaValida_`), così un cambio
  di giorni/orari (es. dal 4 gen 2027 martedì 16:30, giovedì 9:30, domenica 17:00) non tocca i mesi prima. Il luogo può restare vuoto
  (a rotazione): sul foglio non si scrive nulla e si sceglie settimana per settimana con «Modifica» (variazione `cambiata`).
  Il foglio mostra in testata solo le comitive valide in quel mese. Con una comitiva fissa la domenica, la domenica è una colonna come le altre.
- **Note delle comitive** (Calendario → Note, `cal.etichette`: testo + icona `video` | `info` | `no`; la comitiva le richiama per id): riga neutra
  (stesso carattere e colore del luogo) sotto l'ora nella settimana tipo del foglio, nel programma, nel sondaggio e in bacheca. Es. «Possibilità di
  collegamento tramite Zoom» con la videocamera. Luogo vuoto → il foglio scrive da solo «Luogo comunicato di volta in volta» con la «i», alla stessa altezza.
- **Comitive dei gruppi** (scheda «Comitive dei gruppi», le compila **solo Luca**): `comitive:gruppi` = impostazioni di ogni gruppo, per tutti i mesi
  (giorno, ora, luogo, «di solito insieme a»); `gruppi:<mese>` = solo i cambi a mano: `unioni` (chi sta con chi in quella settimana) e
  `ritocchi` (`lunedì|Gruppo+Gruppo` → data, ora, luogo, cond, esterno, off). Le settimane non toccate seguono le impostazioni; un gruppo senza giorno
  non compare. `domenicheMese_()` calcola le righe (`righeGruppi_`, stessa logica di `righeGruppi()` in comitive.js); i mesi compilati con il sistema
  di prima (`domeniche:<mese>`) restano com'erano finché non si sceglie «Rifai il mese dalle impostazioni». Settimana speciale senza comitive → niente gruppi.
- **Foglio comitive 2027** (`carta27`, una sola impaginazione): testata con la «settimana tipo» (striscia oro col giorno come le sezioni della Guida,
  ora grande, luogo in maiuscolo, note con icona); ogni settimana le comitive di congregazione (oro) e sotto, dopo la riga «Comitive dei gruppi di servizio»,
  quelle dei gruppi (viola), riquadri tutti uguali sulle stesse colonne della settimana tipo, nome e cognome sulla stessa riga.
  Generale: gruppi per data con il conduttore. Tabella informazioni: gruppi sempre nello stesso ordine (alfabetico) e i gruppi in grande al posto del
  conduttore. Personale: «Quando sono in programma» accanto al titolo (quadratino col giorno, ora grande, CONGREGAZIONE o i gruppi, luogo) e le sue comitive
  in giallo. Tutto in un A4: con 5 settimane la classe `w5` compatta le misure.
- **Impaginazione del foglio comitive** (`impostazioni.impaginazione` del mese, scelta nella scheda Foglio A4; `impaginazione()` in foglio-comitive.js):
  `riquadri` (predefinita dal 2027: sopra la fascia oro «Comitive di congregazione» con settimana tipo e tutte le settimane, sotto la fascia viola
  «Comitive dei gruppi di servizio» con un riquadro per gruppo sulle stesse colonne: ora e luogo più frequenti in testa, poi le date; nominati: accanto a ogni
  data chi conduce, e una riga piccola solo se cambia ora/luogo o se il gruppo è unito ad altri («con Ciotola»); tabella informazioni: solo i quadratini
  delle date, bordino oro su quelle diverse e sotto la nota; personale: le sue righe in giallo), `gruppiSett` (stesso ordine, gruppi settimana per settimana),
  `settimane` (ogni settimana congregazione e gruppi insieme; predefinita prima del 2027). Classe `tp` = misure compatte per stare in un A4.
- **Piè di pagina del foglio comitive**: sorvegliante del servizio e assistenti si leggono da Ruoli e gruppi (`sorveglianteServizio_`,
  nomi «P. Guerrazzi»); quelli scritti nelle impostazioni del foglio valgono solo se in Ruoli e gruppi manca. Nella sigla a destra
  (es. «nptfsmpropgm2701-I», I = italiano) le 4 cifre prima del trattino finale seguono da sole anno e mese del foglio (oppure `{aamm}`).
- **Luoghi**: un solo elenco (Impostazione `comitive:luoghi`): i luoghi delle comitive di congregazione dal Calendario (fissi) più quelli
  aggiunti con «+ Nuovo luogo…» o dal pannello «Luoghi delle comitive»; niente doppioni per maiuscole o spazi. Ogni gruppo può avere un
  luogo che si sceglie nelle impostazioni dei gruppi (es. Muto → Casa Ricciardi).
- Nessuna sezione di analisi nel portale.

### Appuntamenti discorsi pubblici
- Dati nella scheda «Discorsi» del Foglio (una riga per appuntamento, storico compreso); elenco schemi (`discorsi:schemi`: numero, tema,
  immagini incluse), congregazioni, campi in più e promemoria (`discorsi:impostazioni`), email e consensi dei nostri oratori (`discorsi:contatti`).
- Chi scrive: Luca e i ruoli del reparto «Appuntamenti discorsi pubblici» (colonna in «RUOLI NEI REPARTI», creata dal portale con
  `og_nuovoReparto`: «Ruoli e gruppi → Reparti → + Nuovo reparto», o dal pulsante nella sezione). Chi compila il fine settimana
  vede il calendario in sola lettura, senza contatti né analisi. Telefono ed email degli oratori: solo chi scrive.
- **Una sola fonte:** oratore, congregazione, schema, tema e cantico iniziale degli oratori in visita si scrivono solo qui;
  programma del fine settimana, pubblicazione, bacheca e immagini WhatsApp li leggono con `valoriProgramma_()`; nei Programmi adunanze
  quei campi non si modificano (`bloccati`). Un solo oratore in visita per settimana (gli altri «Annullato»).
- Calendario per anno teocratico: una riga per adunanza del fine settimana dal Calendario del portale (sabato fino a dicembre 2026,
  domenica dal 2027); le settimane senza adunanza mostrano l'evento.
- Nostri oratori in uscita: impegno «Discorso pubblico» viola in bacheca; esclusi da uscieri e audio/video come chi ha una parte
  se il discorso è lo stesso giorno della nostra adunanza e gli orari distano meno di 2 ore e mezza.
- Promemoria: email (dal Gmail di Luca, nome «Portale congregazione») ai soli oratori con consenso, alle scadenze scelte (30/15/7/3),
  dall'attivatore dei 15 minuti, una volta al giorno dopo l'ora scelta; agli altri il riquadro «Promemoria di oggi» con il tasto WhatsApp.
- **Panoramica** (prima scheda per chi scrive): «I nostri oratori» (una scheda per fratello con striscia viola: appuntamenti in uscita
  da oggi in poi con data per esteso, congregazione, «Schema n. X – tema», giorno e ora, sala; sotto gli schemi che pronuncia da
  `discorsi:repertorio`, altrimenti quelli già usati) e «In arrivo» (mese per mese, una scheda per settimana: oratore, congregazione,
  schema e tre stati da toccare — Contattato (`cont` in «Altro»), Ha confermato (Stato), Immagini ricevute — con `ds_segna`;
  settimane da prenotare in rosso, senza adunanza in grigio). Chi non è in anagrafica (`txt:`) resta, con la scritta «non è in anagrafica».
- **Disponibilità oratori** (scheda per chi scrive): tabella del mese (nostri oratori in riga, sabato e domenica di ogni fine settimana
  in colonna) e calendario del singolo oratore mese per mese, da oggi fino a `discorsi:impostazioni.calFino` (predefinito 31/12/2027,
  si cambia nelle Impostazioni). Stati: libero (verde, tocca → nuovo appuntamento con oratore e data), discorso fissato (viola),
  già un discorso nello stesso fine settimana (grigio), «ha detto che non ci sarà» all'adunanza di quel fine settimana (rosa: sondaggio e
  assenze della turnazione, `assentiOratori_` → la stessa fonte dei Programmi adunanze, da oggi a tre mesi).
- **Un discorso per fine settimana:** `ds_salva` rifiuta un'uscita lo stesso giorno o nello stesso fine settimana (sabato + domenica) di un'altra,
  o in un fine settimana in cui l'oratore ha detto che non ci sarà (`conflittiUscita_`). Chi scrive può salvare lo stesso
  («Salva lo stesso (l'oratore è d'accordo)», `forza`): resta segnato come eccezione (`forz` in «Altro», bordo giallo), riga nel Registro
  e Telegram a Luca. Modificare un'eccezione già accettata non chiede di nuovo.
- Storico importato il 4 dic 2026 dal file «APPUNTAMENTI DISCORSI» (2026 e 2027; righe del foglio 2027 con data 2026 = stesse date nel 2027).
- Analisi (Luca e reparto): storico per schema con date gg/mm/aaaa e oratore, schemi ripetuti nell'anno, stesso oratore/stesso schema,
  oratori frequenti, schemi mai fatti, scambi per congregazione, uscite per oratore.

### Avvisi Telegram (solo a Luca)
- Giorno dell'adunanza alle 9:00: «Promemoria turni reparti» con le immagini di tutti i reparti, poi presidente e Audio/Video · prove.
- Lunedì 9:00 pulizie della settimana (e pulizia generale); domenica 19:30 i suoi impegni della settimana dopo;
  parti 10 giorni prima e comitive 3 giorni prima alle 9:00; allarme sostituzione una volta ogni 3 ore dalle 9 (solo casi nuovi).
- I controlli pesanti (parti, comitive, sostituzioni) girano una volta per fascia di 3 ore (9, 12, 15, 18, 21), non a ogni giro di 15 minuti: segno `avv:giro:<data>:<imp|sost>:<fascia>`.
- Orari e giorni si cambiano nella pagina Telegram del portale (proprietà utente `AVVISI`).

### Immagini WhatsApp dei reparti
- Intestazione come sul programma (tutto maiuscolo), colore dell'adunanza del mese; niente striscia «Reparto …».
- Uscieri e Audio/Video nell'ordine del programma, ruolo a sinistra e nome per esteso a destra sulla stessa riga.
- Letteratura e territori nel colore di Efficaci nel ministero, due riquadri grandi con icona (libro, cartina).

### Diapositiva delle pulizie da proiettare in Sala (`src/wa/sala.tsx`)
- Una per adunanza in «Pronto per WhatsApp», 1920 × 1080, scura; dal programma pulizie pubblicato, altrimenti da quello in preparazione (`salaWA_`). Mai il nome del coordinatore (scelta di Luca, 24 dic 2026).
- Pulizia generale solo se la data non è già passata a quell'adunanza. Agosto: «Tutta la congregazione». Chi la vede: voce `wa:sala` in «Chi vede cosa» (di base reparti Audio/Video e Pulizie).

### Espositori (OEM)
- **Prepara PDF** (come gli altri programmi: fogli A4 di misura fissa → `portale/pdf.js`, poi Invia… / Scarica; uguale da telefono e PC):
  pagina 1 intestazione, postazioni e 1ª settimana; poi due settimane per pagina (2ª+3ª, 4ª+5ª), rimpicciolite se serve ma mai separate.
  L'allestimento dei carrelli resta a parte (scheda Carrelli → Prepara PDF, una pagina per zona con «Guarda il video» toccabile).
  «Tutti i personali» (solo chi compila): un PDF per fratello con i suoi turni evidenziati, da inviare uno dopo l'altro.
- I link `a[href]` dentro un foglio restano toccabili nel PDF del portale (`linkDi` in `pdf.ts`, annotazioni in `pdfDaJpeg`).
- Le regole per schermi stretti (`@media max-width`) della pagina espositori non valgono dentro `.export` (`:not(.export *)`):
  altrimenti il PDF fatto dal telefono esce con l'impaginazione del telefono.
- Regolamento completo: documento «Turnazione espositori OEM — regolamento». Al centro c'è l'equità; la priorità ai pionieri regolari è subordinata all'equità.

## 5. Casi limite da provare sempre

- Settimana di assemblea, congresso o Commemorazione (niente adunanza, evento con immagine del programma).
- Adunanza spostata (es. visita del sorvegliante in un'altra congregazione) e comitive spostate o annullate.
- Persona assente tutto il mese, ma già scelta per un incarico (es. coordinatore pulizie): va segnalato come avviso.
- Settimana a cavallo tra due mesi o tra due anni teocratici (agosto/settembre).
- Nomi scritti a mano (`txt:`) invece che scelti dall'anagrafica: non entrano nella turnazione, va segnalato.

## 6. Grafica

- Ispirata alle pubblicazioni, a jw.org e a JW Library. Carattere **Fira Sans** (non IBM Plex); Noto Serif solo dove imita il testo delle pubblicazioni.
- Colori dei programmi da `dati/AAAA-MM.json` → `stile.colori`: infrasettimanale = colore del titolo sulla copertina della guida
  del bimestre, fine settimana = colore di copertina della Torre di Guardia (`stile.colori.fine`, scritto da `strumenti/colori_tdg.py`; da gennaio 2027), uguale in tutte le sezioni. Numero e tema delle parti nel colore della sezione.
- Un cambio di colori, date, orari o immagini nei Programmi adunanze deve comparire da solo anche nella turnazione reparti
  e nella bacheca (principio della sezione 3).
- Date: per esteso in maiuscolo nel colore della sezione (es. MER 7 GEN). Nomi per esteso, nome e cognome sulla stessa riga.
- Studio Torre di Guardia "(60 min)", non "un'ora".
- Intestazione della turnazione reparti: due colonne allineate ai riquadri delle settimane (titolo e orari finiscono con il riquadro
  dell'infrasettimanale; l'orario dell'infrasettimanale finisce dove finiscono i nomi della prima colonna). A destra la pulizia generale
  (titolo con scopa, «Quando» e «Gruppo» grandi alla pari, sotto coordinatore e referente) e, nel personale, «I miei turni»;
  nel personale a sinistra il riquadro «Programma personale di NOME». Nei mesi senza pulizia generale la colonna destra resta vuota.
- Gruppi sempre in maiuscolo.

## 7. Contenuti di jw.org

- Fonti solo jw.org e wol.jw.org, **in italiano**, mai tradotte dall'inglese.
- Il portale **non** legge jw.org in automatico: le condizioni d'uso vietano strumenti distribuiti che estraggono dati dal sito.
- I dati di ogni bimestre li prepara Claude: procedura in `README.md` → «Nuovo bimestre». Poi si fa il push e il portale li vede subito.

## 8. Rilascio (checklist obbligatoria)

1. Modifica fatta e provata (sezione 5).
2. Se è cambiato `src/`: `npm run build` e commit anche di `dist/app.js`.
3. Commit con messaggio chiaro in italiano e push.
4. **Niente più copia e incolla: il ponte.** In Apps Script («PORTALE – IN USO», legato al Foglio «Congregazione – dati») c'è solo `portale/Ponte.gs`,
   che scarica `portale/Codice.gs` dal ramo **stabile** entro 10 minuti e lo usa solo se l'impronta coincide con `portale/versione.txt`; altrimenti tiene
   l'ultima versione buona (Proprietà dello script `PONTE_*`). A ogni cambio Luca riceve un avviso Telegram.
   `npm run build` (o `node strumenti/ponte.mjs`) aggiorna `versione.txt` e `Ponte.gs`: **obbligatorio** dopo ogni modifica a `Codice.gs`.
   Le funzioni nuove chiamate dalla pagina passano da `chiama`, senza toccare Apps Script. Il ponte va reinstallato (lo fa Claude dal browser, poi nuovo
   deployment) solo se serve un attivatore nuovo, una voce di menu nuova o un servizio Google nuovo (da aggiungere anche a `scopiPonte_`). Modificare `strumenti/ponte.base.gs`, mai `Ponte.gs`.
   I passaggi su GitHub (unire in main, poi main → stabile) li fa Claude; Luca lavora dall'iPad.
5. Scrivi a Luca in 3 righe: cosa è cambiato, cosa deve fare lui, cosa controllare.
