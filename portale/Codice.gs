/**
 * Portale della congregazione — da incollare UNA VOLTA nell'editor Apps Script del Foglio Google
 * «Congregazione – dati» (Estensioni → Apps Script), al posto di tutto il codice che c'è.
 * La pagina arriva da GitHub (portale/app.html): gli aggiornamenti non richiedono di toccare questo codice.
 *
 * Primo avvio:
 *   1. Nell'editor scegli la funzione «impostazione» e premi Esegui (autorizza quando Google lo chiede).
 *      Crea le schede Accessi e Registro, un codice per ogni persona e il backup settimanale.
 *   2. Esegui il deployment → Nuovo deployment → Applicazione web:
 *        Esegui come: Io · Chi ha accesso: Chiunque
 *   3. Torna nel Foglio: menu Congregazione → «Il mio link». Apri quel link: è il tuo accesso al portale.
 *
 * Il Foglio NON va condiviso con nessuno. Si entra solo con il link personale (…/exec?k=CODICE):
 * il codice decide chi sei e cosa puoi vedere e modificare (scheda Accessi).
 * I nomi delle persone stanno solo in questo Foglio, mai su GitHub.
 */
const REPO_GH = 'https://raw.githubusercontent.com/lucamasullo91-coder/programmi-adunanze/';
// Dati delle guide (cartella dati/) e README: sempre dal ramo main, così parti e colori nuovi arrivano da soli.
const REPO = REPO_GH + 'main/';
// Codice della pagina: dal ramo «stabile» (solo versioni collaudate). Luca, con il suo link + «&ramo=prova», vede main.
const RAMO_STABILE = 'stabile';

const FOGLIO = 'Fratelli';
const RIGA_SEZIONI = 1, RIGA_TITOLI = 2, RIGA_REGOLE = 3, RIGA_DATI = 4;
// Colonne dell'anagrafica (1 = A)
const C = { id: 1, nome: 2, n: 3, cognome: 4, alias: 5, sesso: 6, tel: 7, gruppo: 8, nomina: 9, servizio: 10, ruolo: 11, sigla: 12, nucleo: 13, stato: 14, reparti: 15, oem: 16 };
const PRIMA_ABIL = 17;      // Q: prima abilitazione delle adunanze
const AMBITI = ['inf', 'fs', 'reparti', 'comitive', 'oem'];
const NOMI_AMBITI = { tutto: 'Tutto', inf: 'Infrasettimanale', fs: 'Fine settimana', reparti: 'Reparti', comitive: 'Comitive', oem: 'Espositori OEM' };
const LISTE = {
  6: ['Uomo', 'Donna'],
  8: ['Agnello', 'Ciotola', 'Colasante', 'Guerrazzi', 'Muto', 'Sodano'],
  9: ['Nessuna', 'Anziano', 'Servitore di ministero'],
  10: ['P', 'PA', 'PR', 'NB', 'S'], // S = iscritto alla scuola di ministero, non ancora proclamatore
  11: ['', 'SGS', 'SDG', 'ASS'],
  14: ['Attivo', 'Trasferito', 'Non più attivo'],
};
const GRIGIO = '#E3E3E3';
const RUOLI_REPARTO_ = ['', 'Sorvegliante', 'Coordinatore del reparto', 'Assistente'];
const RUOLI_GRUPPO_ = ['', 'Sorvegliante', 'Assistente'];
// Ruoli degli anziani: una colonna per compito (sezione «RUOLI DEGLI ANZIANI» in fondo alla scheda), l'incaricato e i suoi assistenti
const SEZ_ANZIANI_ = 'RUOLI DEGLI ANZIANI';
const RUOLI_ANZIANI_ = ['', 'Incaricato', 'Assistente'];
const COMPITI_ANZIANI_ = ['Coordinatore del corpo degli anziani', 'Segretario', 'Sorvegliante del servizio', 'Sorvegliante dell\'adunanza Vita e ministero',
  'Conduttore della Torre di Guardia', 'Comitato di gestione', 'Consigliere'];
// Il comitato di servizio non si compila: sono gli incaricati di questi tre compiti
const COMITATO_SERVIZIO_ = ['Coordinatore del corpo degli anziani', 'Segretario', 'Sorvegliante del servizio'];

/* ───────────────────────── Pagina ───────────────────────── */

function doGet(e) {
  const k = (e && e.parameter && e.parameter.k) || '';
  const io = utente_(k);
  if (!io) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:sans-serif;padding:32px;max-width:520px;margin:auto;line-height:1.5">' +
        '<h2 style="color:#3E4A59">Congregazione Napoli Pianura Trencia</h2><p>Questo link non è valido o è stato ' +
        'disattivato. Chiedi a chi gestisce il portale di mandartene uno nuovo.</p></div>'
    ).setTitle('Portale della congregazione').addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  // Link diretti: ?k=…&s=<sondaggio> apre il sondaggio, ?k=…&v=bacheca la bacheca (sempre con i permessi di chi apre)
  const par = (e && e.parameter) || {};
  const apri = { s: /^S\w{6,20}$/.test(par.s || '') ? par.s : '', v: ['bacheca', 'whatsapp'].indexOf(par.v) >= 0 ? par.v : '' };
  const prova = io.tutto && par.ramo === 'prova';
  const codice = REPO_GH + (prova ? 'main' : RAMO_STABILE) + '/';
  const boot =
    '<p id="pc-boot" style="font-family:sans-serif;padding:32px 16px;text-align:center;color:#5f6b77">Carico il portale…</p>' +
    '<script>window.__K=' + JSON.stringify(k) + ';window.__APRI=' + JSON.stringify(apri) + ';window.__BASE=' + JSON.stringify(codice + 'portale/') +
    ';window.__DATI=' + JSON.stringify(REPO) + ';window.__PROVA=' + JSON.stringify(prova) + ';(' + function (base, riserva) {
      function errore(m) {
        var d = document.getElementById('pc-boot') || document.body.appendChild(document.createElement('p'));
        d.style.cssText = 'font-family:monospace;padding:16px;color:#A8432B;white-space:pre-wrap';
        d.textContent = 'Errore: ' + m;
      }
      window.addEventListener('error', function (e) { errore(e.message + ' (' + e.lineno + ':' + e.colno + ')'); });
      function scarica(b) { return fetch(b + 'portale/app.html?v=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('GitHub ' + r.status); return r.text(); }); }
      // Se il ramo stabile non esiste ancora, si usa main (e il resto del portale lo segue)
      scarica(base).catch(function () { window.__BASE = riserva + 'portale/'; return scarica(riserva); })
        .then(function (t) {
          var doc = new DOMParser().parseFromString(t, 'text/html');
          doc.head.querySelectorAll('style,link').forEach(function (n) { document.head.appendChild(n); });
          var script = [];
          [].slice.call(doc.body.childNodes).forEach(function (n) {
            if (n.tagName === 'SCRIPT') script.push(n); else document.body.appendChild(n);
          });
          var b = document.getElementById('pc-boot'); if (b) b.remove();
          script.forEach(function (s) { var x = document.createElement('script'); x.textContent = s.textContent; document.body.appendChild(x); });
          if (window.__PROVA) { var p = document.createElement('div'); p.textContent = 'VERSIONE DI PROVA (ramo main)'; p.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:9999;background:#A8432B;color:#fff;font:700 11px sans-serif;letter-spacing:.08em;padding:5px 9px;border-radius:4px'; document.body.appendChild(p); }
        })
        .catch(function (e) { errore('avvio: ' + e.message); });
    }.toString() + ')(' + JSON.stringify(codice) + ',' + JSON.stringify(REPO) + ')</script>';
  return HtmlService.createHtmlOutput(boot)
    .setTitle('Portale della congregazione')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ───────────────────────── Velocità: letture una volta sola ─────────────────────────
 * Ogni chiamata dal portale è un'esecuzione a sé. Dentro un'esecuzione ogni scheda si legge una volta sola (MEMO_);
 * tra un'esecuzione e l'altra i codici di accesso stanno nella cache dello script (6 ore), che si svuota appena
 * cambia qualcosa in Accessi. La cache vive sui server di Google, legata a questo script: nessuno la vede. */
const MEMO_ = {};
function valori_(nome) {
  if (!MEMO_[nome]) {
    const sh = SpreadsheetApp.getActive().getSheetByName(nome);
    MEMO_[nome] = sh && sh.getLastRow() > 0 ? sh.getDataRange().getValues() : [];
  }
  return MEMO_[nome];
}
function dimentica_(nome) { delete MEMO_[nome]; if (nome === FOGLIO) { delete MEMO_.persone; delete MEMO_.sondaggi; delete MEMO_.tuttiNomi; delete MEMO_.colAbil; } if (nome === 'Sondaggi') delete MEMO_.sondaggi; if (nome === 'Impostazioni') { delete MEMO_.sala; delete MEMO_.pulizie; delete MEMO_.postazioni; } if (nome === 'Discorsi') { delete MEMO_.discorsi; delete MEMO_.valDis; } if (nome === 'Impostazioni') { delete MEMO_.dsSchemi; delete MEMO_.valDis; } if (nome === 'Accessi') try { CacheService.getScriptCache().remove('accessi'); } catch (e) {} }

/* ───────────────────────── Accessi ───────────────────────── */

function mappaAccessi_() {
  const c = CacheService.getScriptCache();
  const t = c.get('accessi');
  if (t) return JSON.parse(t);
  const m = {};
  valori_('Accessi').slice(1).forEach((r, i) => {
    if (r[0] && r[2] && r[4] === true) m[String(r[2])] = [String(r[0]), String(r[1]), String(r[3] || ''), i + 2];
  });
  try { c.put('accessi', JSON.stringify(m), 21600); } catch (e) {}
  return m;
}

/** Chi sta usando il portale: { id, nome, ambiti:[…], tutto } oppure null. */
function utente_(k) {
  k = String(k || '').trim();
  if (k.length < 12) return null;
  const x = mappaAccessi_()[k];
  if (!x) return null;
  const a = x[2].split(',').map((y) => y.trim()).filter(Boolean);
  const tutto = a.indexOf('tutto') >= 0;
  return { id: x[0], nome: x[1], ambiti: tutto ? ['tutto'].concat(AMBITI) : a, tutto: tutto, riga: x[3] };
}
function haAmbito_(io, a) { if (a === 'pulizie') return puoPulizie_(io); return io.tutto || io.ambiti.indexOf(a) >= 0; }
function richiedi_(k, serveTutto) {
  const io = utente_(k);
  if (!io) throw new Error('Link non valido o disattivato.');
  if (serveTutto && !io.tutto) throw new Error('Non hai il permesso per questa operazione.');
  return io;
}
function nuovoCodice_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 20);
}

/* ───────────────────────── Struttura della scheda Fratelli ───────────────────────── */

function coloreSezione_(sez) {
  const s = String(sez).toLowerCase();
  if (s.indexOf('tesori') >= 0) return '#2E6E7C';
  if (s.indexOf('efficaci') >= 0 || s.indexOf('comitive') >= 0) return '#A86F00';
  if (s.indexOf('vita cristiana') >= 0) return '#A8432B';
  if (s.indexOf('reparti') >= 0 && s.indexOf('infra') >= 0) return '#A8432B';
  if (s.indexOf('fine settimana') >= 0) return '#521F46';
  if (s.indexOf('apertura') >= 0 || s.indexOf('chiusura') >= 0) return '#5B5B5B';
  if (s.indexOf('note') >= 0) return '#7A7A7A';
  return '#3E4A59';
}
function ambitoSezione_(sez) {
  const s = String(sez).toLowerCase();
  if (s.indexOf('reparti') >= 0) return 'reparti';
  if (s.indexOf('comitive') >= 0) return 'comitive';
  if (s.indexOf('fine settimana') >= 0) return 'fs';
  if (s.indexOf('apertura') >= 0 || s.indexOf('tesori') >= 0 || s.indexOf('efficaci') >= 0 ||
      s.indexOf('vita cristiana') >= 0 || s.indexOf('chiusura') >= 0) return 'inf';
  return 'tutto';
}

/** Le colonne della scheda: titolo, sezione, colore, regola di sblocco, ambito, tipo. */
function struttura_(sh) {
  const tutto = valori_(FOGLIO);
  const nc = tutto.length ? tutto[0].length : sh.getLastColumn();
  const testa = tutto.slice(RIGA_SEZIONI - 1, RIGA_SEZIONI + 2);
  const col = [];
  let sez = '';
  for (let c = 1; c <= nc; c++) {
    if (testa[0][c - 1]) sez = String(testa[0][c - 1]);
    const titolo = String(testa[1][c - 1] || '').trim();
    if (!titolo) continue;
    let ambito = ambitoSezione_(sez), tipo = 'testo', regola = String(testa[2][c - 1] || '').trim();
    const ruoli = /^RUOLI/i.test(sez);
    if (ruoli) { ambito = 'tutto'; tipo = 'lista'; regola = regola || 'fratelli'; }
    else if (c === C.reparti) { ambito = 'reparti'; tipo = 'check'; regola = 'proclamatori'; }
    else if (c === C.oem) { ambito = 'oem'; tipo = 'check'; regola = 'proclamatori'; }
    else if (c >= PRIMA_ABIL && sez.toUpperCase() !== 'NOTE') tipo = 'check';
    else if (c === C.sigla) tipo = 'calc';
    else if (LISTE[c]) tipo = 'lista';
    if (c === C.id) tipo = 'calc';
    col.push({ c: c, titolo: titolo, sezione: c < PRIMA_ABIL ? 'ANAGRAFICA' : sez, colore: coloreSezione_(c < PRIMA_ABIL ? '' : sez),
      regola: tipo === 'check' || ruoli ? (regola || 'tutti') : '', ambito: ambito, tipo: tipo, opzioni: ruoli ? (/anziani/i.test(sez) ? RUOLI_ANZIANI_ : /gruppo/i.test(titolo) ? RUOLI_GRUPPO_ : RUOLI_REPARTO_) : LISTE[c] || null, ruolo: ruoli,
      tipoRuolo: ruoli ? (/anziani/i.test(sez) ? 'anziani' : /gruppo/i.test(titolo) ? 'gruppo' : 'reparto') : '',
      riservata: c === C.tel || sez.toUpperCase() === 'NOTE' });
  }
  return col;
}

function abilitato_(regola, sesso, nomina, servizio) {
  const anziano = nomina === 'Anziano';
  const nominato = anziano || nomina === 'Servitore di ministero';
  const fratello = sesso === 'Uomo';
  switch (String(regola).trim()) {
    case 'anziani': return anziano;
    case 'nominati': return nominato;
    case 'fratelli': return fratello;
    case 'fratelli battezzati': return fratello && servizio !== 'NB' && servizio !== 'S';
    case 'proclamatori': return servizio !== 'S';
    default: return true;
  }
}
function sigla_(ruolo, servizio) {
  const s = servizio && servizio !== 'P' && servizio !== 'S' ? servizio : '';
  if (ruolo && s) return ruolo + ' – ' + s;
  return ruolo || s;
}

/* ───────────────────────── Dati per la pagina ───────────────────────── */

/** Tutto quello che serve alla pagina, filtrato per chi la apre. */
function portale(k) {
  const io = richiedi_(k);
  segnaAccesso_(io);
  const out = { io: { id: io.id, nome: io.nome, ambiti: io.ambiti, tutto: io.tutto }, nomiAmbiti: NOMI_AMBITI };
  try { out.io.wa = waQualcosa_(waVede_(io)); } catch (e) { out.io.wa = false; }
  try { out.io.gruppo = gruppoGuidato_(io); } catch (e) { out.io.gruppo = ''; }
  try { out.io.pulizie = puoPulizie_(io); } catch (e) { out.io.pulizie = false; }
  try { out.io.discorsi = livelloDiscorsi_(io); } catch (e) { out.io.discorsi = ''; }
  out.sondaggi = sondaggiPer_(io.id);
  if (!io.ambiti.length) return out; // solo sondaggio
  const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
  const col = colonnePer_(io, struttura_(sh));
  out.colonne = col;
  out.fratelli = leggiFratelli_(sh, col, io.tutto);
  if (io.tutto) out.link = ScriptApp.getService().getUrl();
  return out;
}

/* ── Minimizzazione: ogni collaboratore riceve solo le colonne del suo ambito ──
 * Luca (tutto) riceve tutto. Gli altri ricevono: codice, nomi e alias; il gruppo solo per Reparti e Comitive;
 * le colonne del proprio ambito; i ruoli nei reparti (in sola lettura) solo per Reparti.
 * Sesso, nomina, servizio, ruolo nel gruppo, sigla, nucleo, stato, telefono, note e le sezioni degli altri ambiti
 * NON lasciano il server: al loro posto arriva solo «questa casella è bloccata» (campo lk), calcolato qui. */
const COL_IDENTITA_ = [C.id, C.nome, C.n, C.cognome, C.alias];
function colonnePer_(io, colTutte) {
  if (io.tutto) return colTutte;
  const amb = io.ambiti;
  return colTutte.filter((x) => {
    if (x.riservata) return false;
    if (COL_IDENTITA_.indexOf(x.c) >= 0) return true;
    if (x.c === C.gruppo) return amb.indexOf('reparti') >= 0 || amb.indexOf('comitive') >= 0;
    if (x.ruolo) return x.tipoRuolo === 'reparto' && amb.indexOf('reparti') >= 0;
    if (x.c < PRIMA_ABIL && x.c !== C.reparti && x.c !== C.oem) return false; // resto dell'anagrafica di base
    return x.ambito !== 'tutto' && amb.indexOf(x.ambito) >= 0;
  });
}

function rigaOggetto_(riga, r, col, tutto) {
  const v = {};
  col.forEach((x) => { const val = r[x.c - 1]; v[x.c] = x.tipo === 'check' ? val === true : (val === null ? '' : String(val)); });
  const out = { riga: riga, id: String(r[C.id - 1]), v: v };
  if (!tutto) {
    // Le caselle non ammesse per questa persona, già calcolate: la pagina non riceve sesso, nomina e servizio
    const lk = {};
    col.forEach((x) => { if ((x.tipo === 'check' || x.ruolo) && !abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1])) lk[x.c] = true; });
    out.lk = lk;
  }
  return out;
}
function leggiFratelli_(sh, col, tutto) {
  const dati = valori_(FOGLIO).slice(RIGA_DATI - 1);
  if (!dati.length) return [];
  const out = [];
  dati.forEach((r, i) => {
    if (!r[C.nome - 1]) return;
    if (!tutto && r[C.stato - 1] !== 'Attivo') return;
    out.push(rigaOggetto_(RIGA_DATI + i, r, col, tutto));
  });
  return out;
}

/**
 * Salva una o più modifiche: [{ id, c, valore }].
 * Controlla ambito e sblocchi; aggiorna la sigla; scrive nel Registro. Ritorna le righe aggiornate.
 */
function salva(k, modifiche) {
  const io = richiedi_(k);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
    aggiornaListe_(sh);
    const colTutte = struttura_(sh);
    const perC = {}; colTutte.forEach((x) => { perC[x.c] = x; });
    const nc = sh.getLastColumn();
    const toccate = {};
    const registro = [], errori = [];
    const colCond = colonnaCondTG_(colTutte), condPrima = colCond ? condTG_().inc : '';
    (modifiche || []).forEach((m) => { try {
      const x = perC[Number(m.c)];
      if (!x) throw new Error('Colonna sconosciuta.');
      if (x.tipo === 'calc') throw new Error('«' + x.titolo + '» si calcola da sola.');
      if (!io.tutto && (x.ambito === 'tutto' || io.ambiti.indexOf(x.ambito) < 0)) throw new Error('Non puoi modificare «' + etichetta_(x) + '».');
      const riga = rigaDi_(sh, m.id);
      if (!riga) throw new Error('Persona non trovata.');
      const r = sh.getRange(riga, 1, 1, nc).getValues()[0];
      let val = m.valore;
      if (x.tipo === 'check') {
        val = val === true;
        if (val && !abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1]))
          throw new Error('«' + etichetta_(x) + '» è solo per ' + x.regola + '.');
      } else if (x.tipo === 'lista') {
        val = String(val || '');
        if (x.opzioni.indexOf(val) < 0) throw new Error('Valore non ammesso per «' + x.titolo + '».');
        if (x.ruolo && val && !abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1])) throw new Error('I ruoli nei reparti sono solo per ' + x.regola + '.');
        if (x.ruolo && x.tipoRuolo === 'reparto' && val === 'Sorvegliante' && r[C.nomina - 1] !== 'Anziano') throw new Error('Il sorvegliante di un reparto è un anziano.');
        if (x.tipoRuolo === 'anziani' && val === 'Incaricato') {
          if (/gestione/i.test(x.titolo)) { if (r[C.nomina - 1] === 'Nessuna' || !r[C.nomina - 1]) throw new Error('Il comitato di gestione è formato da anziani e servitori di ministero.'); }
          else if (r[C.nomina - 1] !== 'Anziano') throw new Error('L\'incaricato di «' + x.titolo + '» è un anziano.');
        }
        if (x.c === C.ruolo && val === 'SDG' && r[C.nomina - 1] !== 'Servitore di ministero') throw new Error('SDG è solo per i servitori di ministero.');
        if (x.c === C.ruolo && val === 'ASS' && r[C.nomina - 1] === 'Nessuna') throw new Error('ASS è solo per anziani e servitori.');
      } else {
        val = String(val || '').trim();
        if (x.c === C.nome && !val) throw new Error('Il nome non può essere vuoto.');
      }
      const prima = r[x.c - 1];
      if (String(prima) === String(val)) return;
      sh.getRange(riga, x.c).setValue(val);
      const t = toccate[riga] || (toccate[riga] = { base: false, nomina: false });
      if ([C.sesso, C.nomina, C.servizio, C.ruolo].indexOf(x.c) >= 0) t.base = true;
      if (x.c === C.nomina) t.nomina = true;
      registro.push([new Date(), io.id, io.nome, 'modifica', r[C.nome - 1] + ' · ' + etichetta_(x) + ': ' + mostra_(prima) + ' → ' + mostra_(val)]);
    } catch (err) { errori.push(err.message); } });
    // Sigla, spunte non più ammesse e colori servono solo se cambiano sesso, nomina, servizio o ruolo
    Object.keys(toccate).forEach((riga) => { if (toccate[riga].base) sistemaRiga_(sh, Number(riga), colTutte, registro, io, toccate[riga].nomina); });
    if (registro.length) { const reg = scheda_('Registro'); reg.getRange(reg.getLastRow() + 1, 1, registro.length, 5).setValues(registro); }
    // Cambiato il conduttore della Torre di Guardia: le settimane passate tengono chi conduceva (storico attendibile)
    if (condPrima && (modifiche || []).some((m) => Number(m.c) === colCond.c)) {
      const n = sh.getLastRow() - RIGA_DATI + 1;
      const ids = sh.getRange(RIGA_DATI, C.id, n, 1).getValues(), ruoli = sh.getRange(RIGA_DATI, colCond.c, n, 1).getValues();
      let ora = ''; ruoli.forEach((r, i) => { if (!ora && String(r[0]) === 'Incaricato') ora = String(ids[i][0]); });
      if (ora !== condPrima) try { fissaConduttore_(condPrima, io); } catch (e) { errori.push('Storico del conduttore non aggiornato: ' + e.message); }
    }
    const col = colonnePer_(io, colTutte);
    const righe = {};
    (modifiche || []).forEach((m) => { const r = rigaDi_(sh, m.id); if (r) righe[r] = true; });
    return { righe: Object.keys(righe).map((r) => rigaOggetto_(Number(r), sh.getRange(Number(r), 1, 1, nc).getValues()[0], col, io.tutto)), errori: errori };
  } finally {
    lock.releaseLock();
  }
}
function etichetta_(x) {
  if (x.c < PRIMA_ABIL) return x.titolo;
  const s = x.sezione.replace(/^INFRASETTIMANALE · /, '').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1) + ' · ' + x.titolo;
}
function mostra_(v) { return v === true ? 'sì' : v === false || v === '' || v === null ? '—' : String(v); }

/** Dopo una modifica: sigla, spunte non più ammesse, comitive di congregazione per i nominati, colori. */
function sistemaRiga_(sh, riga, col, registro, io, nominaCambiata) {
  const nc = sh.getLastColumn();
  const r = sh.getRange(riga, 1, 1, nc).getValues()[0];
  const s = sigla_(r[C.ruolo - 1], r[C.servizio - 1]);
  if (r[C.sigla - 1] !== s) sh.getRange(riga, C.sigla).setValue(s);
  const nominato = r[C.nomina - 1] === 'Anziano' || r[C.nomina - 1] === 'Servitore di ministero';
  col.forEach((x) => {
    if (x.tipo !== 'check' || x.c < PRIMA_ABIL) return;
    const v = r[x.c - 1] === true;
    if (v && !abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1])) {
      sh.getRange(riga, x.c).setValue(false);
      registro.push([new Date(), io.id, io.nome, 'tolta', r[C.nome - 1] + ' · ' + etichetta_(x) + ' (solo ' + x.regola + ')']);
    }
    if (nominaCambiata && nominato && !v && /congregazione/i.test(x.titolo) && /comitive/i.test(x.sezione)) sh.getRange(riga, x.c).setValue(true);
  });
  coloraRiga_(sh, riga, col);
}

function coloraRiga_(sh, riga, col) {
  const nc = sh.getLastColumn();
  const r = sh.getRange(riga, 1, 1, nc).getValues()[0];
  const abil = col.filter((x) => x.tipo === 'check' && x.c >= PRIMA_ABIL);
  if (!abil.length) return;
  const da = abil[0].c, a = abil[abil.length - 1].c;
  const sfondi = [], testi = [];
  for (let c = da; c <= a; c++) {
    const x = abil.find((y) => y.c === c);
    const ok = !x || !r[C.nome - 1] || abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1]);
    sfondi.push(ok ? null : GRIGIO);
    testi.push(ok ? (x ? x.colore : '#222222') : GRIGIO);
  }
  const rg = sh.getRange(riga, da, 1, a - da + 1);
  rg.setBackgrounds([sfondi]);
  rg.setFontColors([testi]);
}

function rigaDi_(sh, id) {
  const n = sh.getLastRow() - RIGA_DATI + 1;
  if (n < 1) return 0;
  const ids = sh.getRange(RIGA_DATI, C.id, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return RIGA_DATI + i;
  return 0;
}

/** Nuova persona (solo Luca): scrive la riga in ordine alfabetico e le dà un codice. */
function aggiungi(k, d) {
  const io = richiedi_(k, true);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
    const cognome = String(d.cognome || '').trim(), nome = String(d.nome || '').trim();
    if (!cognome || !nome) throw new Error('Servono nome e cognome.');
    ['sesso', 'gruppo'].forEach((f) => { if (!d[f]) throw new Error('Manca ' + f + '.'); });
    const nr = sh.getLastRow() - RIGA_DATI + 1;
    const vals = nr > 0 ? sh.getRange(RIGA_DATI, 1, nr, 2).getValues() : [];
    let max = 0;
    vals.forEach((v) => { const m = /^F(\d+)$/.exec(String(v[0])); if (m) max = Math.max(max, Number(m[1])); });
    const id = 'F' + String(max + 1).padStart(3, '0');
    const cn = cognome + ' ' + nome;
    if (vals.some((v) => norm_(v[1]) === norm_(cn))) throw new Error(cn + ' è già in anagrafica: se sono due persone diverse, distinguile (es. «(f)» e «(m)») e riprova.');
    aggiornaListe_(sh);
    let pos = RIGA_DATI + vals.length;
    for (let i = 0; i < vals.length; i++) if (String(vals[i][1]).localeCompare(cn, 'it') > 0) { pos = RIGA_DATI + i; break; }
    sh.insertRowBefore(pos);
    try { // se la scrittura fallisce, la riga appena inserita si toglie: niente righe a metà
    const riga = new Array(sh.getLastColumn()).fill('');
    riga[C.id - 1] = id; riga[C.nome - 1] = cn; riga[C.n - 1] = nome; riga[C.cognome - 1] = cognome;
    riga[C.sesso - 1] = d.sesso; riga[C.gruppo - 1] = d.gruppo; riga[C.nomina - 1] = d.nomina || 'Nessuna';
    riga[C.servizio - 1] = d.servizio || 'P'; riga[C.stato - 1] = 'Attivo';
    const col = struttura_(sh);
    col.forEach((x) => { if (x.tipo === 'check') riga[x.c - 1] = false; });
    sh.getRange(pos, 1, 1, riga.length).setValues([riga]);
    } catch (e) { sh.deleteRow(pos); throw new Error('Non aggiunto: ' + e.message); }
    const col = struttura_(sh);
    const reg = [[new Date(), io.id, io.nome, 'nuovo', cn + ' (' + id + ')']];
    sistemaRiga_(sh, pos, col, reg, io, true);
    const acc = scheda_('Accessi');
    acc.appendRow([id, cn, nuovoCodice_(), '', true, '', '']);
    dimentica_('Accessi'); dimentica_(FOGLIO);
    scheda_('Registro').getRange(scheda_('Registro').getLastRow() + 1, 1, reg.length, 5).setValues(reg);
    return portale(k);
  } finally {
    lock.releaseLock();
  }
}

/* ───────────────────────── Pagina Accessi (solo Luca) ───────────────────────── */

function accessi(k) {
  richiedi_(k, true);
  const sh = scheda_('Accessi');
  const n = sh.getLastRow();
  const righe = n > 1 ? sh.getRange(2, 1, n - 1, 7).getValues() : [];
  return {
    link: ScriptApp.getService().getUrl(),
    persone: righe.filter((r) => r[0]).map((r) => ({
      id: String(r[0]), nome: String(r[1]), codice: String(r[2]),
      ambiti: String(r[3] || '').split(',').map((x) => x.trim()).filter(Boolean),
      attivo: r[4] === true, ultimo: r[5] ? Utilities.formatDate(new Date(r[5]), 'Europe/Rome', 'dd/MM/yyyy HH:mm') : '',
    })),
  };
}

/** Cambia ambiti, attivo o codice di una persona: { id, ambiti?, attivo?, rigenera? }. */
function impostaAccesso(k, d) {
  const io = richiedi_(k, true);
  const sh = scheda_('Accessi');
  const n = sh.getLastRow();
  const ids = n > 1 ? sh.getRange(2, 1, n - 1, 2).getValues() : [];
  const i = ids.findIndex((r) => String(r[0]) === String(d.id));
  if (i < 0) throw new Error('Persona non trovata in Accessi.');
  const riga = i + 2, nome = ids[i][1];
  const reg = [];
  if (d.ambiti) {
    if (String(d.id) === io.id && d.ambiti.indexOf('tutto') < 0) throw new Error('Non puoi togliere «Tutto» a te stesso.');
    const a = d.ambiti.filter((x) => x === 'tutto' || AMBITI.indexOf(x) >= 0);
    sh.getRange(riga, 4).setValue(a.join(', '));
    reg.push('ambiti: ' + (a.map((x) => NOMI_AMBITI[x]).join(', ') || 'nessuno'));
  }
  if (typeof d.attivo === 'boolean') {
    if (String(d.id) === io.id && !d.attivo) throw new Error('Non puoi disattivare te stesso.');
    sh.getRange(riga, 5).setValue(d.attivo);
    reg.push(d.attivo ? 'link attivato' : 'link disattivato');
  }
  if (d.rigenera) { sh.getRange(riga, 3).setValue(nuovoCodice_()); reg.push('nuovo codice (il vecchio link non funziona più)'); }
  if (reg.length) scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'accessi', nome + ' · ' + reg.join(' · ')]);
  dimentica_('Accessi');
  return accessi(k);
}

function registro(k, quanti) {
  richiedi_(k, true);
  const sh = scheda_('Registro');
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const m = Math.min(n, quanti || 300);
  return sh.getRange(sh.getLastRow() - m + 1, 1, m, 5).getValues().reverse().map((r) => ({
    quando: Utilities.formatDate(new Date(r[0]), 'Europe/Rome', 'dd/MM/yyyy HH:mm'), chi: String(r[2]), azione: String(r[3]), cosa: String(r[4]),
  }));
}

/** Un accesso al giorno per persona finisce nel Registro; «Ultimo accesso» si aggiorna sempre. */
function segnaAccesso_(io) {
  const c = CacheService.getScriptCache(), ck = 'visto:' + io.id;
  if (c.get(ck)) return; // al massimo una scrittura ogni 20 minuti per persona
  try { c.put(ck, '1', 1200); } catch (e) {}
  const sh = scheda_('Accessi');
  const ora = new Date();
  const prima = sh.getRange(io.riga, 6).getValue();
  sh.getRange(io.riga, 6).setValue(ora);
  const giorno = (d) => Utilities.formatDate(new Date(d), 'Europe/Rome', 'yyyyMMdd');
  if (!prima || giorno(prima) !== giorno(ora)) scheda_('Registro').appendRow([ora, io.id, io.nome, 'accesso', '']);
}


/**
 * Le funzioni di servizio (impostazione, sblocchi, backup, il mio link) partono solo dall'editor, dal menu del Foglio
 * o dal backup automatico, cioè dal tuo account. Chi usa il portale con un link, anche valido, non può avviarle.
 */
function soloProprietario_() {
  const chi = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  const io = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  if (!chi || chi !== io) throw new Error('Operazione riservata al proprietario del Foglio.');
}

/* ───────────────────────── Schede, impostazione, backup ───────────────────────── */

const INTESTAZIONI_ = {
  Impostazioni: ['Chiave', 'Valore (non modificare a mano)'],
  Sondaggi: ['ID', 'Titolo', 'Dati (non modificare a mano)', 'Stato', 'Creato'],
  Risposte: ['Sondaggio', 'ID', 'Nome', 'Risposta (non modificare a mano)', 'Prima risposta', 'Ultima modifica', 'Dopo la scadenza'],
  Accessi: ['ID', 'Nome', 'Codice (segreto)', 'Ambiti', 'Attivo', 'Ultimo accesso', 'Note'],
  Registro: ['Quando', 'ID', 'Chi', 'Azione', 'Cosa'],
};
function scheda_(nome) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  if (sh.getLastRow() === 0 && INTESTAZIONI_[nome]) {
    sh.appendRow(INTESTAZIONI_[nome]);
    sh.getRange(1, 1, 1, INTESTAZIONI_[nome].length).setFontWeight('bold').setBackground('#F6F5F2').setFontFamily('Fira Sans');
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Da eseguire una volta dall'editor (e di nuovo senza problemi: non duplica niente). */
function impostazione() {
  soloProprietario_();
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(FOGLIO);
  if (!sh) throw new Error('Manca la scheda «' + FOGLIO + '».');
  // La sigla la scrive lo script (niente formula: si può ordinare e inserire righe senza romperla)
  const nr = sh.getLastRow() - RIGA_DATI + 1;
  if (nr > 0) {
    const v = sh.getRange(RIGA_DATI, 1, nr, C.sigla).getValues();
    sh.getRange(RIGA_DATI, C.sigla, nr, 1).clearContent();
    sh.getRange(RIGA_DATI, C.sigla, nr, 1).setValues(v.map((r) => [r[C.nome - 1] ? sigla_(r[C.ruolo - 1], r[C.servizio - 1]) : '']));
  }
  if (String(sh.getRange(RIGA_TITOLI, C.oem).getValue()) !== 'OEM') sh.getRange(RIGA_TITOLI, C.oem).setValue('OEM');
  // Accessi: una riga per persona, con codice; Luca (Masullo Luca) con «tutto»
  const acc = scheda_('Accessi');
  const gia = {};
  if (acc.getLastRow() > 1) acc.getRange(2, 1, acc.getLastRow() - 1, 1).getValues().forEach((r) => { gia[String(r[0])] = true; });
  const nuove = [];
  if (nr > 0) sh.getRange(RIGA_DATI, 1, nr, C.nome).getValues().forEach((r) => {
    if (!r[0] || gia[String(r[0])]) return;
    const luca = String(r[C.nome - 1]) === 'Masullo Luca';
    nuove.push([String(r[0]), String(r[C.nome - 1]), nuovoCodice_(), luca ? 'tutto' : '', true, '', '']);
  });
  if (nuove.length) acc.getRange(acc.getLastRow() + 1, 1, nuove.length, 7).setValues(nuove);
  dimentica_('Accessi');
  acc.getRange(2, 5, Math.max(acc.getLastRow() - 1, 1), 1).insertCheckboxes();
  scheda_('Registro');
  aggiornaSblocchi();
  // Backup settimanale (domenica notte), installato una volta sola
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'backupSettimanale')) {
    ScriptApp.newTrigger('backupSettimanale').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  }
  scheda_('Registro').appendRow([new Date(), '', 'Script', 'impostazione', 'Accessi: ' + nuove.length + ' codici nuovi']);
}

/** Copia del Foglio in «Congregazione – backup»; tiene le ultime 8. */
function backupSettimanale() {
  soloProprietario_();
  const ss = SpreadsheetApp.getActive();
  const nomeCartella = 'Congregazione – backup';
  const it = DriveApp.getFoldersByName(nomeCartella);
  const cartella = it.hasNext() ? it.next() : DriveApp.createFolder(nomeCartella);
  const data = Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd');
  DriveApp.getFileById(ss.getId()).makeCopy(ss.getName() + ' · backup ' + data, cartella);
  const copie = [];
  const f = cartella.getFiles();
  while (f.hasNext()) copie.push(f.next());
  copie.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(8).forEach((x) => x.setTrashed(true));
}

/* ───────────────────────── Uso diretto del Foglio (solo Luca) ───────────────────────── */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Congregazione')
    .addItem('Il mio link al portale', 'mioLink')
    .addItem('Aggiorna sblocchi', 'aggiornaSblocchi')
    .addItem('Backup adesso', 'backupSettimanale')
    .addToUi();
}

function mioLink() {
  soloProprietario_();
  const url = ScriptApp.getService().getUrl();
  const acc = scheda_('Accessi');
  const r = acc.getLastRow() > 1 ? acc.getRange(2, 1, acc.getLastRow() - 1, 4).getValues().find((x) => /tutto/.test(String(x[3]))) : null;
  const ui = SpreadsheetApp.getUi();
  if (!url) return ui.alert('Prima fai il deployment come applicazione web (vedi le istruzioni in cima al codice).');
  if (!r) return ui.alert('Nessuno ha l\'ambito «tutto» nella scheda Accessi.');
  ui.alert('Il tuo link (non darlo a nessuno):\n\n' + url + '?k=' + r[2]);
}

/** Ricolora tutte le righe e toglie le spunte non ammesse. */
function aggiornaSblocchi() {
  soloProprietario_();
  const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
  const col = struttura_(sh);
  const abil = col.filter((x) => x.tipo === 'check' && x.c >= PRIMA_ABIL);
  const n = sh.getLastRow() - RIGA_DATI + 1;
  if (n < 1 || !abil.length) return;
  const da = abil[0].c, a = abil[abil.length - 1].c;
  const dati = sh.getRange(RIGA_DATI, 1, n, a).getValues();
  const sfondi = [], testi = [], spunte = [], sigle = [];
  let tolte = 0;
  dati.forEach((r) => {
    const s = [], t = [], k = [];
    for (let c = da; c <= a; c++) {
      const x = abil.find((y) => y.c === c);
      const ok = !x || !r[C.nome - 1] || abilitato_(x.regola, r[C.sesso - 1], r[C.nomina - 1], r[C.servizio - 1]);
      s.push(ok ? null : GRIGIO);
      t.push(ok ? (x ? x.colore : '#222222') : GRIGIO);
      let v = r[c - 1] === true;
      if (!ok && v) { v = false; tolte++; }
      k.push(v);
    }
    sfondi.push(s); testi.push(t); spunte.push(k);
    sigle.push([r[C.nome - 1] ? sigla_(r[C.ruolo - 1], r[C.servizio - 1]) : '']);
  });
  const rg = sh.getRange(RIGA_DATI, da, n, a - da + 1);
  rg.setValues(spunte); rg.setBackgrounds(sfondi); rg.setFontColors(testi);
  sh.getRange(RIGA_DATI, C.sigla, n, 1).setValues(sigle);
  try { SpreadsheetApp.getActive().toast(tolte ? 'Tolte ' + tolte + ' spunte non ammesse.' : 'Sblocchi aggiornati.', 'Congregazione', 5); } catch (e) {}
}

/** Modifiche fatte a mano nel Foglio: stessi blocchi del portale, e finiscono nel Registro. */
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== FOGLIO) return;
  const r0 = e.range.getRow(), nr = e.range.getNumRows();
  if (r0 + nr - 1 < RIGA_DATI) return;
  const col = struttura_(sh);
  const reg = [];
  const io = { id: '', nome: 'Foglio (a mano)' };
  const c0 = e.range.getColumn(), nominaCambiata = c0 <= C.nomina && c0 + e.range.getNumColumns() - 1 >= C.nomina;
  for (let riga = Math.max(r0, RIGA_DATI); riga <= r0 + nr - 1; riga++) {
    if (!sh.getRange(riga, C.nome).getValue()) continue;
    sistemaRiga_(sh, riga, col, reg, io, nominaCambiata);
  }
  if (reg.length) {
    scheda_('Registro').getRange(scheda_('Registro').getLastRow() + 1, 1, reg.length, 5).setValues(reg);
    try { SpreadsheetApp.getActive().toast(reg.map((x) => x[4]).slice(0, 3).join('\n'), 'Spunta non ammessa', 6); } catch (err) {}
  }
}


/* ═════════════════════════ Calendario e sondaggio delle disponibilità ═════════════════════════ */

const GIORNI_ = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
const MESI_ = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
const MESI_LUNGHI_ = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const CALENDARIO_BASE_ = {
  periodi: [
    { dal: '2026-11-30', infra: { g: 2, ora: '19:30' }, fs: { g: 6, ora: '19:30' } },
    { dal: '2027-01-04', infra: { g: 3, ora: '19:30' }, fs: { g: 0, ora: '' } },
  ],
  speciali: [{ lunedi: '2026-12-28', nome: 'Assemblea di circoscrizione', luogo: 'Sala delle assemblee di Forchia', adunanze: false, comitive: true }],
  comitive: [
    { g: 3, ora: '17:45', luogo: 'Casa Egidio' },
    { g: 4, ora: '9:30', luogo: 'Sala del Regno' },
    { g: 5, ora: '17:00', luogo: 'Casa Caruso' },
    { g: 6, ora: '9:30', luogo: 'Sala del Regno' },
  ],
};

function leggiImpostazione_(chiave, base) {
  scheda_('Impostazioni');
  for (const r of valori_('Impostazioni').slice(1)) if (String(r[0]) === chiave && r[1]) return JSON.parse(String(r[1]));
  return base;
}
function scriviImpostazione_(chiave, valore) {
  const sh = scheda_('Impostazioni');
  const n = sh.getLastRow();
  const txt = JSON.stringify(valore);
  if (txt.length > 49000) throw new Error('Dati troppo grandi per una cella (' + chiave + ').');
  dimentica_('Impostazioni');
  if (n > 1) {
    const k = sh.getRange(2, 1, n - 1, 1).getValues();
    for (let i = 0; i < k.length; i++) if (String(k[i][0]) === chiave) { sh.getRange(i + 2, 2).setValue(txt); return; }
  }
  sh.appendRow([chiave, txt]);
}

/* Date come testo AAAA-MM-GG, calcolate in UTC: niente sorprese con l'ora legale. */
function d_(s) { const [a, m, g] = String(s).split('-').map(Number); return new Date(Date.UTC(a, m - 1, g)); }
function s_(d) { return d.toISOString().slice(0, 10); }
function piu_(s, n) { const d = d_(s); d.setUTCDate(d.getUTCDate() + n); return s_(d); }
function breve_(s) { const d = d_(s); return GIORNI_[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI_[d.getUTCMonth()]; }
function lunediDel_(mese) { // tutti i lunedì del mese AAAA-MM
  const out = [];
  let d = d_(mese + '-01');
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  while (s_(d).slice(0, 7) === mese) { out.push(s_(d)); d.setUTCDate(d.getUTCDate() + 7); }
  return out;
}
function lunediDi_(data) { const d = d_(data); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return s_(d); }
function pad_(ora) { return String(ora || '').padStart(5, '0'); }
function periodo_(cal, data) {
  let p = cal.periodi[0];
  cal.periodi.slice().sort((a, b) => (a.dal < b.dal ? -1 : 1)).forEach((x) => { if (x.dal <= data) p = x; });
  return p;
}
/** Una comitiva fissa del Calendario vale dalla data «dal» alla data «al» (tutte e due facoltative). */
function comitivaValida_(c, data) { return (!c.dal || data >= c.dal) && (!c.al || data <= c.al); }
/** Le etichette di una comitiva fissa (es. «Possibilità di collegamento tramite Zoom»), lette dall'elenco del Calendario. */
function etichetteDi_(cal, c) {
  const E = cal.etichette || [];
  return (c.etichette || []).map((id) => E.find((e) => e.id === id)).filter(Boolean).map((e) => ({ id: e.id, nome: e.nome, icona: iconaEtichetta_(e) }));
}
/** L'icona di un'etichetta: video (videocamera), info (i) o nessuna. Senza scelta: video se parla di Zoom, altrimenti info. */
function iconaEtichetta_(e) { return ['video', 'info', 'no'].indexOf(e.icona) >= 0 ? e.icona : (/zoom/i.test(e.nome || '') ? 'video' : 'info');
}
function nomeMese_(mese) { return MESI_LUNGHI_[Number(mese.slice(5, 7)) - 1] + ' ' + mese.slice(0, 4); }

/** Le settimane di un mese con adunanze e comitive (le settimane appartengono al mese del loro lunedì). */
function settimane_(cal, mese) {
  return lunediDel_(mese).map((lun) => {
    const sp = (cal.speciali || []).find((x) => x.lunedi === lun) || null;
    const p = periodo_(cal, lun);
    const off = (g) => (g + 6) % 7;
    const adunanze = [];
    if (!sp || sp.adunanze !== false) {
      adunanze.push({ k: lun + '-INFRA', tipo: 'inf', data: piu_(lun, off(p.infra.g)), ora: p.infra.ora });
      adunanze.push({ k: lun + '-FINE', tipo: 'fs', data: piu_(lun, off(p.fs.g)), ora: p.fs.ora });
    }
    const comitive = [];
    if (!sp || sp.comitive !== false) (cal.comitive || []).forEach((c) => {
      const data = piu_(lun, off(c.g));
      if (!comitivaValida_(c, data)) return;
      comitive.push({ k: data + '|' + c.ora, data: data, ora: c.ora, luogo: c.luogo || '', etichette: etichetteDi_(cal, c) });
    });
    // Comitive cambiate (giorno, ora o luogo): prima quelle «da questa settimana in poi», poi quelle di una sola settimana.
    // La chiave (k) resta quella originale, così conduttori e offerte del sondaggio restano legati alla stessa comitiva.
    const cambia = (c, v, data) => { c.data = data; if (v.ora) c.ora = v.ora; if (v.luogo) c.luogo = v.luogo; c.cambiata = true; c.motivo = v.motivo || ''; c.creata = v.creata || ''; };
    (cal.variazioni || []).filter((v) => v.tipo === 'cambiata' && v.seguenti && v.base && lun >= v.dal).forEach((v) => {
      const c = comitive.find((x) => d_(x.data).getUTCDay() === v.base.g && x.ora === v.base.ora);
      if (c) cambia(c, v, piu_(lun, off(v.g)));
    });
    (cal.variazioni || []).filter((v) => v.tipo === 'cambiata' && !v.seguenti && v.da && lunediDi_(String(v.da).split('|')[0]) === lun).forEach((v) => {
      const c = comitive.find((x) => x.k === v.da);
      if (c) cambia(c, v, v.data || c.data);
    });
    // Variazioni: adunanze spostate, comitive annullate (restano grigie con il motivo) o aggiunte
    (cal.variazioni || []).forEach((v) => {
      if (v.tipo === 'cambiata' || !v.data || lunediDi_(v.data) !== lun) return;
      if (v.tipo === 'spostata') {
        const a = adunanze.find((x) => x.tipo === v.adunanza);
        if (a) { a.data = v.data; if (v.ora) a.ora = v.ora; a.spostata = true; a.motivo = v.motivo || ''; a.creata = v.creata || ''; }
      } else if (v.tipo === 'annullata') {
        comitive.forEach((c) => { if ((v.k ? c.k === v.k : c.data === v.data && (!v.ora || c.ora === v.ora))) { c.annullata = true; c.motivo = v.motivo || ''; c.creata = v.creata || ''; } });
      } else if (v.tipo === 'aggiunta' && v.ora) {
        const k = v.data + '|' + v.ora;
        const gia = comitive.find((c) => c.k === k);
        if (gia) { gia.annullata = false; gia.luogo = v.luogo || gia.luogo; }
        else comitive.push({ k: k, data: v.data, ora: v.ora, luogo: v.luogo || '', aggiunta: true, motivo: v.motivo || '', creata: v.creata || '' });
      }
    });
    comitive.sort((a, b) => (a.data + pad_(a.ora) < b.data + pad_(b.ora) ? -1 : 1));
    adunanze.sort((a, b) => (a.data < b.data ? -1 : 1));
    adunanze.forEach((a) => { a.etichetta = breve_(a.data); });
    comitive.forEach((c) => { c.etichetta = breve_(c.data); });
    return { lunedi: lun, dal: lun, al: piu_(lun, 6), speciale: sp, adunanze: adunanze, comitive: comitive };
  });
}

/* ── chi riceve cosa ── */
function persone_() {
  if (MEMO_.persone) return MEMO_.persone;
  return MEMO_.persone = valori_(FOGLIO).slice(RIGA_DATI - 1).filter((r) => r[C.nome - 1] && r[C.stato - 1] === 'Attivo').map((r) => ({
    id: String(r[C.id - 1]), nome: String(r[C.nome - 1]), n: String(r[C.n - 1] || ''), tel: String(r[C.tel - 1] || ''),
    nominato: r[C.nomina - 1] === 'Anziano' || r[C.nomina - 1] === 'Servitore di ministero', reparti: r[C.reparti - 1] === true, oem: r[C.oem - 1] === true,
    cognome: String(r[C.cognome - 1] || ''), alias: String(r[C.alias - 1] || ''), gruppo: String(r[C.gruppo - 1] || ''), sesso: String(r[C.sesso - 1] || ''),
    servizio: String(r[C.servizio - 1] || ''), nucleo: String(r[C.nucleo - 1] || ''), riga: r,
  }));
}
/** I tre sondaggi, ognuno con il suo link e il colore delle cose a cui è destinato. */
const TIPI_SONDAGGIO_ = {
  adunanze: { nome: 'Adunanze · parti e reparti', colore: '#A8432B' },
  comitive: { nome: 'Comitive', colore: '#A86F00' },
  oem: { nome: 'Opera pubblica · espositori', colore: '#2F7F8C' },
  misto: { nome: 'Adunanze e comitive', colore: '#A8432B' },
};
/** Il tipo di un sondaggio (i primi, creati prima della divisione, sono «misto»). */
function tipoSondaggio_(d) { return d.tipo || (d.comitive || (d.mesiComitive || []).length ? 'misto' : 'adunanze'); }
function mesiComitive_(d) { return (d.mesiComitive || []).concat(d.comitive && !(d.mesiComitive || []).length ? [d.comitive] : []); }
/** Chi conduce le comitive: la spunta in anagrafica (sezione Comitive); se la colonna non c'è, i nominati. */
function conduceComitive_(p) { const col = colonnaComitive_(); return col ? p.riga[col.c - 1] === true : p.nominato; }
/** Le sezioni che una persona deve compilare in un sondaggio. */
function sezioniPer_(p, d) {
  const sez = { mesi: [], comitive: [], oem: '' };
  const tipo = tipoSondaggio_(d);
  if (tipo === 'oem') { if (p.oem) sez.oem = d.mese; return sez; }
  if (tipo === 'comitive') { if (conduceComitive_(p)) sez.comitive = mesiComitive_(d); return sez; }
  if (p.nominato) { sez.mesi = (d.mesiNominati || []).slice(); if (tipo === 'misto') sez.comitive = mesiComitive_(d); }
  else if (p.reparti) sez.mesi = (d.mesiReparti || []).slice();
  return sez;
}
function previsti_(d) { return persone_().filter((p) => haSezioni_(sezioniPer_(p, d))); }
function haSezioni_(z) { return !!(z.mesi.length || z.comitive.length || z.oem); }
/** Le sezioni di un sondaggio in parole («Nominati · dicembre e gennaio»). */
function sezioniTesto_(d) {
  const t = tipoSondaggio_(d), m = (x) => x.map(nomeMese_).join(' e '), out = [];
  if (t === 'oem') return ['Opera pubblica · ' + nomeMese_(d.mese)];
  if ((d.mesiNominati || []).length) out.push('Nominati · ' + m(d.mesiNominati));
  if ((d.mesiReparti || []).length) out.push('Fratelli in turnazione · ' + m(d.mesiReparti));
  if (mesiComitive_(d).length) out.push('Comitive · ' + m(mesiComitive_(d)));
  return out;
}

/* ── opera pubblica con gli espositori: postazioni e fasce (le stesse del programma espositori) ── */
const POSTAZIONI_BASE_ = [
  { id: 'sd', nome: 'San Donato', colore: '#2F7F8C', sfondo: '#E6F0F2', fasce: [{ g: 1, ora: '9:00–10:30' }, { g: 1, ora: '17:00–18:30' }, { g: 4, ora: '17:00–18:30' }, { g: 5, ora: '9:00–10:30' }] },
  { id: 'it', nome: 'Italsider', colore: '#2E75B5', sfondo: '#EAF2FA', fasce: [{ g: 2, ora: '9:00–10:30' }, { g: 3, ora: '9:00–10:30' }] },
  { id: 'so', nome: 'Soccavo', colore: '#A8432B', sfondo: '#F7ECE8', fasce: [{ g: 1, ora: '9:00–10:30' }, { g: 1, ora: '17:00–18:30' }, { g: 2, ora: '9:00–10:30' }, { g: 3, ora: '9:00–10:30' }, { g: 4, ora: '17:00–18:30' }, { g: 5, ora: '9:00–10:30' }] },
  { id: 'pv', nome: 'Piazza Vittoria', colore: '#6B2A5C', sfondo: '#F3ECF1', fasce: [{ g: 0, ora: '17:00–19:00' }] },
];
/** Le postazioni di un mese come le ha impostate chi compila il programma espositori (nomi, giorni, orari, colori):
 *  quelle del mese, se il mese è già preparato, altrimenti quelle dell'ultimo mese prima; senza programma, quelle di base. */
const OEM_COLORI_ = { teal: ['#2F7F8C', '#E6F0F2'], blu: ['#2E75B5', '#EAF2FA'], mattone: ['#A8432B', '#F7ECE8'], prugna: ['#6B2A5C', '#F3ECF1'], verde: ['#3E7A3A', '#E9F2E7'], ardesia: ['#4D5A68', '#ECEEF1'] };
const OEM_GIORNI_ = { dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 };
function postazioniMese_(mese) {
  MEMO_.postazioni = MEMO_.postazioni || {};
  if (MEMO_.postazioni[mese]) return MEMO_.postazioni[mese];
  let out = null;
  try {
    if (leggiImpostazione_('foglioEspositori', '')) {
      const ss = foglioEspositori_(), sh = ss.getSheetByName('Mesi');
      if (sh && sh.getLastRow() > 1) {
        const righe = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().map((r) => [oemChiave_(ss, r[0]), r[1]]).filter((r) => r[0] && r[0] <= mese).sort((a, b) => (a[0] < b[0] ? 1 : -1));
        if (righe.length) {
          const x = JSON.parse(String(righe[0][1]));
          out = { da: righe[0][0], lista: (x.postazioni || []).map((p) => {
            const c = OEM_COLORI_[p.colore] || OEM_COLORI_.ardesia;
            return { id: String(p.id), nome: String(p.nome || ''), colore: c[0], sfondo: c[1], fasce: (p.fasce || []).map((f) => ({ g: typeof f.g === 'number' ? f.g : OEM_GIORNI_[f.g], ora: String(f.ora || '') })).filter((f) => f.g >= 0 && f.ora) };
          }).filter((p) => p.nome && p.fasce.length) };
        }
      }
    }
  } catch (e) { out = null; }
  if (!out || !out.lista.length) out = { da: '', lista: leggiImpostazione_('postazioni', POSTAZIONI_BASE_) };
  return MEMO_.postazioni[mese] = out;
}
/** Solo Luca, quando crea il sondaggio OEM: quali postazioni e orari userà (e da quale mese del programma). */
function postazioniSondaggio(k, mese) { richiedi_(k, true); return postazioniMese_(String(mese)); }
function turniOem_(lun, mese) {
  const post = postazioniMese_(mese || lun.slice(0, 7)).lista;
  const out = [];
  for (let i = 0; i < 7; i++) {
    const data = piu_(lun, i), g = d_(data).getUTCDay();
    post.forEach((p) => p.fasce.forEach((f) => { if (f.g === g) out.push({ k: data + '|' + p.id + '|' + f.ora, data: data, ora: f.ora, postazione: p.nome, colore: p.colore, sfondo: p.sfondo, etichetta: breve_(data) }); }));
  }
  const ord = (t) => t.data + String(t.ora).replace(/^(\d):/, '0$1:');
  return out.sort((a, b) => (ord(a) < ord(b) ? -1 : ord(a) > ord(b) ? 1 : a.postazione < b.postazione ? -1 : 1));
}

/* ── archivio dei sondaggi ── */
function sondaggi_() {
  scheda_('Sondaggi');
  if (MEMO_.sondaggi) return MEMO_.sondaggi;
  return MEMO_.sondaggi = valori_('Sondaggi').slice(1).map((r, i) => {
    if (!r[0]) return null;
    const dati = JSON.parse(String(r[2]));
    // «Tutti i previsti»: i destinatari seguono l'anagrafica (chi spunti dopo entra da solo), tranne chi hai escluso tu
    if (dati.auto) { const fuori = dati.esclusi || []; dati.destinatari = previsti_(dati).map((p) => p.id).filter((id) => fuori.indexOf(id) < 0); }
    return { id: String(r[0]), titolo: String(r[1]), dati: dati, stato: String(r[3]), riga: i + 2 };
  }).filter(Boolean);
}
function salvaSondaggio_(s) { scheda_('Sondaggi').getRange(s.riga, 2, 1, 3).setValues([[s.titolo, JSON.stringify(s.dati), s.stato]]); dimentica_('Sondaggi'); delete MEMO_.sondaggi; }
function risposte_(sid) {
  scheda_('Risposte');
  const out = {};
  valori_('Risposte').slice(1).forEach((r, i) => {
    if (String(r[0]) === sid) out[String(r[1])] = { r: JSON.parse(String(r[3] || '{}')), prima: r[4], ultima: r[5], tardi: r[6] === true, riga: i + 2 };
  });
  return out;
}
function iso_(d) { return d ? Utilities.formatDate(new Date(d), 'Europe/Rome', "yyyy-MM-dd'T'HH:mm:ss") : ''; }
function oggi_() { return Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd'); }

/** I sondaggi aperti che riguardano questa persona (per la pagina iniziale). */
function sondaggiPer_(id) {
  const tutte = persone_(); const p = tutte.find((x) => x.id === id);
  if (!p) return [];
  return sondaggi_().filter((s) => s.stato === 'aperto' && s.dati.destinatari.indexOf(id) >= 0).map((s) => {
    const z = sezioniPer_(p, s.dati);
    if (!haSezioni_(z)) return null;
    const r = risposte_(s.id)[id];
    const t = tipoSondaggio_(s.dati);
    return { id: s.id, titolo: s.titolo, scadenza: s.dati.scadenza, risposto: !!r, colore: TIPI_SONDAGGIO_[t].colore, nomeTipo: TIPI_SONDAGGIO_[t].nome };
  }).filter(Boolean);
}

/** Il modulo da compilare: settimane, adunanze, comitive e la risposta già data. perConto: Luca compila per un altro. */
function modulo(k, sid, perConto) {
  const io = richiedi_(k);
  const chi = perConto ? (richiedi_(k, true), String(perConto)) : io.id;
  const s = sondaggi_().find((x) => x.id === sid);
  if (!s) throw new Error('Sondaggio non trovato.');
  if (!perConto && (s.stato !== 'aperto' || s.dati.destinatari.indexOf(chi) < 0)) throw new Error('Questo sondaggio non è aperto per te.');
  const p = persone_().find((x) => x.id === chi);
  if (!p) throw new Error('Persona non trovata.');
  const z = sezioniPer_(p, s.dati);
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const mesi = z.mesi.slice();
  z.comitive.forEach((m) => { if (mesi.indexOf(m) < 0) mesi.push(m); });
  if (z.oem && mesi.indexOf(z.oem) < 0) mesi.push(z.oem);
  mesi.sort();
  const sett = [];
  mesi.forEach((m) => settimane_(cal, m).forEach((w) => {
    w.mese = m;
    if (z.mesi.indexOf(m) < 0) w.adunanze = [];
    if (z.comitive.indexOf(m) < 0) w.comitive = [];
    w.turni = z.oem === m ? turniOem_(w.lunedi, m) : [];
    if (w.adunanze.length || w.comitive.length || w.turni.length || (w.speciale && !z.oem)) sett.push(w);
  }));
  const r = risposte_(sid)[chi];
  const quando = r ? iso_(r.ultima) : '';
  if (r) sett.forEach((w) => { w.comitive.forEach((c) => { if (c.creata && c.creata > quando) c.nuova = true; }); w.adunanze.forEach((a) => { if (a.creata && a.creata > quando) a.nuova = true; }); });
  return {
    id: s.id, titolo: s.titolo, tipo: s.dati.tipo || '', genere: tipoSondaggio_(s.dati), colore: TIPI_SONDAGGIO_[tipoSondaggio_(s.dati)].colore, nomeTipo: TIPI_SONDAGGIO_[tipoSondaggio_(s.dati)].nome, scadenza: s.dati.scadenza, scadenzaTesto: breve_(s.dati.scadenza), chiuso: s.dati.scadenza < oggi_(),
    persona: { id: p.id, nome: p.n || p.nome }, periodo: z.mesi.map(nomeMese_).join(' e '), comitive: z.comitive.map(nomeMese_).join(' e '), oem: z.oem ? nomeMese_(z.oem) : '',
    settimane: sett, risposta: r ? r.r : null,
  };
}

/** Salva la risposta: { assenze:[chiavi], comitive:[chiavi] }. */
function rispondi(k, sid, risposta, perConto) {
  const io = richiedi_(k);
  const chi = perConto ? (richiedi_(k, true), String(perConto)) : io.id;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const m = modulo(k, sid, perConto);
    const valide = {}; m.settimane.forEach((w) => { w.adunanze.forEach((a) => { valide[a.k] = 'a'; }); w.comitive.forEach((c) => { if (!c.annullata) valide[c.k] = 'c'; }); (w.turni || []).forEach((t) => { valide[t.k] = 't'; }); });
    const pulita = {
      assenze: (risposta.assenze || []).filter((x) => valide[x] === 'a'),
      comitive: (risposta.comitive || []).filter((x) => valide[x] === 'c'),
      turni: (risposta.turni || []).filter((x) => valide[x] === 't'),
      note: String(risposta.note || '').slice(0, 300),
    };
    const sh = scheda_('Risposte');
    const prima = risposte_(sid)[chi];
    const ora = new Date();
    const tardi = !perConto && m.scadenza < oggi_();
    const nome = persone_().find((x) => x.id === chi).nome;
    if (prima) sh.getRange(prima.riga, 4, 1, 4).setValues([[JSON.stringify(pulita), prima.prima, ora, tardi || prima.tardi]]);
    else sh.appendRow([sid, chi, nome, JSON.stringify(pulita), ora, ora, tardi]);
    dimentica_('Risposte');
    scheda_('Registro').appendRow([ora, io.id, io.nome, perConto ? 'risposta per conto' : 'risposta', nome + ' · ' + sid + ' · assenze ' + pulita.assenze.length + ', comitive ' + pulita.comitive.length + (pulita.turni.length ? ', turni OEM ' + pulita.turni.length : '') + (tardi ? ' · DOPO LA SCADENZA' : '')]);
    return { ok: true, assenze: pulita.assenze.length, comitive: pulita.comitive.length, turni: pulita.turni.length, tardi: tardi };
  } finally { lock.releaseLock(); }
}

/* ── gestione (solo Luca) ── */
function calendario(k) { richiedi_(k, true); return leggiImpostazione_('calendario', CALENDARIO_BASE_); }
function salvaCalendario(k, cal) {
  const io = richiedi_(k, true);
  if (!cal || !cal.periodi || !cal.periodi.length) throw new Error('Serve almeno un periodo con gli orari delle adunanze.');
  const adesso = Utilities.formatDate(new Date(), 'Europe/Rome', "yyyy-MM-dd'T'HH:mm:ss");
  cal.variazioni = (cal.variazioni || []).filter((v) => v && v.data && v.tipo);
  cal.variazioni.forEach((v) => { if (!v.creata) v.creata = adesso; });
  cal.etichette = (cal.etichette || []).filter((e) => e && String(e.nome || '').trim()).map((e) => ({
    id: String(e.id || ('e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5))), nome: String(e.nome).trim().slice(0, 80),
    icona: iconaEtichetta_(e) }));
  const giuste = cal.etichette.map((e) => e.id), giorno = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');
  cal.comitive = (cal.comitive || []).map((c) => {
    const x = { g: Number(c.g) || 0, ora: String(c.ora || '').trim(), luogo: String(c.luogo || '').trim() };
    if (giorno(c.dal)) x.dal = giorno(c.dal);
    if (giorno(c.al)) x.al = giorno(c.al);
    const et = (c.etichette || []).filter((id) => giuste.indexOf(id) >= 0);
    if (et.length) x.etichette = et;
    return x;
  });
  if (cal.comitive.some((c) => c.dal && c.al && c.al < c.dal)) throw new Error('Una comitiva ha la data «fino al» prima di quella «dal».');
  if (cal.comitive.some((c) => !c.ora)) throw new Error('Ogni comitiva di congregazione ha bisogno dell\'orario.');
  scriviImpostazione_('calendario', cal);
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'calendario', 'aggiornato']);
  return cal;
}
function anteprima(k, mese) { richiedi_(k, true); return settimane_(leggiImpostazione_('calendario', CALENDARIO_BASE_), mese); }

/** Elenco dei sondaggi con i conteggi. */
function sondaggiGestione(k) {
  richiedi_(k, true);
  return sondaggi_().map((s) => {
    const r = risposte_(s.id), t = tipoSondaggio_(s.dati);
    return { id: s.id, titolo: s.titolo, stato: s.stato, dati: s.dati, genere: t, colore: TIPI_SONDAGGIO_[t].colore, nomeTipo: TIPI_SONDAGGIO_[t].nome, sezioni: sezioniTesto_(s.dati),
      mesiComitive: mesiComitive_(s.dati), destinatari: s.dati.destinatari.length, risposte: Object.keys(r).filter((x) => s.dati.destinatari.indexOf(x) >= 0).length,
      conservate: conservate_(s, r) };
  }).reverse();
}
/** Le chiavi valide per ogni mese (adunanze, comitive, turni OEM), per capire quali risposte stanno fuori dalle sezioni. */
function chiaviMese_(cal, m, cache) {
  if (cache[m]) return cache[m];
  const out = { a: {}, c: {}, t: {} };
  settimane_(cal, m).forEach((w) => { w.adunanze.forEach((a) => { out.a[a.k] = 1; }); w.comitive.forEach((c) => { out.c[c.k] = 1; }); turniOem_(w.lunedi, m).forEach((t) => { out.t[t.k] = 1; }); });
  return cache[m] = out;
}
/** Di una risposta, quello che sta fuori dalle sezioni attuali della persona (conservato ma non usato). */
function fuoriSezioni_(p, d, x, cal, cache) {
  const z = p ? sezioniPer_(p, d) : { mesi: [], comitive: [], oem: '' };
  const dentro = (k, tipo, mesi) => mesi.some((m) => chiaviMese_(cal, m, cache)[tipo][k]);
  return {
    assenze: (x.assenze || []).filter((k) => !dentro(k, 'a', z.mesi)),
    comitive: (x.comitive || []).filter((k) => !dentro(k, 'c', z.comitive)),
    turni: (x.turni || []).filter((k) => !dentro(k, 't', z.oem ? [z.oem] : [])),
  };
}
function conservate_(s, r) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), cache = {}, pers = {};
  persone_().forEach((p) => { pers[p.id] = p; });
  let n = 0;
  Object.keys(r).forEach((id) => { const f = fuoriSezioni_(pers[id], s.dati, r[id].r, cal, cache); if (f.assenze.length || f.comitive.length || f.turni.length) n++; });
  return n;
}
/** Solo Luca: cancella le risposte che stanno fuori dalle sezioni attuali del sondaggio. */
function eliminaRisposteFuori_(s) {
  const r = risposte_(s.id), cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), cache = {}, pers = {};
  persone_().forEach((p) => { pers[p.id] = p; });
  const sh = scheda_('Risposte');
  let n = 0;
  Object.keys(r).forEach((id) => {
    const x = r[id].r, f = fuoriSezioni_(pers[id], s.dati, x, cal, cache);
    if (!f.assenze.length && !f.comitive.length && !f.turni.length) return;
    const via = (a, b) => (a || []).filter((k) => b.indexOf(k) < 0);
    const nuova = { assenze: via(x.assenze, f.assenze), comitive: via(x.comitive, f.comitive), turni: via(x.turni, f.turni), note: x.note || '' };
    sh.getRange(r[id].riga, 4).setValue(JSON.stringify(nuova));
    n++;
  });
  dimentica_('Risposte');
  return n;
}
/** Nuovo sondaggio: { titolo, mesiNominati, mesiReparti, comitive, scadenza, soloQuesti:[id] }. */
function creaSondaggio(k, d) {
  const io = richiedi_(k, true);
  if (!d.scadenza) throw new Error('Manca la scadenza.');
  let dati;
  const mesiOk = (x) => (x || []).filter((m) => /^\d{4}-\d{2}$/.test(m)).filter((m, i, a) => a.indexOf(m) === i).sort();
  if (d.tipo === 'oem') {
    if (!d.mese) throw new Error('Scegli il mese dell\'opera pubblica.');
    dati = { tipo: 'oem', mese: d.mese, mesiNominati: [], mesiReparti: [], scadenza: d.scadenza, inviati: {} };
  } else if (d.tipo === 'comitive') {
    if (!mesiOk(d.mesiComitive).length) throw new Error('Scegli almeno un mese di comitive.');
    dati = { tipo: 'comitive', mesiComitive: mesiOk(d.mesiComitive), mesiNominati: [], mesiReparti: [], scadenza: d.scadenza, inviati: {} };
  } else {
    if (!mesiOk(d.mesiNominati).length && !mesiOk(d.mesiReparti).length) throw new Error('Scegli almeno una sezione.');
    dati = { tipo: 'adunanze', mesiNominati: mesiOk(d.mesiNominati), mesiReparti: mesiOk(d.mesiReparti), scadenza: d.scadenza, inviati: {} };
  }
  dati.auto = !(d.soloQuesti && d.soloQuesti.length);
  dati.esclusi = [];
  dati.destinatari = (d.soloQuesti && d.soloQuesti.length ? previsti_(dati).filter((p) => d.soloQuesti.indexOf(p.id) >= 0) : previsti_(dati)).map((p) => p.id);
  const base = 'S' + Utilities.formatDate(new Date(), 'Europe/Rome', 'yyMMddHHmm');
  let id = base, n = 1;
  while (sondaggi_().some((x) => x.id === id)) id = base + String.fromCharCode(97 + n++);
  scheda_('Sondaggi').appendRow([id, d.titolo || 'Disponibilità', JSON.stringify(dati), 'aperto', new Date()]);
  dimentica_('Sondaggi'); delete MEMO_.sondaggi;
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'sondaggio', 'creato ' + id + ' · ' + (d.titolo || '') + ' · ' + dati.destinatari.length + ' destinatari']);
  return sondaggiGestione(k);
}
/** Modifica: { scadenza?, stato?, aggiungi:[id], togli:[id], inviato:id }. */
function impostaSondaggio(k, sid, d) {
  const io = richiedi_(k, true);
  const s = sondaggi_().find((x) => x.id === sid);
  if (!s) throw new Error('Sondaggio non trovato.');
  if (d.scadenza) s.dati.scadenza = d.scadenza;
  if (d.stato) { if (['aperto', 'chiuso', 'archiviato'].indexOf(d.stato) < 0) throw new Error('Stato non valido'); s.stato = d.stato; }
  if (d.sezioni) {
    const mesiOk = (x) => (x || []).filter((m) => /^\d{4}-\d{2}$/.test(m)).filter((m, i, a) => a.indexOf(m) === i).sort();
    if (!s.dati.tipo) s.dati.tipo = tipoSondaggio_(s.dati); // il tipo resta quello di partenza anche se togli una sezione
    const t = s.dati.tipo, z = d.sezioni;
    if (t === 'oem') { if (!/^\d{4}-\d{2}$/.test(z.mese || '')) throw new Error('Scegli il mese.'); s.dati.mese = z.mese; }
    else {
      if (t !== 'comitive') { s.dati.mesiNominati = mesiOk(z.mesiNominati); s.dati.mesiReparti = mesiOk(z.mesiReparti); }
      if (t !== 'adunanze') { s.dati.mesiComitive = mesiOk(z.mesiComitive); delete s.dati.comitive; }
      if (!s.dati.mesiNominati.length && !s.dati.mesiReparti.length && !(s.dati.mesiComitive || []).length) throw new Error('Lascia almeno una sezione.');
    }
    if (s.dati.auto) s.dati.destinatari = previsti_(s.dati).map((p) => p.id).filter((id) => (s.dati.esclusi || []).indexOf(id) < 0);
  }
  if (d.titolo) s.titolo = d.titolo;
  (d.aggiungi || []).forEach((x) => { if (s.dati.destinatari.indexOf(x) < 0) s.dati.destinatari.push(x); });
  if (d.togli) s.dati.destinatari = s.dati.destinatari.filter((x) => d.togli.indexOf(x) < 0);
  if (s.dati.auto) {
    s.dati.esclusi = (s.dati.esclusi || []).filter((x) => (d.aggiungi || []).indexOf(x) < 0).concat((d.togli || []).filter((x) => (s.dati.esclusi || []).indexOf(x) < 0));
  }
  if (d.inviato) { s.dati.inviati = s.dati.inviati || {}; s.dati.inviati[d.inviato] = (s.dati.inviati[d.inviato] || []).concat([oggi_()]); }
  if (d.avvisato) { s.dati.avvisati = s.dati.avvisati || {}; s.dati.avvisati[d.avvisato] = iso_(new Date()); }
  salvaSondaggio_(s);
  let tolte = 0;
  if (d.sezioni && d.eliminaRisposte) tolte = eliminaRisposteFuori_(s);
  if (!d.inviato && !d.avvisato) scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'sondaggio', sid + ' · ' + JSON.stringify(d) + (tolte ? ' · risposte cancellate a ' + tolte + ' persone' : '')]);
  return d.lista ? sondaggiGestione(k) : invio(k, sid);
}
/** Solo Luca: elimina un sondaggio e tutte le sue risposte (per conservarle, meglio «Archivia»). */
function eliminaSondaggio(k, sid) {
  const io = richiedi_(k, true);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const s = sondaggi_().find((x) => x.id === sid);
    if (!s) throw new Error('Sondaggio non trovato.');
    const r = risposte_(sid), righe = Object.keys(r).map((x) => r[x].riga).sort((a, b) => b - a);
    const sr = scheda_('Risposte'); righe.forEach((n) => sr.deleteRow(n));
    scheda_('Sondaggi').deleteRow(s.riga);
    dimentica_('Risposte'); dimentica_('Sondaggi'); delete MEMO_.sondaggi;
    scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'sondaggio', 'eliminato ' + sid + ' · ' + s.titolo + ' · ' + righe.length + ' risposte']);
  } finally { lock.releaseLock(); }
  return sondaggiGestione(k);
}
/** Pagina Invio: destinatari (anche quelli previsti ma esclusi), stato, link e telefono. */
function invio(k, sid) {
  richiedi_(k, true);
  const s = sondaggi_().find((x) => x.id === sid);
  if (!s) throw new Error('Sondaggio non trovato.');
  const acc = scheda_('Accessi'); const na = acc.getLastRow();
  const codici = {}; if (na > 1) acc.getRange(2, 1, na - 1, 5).getValues().forEach((r) => { if (r[4] === true) codici[String(r[0])] = String(r[2]); });
  const r = risposte_(sid);
  const url = ScriptApp.getService().getUrl();
  const prev = previsti_(s.dati);
  const varz = (leggiImpostazione_('calendario', CALENDARIO_BASE_).variazioni || []);
  const ultimaVar = (z) => varz.filter((v) => {
    const m = String(v.data).slice(0, 7);
    return v.creata && (v.tipo === 'spostata' ? z.mesi.indexOf(m) >= 0 : z.comitive.indexOf(m) >= 0);
  }).map((v) => v.creata).sort().pop() || '';
  const persone = prev.map((p) => {
    const z = sezioniPer_(p, s.dati);
    const x = r[p.id];
    const uv = x ? ultimaVar(z) : '';
    return {
      id: p.id, nome: p.nome, n: p.n, tel: p.tel, incluso: s.dati.destinatari.indexOf(p.id) >= 0, link: codici[p.id] ? url + '?k=' + codici[p.id] + '&s=' + s.id : '',
      sezioni: (z.mesi.length ? ['Adunanze: ' + z.mesi.map(nomeMese_).join(', ')] : []).concat(z.comitive.length ? ['Comitive: ' + z.comitive.map(nomeMese_).join(', ')] : []).concat(z.oem ? ['Opera pubblica: ' + nomeMese_(z.oem)] : []),
      inviato: (s.dati.inviati || {})[p.id] || [], risposto: !!x, tardi: x ? x.tardi : false,
      quando: x ? Utilities.formatDate(new Date(x.ultima), 'Europe/Rome', 'dd/MM HH:mm') : '',
      assenze: x ? x.r.assenze.length : 0, comitive: x ? x.r.comitive.length : 0, turni: x ? (x.r.turni || []).length : 0,
      avvisare: !!(uv && uv > iso_(x.ultima)) && !((s.dati.avvisati || {})[p.id] >= uv),
    };
  });
  return { id: s.id, titolo: s.titolo, tipo: s.dati.tipo || '', colore: TIPI_SONDAGGIO_[tipoSondaggio_(s.dati)].colore, stato: s.stato, scadenza: s.dati.scadenza, scadenzaTesto: breve_(s.dati.scadenza), persone: persone };
}
/** Risultati: per ogni adunanza chi non c'è, per ogni comitiva chi può condurre. */
function risultati(k, sid) {
  richiedi_(k, true);
  const s = sondaggi_().find((x) => x.id === sid);
  if (!s) throw new Error('Sondaggio non trovato.');
  const r = risposte_(sid);
  const nomi = {}; persone_().forEach((p) => { nomi[p.id] = p.nome; });
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const mesi = {}; (s.dati.mesiNominati || []).concat(s.dati.mesiReparti || []).concat(mesiComitive_(s.dati)).forEach((m) => { mesi[m] = true; }); if (s.dati.mese) mesi[s.dati.mese] = true;
  const adMesi = (s.dati.mesiNominati || []).concat(s.dati.mesiReparti || []);
  const assenti = {}, offerte = {}, turni = {};
  Object.keys(r).forEach((id) => {
    r[id].r.assenze.forEach((x) => { (assenti[x] = assenti[x] || []).push(nomi[id] || id); });
    r[id].r.comitive.forEach((x) => { (offerte[x] = offerte[x] || []).push(nomi[id] || id); });
    (r[id].r.turni || []).forEach((x) => { (turni[x] = turni[x] || []).push(nomi[id] || id); });
  });
  const sett = [];
  Object.keys(mesi).sort().forEach((m) => settimane_(cal, m).forEach((w) => {
    if (s.dati.tipo === 'oem') { w.adunanze = []; w.comitive = []; w.turni = turniOem_(w.lunedi, m); w.turni.forEach((t) => { t.offerte = turni[t.k] || []; }); sett.push(w); return; }
    if (adMesi.indexOf(m) < 0) w.adunanze = [];
    w.adunanze.forEach((a) => { a.assenti = assenti[a.k] || []; });
    w.comitive = mesiComitive_(s.dati).indexOf(m) >= 0 ? w.comitive : [];
    w.comitive.forEach((c) => { c.offerte = offerte[c.k] || []; });
    w.turni = [];
    sett.push(w);
  }));
  return { id: s.id, titolo: s.titolo, tipo: s.dati.tipo || '', colore: TIPI_SONDAGGIO_[tipoSondaggio_(s.dati)].colore, settimane: sett, risposte: Object.keys(r).length, destinatari: s.dati.destinatari.length };
}


/* ═════════════════════════ Turnazione reparti ═════════════════════════
 * La proposta si calcola nella pagina (stesso motore e stesse regole dell'artefatto di dicembre e di Congregation Manager).
 * Qui il server prepara i dati: abilitazioni dall'anagrafica, assenze dal sondaggio, parti dal Foglio «Programmi adunanze»,
 * storico dei mesi prima; e salva la turnazione del mese nella scheda Impostazioni (chiave reparti:AAAA-MM). */

const INCARICHI_COL_ = {
  'Coordinatore uscieri': 'USC_COORD', 'Ingresso': 'USC_ING', 'Auditorium': 'USC_AUD', 'Parcheggio': 'USC_PAR',
  'Podio': 'AV_POD', 'Microfonisti': 'AV_MIC', 'Mixer': 'AV_MIX', 'PC': 'AV_PC', 'Letteratura': 'LET', 'Territori': 'TER',
  'Coordinatore pulizie': 'PUL_COORD', 'Referente pulizie': 'PUL_REF',
};

function richiediAmbito_(k, ambito) {
  const io = richiedi_(k);
  if (!haAmbito_(io, ambito)) throw new Error('Non hai il permesso per questa sezione.');
  return io;
}
function meseDopo_(mese, n) { const d = d_(mese + '-01'); d.setUTCMonth(d.getUTCMonth() + n); return s_(d).slice(0, 7); }
function prossimoMese_() { return meseDopo_(oggi_().slice(0, 7), 1); }

/** Turni in forma compatta: «2026-12-07|I|USC_COORD|1|F046» (I infrasettimanale, F fine settimana, S tutta la settimana). */
function scompatta_(t) {
  if (Array.isArray(t)) return t;
  return String(t || '').split(';').filter(Boolean).map((x) => {
    const [s, T, inc, pos, p] = x.split('|');
    return { settimana_id: s, adunanza_id: T === 'S' ? null : s + (T === 'I' ? '-INFRA' : '-FINE'), incarico_id: inc, posizione: Number(pos), persona_id: p };
  });
}
function compatta_(turni) {
  return (turni || []).filter((t) => t && t.persona_id && t.settimana_id && t.incarico_id).map((t) =>
    [t.settimana_id, !t.adunanza_id ? 'S' : /INFRA$/.test(t.adunanza_id) ? 'I' : 'F', t.incarico_id, Number(t.posizione) || 1, t.persona_id].join('|')).join(';');
}

function sigla_p_(p) { return (p.n ? p.n.charAt(0) + '. ' : '') + String(p.cognome || p.nome).toUpperCase(); }
function sigle_(lista) {
  const out = {}, conta = {};
  lista.forEach((p) => { const s = sigla_p_(p); conta[s] = (conta[s] || 0) + 1; });
  lista.forEach((p) => { const s = sigla_p_(p); out[p.id] = conta[s] > 1 ? (p.n + ' ' + p.cognome).toUpperCase() : s; });
  return out;
}

/** Abilitazioni ai reparti dall'anagrafica: solo chi è «in turnazione». */
function abilitazioniReparti_() {
  const col = struttura_(SpreadsheetApp.getActive().getSheetByName(FOGLIO)).filter((x) => x.tipo === 'check' && /^REPARTI/i.test(x.sezione) && INCARICHI_COL_[x.titolo]);
  const out = [], visti = {};
  persone_().filter((p) => p.reparti).forEach((p) => col.forEach((x) => {
    if (p.riga[x.c - 1] !== true) return;
    const inc = INCARICHI_COL_[x.titolo];
    const ad = /^PUL_/.test(inc) ? 'TUTTE' : /fine/i.test(x.sezione) ? 'FINE' : 'INFRA';
    const k = p.id + '|' + inc + '|' + ad;
    if (!visti[k]) { visti[k] = true; out.push({ persona_id: p.id, incarico_id: inc, adunanze: ad }); }
  }));
  return out;
}

/** Le adunanze del mese per la turnazione (anche quelle che non si tengono, segnate «nessuna»). */
function adunanzeReparti_(cal, sett, nessuna) {
  const out = [];
  sett.forEach((w) => {
    const p = periodo_(cal, w.lunedi), off = (g) => (g + 6) % 7;
    const base = [
      { tipo: 'INFRA', data: piu_(w.lunedi, off(p.infra.g)), ora: p.infra.ora },
      { tipo: 'FINE', data: piu_(w.lunedi, off(p.fs.g)), ora: p.fs.ora },
    ];
    base.forEach((b) => {
      const vera = w.adunanze.find((a) => (a.tipo === 'inf' ? 'INFRA' : 'FINE') === b.tipo);
      const id = w.lunedi + '-' + b.tipo;
      out.push({ id: id, settimana_id: w.lunedi, tipo: b.tipo, data: vera ? vera.data : b.data, ora: vera ? vera.ora : b.ora,
        spostata: !!(vera && vera.spostata), nessuna: !vera || !!(nessuna || {})[id] });
    });
  });
  return out;
}

/** Le risposte ai sondaggi che coprono questo mese: per ogni persona l'ultima risposta. */
function risposteDelMese_(mese, campo) {
  const out = {}, previsti = {};
  const pers = {}; persone_().forEach((p) => { pers[p.id] = p; });
  sondaggi_().filter((s) => s.dati.tipo !== 'oem').forEach((s) => {
    const r = risposte_(s.id);
    s.dati.destinatari.forEach((id) => {
      const p = pers[id]; if (!p) return;
      const z = sezioniPer_(p, s.dati);
      const copre = campo === 'comitive' ? z.comitive.indexOf(mese) >= 0 : z.mesi.indexOf(mese) >= 0;
      if (!copre) return;
      previsti[id] = true;
      const x = r[id];
      if (!x) return;
      const q = iso_(x.ultima);
      if (!out[id] || out[id].quando < q) out[id] = { quando: q, r: x.r, sondaggio: s.titolo };
    });
  });
  return { risposte: out, previsti: previsti };
}

/* ── parti delle adunanze lette dal Foglio «Programmi adunanze» ── */
function norm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function chiaveNome_(s) { return norm_(s).split(' ').filter(Boolean).sort().join(' '); }
function indiceNomi_() {
  const m = {};
  persone_().forEach((p) => {
    [p.n + ' ' + p.cognome].concat(String(p.alias || '').split(/[,;]/)).forEach((x) => {
      const k = chiaveNome_(x);
      if (k) { m[k] = m[k] || []; if (m[k].indexOf(p.id) < 0) m[k].push(p.id); }
    });
  });
  return m;
}
/** Le righe della guida che impegnano durante l'adunanza (regola di Luca). Dalla guida su GitHub, tenuta in cache 6 ore. */
function partiEsclusive_(mese) {
  const c = CacheService.getScriptCache(), key = 'guida:' + mese;
  const t = c.get(key);
  if (t) return JSON.parse(t);
  let g;
  try {
    const r = UrlFetchApp.fetch(REPO + 'dati/' + mese + '.json', { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return [];
    g = JSON.parse(r.getContentText());
  } catch (e) { return []; }
  const out = [];
  (g.settimane || []).forEach((w) => (w.carte || []).forEach((ca) => {
    const ad = String(ca.id).replace(/-inf$/, '-INFRA').replace(/-fs$/, '-FINE');
    (ca.sezioni || []).forEach((z) => (z.righe || []).forEach((r) => {
      if (!r.campi) return;
      const sez = String(z.titolo || '');
      const add = (campo, nome) => out.push({ riga: r.id, campo: campo, ad: ad, codice: nome });
      if (r.ruolo === 'Presidente') add('chi', 'Presidente');
      else if (ca.tipo === 'INFRA' && /tesori/i.test(sez) && r.ruolo !== 'Stud.') add('chi', 'Tesori · ' + r.titolo);
      else if (ca.tipo === 'INFRA' && /vita cristiana/i.test(sez) && r.tipo !== 'cantico') {
        if (r.ruolo === 'Cond.') { add('chi', 'Studio biblico · conduttore'); if (r.campi.indexOf('chi2') >= 0) add('chi2', 'Studio biblico · lettore'); }
        else add('chi', 'Vita cristiana · ' + r.titolo);
      } else if (ca.tipo === 'FINE' && /torre/i.test(sez) && /conduttore|lettore/i.test(String(r.titolo))) add('chi', 'Torre di Guardia · ' + String(r.titolo).toLowerCase());
    }));
  }));
  try { c.put(key, JSON.stringify(out), 21600); } catch (e) {}
  return out;
}
function partiProgrammi_(mese) {
  const id = leggiImpostazione_('foglioProgrammi', '');
  if (!id) return { parti: [], ignote: [], errore: 'Manca il collegamento al Foglio «Programmi adunanze».' };
  let val = {};
  try {
    const sh = SpreadsheetApp.openById(id).getSheetByName('Programma');
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach((r) => { if (r[0]) val[String(r[0])] = String(r[1] || ''); });
  } catch (e) { return { parti: [], ignote: [], errore: 'Non riesco ad aprire il Foglio «Programmi adunanze» (' + e.message + ').' }; }
  const pred = predefinitiConduttore_(val);
  Object.keys(pred).forEach((x) => { if (!val[x]) val[x] = pred[x]; });
  const idx = indiceNomi_();
  const parti = [], ignote = [];
  partiEsclusive_(mese).forEach((x) => {
    const nome = String(val[x.riga + ':' + x.campo] || '').trim();
    if (!nome) return;
    const ids = idPersonaValido_(nome) ? [nome] : idx[chiaveNome_(nome)];
    if (ids && ids.length === 1) parti.push({ adunanza_id: x.ad, assegnata_id: ids[0], effettiva_id: null, codice: x.codice });
    else ignote.push({ adunanza_id: x.ad, nome: nome, codice: x.codice, doppi: ids || [] });
  });
  partiDiscorsi_(mese).forEach((x) => parti.push(x));
  return { parti: parti, ignote: ignote, errore: '' };
}

/** Tutto quello che serve alla pagina della turnazione di un mese. */
function reparti(k, mese) {
  richiediAmbito_(k, 'reparti');
  mese = /^\d{4}-\d{2}$/.test(mese || '') ? mese : prossimoMese_();
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const sett = settimane_(cal, mese);
  const stato = leggiImpostazione_('reparti:' + mese, null) || {};
  stato.turni = scompatta_(stato.turni);
  ['assenze', 'gruppi', 'generali', 'nessuna', 'eventi', 'togli'].forEach((x) => { stato[x] = stato[x] || {}; });
  stato.periodi = stato.periodi || [];
  sett.forEach((w) => {
    if (w.speciale && w.speciale.adunanze === false) { stato.nessuna[w.lunedi + '-INFRA'] = true; stato.nessuna[w.lunedi + '-FINE'] = true; }
  });
  stato.pulizieProgramma = applicaPulizie_(stato, sett.map((w) => w.lunedi), false);
  const ev = eventiSettimane_(sett, true);
  Object.keys(ev.sostituite).forEach((a) => { if (stato.nessunaTolte && stato.nessunaTolte[a]) return; stato.nessuna[a] = true; });
  delete stato.eventi; delete stato.eventiTolti;
  const adunanze = adunanzeReparti_(cal, sett, stato.nessuna);
  const pInc = abilitazioniReparti_();
  const inTurno = {}; pInc.forEach((x) => { inTurno[x.persona_id] = true; });

  // Assenze dal sondaggio (chiave adunanza = lunedì-INFRA / lunedì-FINE, la stessa della turnazione)
  const rd = risposteDelMese_(mese, 'adunanze');
  const sondaggio = {}, risposto = {}, mancano = [];
  Object.keys(rd.risposte).forEach((id) => { risposto[id] = rd.risposte[id].quando; rd.risposte[id].r.assenze.forEach((a) => { if (adunanze.some((x) => x.id === a)) sondaggio[id + '|' + a] = true; }); });
  Object.keys(rd.previsti).forEach((id) => { if (inTurno[id] && !risposto[id]) mancano.push(id); });

  // Storico: i mesi prima salvati nel portale, più quello importato dall'artefatto
  const primo = sett.length ? sett[0].lunedi : mese + '-01';
  let storico = [], adPrima = [];
  const imp = leggiImpostazione_('reparti:storico', null);
  if (imp) {
    storico = scompatta_(imp.t).filter((t) => t.settimana_id < primo);
    adPrima = String(imp.a || '').split(';').filter(Boolean).map((x) => { const [id, data] = x.split('|'); return { id: id, settimana_id: id.slice(0, 10), tipo: /INFRA$/.test(id) ? 'INFRA' : 'FINE', data: data, nessuna: false }; });
  }
  for (let i = 3; i >= 1; i--) {
    const m = meseDopo_(mese, -i);
    const x = leggiImpostazione_('reparti:' + m, null);
    if (!x) continue;
    const t = scompatta_(x.turni);
    const sw = {}; t.forEach((y) => { sw[y.settimana_id] = true; });
    storico = storico.filter((y) => !sw[y.settimana_id]).concat(t);
    adunanzeReparti_(cal, settimane_(cal, m), x.nessuna || {}).forEach((a) => { if (!adPrima.some((b) => b.id === a.id)) adPrima.push(a); });
  }
  // I coordinatori delle pulizie contano nell'equità come gli altri turni, adunanza per adunanza: si leggono dal Programma pulizie
  storico = storico.filter((t) => t.incarico_id !== 'PUL_COORD');
  adPrima.forEach((a) => {
    if (a.nessuna || a.settimana_id >= primo) return;
    const c = idPersona_(pulA_(puliziaSettimana_(a.settimana_id, false), 'c', a.tipo === 'INFRA' ? 'I' : 'F'));
    if (c) storico.push({ settimana_id: a.settimana_id, adunanza_id: a.id, incarico_id: 'PUL_COORD', posizione: 1, persona_id: c });
  });
  const prima = piu_(primo, -7);
  const settimanaPrima = storico.some((t) => t.settimana_id === prima) ? { id: prima, lunedi: prima } : null;

  const pr = partiProgrammi_(mese);
  const servono = {}; Object.keys(inTurno).forEach((id) => { servono[id] = true; });
  stato.turni.forEach((t) => { servono[t.persona_id] = true; });
  Object.keys(stato.generali).forEach((s) => { const g = stato.generali[s]; if (g.coord) servono[g.coord] = true; if (g.ref) servono[g.ref] = true; });
  Object.keys(stato.pulizieCambi || {}).forEach((a) => { const x = stato.pulizieCambi[a]; if (x.c) servono[x.c] = true; if (x.r) servono[x.r] = true; });
  const abPul = {}; pInc.forEach((x) => { if (/^PUL_/.test(x.incarico_id)) (abPul[x.persona_id] = abPul[x.persona_id] || {})[x.incarico_id] = true; });
  const fratelliPulizie = persone_().filter((p) => p.sesso === 'Uomo').map((p) => ({ id: p.id, nome: p.n, cognome: p.cognome, gruppo: p.gruppo || '',
    coord: !!(abPul[p.id] && abPul[p.id].PUL_COORD), ref: !!(abPul[p.id] && abPul[p.id].PUL_REF) }));
  fratelliPulizie.forEach((p) => { servono[p.id] = true; });
  const lista = persone_().filter((p) => servono[p.id]);
  const sg = sigle_(lista);
  return {
    mese: mese, nomeMese: nomeMese_(mese), oggi: oggi_(),
    settimane: sett.map((w) => ({ id: w.lunedi, lunedi: w.lunedi })),
    adunanze: adunanze,
    orari: { infra: orarioTesto_(cal, sett, 'infra'), fs: orarioTesto_(cal, sett, 'fs') },
    persone: lista.map((p) => ({ id: p.id, sigla: sg[p.id], nome: p.n, cognome: p.cognome, gruppo: p.gruppo })),
    pInc: pInc, sondaggio: sondaggio, risposto: risposto, mancano: mancano,
    parti: pr.parti, partiIgnote: pr.ignote, partiErrore: pr.errore,
    storico: storico, settimanaPrima: settimanaPrima, adunanzePrima: settimanaPrima ? adPrima.filter((a) => a.settimana_id === prima) : [],
    gruppiPulizie: LISTE[8], stato: stato, eventi: ev.eventi, colori: coloriMese_(mese), fratelliPulizie: fratelliPulizie, puoPulizie: puoPulizie_(richiedi_(k)),
  };
}
function orarioTesto_(cal, sett, q) {
  const G = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const p = periodo_(cal, sett.length ? sett[0].lunedi : oggi_());
  return G[p[q].g] + (p[q].ora ? ' ' + p[q].ora : '');
}

/** Badge degli uscieri: misura (mm) e copie per compito. Senza v legge, con v salva. */
function rep_badge(k, v) {
  richiediAmbito_(k, 'reparti');
  if (!v) return leggiImpostazione_('badge:uscieri', null);
  const n = (x, a, b) => Math.min(b, Math.max(a, Number(x) || 0)), c = v.n || {};
  const d = { w: n(v.w, 40, 190), h: n(v.h, 25, 270), n: {} };
  ['COORD', 'ING', 'AUD', 'PAR', 'AV_POD', 'AV_MIC', 'AV_MIX', 'AV_PC'].forEach((x) => { if (x in c) d.n[x] = Math.round(n(c[x], 0, 20)); });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { scriviImpostazione_('badge:uscieri', d); } finally { lock.releaseLock(); }
  return d;
}
/** Salva la turnazione del mese (la pagina manda tutto lo stato, che resta piccolo). */
function salvaReparti(k, mese, stato) {
  const io = richiediAmbito_(k, 'reparti');
  if (!/^\d{4}-\d{2}$/.test(mese || '')) throw new Error('Mese non valido.');
  const ids = {}; persone_().forEach((p) => { ids[p.id] = true; });
  const pulito = {
    turni: compatta_((stato.turni || []).filter((t) => ids[t.persona_id])),
    assenze: stato.assenze || {}, periodi: (stato.periodi || []).filter((x) => x && ids[x.persona_id] && x.dal),
    gruppi: stato.gruppi || {}, generali: stato.generali || {}, nessuna: stato.nessuna || {}, nessunaTolte: stato.nessunaTolte || {},
    togli: stato.togli || {}, importato: stato.importato || '', compatto: 1,
  };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { scriviImpostazione_('reparti:' + mese, pulito); } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'reparti', 'turnazione reparti di ' + nomeMese_(mese) + ' modificata');
  return { ok: true, quando: Utilities.formatDate(new Date(), 'Europe/Rome', 'HH:mm') };
}
/** Nel Registro una riga per persona e argomento ogni ora, non una a ogni salvataggio. */
function registroUnaVolta_(io, azione, cosa) {
  const c = CacheService.getScriptCache(), ck = 'reg:' + io.id + ':' + cosa;
  if (c.get(ck)) return;
  try { c.put(ck, '1', 3600); } catch (e) {}
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, azione, cosa]);
}

/** Collega un nome scritto nei programmi a una persona dell'anagrafica («Altri modi di scrivere»). Solo Luca. */
function aggiungiAlias(k, id, testo) {
  const io = richiedi_(k, true);
  testo = String(testo || '').trim();
  if (!testo) throw new Error('Nome vuoto.');
  const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
  const riga = rigaDi_(sh, id);
  if (!riga) throw new Error('Persona non trovata.');
  const prima = String(sh.getRange(riga, C.alias).getValue() || '');
  const lista = prima.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
  if (lista.map(chiaveNome_).indexOf(chiaveNome_(testo)) < 0) lista.push(testo);
  sh.getRange(riga, C.alias).setValue(lista.join(', '));
  dimentica_(FOGLIO);
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'modifica', sh.getRange(riga, C.nome).getValue() + ' · Altri modi di scrivere: ' + lista.join(', ')]);
  return true;
}


/* ═════════════════════════ Programma comitive ═════════════════════════ */

function colonnaComitive_() {
  return struttura_(SpreadsheetApp.getActive().getSheetByName(FOGLIO)).find((x) => x.tipo === 'check' && /comitive/i.test(x.sezione) && /congregazione/i.test(x.titolo));
}
/** Dal programma delle comitive: cambiare giorno/ora/luogo di una comitiva (solo quella settimana o da lì in poi),
 * annullarla, ripristinarla, aggiungerne una. Tutto finisce nelle variazioni del Calendario (la fonte unica):
 * sondaggio, programma, bacheca e avvisi lo vedono da soli.
 * d = { azione: 'cambia'|'annulla'|'ripristina'|'aggiungi'|'togli', data, ora, luogo, motivo, seguenti } */
function cambiaComitiva(k, mese, chiave, d) {
  const io = richiediAmbito_(k, 'comitive');
  d = d || {};
  const ora = String(d.ora || '').trim(), luogo = String(d.luogo || '').trim().slice(0, 60), motivo = String(d.motivo || '').trim().slice(0, 80);
  if (ora && !/^\d{1,2}:\d{2}$/.test(ora)) throw new Error('Orario non valido (es. 17:45).');
  if (d.data && !/^\d{4}-\d{2}-\d{2}$/.test(String(d.data))) throw new Error('Giorno non valido.');
  const adesso = new Date().toISOString();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
    cal.variazioni = cal.variazioni || [];
    const giorno0 = String(chiave || '').split('|')[0], ora0 = String(chiave || '').split('|')[1] || '';
    if (d.azione === 'cambia') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(giorno0)) throw new Error('Comitiva non valida.');
      const lun = lunediDi_(giorno0);
      if (d.data && lunediDi_(d.data) !== lun) throw new Error('Il giorno deve essere nella stessa settimana.');
      if (d.seguenti) {
        const base = { g: d_(giorno0).getUTCDay(), ora: ora0 };
        cal.variazioni = cal.variazioni.filter((v) => !(v.tipo === 'cambiata' && v.seguenti && v.base && v.base.g === base.g && v.base.ora === base.ora && v.dal >= lun));
        cal.variazioni.push({ tipo: 'cambiata', seguenti: true, dal: lun, base: base, g: d_(d.data || giorno0).getUTCDay(), data: d.data || giorno0, ora: ora, luogo: luogo, motivo: motivo, creata: adesso });
      } else {
        cal.variazioni = cal.variazioni.filter((v) => !(v.tipo === 'cambiata' && !v.seguenti && v.da === chiave));
        cal.variazioni.push({ tipo: 'cambiata', da: chiave, data: d.data || giorno0, ora: ora, luogo: luogo, motivo: motivo, creata: adesso });
      }
    } else if (d.azione === 'annulla') {
      cal.variazioni.push({ tipo: 'annullata', k: chiave, data: d.data || giorno0, ora: ora || ora0, motivo: motivo, creata: adesso });
    } else if (d.azione === 'ripristina') {
      cal.variazioni = cal.variazioni.filter((v) => !(v.tipo === 'annullata' && (v.k === chiave || (!v.k && v.data === (d.data || giorno0) && (!v.ora || v.ora === (ora || ora0))))));
      cal.variazioni = cal.variazioni.filter((v) => !(v.tipo === 'cambiata' && !v.seguenti && v.da === chiave));
    } else if (d.azione === 'aggiungi') {
      if (!d.data || !ora) throw new Error('Per una comitiva in più servono giorno e orario.');
      cal.variazioni.push({ tipo: 'aggiunta', data: d.data, ora: ora, luogo: luogo, motivo: motivo, creata: adesso });
    } else if (d.azione === 'togli') {
      cal.variazioni = cal.variazioni.filter((v) => !(v.tipo === 'aggiunta' && v.data + '|' + v.ora === chiave));
    } else throw new Error('Azione non valida.');
    scriviImpostazione_('calendario', cal);
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'comitive', 'comitive di ' + nomeMese_(mese) + ': cambiato il calendario');
  return comitive(k, mese);
}
function comitive(k, mese) {
  richiediAmbito_(k, 'comitive');
  mese = /^\d{4}-\d{2}$/.test(mese || '') ? mese : prossimoMese_();
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const sett = settimane_(cal, mese);
  const colC = colonnaComitive_();
  const rd = risposteDelMese_(mese, 'comitive');
  const offerte = {}, risposto = {};
  Object.keys(rd.risposte).forEach((id) => { risposto[id] = rd.risposte[id].quando; (rd.risposte[id].r.comitive || []).forEach((c) => { (offerte[c] = offerte[c] || []).push(id); }); });
  const abil = persone_().filter((p) => colC ? p.riga[colC.c - 1] === true : p.nominato);
  const serve = {}; abil.forEach((p) => { serve[p.id] = true; }); Object.keys(offerte).forEach((c) => offerte[c].forEach((id) => { serve[id] = true; }));
  const stato = leggiImpostazione_('comitive:' + mese, null) || {};
  ['assegnati', 'nascoste', 'note', 'domeniche'].forEach((x) => { stato[x] = stato[x] || {}; });
  Object.keys(stato.assegnati).forEach((c) => { if (stato.assegnati[c]) serve[stato.assegnati[c]] = true; });
  const storico = {};
  for (let i = 1; i <= 2; i++) {
    const x = leggiImpostazione_('comitive:' + meseDopo_(mese, -i), null);
    if (x && x.assegnati) Object.keys(x.assegnati).forEach((c) => { const id = x.assegnati[c]; if (id) storico[id] = (storico[id] || 0) + 1; });
  }
  const lista = persone_().filter((p) => serve[p.id]);
  const sg = sigle_(lista);
  return {
    mese: mese, nomeMese: nomeMese_(mese),
    settimane: sett.map((w) => ({ lunedi: w.lunedi, dal: w.dal, al: w.al, speciale: w.speciale, comitive: w.comitive, domenica: w.al,
      adunanze: w.adunanze.map((a) => ({ tipo: a.tipo, data: a.data, ora: a.ora, spostata: !!a.spostata })) })),
    conduttori: lista.map((p) => ({ id: p.id, sigla: sg[p.id], nome: p.n, cognome: p.cognome, gruppo: p.gruppo, abilitato: !!(colC ? p.riga[colC.c - 1] === true : p.nominato) })),
    offerte: offerte, risposto: risposto, previsti: Object.keys(rd.previsti), storico: storico, stato: stato,
    sedi: luoghiComitive_(cal).elenco, luoghi: luoghiComitive_(cal),
    foglio: datiFoglioComitive_(mese, cal), puoTutto: true,
    gruppiImp: impGruppi_() || {}, gruppiMese: leggiImpostazione_('gruppi:' + mese, { unioni: {}, ritocchi: {} }),
    gruppiVecchi: !!((leggiImpostazione_('domeniche:' + mese, null) || {}).righe || []).length && !leggiImpostazione_('gruppi:' + mese, null),
  };
}
/** Le domeniche dei gruppi di un mese: una riga per comitiva { id, data, ora, luogo, gruppi:[nomi], conduttore, esterno, nascosta }. */
function domenicheMese_(mese) {
  // Mesi compilati con il sistema di prima (domeniche:<mese>) restano come sono; dagli altri le comitive nascono dalle impostazioni dei gruppi.
  const vecchie = leggiImpostazione_('domeniche:' + mese, null);
  if (vecchie && (vecchie.righe || []).length && !leggiImpostazione_('gruppi:' + mese, null)) return vecchie.righe;
  const r = righeGruppi_(mese, leggiImpostazione_('calendario', CALENDARIO_BASE_));
  return r || ((vecchie && vecchie.righe) || []);
}
/* ── Comitive dei gruppi di servizio ──
 * Impostazioni (comitive:gruppi), valgono per tutti i mesi: { gruppo: { g: giorno 0-6, ora, luogo, con: gruppo con cui sta di solito } }.
 * Mese (gruppi:<mese>): solo quello che si cambia a mano. unioni = { lunedì: [[gruppi], …] } (chi sta con chi quella settimana);
 * ritocchi = { 'lunedì|Gruppo+Gruppo': { data, ora, luogo, cond, esterno, off } }. Le settimane non toccate seguono le impostazioni.
 * Stessa logica in comitive.js (righeGruppi), per vedere subito i cambi nella pagina. */
function impGruppi_() { return leggiImpostazione_('comitive:gruppi', null); }
function formazioniBase_(gruppi, imp) {
  const fatti = {}, out = [];
  gruppi.forEach((g) => {
    if (fatti[g]) return;
    const f = [g]; fatti[g] = true;
    gruppi.forEach((h) => { if (!fatti[h] && (imp[h].con === g || imp[g].con === h || (imp[g].con && imp[h].con === imp[g].con))) { f.push(h); fatti[h] = true; } });
    out.push(f);
  });
  return out;
}
function righeGruppi_(mese, cal) {
  const imp = impGruppi_();
  if (!imp) return null;
  const gruppi = gruppiServizio_().filter((g) => imp[g] && imp[g].g !== '' && imp[g].g != null);
  const st = leggiImpostazione_('gruppi:' + mese, {}), unioni = st.unioni || {}, ritocchi = st.ritocchi || {};
  const out = [];
  settimane_(cal, mese).forEach((w) => {
    if (w.speciale && w.speciale.comitive === false) return;
    // le unioni della settimana; un gruppo che non c'è (es. attivato dopo) sta da solo
    const forme = unioni[w.lunedi] ? unioni[w.lunedi].map((f) => f.slice()) : formazioniBase_(gruppi, imp);
    gruppi.forEach((g) => { if (!forme.some((f) => f.indexOf(g) >= 0)) forme.push([g]); });
    forme.forEach((f0) => {
      const f = f0.filter((g) => gruppi.indexOf(g) >= 0).sort((a, b) => gruppi.indexOf(a) - gruppi.indexOf(b));
      if (!f.length) return;
      const b = imp[f[0]], k = w.lunedi + '|' + f.join('+'), r = ritocchi[k] || {};
      out.push({ id: k, lun: w.lunedi, data: r.data || piu_(w.lunedi, (Number(b.g) + 6) % 7), ora: r.ora || String(b.ora || ''), luogo: r.luogo != null && r.luogo !== '' ? r.luogo : String(b.luogo || ''),
        gruppi: f, n: 1, conduttore: r.cond || '', esterno: r.esterno || '', nascosta: !!r.off });
    });
  });
  return out.sort((a, b) => (a.data + pad_(a.ora)).localeCompare(b.data + pad_(b.ora)));
}
/** Impostazioni dei gruppi (chi cura le comitive). */
function salvaImpGruppi(k, imp) {
  const io = richiediAmbito_(k, 'comitive');
  const gruppi = gruppiServizio_(), out = {};
  gruppi.forEach((g) => {
    const x = (imp || {})[g]; if (!x) return;
    const giorno = x.g === '' || x.g == null ? '' : Number(x.g);
    out[g] = { g: giorno === '' || (giorno >= 0 && giorno <= 6) ? giorno : '', ora: /^\d{1,2}:\d{2}$/.test(String(x.ora || '')) ? String(x.ora) : '', luogo: pulisciLuogo_(x.luogo),
      con: gruppi.indexOf(x.con) >= 0 && x.con !== g ? x.con : '' };
  });
  scriviImpostazione_('comitive:gruppi', out);
  registroUnaVolta_(io, 'comitive', 'impostazioni delle comitive dei gruppi');
  return out;
}
/** Il mese delle comitive dei gruppi: unioni e ritocchi. Restituisce le righe calcolate. */
function salvaGruppiMese(k, mese, st) {
  const io = richiediAmbito_(k, 'comitive');
  if (!/^\d{4}-\d{2}$/.test(mese || '')) throw new Error('Mese non valido.');
  const gruppi = gruppiServizio_(), data = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');
  const unioni = {}, ritocchi = {};
  Object.keys((st && st.unioni) || {}).forEach((lun) => {
    if (!data(lun)) return;
    unioni[lun] = (st.unioni[lun] || []).map((f) => (f || []).filter((g) => gruppi.indexOf(g) >= 0)).filter((f) => f.length);
  });
  Object.keys((st && st.ritocchi) || {}).forEach((kk) => {
    const r = st.ritocchi[kk] || {}, x = {};
    if (data(r.data)) x.data = r.data;
    if (/^\d{1,2}:\d{2}$/.test(String(r.ora || ''))) x.ora = r.ora;
    if (String(r.luogo || '').trim()) x.luogo = pulisciLuogo_(r.luogo);
    if (r.cond) x.cond = String(r.cond).slice(0, 20);
    if (String(r.esterno || '').trim()) x.esterno = String(r.esterno).trim().slice(0, 60);
    if (r.off) x.off = true;
    if (Object.keys(x).length) ritocchi[kk] = x;
  });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    scriviImpostazione_('gruppi:' + mese, { unioni: unioni, ritocchi: ritocchi });
    registroUnaVolta_(io, 'comitive', 'comitive dei gruppi di ' + nomeMese_(mese));
  } finally { lock.releaseLock(); }
  return { righe: domenicheMese_(mese) };
}
/** I gruppi di servizio, dall'anagrafica (colonna Gruppo), in ordine. */
function gruppiServizio_() {
  return persone_().map((p) => p.gruppo).filter((g, i, a) => g && a.indexOf(g) === i).sort((a, b) => a.localeCompare(b, 'it', { numeric: true }));
}
/** Quello che serve al foglio comitive (come in Congregation Manager) oltre al programma: colonne, gruppi, domeniche, piè di pagina, fratelli. */
function datiFoglioComitive_(mese, cal, domeniche) {
  cal = cal || leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const fratelli = proclamatori_().filter((p) => p.sesso === 'Uomo').map((p) => ({ id: p.id, nome: p.n, cognome: p.cognome, gruppo: p.gruppo }))
    .sort((a, b) => (a.cognome + a.nome).localeCompare(b.cognome + b.nome, 'it'));
  const lun = lunediDel_(mese), off = (g) => (g + 6) % 7;
  const delMese = (cal.comitive || []).filter((c) => lun.some((l) => comitivaValida_(c, piu_(l, off(Number(c.g))))));
  return { colonne: delMese.map((c, i) => ({ id: 'c' + i, giorno: Number(c.g) === 0 ? 7 : Number(c.g), ora: String(c.ora || ''), luogo: String(c.luogo || ''), etichette: etichetteDi_(cal, c) })),
    gruppi: gruppiServizio_(), domeniche: domeniche || domenicheMese_(mese), piede: leggiImpostazione_('comitive:piede', {}), fratelli: fratelli,
    servizio: sorveglianteServizio_(),
    cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia') };
}
/** Sorvegliante del servizio e suoi assistenti, dall'anagrafica (Ruoli e gruppi → «Sorvegliante del servizio»): una sola fonte
 *  per il piè di pagina del foglio comitive. Nomi come «P. Guerrazzi»; più assistenti separati da virgola. */
function sorveglianteServizio_() {
  const x = strutturaMemo_().find((c) => c.tipoRuolo === 'anziani' && c.titolo === 'Sorvegliante del servizio');
  if (!x) return { sorvegliante: '', assistenti: '' };
  const breve = (p) => ((p.n || '').trim() ? p.n.trim().charAt(0).toUpperCase() + '. ' : '') + p.cognome;
  const chi = (v) => persone_().filter((p) => String(p.riga[x.c - 1] || '') === v).sort(perCognome_).map(breve).join(', ');
  return { sorvegliante: chi('Incaricato'), assistenti: chi('Assistente') };
}
/** Il gruppo di cui questa persona è sorvegliante o assistente (colonna «Gruppo di servizio» dei ruoli), oppure ''. */
function gruppoGuidato_(io) {
  const p = persone_().find((x) => x.id === io.id);
  if (!p || !p.gruppo) return '';
  const r = ruoliReparto_(p);
  return r['Gruppo di servizio'] ? p.gruppo : '';
}
/** Una comitiva dei gruppi salvata da sola (sotto chiave, così chi compila contemporaneamente non si sovrascrive).
 *  Si tiene in qualsiasi giorno della settimana (il nome «domeniche» resta per i dati già salvati).
 *  Le compila solo chi ha l'ambito Comitive: i sorveglianti dei gruppi le vedono nel programma pubblicato. */
function salvaDomenica(k, mese, riga, togli) {
  const io = richiedi_(k);
  if (!/^\d{4}-\d{2}$/.test(mese || '')) throw new Error('Mese non valido.');
  const tutto = haAmbito_(io, 'comitive'), mio = '';
  if (!tutto) throw new Error('Le comitive dei gruppi le compila chi cura il programma delle comitive.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const righe = domenicheMese_(mese);
    const i = righe.findIndex((r) => r.id === riga.id), prima = i >= 0 ? righe[i] : null;
    if (!tutto) {
      const gp = prima ? prima.gruppi : [], gn = togli ? [] : (riga.gruppi || []);
      const cambiati = gp.filter((g) => gn.indexOf(g) < 0).concat(gn.filter((g) => gp.indexOf(g) < 0));
      if ((prima && gp.indexOf(mio) < 0) || cambiati.some((g) => g !== mio) || (togli && gp.some((g) => g !== mio)) || (!prima && gn.join() !== mio))
        throw new Error('Puoi modificare solo le comitive del gruppo ' + mio + '.');
    }
    if (togli) { if (i >= 0) righe.splice(i, 1); }
    else {
      const pulita = { id: String(riga.id || ('d' + Date.now().toString(36))), data: String(riga.data), ora: String(riga.ora || ''), luogo: String(riga.luogo || ''),
        gruppi: (riga.gruppi || []).map(String), n: Number(riga.n) || 1, conduttore: String(riga.conduttore || ''), esterno: String(riga.esterno || '').slice(0, 60), nascosta: !!riga.nascosta };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(pulita.data)) throw new Error('Data non valida.');
      if (i >= 0) righe[i] = pulita; else righe.push(pulita);
    }
    righe.sort((a, b) => (a.data + a.ora + a.n).localeCompare(b.data + b.ora + b.n));
    scriviImpostazione_('domeniche:' + mese, { righe: righe });
    registroUnaVolta_(io, 'domeniche', 'domeniche dei gruppi di ' + nomeMese_(mese) + ' modificate');
    return righe;
  } finally { lock.releaseLock(); }
}
/** Il sorvegliante o l'assistente di un gruppo: le domeniche del mese, per compilare quelle del suo gruppo. */
function domenicheGruppo(k, mese) {
  const io = richiedi_(k), mio = '';
  if (!haAmbito_(io, 'comitive')) throw new Error('Le comitive dei gruppi le compila chi cura il programma delle comitive.');
  mese = /^\d{4}-\d{2}$/.test(mese || '') ? mese : prossimoMese_();
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  return { mese: mese, nomeMese: nomeMese_(mese), gruppo: mio, settimane: settimane_(cal, mese).map((w) => ({ lunedi: w.lunedi, domenica: w.al })),
    foglio: datiFoglioComitive_(mese, cal), sedi: luoghiComitive_(cal).elenco, luoghi: luoghiComitive_(cal) };
}
/* ── Luoghi delle comitive: un solo elenco, ogni luogo scritto sempre allo stesso modo ── */
const pulisciLuogo_ = (x) => {
  const t = String(x || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return t === t.toLowerCase() ? t.replace(/(^|\s)\S/g, (m) => m.toUpperCase()).replace(/ (Del|Della|Dei|Di|Da|E|Al|Alla|In) /g, (m) => m.toLowerCase()) : t; // «casa ricciardi» → «Casa Ricciardi»
};
/** { elenco, fissi, predefiniti }: i luoghi delle comitive di congregazione (Calendario) sono fissi; gli altri si aggiungono
 *  dal programma («+ Nuovo luogo…»). predefiniti = { gruppo: luogo } precompila le domeniche di quel gruppo. */
function luoghiComitive_(cal) {
  const L = leggiImpostazione_('comitive:luoghi', {}), elenco = [], fissi = [];
  const metti = (a, x) => { x = pulisciLuogo_(x); if (x && !a.some((y) => y.toLowerCase() === x.toLowerCase())) a.push(x); };
  (cal.comitive || []).forEach((c) => { metti(fissi, c.luogo); metti(elenco, c.luogo); });
  (L.elenco || []).forEach((x) => metti(elenco, x));
  const ig = impGruppi_() || {}; Object.keys(ig).forEach((g) => metti(elenco, ig[g].luogo));
  const predefiniti = {};
  Object.keys(L.predefiniti || {}).forEach((g) => { const x = elenco.find((y) => y.toLowerCase() === pulisciLuogo_(L.predefiniti[g]).toLowerCase()); if (x) predefiniti[g] = x; });
  return { elenco: elenco, fissi: fissi, predefiniti: predefiniti };
}
/** «+ Nuovo luogo…» dal programma: chi cura le comitive o chi compila le domeniche del suo gruppo. Se esiste già (anche con
 *  maiuscole o spazi diversi) non lo duplica. Restituisce l'elenco aggiornato e il nome come è scritto nell'elenco. */
function aggiungiLuogo(k, nome) {
  const io = richiedi_(k);
  if (!haAmbito_(io, 'comitive')) throw new Error('Non puoi aggiungere luoghi.');
  nome = pulisciLuogo_(nome);
  if (!nome) throw new Error('Scrivi il nome del luogo.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), L = leggiImpostazione_('comitive:luoghi', {});
    const gia = luoghiComitive_(cal).elenco.find((y) => y.toLowerCase() === nome.toLowerCase());
    if (!gia) { L.elenco = (L.elenco || []).concat([nome]); scriviImpostazione_('comitive:luoghi', L); registroUnaVolta_(io, 'comitive', 'luogo delle comitive aggiunto: ' + nome); }
    return Object.assign(luoghiComitive_(cal), { scelto: gia || nome });
  } finally { lock.releaseLock(); }
}
/** Elenco dei luoghi e luogo predefinito dei gruppi (chi cura le comitive). I luoghi del Calendario restano sempre. */
function salvaLuoghi(k, d) {
  const io = richiediAmbito_(k, 'comitive');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), fissi = luoghiComitive_(cal).fissi.map((x) => x.toLowerCase());
    const elenco = [];
    ((d && d.elenco) || []).forEach((x) => { x = pulisciLuogo_(x); if (x && fissi.indexOf(x.toLowerCase()) < 0 && !elenco.some((y) => y.toLowerCase() === x.toLowerCase())) elenco.push(x); });
    const predefiniti = {}, gruppi = gruppiServizio_();
    Object.keys((d && d.predefiniti) || {}).forEach((g) => { const x = pulisciLuogo_(d.predefiniti[g]); if (x && gruppi.indexOf(g) >= 0) predefiniti[g] = x; });
    scriviImpostazione_('comitive:luoghi', { elenco: elenco, predefiniti: predefiniti });
    registroUnaVolta_(io, 'comitive', 'luoghi delle comitive');
    return luoghiComitive_(cal);
  } finally { lock.releaseLock(); }
}
/** Piè di pagina del foglio comitive (per tutti i mesi). */
function salvaPiedeComitive(k, piede) {
  const io = richiediAmbito_(k, 'comitive');
  const out = {}; ['titolo', 'sotto', 'centro', 'codice'].forEach((x) => { if (piede && String(piede[x] || '').trim()) out[x] = String(piede[x]).trim().slice(0, 120); });
  out.nascosti = ((piede && piede.nascosti) || []).filter((x) => ['titolo', 'sotto', 'centro', 'codice'].indexOf(x) >= 0);
  scriviImpostazione_('comitive:piede', out);
  registroUnaVolta_(io, 'comitive', 'piè di pagina del foglio comitive');
  return out;
}
function salvaComitive(k, mese, stato) {
  const io = richiediAmbito_(k, 'comitive');
  if (!/^\d{4}-\d{2}$/.test(mese || '')) throw new Error('Mese non valido.');
  const ids = {}; persone_().forEach((p) => { ids[p.id] = true; });
  const ass = {}; Object.keys(stato.assegnati || {}).forEach((c) => { if (ids[stato.assegnati[c]]) ass[c] = stato.assegnati[c]; });
  const imp = stato.impostazioni || {};
  const pulito = { assegnati: ass, nascoste: stato.nascoste || {}, note: stato.note || {}, domeniche: stato.domeniche || {},
    impostazioni: { sorvegliante: String(imp.sorvegliante || '').slice(0, 80), assistenti: String(imp.assistenti || '').slice(0, 120), domeniche: String(imp.domeniche || '').slice(0, 80), layout: imp.layout || {},
      impaginazione: ['riquadri', 'gruppiSett', 'settimane'].indexOf(imp.impaginazione) >= 0 ? imp.impaginazione : '' } };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { scriviImpostazione_('comitive:' + mese, pulito); } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'comitive', 'programma comitive di ' + nomeMese_(mese) + ' modificato');
  return { ok: true, quando: Utilities.formatDate(new Date(), 'Europe/Rome', 'HH:mm') };
}

/** Da eseguire una volta dall'editor dopo questo aggiornamento: chiede a Google i permessi nuovi
 *  (leggere il Foglio «Programmi adunanze» e la guida su GitHub). Non modifica niente. */
function autorizza() {
  soloProprietario_();
  const id = leggiImpostazione_('foglioProgrammi', '');
  if (id) SpreadsheetApp.openById(id).getName();
  const ide = leggiImpostazione_('foglioEspositori', '');
  if (ide) SpreadsheetApp.openById(ide).getName();
  UrlFetchApp.fetch(REPO + 'README.md', { muteHttpExceptions: true });
  DriveApp.getRootFolder().getName();
  PropertiesService.getUserProperties().getProperty('TELEGRAM_CHAT');
  return 'Permessi a posto.';
}


/* ═════════════════════════ Programmi adunanze dentro il portale ═════════════════════════
 * La pagina è quella di sempre (dist/app.js su GitHub), aperta dentro il portale. I dati restano nel Foglio
 * «Programmi adunanze – dati» (chiave foglioProgrammi in Impostazioni): il portale lo apre come Luca, quindi il Foglio
 * non va più condiviso con chi compila. Chi ha l'ambito «inf» compila l'infrasettimanale, «fs» il fine settimana. */

function foglioProgrammi_() {
  const id = leggiImpostazione_('foglioProgrammi', '');
  if (!id) throw new Error('Manca il collegamento al Foglio «Programmi adunanze».');
  return SpreadsheetApp.openById(id);
}
function ruoloProgrammi_(io) {
  if (io.tutto) return 'tutto';
  const i = io.ambiti.indexOf('inf') >= 0, f = io.ambiti.indexOf('fs') >= 0;
  if (i && f) return 'tutto';
  if (i) return 'inf';
  if (f) return 'fs';
  throw new Error('Non hai il permesso per i programmi delle adunanze.');
}
function coppie_(sh) {
  const out = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach((r) => { if (r[0]) out[String(r[0])] = testoCella_(r[1]); });
  return out;
}
/** Il valore di una cella come testo: il Foglio trasforma da solo «2026-11-20» in una data, qui torna «2026-11-20». */
function testoCella_(v) {
  if (!(v instanceof Date)) return String(v);
  const tz = Session.getScriptTimeZone() || 'Europe/Rome';
  return Utilities.formatDate(v, tz, Utilities.formatDate(v, tz, 'HH:mm') === '00:00' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
}
/** Eventi delle settimane (assemblea, congresso, Commemorazione): li scrive chi compila i Programmi adunanze
 * (chiave «<lunedì>-inf:evento» / «-fs:evento», con la foto del programma); se lì non c'è, quello del Calendario.
 * La turnazione e la bacheca li leggono da qui ogni volta: nessuna copia. */
function eventiSettimane_(sett, conFoto) {
  let val = {};
  try { val = coppie_(foglioProgrammi_().getSheetByName('Programma')); } catch (e) {}
  const eventi = {}, sostituite = {};
  sett.forEach((w) => {
    const lun = w.lunedi, parti = [];
    [['inf', 'INFRA'], ['fs', 'FINE']].forEach(([t, T]) => {
      const v = val[lun + '-' + t + ':evento'];
      if (!v) return;
      try {
        const x = JSON.parse(v);
        // l'adunanza speciale non sostituisce l'adunanza: c'è, con giorno e orario del Calendario (reparti compresi)
        if (x && x.tipo === 'Adunanza speciale') return;
        parti.push(x); sostituite[lun + '-' + T] = true;
      } catch (e) {}
    });
    if (!parti.length && w.speciale) parti.push({ tipo: w.speciale.nome, luogo: w.speciale.luogo || '' });
    if (!parti.length) return;
    const primo = (f) => { for (const x of parti) if (x && x[f]) return String(x[f]); return ''; };
    const e = { tipo: primo('tipo') || 'Evento', tema: primo('tema'), luogo: primo('luogo'), indirizzo: primo('indirizzo'), orario: primo('orario'), nota: primo('nota') };
    const fotoId = primo('fotoId');
    if (conFoto && fotoId) {
      try {
        const b = DriveApp.getFileById(fotoId).getBlob(), by = b.getBytes();
        if (by.length < 2500000) e.foto = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(by);
      } catch (x) {}
    }
    eventi[lun] = e;
  });
  return { eventi: eventi, sostituite: sostituite };
}
/** Colori del mese dalla guida (infrasettimanale) e dalla Torre di Guardia (fine settimana): dati/AAAA-MM.json → stile.colori. */
function coloriMese_(mese) {
  const c = CacheService.getScriptCache(), key = 'colori:' + mese, t = c.get(key);
  if (t) return JSON.parse(t);
  let out = { infra: '', fine: '' };
  try {
    const r = UrlFetchApp.fetch(REPO + 'dati/' + mese + '.json', { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) { const k = (JSON.parse(r.getContentText()).stile || {}).colori || {}; out = { infra: k.infra || '', fine: k.fine || '' }; }
  } catch (e) {}
  try { c.put(key, JSON.stringify(out), 3600); } catch (e) {}
  return out;
}
/** Podio di ogni adunanza («2026-12-08|INFRA» → nome), dalla Turnazione reparti del portale. */
function podioPortale_() {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const nomi = {}; persone_().forEach((p) => { nomi[p.id] = (p.n + ' ' + p.cognome).trim(); });
  const out = {};
  [-1, 0, 1, 2].forEach((n) => {
    const m = meseDopo_(oggi_().slice(0, 7), n);
    const x = leggiImpostazione_('reparti:' + m, null);
    if (!x) return;
    const ads = adunanzeReparti_(cal, settimane_(cal, m), x.nessuna || {});
    scompatta_(x.turni).forEach((t) => {
      if (t.incarico_id !== 'AV_POD' || !t.adunanza_id) return;
      const a = ads.find((y) => y.id === t.adunanza_id);
      if (a && nomi[t.persona_id]) { out[a.data + '|' + a.tipo] = nomi[t.persona_id]; out[t.adunanza_id] = nomi[t.persona_id]; }
    });
  });
  return out;
}
/** Il podio anche con le date scritte nel programma (se il giorno di un'adunanza è cambiato solo lì). */
function podioPerProgramma_(valori) {
  const pod = podioPortale_();
  Object.keys(valori).forEach((k) => {
    const m = /^(\d{4}-\d{2}-\d{2})-(inf|fs):quando$/.exec(k);
    if (!m) return;
    const id = m[1] + (m[2] === 'inf' ? '-INFRA' : '-FINE'), data = String(valori[k]).slice(0, 10);
    if (pod[id] && !pod[data + '|' + (m[2] === 'inf' ? 'INFRA' : 'FINE')]) pod[data + '|' + (m[2] === 'inf' ? 'INFRA' : 'FINE')] = pod[id];
  });
  Object.keys(pod).forEach((x) => { if (x.indexOf('|') < 0) delete pod[x]; });
  return pod;
}
function pa_stato(k) {
  const io = richiedi_(k);
  const ruolo = ruoloProgrammi_(io);
  const ss = foglioProgrammi_();
  const valori = valoriProgramma_(ss);
  const p = persone_().find((x) => x.id === io.id) || {};
  const conReparti = !!(io.tutto || p.nominato);
  return { email: io.nome, ruolo: ruolo, impostazioni: coppie_(ss.getSheetByName('Impostazioni')), valori: valori, podio: podioPerProgramma_(valori), persone: personeProgrammi_(ruolo),
    conReparti: conReparti, reparti: conReparti ? repartiPerProgramma_(false) : {}, senzaWA: true, bloccati: bloccatiDiscorsi_(), suggerimenti: suggerimentiSicuri_(ss), disponibilita: disponibilitaProgrammi_(), cal: (io.tutto && migraDateProgramma_(valori), calendarioProgramma_()) };
}
function suggerimentiSicuri_(ss) { try { return suggerimentiProgrammi_(coppie_(ss.getSheetByName('Programma'))); } catch (e) { return {}; } }
function pa_salva(k, chiave, valore, info) {
  const io = richiedi_(k);
  const ruolo = ruoloProgrammi_(io);
  chiave = String(chiave);
  const fine = /-fs[-:]/.test(chiave);
  const ok = ruolo === 'tutto' || (ruolo === 'fs' && fine) || (ruolo === 'inf' && !fine && /-inf[-:]/.test(chiave));
  if (!ok) throw new Error('Non puoi modificare questa parte');
  if (valoriDiscorsi_()[chiave] !== undefined) throw new Error('Questo dato viene da «Appuntamenti discorsi pubblici»: si cambia lì.');
  // Dizionario: nei campi dei nomi il Foglio conserva il codice della persona (F001), mai il nome
  if (valore && CAMPO_NOME_.test(chiave)) valore = codiceDaNome_(String(valore));
  // Blocco: chi ha detto che non ci sarà (sondaggio, assenze della turnazione) non si può mettere in programma
  if (valore && CAMPO_NOME_.test(chiave) && chiave.indexOf('~prima') < 0 && assenteAllAdunanza_(chiave, valore)) {
    const p = persone_().find((x) => x.id === valore);
    throw new Error((p ? nomePersona_(p) : 'Questa persona') + ' ha detto che non ci sarà a questa adunanza. Scegli un\'altra persona.');
  }
  if (valore && info && info.abil && idPersonaValido_(valore)) segnalaNonAbilitato_(io, valore, String(info.abil), String(info.parte || chiave));
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = foglioProgrammi_().getSheetByName('Programma');
    // Conduttore della Torre di Guardia cambiato dopo l'adunanza: resta anche chi era in programma (previsto ed effettivo)
    const lun = settimanaConduttore_(chiave);
    if (lun && (dateFine_()[lun] || '9999') < oggi_()) {
      const val = coppie_(sh), previsto = val[chiave] || predefinitiConduttore_(val)[chiave] || '', gia = val[chiave + '~prima'];
      if (valore && gia && gia === valore) scriviProgramma_(sh, chiave + '~prima', '', io);
      else if (valore && !gia && previsto && previsto !== valore) scriviProgramma_(sh, chiave + '~prima', previsto, io);
    }
    scriviProgramma_(sh, chiave, valore, io);
  } finally { lock.releaseLock(); }
  if (!/^diag/.test(chiave)) registroUnaVolta_(io, 'programmi', 'programma ' + (fine ? 'del fine settimana' : 'infrasettimanale') + ' modificato');
  return true;
}
function scriviProgramma_(sh, chiave, valore, io) {
  const trovata = sh.getRange('A:A').createTextFinder(chiave).matchEntireCell(true).findNext();
  if (!valore) { if (trovata) sh.deleteRow(trovata.getRow()); }
  else if (trovata) sh.getRange(trovata.getRow(), 2, 1, 3).setValues([[valore, io.nome, new Date()]]);
  else sh.appendRow([chiave, valore, io.nome, new Date()]);
}
function cartellaProgrammi_(chiave, nome) {
  const ss = foglioProgrammi_(), imp = ss.getSheetByName('Impostazioni');
  const v = coppie_(imp)[chiave];
  if (v) return DriveApp.getFolderById(v);
  const file = DriveApp.getFileById(ss.getId());
  const padre = file.getParents().hasNext() ? file.getParents().next() : DriveApp.getRootFolder();
  const c = padre.createFolder(nome);
  imp.appendRow([chiave, c.getId(), 'Cartella (non cambiare)']);
  return c;
}
function pa_caricaFoto(k, base64, nome) {
  ruoloProgrammi_(richiedi_(k));
  return cartellaProgrammi_('cartellaFoto', 'Programmi adunanze – foto').createFile(Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', nome || 'programma.jpg')).getId();
}
function pa_caricaImmagine(k, base64, nome) {
  ruoloProgrammi_(richiedi_(k));
  return cartellaProgrammi_('cartellaImmagini', 'Programmi adunanze – immagini WhatsApp').createFile(Utilities.newBlob(Utilities.base64Decode(base64), 'image/png', nome || 'immagine.png')).getId();
}
/** Restituisce una foto o un'immagine del portale. Il portale gira con l'account di Luca: per questo accetta SOLO
 *  immagini che stanno nelle due cartelle del portale (foto dei programmi e immagini WhatsApp), mai altri file del Drive. */
function pa_foto(k, id) {
  richiedi_(k);
  id = String(id || '');
  if (!/^[\w-]{20,80}$/.test(id)) throw new Error('Immagine non valida.');
  const cartelle = coppie_(foglioProgrammi_().getSheetByName('Impostazioni'));
  const ammesse = [cartelle.cartellaFoto, cartelle.cartellaImmagini].filter(Boolean).map(String);
  let file;
  try { file = DriveApp.getFileById(id); } catch (e) { throw new Error('Immagine non trovata.'); }
  const padri = file.getParents();
  let dentro = false;
  while (padri.hasNext()) if (ammesse.indexOf(padri.next().getId()) >= 0) { dentro = true; break; }
  const blob = file.getBlob();
  if (!dentro || !/^image\//.test(String(blob.getContentType()))) throw new Error('Immagine non disponibile.');
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

/* ── Invii su Telegram (solo Luca): le immagini confermate di presidente e audio/video, qualche giorno prima ──
 * Le chiavi stanno nelle proprietà utente del proprietario: le legge solo lo script, mai la pagina. */
function riservate(k) {
  richiedi_(k, true);
  const p = PropertiesService.getUserProperties().getProperties();
  const m = (x) => (p[x] ? '••••' + String(p[x]).slice(-4) : '');
  return { TELEGRAM_TOKEN: m('TELEGRAM_TOKEN'), TELEGRAM_CHAT: m('TELEGRAM_CHAT'), avvisi: avvisiImpostati_(),
    attivo: ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'inviiWhatsApp') };
}
function salvaRiservate(k, d) {
  const io = richiedi_(k, true);
  const p = PropertiesService.getUserProperties();
  ['TELEGRAM_TOKEN', 'TELEGRAM_CHAT'].forEach((x) => { if (d[x]) p.setProperty(x, String(d[x]).trim()); });
  if (d.avvisi) {
    const a = avvisiImpostati_();
    Object.keys(a).forEach((x) => {
      const n = d.avvisi[x] || {};
      if (typeof n.on === 'boolean') a[x].on = n.on;
      if (n.ora && /^\d{1,2}:\d{2}$/.test(n.ora)) a[x].ora = n.ora;
      if (n.giorni && Number(n.giorni) > 0 && Number(n.giorni) < 60) a[x].giorni = Number(n.giorni);
    });
    p.setProperty('AVVISI', JSON.stringify(a));
  }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'riservate', 'impostazioni Telegram aggiornate']);
  return riservate(k);
}
function attivaInvii(k, acceso) {
  const io = richiedi_(k, true);
  ScriptApp.getProjectTriggers().forEach((t) => { if (t.getHandlerFunction() === 'inviiWhatsApp') ScriptApp.deleteTrigger(t); });
  if (acceso !== false) {
    ScriptApp.newTrigger('inviiWhatsApp').timeBased().everyMinutes(15).create();
    // chi riceve gli avvisi (i suoi impegni) e il link al portale nei messaggi
    PropertiesService.getUserProperties().setProperties({ IO_ID: io.id, LINK: ScriptApp.getService().getUrl() + '?k=' + encodeURIComponent(k) });
  }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'riservate', acceso !== false ? 'invii Telegram attivati' : 'invii Telegram spenti']);
  return riservate(k);
}
function provaTelegram(k) {
  richiedi_(k, true);
  const p = PropertiesService.getUserProperties();
  telegram_('sendMessage', { chat_id: p.getProperty('TELEGRAM_CHAT'), text: '✅ Portale della congregazione collegato. Podio letto per ' + Object.keys(podioPortale_()).filter((x) => x.indexOf('|') > 0).length + ' adunanze.' });
  return 'Messaggio inviato.';
}
function telegram_(metodo, payload) {
  const token = PropertiesService.getUserProperties().getProperty('TELEGRAM_TOKEN');
  if (!token) throw new Error('Token Telegram non impostato');
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + metodo, { method: 'post', payload: payload, muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('Telegram: ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}
function dataRoma_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})/.exec(s || '');
  return m ? Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5], 'Europe/Rome', 'yyyy-MM-dd HH:mm') : null;
}
/* ── Avvisi Telegram (solo a Luca), controllati ogni 15 minuti dall'attivatore ──
 * adunanza: il giorno dell'adunanza all'ora scelta, «Promemoria turni reparti» con le immagini di tutti i reparti,
 *           poi presidente e Audio/Video · prove (confermate da chi compila i programmi);
 * pulizie:  il lunedì, gruppo, coordinatore e referente della settimana (e la pulizia generale, se c'è);
 * riepilogo: la domenica, i miei impegni della settimana dopo;
 * parti / comitive: X giorni prima, il promemoria per prepararsi;
 * sostituzioni: una volta ogni 3 ore (dalle 9), chi è in turno ma risulta assente o ha una parte che lo esclude dal reparto.
 * Ogni invio si segna nelle proprietà (avv:…) per non ripeterlo. */
const AVVISI_BASE_ = {
  adunanza: { on: true, ora: '09:00' }, pulizie: { on: true, ora: '09:00' }, riepilogo: { on: true, ora: '19:30' },
  parti: { on: true, giorni: 10, ora: '09:00' }, comitive: { on: true, giorni: 3, ora: '09:00' }, sostituzioni: { on: true },
};
function avvisiImpostati_() {
  let a = {};
  try { a = JSON.parse(PropertiesService.getUserProperties().getProperty('AVVISI') || '{}'); } catch (e) { a = {}; }
  const o = JSON.parse(JSON.stringify(AVVISI_BASE_));
  Object.keys(o).forEach((x) => Object.assign(o[x], a[x] || {}));
  return o;
}
const GIORNI_IT_ = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI_IT_ = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const giornoIt_ = (s) => { const d = d_(s); return GIORNI_IT_[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI_IT_[d.getUTCMonth()]; };
const breveIt_ = (s) => { const d = d_(s); return GIORNI_IT_[d.getUTCDay()].slice(0, 3).toUpperCase() + ' ' + d.getUTCDate(); };
const NOMI_INC_ = { USC_COORD: 'Uscieri · coordinatore', USC_ING: 'Uscieri · ingresso', USC_AUD: 'Uscieri · auditorium', USC_PAR: 'Uscieri · parcheggio',
  AV_POD: 'Audio/Video · podio', AV_MIC: 'Audio/Video · microfono', AV_MIX: 'Audio/Video · mixer', AV_PC: 'Audio/Video · PC', LET: 'Letteratura', TER: 'Territori',
  PUL_COORD: 'Pulizie · coordinatore', PUL_REF: 'Pulizie · referente' };
function nomeIntero_(id) { const p = persone_().find((x) => x.id === id); return p ? (p.n + ' ' + p.cognome).trim() : ''; }
function nomePul_(v) { if (!v) return '—'; if (String(v).indexOf('txt:') === 0) return String(v).slice(4); return nomeIntero_(v) || '—'; }

function inviiWhatsApp(e) {
  if (!e || typeof e !== 'object' || !e.triggerUid) return; // parte solo dall'attivatore, non dalla pagina
  const p = PropertiesService.getUserProperties();
  // promemoria email dei discorsi: non dipendono da Telegram
  try { promemoriaDiscorsi_(p, Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd'), new Date()); } catch (err) { console.error('promemoria discorsi: ' + err.message); }
  if (!p.getProperty('TELEGRAM_TOKEN') || !p.getProperty('TELEGRAM_CHAT')) return;
  const A = avvisiImpostati_(), chat = p.getProperty('TELEGRAM_CHAT'), adesso = new Date();
  const oggi = Utilities.formatDate(adesso, 'Europe/Rome', 'yyyy-MM-dd');
  const ok = (ora) => adesso >= dataRoma_(oggi + ' ' + ora);
  const invia = (testo) => telegram_('sendMessage', { chat_id: chat, text: testo, disable_web_page_preview: 'true' });
  const foto = (id, testo) => { try { telegram_('sendPhoto', { chat_id: chat, caption: testo, photo: DriveApp.getFileById(id).getBlob() }); } catch (err) { invia('⚠️ Immagine non trovata: ' + testo); } };
  const link = p.getProperty('LINK') || '';
  const passo = (nome, f) => { try { f(); } catch (err) { console.error('avviso ' + nome + ': ' + err.message); } };
  if (A.adunanza.on && ok(A.adunanza.ora)) passo('adunanza', () => avvisoAdunanze_(p, oggi, invia, foto));
  if (A.pulizie.on && d_(oggi).getUTCDay() === 1 && ok(A.pulizie.ora)) passo('pulizie', () => avvisoPulizie_(p, oggi, invia, foto));
  const io = p.getProperty('IO_ID');
  // I controlli pesanti (parti, comitive, sostituzioni) girano una volta per fascia di 3 ore, dalle 9 alle 24:
  // fascia 0 = 9–11, 1 = 12–14, 2 = 15–17, 3 = 18–20, 4 = 21–23. Prima delle 9 niente.
  const oraRoma = Number(Utilities.formatDate(adesso, 'Europe/Rome', 'H'));
  const fascia = oraRoma >= 9 ? Math.floor((oraRoma - 9) / 3) : -1;
  if (io && (A.riepilogo.on || A.parti.on || A.comitive.on)) passo('impegni', () => avvisoImpegni_(p, A, io, oggi, ok, invia, fascia));
  const giroSost = 'avv:giro:' + oggi + ':sost:' + fascia;
  if (A.sostituzioni.on && fascia >= 0 && !p.getProperty(giroSost)) passo('sostituzioni', () => { avvisoSostituzioni_(p, oggi, invia, link); p.setProperty(giroSost, '1'); });
  if (d_(oggi).getUTCDay() === 1 && !p.getProperty('avv:pulito:' + oggi)) passo('pulizia', () => pulisciAvvisi_(p, oggi));
}
/** Il giorno dell'adunanza: le immagini di tutti i reparti, poi presidente e prove dell'Audio/Video. */
function avvisoAdunanze_(p, oggi, invia, foto) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), m = oggi.slice(0, 7);
  const sett = [-1, 0, 1].reduce((acc, n) => acc.concat(settimane_(cal, meseDopo_(m, n))), []);
  sett.forEach((w) => w.adunanze.forEach((a) => {
    if (a.data !== oggi) return;
    const tipo = a.tipo === 'inf' ? 'INFRA' : 'FINE', key = 'avv:ad:' + a.data + ':' + tipo;
    if (p.getProperty(key)) return;
    const nome = (tipo === 'INFRA' ? 'Adunanza infrasettimanale' : 'Adunanza del fine settimana') + ' · ' + giornoIt_(a.data) + (a.ora ? ' · ' + a.ora : '');
    const png = ((confermeRepartiWA_()[w.lunedi] || {}).png) || {};
    const chiavi = ['usc', 'av', 'let'].map((r) => a.data + '|' + tipo + '|' + r).filter((x) => png[x]);
    invia('📋 Promemoria turni reparti\n' + nome + (chiavi.length ? '' : '\n⚠️ Le immagini dei reparti non sono pronte: aprile in «Pronto per WhatsApp» del portale.'));
    chiavi.forEach((x) => foto(png[x], WA_REPARTI_[x.split('|')[2]] + ' · ' + nome));
    let pc = null;
    try { pc = JSON.parse(coppie_(foglioProgrammi_().getSheetByName('Programma'))[w.lunedi + '-' + a.tipo + ':wa'] || 'null'); } catch (err) { pc = null; }
    if (pc && pc.png) [[pc.png.pres, 'Presidente'], [pc.png.av, 'Audio/Video · prove']].forEach(([id, chi]) => { if (id) foto(id, chi + ' · ' + nome); });
    else invia('ℹ️ ' + nome + ': le immagini del presidente e delle prove dell’Audio/Video non sono state confermate da chi compila il programma.');
    p.setProperty(key, '1');
  }));
}
/** Il lunedì: le pulizie della settimana (con i cambi per una sola adunanza) e la pulizia generale, se c'è. */
function avvisoPulizie_(p, oggi, invia, foto) {
  const key = 'avv:pul:' + oggi;
  if (p.getProperty(key)) return;
  const e = puliziaSettimana_(oggi, true) || puliziaSettimana_(oggi, false);
  if (e && (e.g || e.gg || e.gd || ['c', 'r'].some((x) => pulA_(e, x, 'I') || pulA_(e, x, 'F')))) {
    let t = '🧹 Pulizie della settimana ' + giornoIt_(oggi).replace(/^lunedì /, '') + ' – ' + giornoIt_(piu_(oggi, 6)).replace(/^domenica /, '') +
      '\n' + (e.g2 ? 'Gruppi: ' : 'Gruppo: ') + (gruppiPulTesto_(e) || '—').toUpperCase();
    const date = datePul_(oggi);
    [['c', 'Coordinatore'], ['r', 'Referente']].forEach(([x, nome]) => {
      const i = pulA_(e, x, 'I'), f = pulA_(e, x, 'F');
      if (x === 'r' && !i && !f) return;
      if (i === f) t += '\n' + nome + ': ' + nomePul_(i);
      else [['I', i, 'infrasettimanale'], ['F', f, 'fine settimana']].forEach(([y, chi, et]) => { t += '\n' + nome + ' ' + (date[y] ? giornoIt_(date[y]).split(' ')[0] : et) + ': ' + nomePul_(chi); });
    });
    if (e.gg || e.gd) t += '\n\n🧽 Pulizia generale' + (e.gd ? ' · ' + giornoIt_(e.gd) : '') + '\n' + (gruppiGen_(e).length > 1 ? 'Gruppi: ' : 'Gruppo: ') + String(e.gg || (e.gs ? 'da scegliere' : '—')).toUpperCase() + '\nCoordinatore: ' + nomePul_(e.gc) + (e.gr ? '\nReferente: ' + nomePul_(e.gr) : '');
    invia(t);
    const conf = confermeRepartiWA_()[oggi] || {}, png = conf.png || {}, testi = conf.testi || {};
    if (png.pul) foto(png.pul, 'Pulizie · settimana dal ' + giornoIt_(oggi).replace(/^lunedì /, ''));
    // le immagini per il gruppo di servizio (A completa, C compatta con la didascalia), se di turno c'è il gruppo di Luca
    const io = persone_().find((x) => x.id === p.getProperty('IO_ID'));
    const mio = io && io.gruppo ? io.gruppo : '';
    const uguale = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    if (mio && (gruppiPul_(e).some((g) => uguale(g, mio)) || gruppiGen_(e).some((g) => uguale(g, mio)))) {
      const g = Object.keys(png).map((x) => /^pul([AC])\|(.+)$/.exec(x)).filter((m) => m && uguale(m[2], mio));
      const a = g.find((m) => m[1] === 'A'), c = g.find((m) => m[1] === 'C');
      if (a) foto(png[a[0]], 'Per il gruppo ' + mio + ' · immagine completa');
      if (c) foto(png[c[0]], testi[c[0]] || 'Per il gruppo ' + mio + ' · immagine compatta');
      if (!a && !c) invia('⚠️ Le immagini per il gruppo ' + mio + ' non sono ancora pronte: apri «Pronto per WhatsApp» nel portale e riprova.');
    }
  }
  p.setProperty(key, '1');
}
/** I miei impegni (dalla bacheca): riepilogo della domenica per la settimana dopo, parti e comitive qualche giorno prima. */
function avvisoImpegni_(p, A, io, oggi, ok, invia, fascia) {
  const persona = { id: io, tutto: true };
  const lista = () => {
    const m = oggi.slice(0, 7), out = [], visti = {};
    [0, 1].forEach((n) => (bachecaPer_(persona, meseDopo_(m, n)).impegni || []).forEach((x) => { const k = x.data + '|' + x.testo; if (!visti[k]) { visti[k] = 1; out.push(x); } }));
    return out;
  };
  let tutti = null;
  const imp = () => (tutti = tutti || lista());
  if (A.riepilogo.on && d_(oggi).getUTCDay() === 0 && ok(A.riepilogo.ora) && !p.getProperty('avv:riep:' + oggi)) {
    const dal = piu_(oggi, 1), al = piu_(oggi, 7);
    const sett = imp().filter((x) => x.data >= dal && x.data <= al);
    invia('🗓️ I tuoi impegni · settimana ' + giornoIt_(dal).replace(/^lunedì /, '') + ' – ' + giornoIt_(al).replace(/^domenica /, '') + '\n\n' +
      (sett.length ? sett.map((x) => breveIt_(x.data) + ' · ' + x.testo).join('\n') : 'Nessun impegno in programma.'));
    p.setProperty('avv:riep:' + oggi, '1');
  }
  // parti e comitive: una sola volta per fascia di 3 ore (la bacheca di due mesi è il calcolo più pesante dell'avviso)
  const giroImp = 'avv:giro:' + oggi + ':imp:' + fascia;
  if (fascia < 0 || p.getProperty(giroImp)) return;
  let controllato = false;
  [['parti', (x) => x.tipo === 'inf' || x.tipo === 'fs', '📖 Preparati'], ['comitive', (x) => x.tipo === 'com', '🚶 Comitiva']].forEach(([nome, filtro, titolo]) => {
    const a = A[nome];
    if (!a.on || !ok(a.ora)) return;
    controllato = true;
    const giorno = piu_(oggi, a.giorni);
    imp().filter((x) => filtro(x) && x.data === giorno).forEach((x) => {
      const key = 'avv:' + nome + ':' + x.data + ':' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, x.testo)).slice(0, 10);
      if (p.getProperty(key)) return;
      invia(titolo + ' · ' + giornoIt_(x.data) + '\n' + x.testo);
      p.setProperty(key, '1');
    });
  });
  if (controllato) p.setProperty(giroImp, '1');
}
/** Una volta ogni 3 ore (dalle 9): turni pubblicati da oggi in poi con la persona assente o con una parte che la esclude dal reparto.
 * Avvisa solo dei casi nuovi (quelli già segnalati sono in avv:sost). */
function avvisoSostituzioni_(p, oggi, invia, link) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), m = oggi.slice(0, 7);
  const anni = {}; [oggi, piu_(oggi, 45)].forEach((x) => { anni[annoTeocratico_(lunediDi_(x))] = 1; });
  const assenti = {};
  Object.keys(anni).forEach((a) => { const x = assentiSettimane_(cal, Number(a)); Object.keys(x).forEach((l) => { assenti[l] = Object.assign(assenti[l] || {}, x[l]); }); });
  const problemi = {};
  [0, 1].forEach((n) => {
    const mese = meseDopo_(m, n), rp = repartiPubblicati_(mese);
    if (!rp) return;
    const pr = partiProgrammi_(mese);
    const ads = rp.adunanze.filter((a) => !a.nessuna);
    const segna = (pid, inc, data, motivo) => { problemi[pid + '|' + inc + '|' + data + '|' + motivo] = '• ' + (nomeIntero_(pid) || pid) + ' — ' + (NOMI_INC_[inc] || inc) + ' — ' + breveIt_(data) + ': ' + motivo; };
    rp.stato.turni.forEach((t) => {
      const qui = t.adunanza_id ? ads.filter((a) => a.id === t.adunanza_id) : ads.filter((a) => a.settimana_id === t.settimana_id);
      const ruolo = t.incarico_id === 'PUL_COORD' ? 'c' : t.incarico_id === 'PUL_REF' ? 'r' : '';
      qui.filter((a) => a.data >= oggi && !(ruolo && ((rp.stato.pulizieCambi || {})[a.id] || {})[ruolo])).forEach((a) => {
        if (((assenti[t.settimana_id] || {})[t.persona_id] || []).indexOf(a.data) >= 0) segna(t.persona_id, t.incarico_id, a.data, 'risulta assente');
        if (t.adunanza_id && /^(USC|AV)_/.test(t.incarico_id) && pr.parti.some((x) => x.adunanza_id === a.id && x.assegnata_id === t.persona_id)) segna(t.persona_id, t.incarico_id, a.data, 'ha una parte che lo esclude');
      });
    });
    Object.keys(rp.stato.pulizieCambi || {}).forEach((adId) => {
      const a = ads.find((x) => x.id === adId), cb = rp.stato.pulizieCambi[adId];
      if (!a || a.data < oggi) return;
      [['c', 'PUL_COORD'], ['r', 'PUL_REF']].forEach(([r, inc]) => { if (cb[r] && ((assenti[a.settimana_id] || {})[cb[r]] || []).indexOf(a.data) >= 0) segna(cb[r], inc, a.data, 'risulta assente'); });
    });
  });
  let gia = {};
  try { gia = JSON.parse(p.getProperty('avv:sost') || '{}'); } catch (e) { gia = {}; }
  const nuovi = Object.keys(problemi).filter((k) => !gia[k]);
  if (nuovi.length) invia('⚠️ Da sostituire\n' + nuovi.map((k) => problemi[k]).join('\n') + (link ? '\n\nApri la turnazione: ' + link : ''));
  const ora = {}; Object.keys(problemi).forEach((k) => { ora[k] = 1; });
  p.setProperty('avv:sost', JSON.stringify(ora));
}
/** Il lunedì: via i segni degli invii più vecchi di tre settimane. */
function pulisciAvvisi_(p, oggi) {
  const limite = piu_(oggi, -21);
  Object.keys(p.getProperties()).forEach((k) => {
    const m = /^(?:avv:[a-z]+|inviato(?::rep)?):(\d{4}-\d{2}-\d{2})/.exec(k) || /^inviato:(?:rep:)?(\d{4}-\d{2}-\d{2})/.exec(k);
    if (m && m[1] < limite) p.deleteProperty(k);
  });
  p.setProperty('avv:pulito:' + oggi, '1');
}


/* ═════════════════════════ Programma espositori (OEM) dentro il portale ═════════════════════════
 * Pagina di sempre (espositori/app.html), dati nel Foglio «Programma espositori – dati» (chiave foglioEspositori).
 * Chi ha l'ambito «oem» compila; Luca può tutto. Stesso controllo di versione: nessuno sovrascrive il lavoro dell'altro. */
const OEM_INTESTAZIONI_ = {
  Mesi: ['Mese', 'Dati (non modificare a mano)', 'Versione', 'Modificato da', 'Quando'],
  Carrelli: ['Sala|Mese', 'Dati (non modificare a mano)', 'Versione', 'Modificato da', 'Quando'],
  Catalogo: ['Id', 'Dati (non modificare a mano)', 'Nome', 'Tipo', 'Modificato da', 'Quando'],
};
function foglioEspositori_() {
  const id = leggiImpostazione_('foglioEspositori', '');
  if (!id) throw new Error('Manca il collegamento al Foglio «Programma espositori».');
  return SpreadsheetApp.openById(id);
}
function oemScheda_(ss, nome) {
  let sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  if (sh.getLastRow() === 0 && OEM_INTESTAZIONI_[nome]) { sh.appendRow(OEM_INTESTAZIONI_[nome]); sh.setFrozenRows(1); }
  return sh;
}
function ruoloOem_(io) { if (io.tutto) return 'tutto'; if (io.ambiti.indexOf('oem') >= 0) return 'compila'; throw new Error('Non hai il permesso per il programma espositori.'); }
function oemScrittore_(k) { const io = richiedi_(k); ruoloOem_(io); return io; }
function oemChiave_(ss, k) { return Object.prototype.toString.call(k) === '[object Date]' ? Utilities.formatDate(k, ss.getSpreadsheetTimeZone(), 'yyyy-MM') : String(k).trim(); }
function oemRiga_(ss, sh, chiave) {
  const n = sh.getLastRow();
  if (n < 2) return 0;
  const col = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = col.length - 1; i >= 0; i--) if (col[i][0] !== '' && oemChiave_(ss, col[i][0]) === chiave) return i + 2;
  return 0;
}
function oemScrivi_(sh, r, riga) { if (!r) r = sh.getLastRow() + 1; sh.getRange(r, 1).setNumberFormat('@'); sh.getRange(r, 1, 1, riga.length).setValues([riga]); }
function oem_stato(k) {
  const io = richiedi_(k), ruolo = ruoloOem_(io), ss = foglioEspositori_();
  const leggi = (nome) => { const sh = oemScheda_(ss, nome), out = {}; if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach((r) => { if (r[0]) out[oemChiave_(ss, r[0])] = { dati: String(r[1]), rev: Number(r[2]) || 0 }; }); return out; };
  const shk = oemScheda_(ss, 'Catalogo'), catalogo = [];
  if (shk.getLastRow() > 1) shk.getRange(2, 1, shk.getLastRow() - 1, 2).getValues().forEach((r) => { if (r[0]) catalogo.push(String(r[1])); });
  return { email: io.nome, ruolo: ruolo, mesi: leggi('Mesi'), carrelli: leggi('Carrelli'), catalogo: catalogo };
}
function oemVersione_(k, scheda, chiave, dati, rev, cosa) {
  const io = oemScrittore_(k);
  JSON.parse(dati);
  if (String(dati).length > 49000) throw new Error('Dati troppo grandi');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = foglioEspositori_(), sh = oemScheda_(ss, scheda), r = oemRiga_(ss, sh, String(chiave));
    const attuale = r ? Number(sh.getRange(r, 3).getValue()) || 0 : 0;
    if (Number(rev) !== attuale) return { ok: false, rev: attuale, dati: r ? String(sh.getRange(r, 2).getValue()) : null };
    oemScrivi_(sh, r, [String(chiave), dati, attuale + 1, io.nome, new Date()]);
    registroUnaVolta_(io, 'espositori', cosa);
    return { ok: true, rev: attuale + 1 };
  } finally { lock.releaseLock(); }
}
function oem_salvaMese(k, mese, dati, rev) {
  if (!/^\d{4}-\d{2}$/.test(String(mese))) throw new Error('Mese non valido');
  return oemVersione_(k, 'Mesi', mese, dati, rev, 'programma espositori di ' + nomeMese_(String(mese)) + ' modificato');
}
function oem_salvaCarrelli(k, chiave, dati, rev) {
  if (!/^[a-z]+\|\d{4}-\d{2}$/.test(String(chiave))) throw new Error('Chiave non valida');
  return oemVersione_(k, 'Carrelli', chiave, dati, rev, 'allestimento carrelli modificato');
}
function oem_eliminaMese(k, mese) {
  richiedi_(k, true);
  const ss = foglioEspositori_(), sh = oemScheda_(ss, 'Mesi');
  let r; while ((r = oemRiga_(ss, sh, String(mese)))) sh.deleteRow(r);
  return true;
}
function oem_salvaCatalogo(k, voce) {
  const io = oemScrittore_(k), v = JSON.parse(voce);
  if (!v.id || !/^[\w-]+$/.test(v.id)) throw new Error('Voce non valida');
  if (voce.length > 49000) throw new Error('Immagine troppo grande');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { const ss = foglioEspositori_(), sh = oemScheda_(ss, 'Catalogo'); oemScrivi_(sh, oemRiga_(ss, sh, v.id), [v.id, voce, v.nome || '', v.tipo || '', io.nome, new Date()]); }
  finally { lock.releaseLock(); }
  return true;
}
function oem_eliminaCatalogo(k, id) {
  oemScrittore_(k);
  const ss = foglioEspositori_(), sh = oemScheda_(ss, 'Catalogo'), r = oemRiga_(ss, sh, String(id));
  if (r) sh.deleteRow(r);
  return true;
}
const JW_ = /^https:\/\/([a-z0-9-]+\.)*(jw\.org|jw-cdn\.org)\//i;
function oem_jwPagina(k, url) {
  oemScrittore_(k);
  url = String(url || '').trim();
  if (!JW_.test(url)) throw new Error('Incolla un link di jw.org');
  const r = UrlFetchApp.fetch(url, { followRedirects: true, muteHttpExceptions: true, headers: { 'Accept-Language': 'it' } });
  if (r.getResponseCode() >= 400) throw new Error('jw.org ha risposto ' + r.getResponseCode());
  const html = r.getContentText();
  const meta = (x) => { const m = html.match(new RegExp('<meta[^>]+(?:property|name)="' + x + '"[^>]+content="([^"]*)"', 'i')); return m ? m[1] : ''; };
  const dec = (s) => String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const titolo = dec(meta('og:title') || ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '')).replace(/\s*\|\s*JW\.ORG.*$/i, '').trim();
  const viste = {}, immagini = [];
  const og = meta('og:image');
  if (og) { viste[og] = 1; immagini.push(dec(og)); }
  (html.match(/https:\/\/[a-z0-9.-]*jw-cdn\.org\/img\/[^"'\s)]+?\.(?:jpg|jpeg|png)/gi) || []).forEach((u) => { u = dec(u); if (!viste[u] && immagini.length < 30) { viste[u] = 1; immagini.push(u); } });
  return { titolo: titolo, immagini: immagini };
}
function oem_jwImmagine(k, url) {
  oemScrittore_(k);
  if (!JW_.test(String(url))) throw new Error('Immagine non di jw.org');
  const r = UrlFetchApp.fetch(String(url), { followRedirects: true, muteHttpExceptions: true });
  if (r.getResponseCode() >= 400) throw new Error('Immagine non disponibile');
  const b = r.getBlob();
  return 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
}


/* ═════════════════════════ Pubblicazione e bacheca ═════════════════════════
 * In bacheca va solo ciò che chi compila ha pubblicato: «Pubblica» fa una copia del mese così com'è in quel momento.
 * Copie in Impostazioni (pub:reparti:AAAA-MM, pub:comitive:…, pub:programmi-inf:…, pub:programmi-fs:…);
 * gli espositori, più grandi, nella scheda «Pubblicati» del loro Foglio. */

const PUB_TIPI_ = { reparti: 'reparti', comitive: 'comitive', 'programmi-inf': 'inf', 'programmi-fs': 'fs', espositori: 'oem', pulizie: 'pulizie' };
function lunediMese_(mese) { return lunediDel_(mese); }
function snapshotProgrammi_(mese, quale) {
  const val = valoriProgramma_(foglioProgrammi_());
  const lun = lunediMese_(mese), suf = quale === 'inf' ? '-inf' : '-fs';
  const out = {};
  Object.keys(val).forEach((k) => {
    if (/:wa$/.test(k) || /^diag/.test(k)) return;
    if (k.indexOf('regola-' + (quale === 'inf' ? 'inf' : 'fs') + ':') === 0) { out[k] = val[k]; return; }
    if (lun.some((l) => k.indexOf(l + suf) === 0)) out[k] = val[k];
  });
  return out;
}
function pubblica(k, tipo, mese) {
  const io = richiedi_(k);
  if (!PUB_TIPI_[tipo] || !/^\d{4}-\d{2}$/.test(mese || '')) throw new Error('Pubblicazione non valida.');
  if (!haAmbito_(io, PUB_TIPI_[tipo])) throw new Error('Non hai il permesso di pubblicare questo programma.');
  const quando = iso_(new Date());
  let dati;
  if (tipo === 'pulizie') {
    dati = programmaPulizie_(Number(mese.slice(0, 4)), false);
    if (!dati) throw new Error('Il programma pulizie di quest\'anno è ancora vuoto.');
  } else if (tipo === 'reparti' || tipo === 'comitive') {
    dati = tipo === 'reparti' ? repartiDaPubblicare_(mese) : leggiImpostazione_(tipo + ':' + mese, null);
    if (!dati) throw new Error('Non c\'è ancora niente da pubblicare per ' + nomeMese_(mese) + '.');
    if (tipo === 'comitive') dati.dom = domenicheMese_(mese);
  } else if (tipo === 'espositori') {
    const ss = foglioEspositori_(), sh = oemScheda_(ss, 'Mesi'), r = oemRiga_(ss, sh, mese);
    if (!r) throw new Error('Il programma espositori di ' + nomeMese_(mese) + ' non c\'è ancora.');
    const pub = ss.getSheetByName('Pubblicati') || ss.insertSheet('Pubblicati');
    if (pub.getLastRow() === 0) pub.appendRow(['Mese', 'Dati pubblicati (non modificare a mano)', 'Pubblicato', 'Da']);
    oemScrivi_(pub, oemRiga_(ss, pub, mese), [mese, String(sh.getRange(r, 2).getValue()), new Date(), io.nome]);
    dati = { foglio: true };
  } else dati = snapshotProgrammi_(mese, PUB_TIPI_[tipo]);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { scriviImpostazione_('pub:' + tipo + ':' + mese, { quando: quando, chi: io.nome, dati: dati }); } finally { lock.releaseLock(); }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'pubblicato', tipo + ' · ' + nomeMese_(mese)]);
  return statoPubblicazione(k, tipo, mese);
}
/** Pubblicato quando e da chi, e se dopo è cambiato qualcosa. */
function statoPubblicazione(k, tipo, mese) {
  const io = richiedi_(k);
  if (!PUB_TIPI_[tipo] || !haAmbito_(io, PUB_TIPI_[tipo])) throw new Error('Non hai il permesso.');
  const p = leggiImpostazione_('pub:' + tipo + ':' + mese, null);
  if (!p) return { pubblicato: false };
  let cambiato = false;
  try {
    if (tipo === 'pulizie') cambiato = JSON.stringify(programmaPulizie_(Number(mese.slice(0, 4)), false)) !== JSON.stringify(p.dati);
    else if (tipo === 'comitive') { const cur = leggiImpostazione_('comitive:' + mese, null) || {}; cur.dom = domenicheMese_(mese); cambiato = JSON.stringify(cur) !== JSON.stringify(p.dati); }
    else if (tipo === 'reparti') cambiato = JSON.stringify(p.dati.conPulizie ? repartiDaPubblicare_(mese) : leggiImpostazione_(tipo + ':' + mese, null)) !== JSON.stringify(p.dati);
    else if (tipo !== 'espositori') cambiato = JSON.stringify(snapshotProgrammi_(mese, PUB_TIPI_[tipo])) !== JSON.stringify(p.dati);
  } catch (e) { /* Foglio non raggiungibile */ }
  return { pubblicato: true, quando: p.quando, chi: p.chi, cambiato: cambiato };
}

/** «19:30» + 22 minuti → «19:52». */
function piuMinuti_(ora, min) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(ora || ''));
  if (!m) return String(ora || '');
  const t = Number(m[1]) * 60 + Number(m[2]) + Number(min || 0);
  return Math.floor(t / 60) % 24 + ':' + String(t % 60).padStart(2, '0');
}
/** Le righe della guida con un nome da scrivere, con un'etichetta leggibile (per «I miei impegni»)
 *  e i dettagli per la scheda della bacheca: numero, titolo, minuti, ambito, riferimento, colore della sezione, ruolo. */
function righeGuida_(mese) {
  const c = CacheService.getScriptCache(), key = 'righe4:' + mese, t = c.get(key);
  if (t) return JSON.parse(t);
  let g;
  try { const r = UrlFetchApp.fetch(REPO + 'dati/' + mese + '.json', { muteHttpExceptions: true }); if (r.getResponseCode() !== 200) return []; g = JSON.parse(r.getContentText()); } catch (e) { return []; }
  const pal = (g.stile || {}).colori || {};
  const colore = (x) => { x = String(x || ''); return x.charAt(0) === '@' ? (pal[x.slice(1)] || '') : x; };
  const RUOLI = { 'Stud.': 'Studente', 'Ass.': 'Assistente', 'Cond.': 'Conduttore', 'Lett.': 'Lettore' };
  const out = [];
  (g.settimane || []).forEach((w) => (w.carte || []).forEach((ca) => {
    let n = 0;
    const tutte = [].concat.apply([], (ca.sezioni || []).map((z) => z.righe || []));
    // minuti dall'inizio dell'adunanza a ogni riga (come gli orari del programma)
    const off = {}; let m0 = 0;
    tutte.forEach((r) => { off[r.id] = m0; if (typeof r.min === 'number') m0 += r.min + (r.extra || 0); });
    const preghiere = tutte.filter((r) => r.tipo === 'cantico' && r.ruolo === 'Preghiera');
    (ca.sezioni || []).forEach((z) => (z.righe || []).forEach((r) => {
      const num = r.numero ? ++n : null;
      (r.campi || []).forEach((campo) => {
        if (campo !== 'chi' && campo !== 'chi2') return;
        const ruolo = campo === 'chi2' ? ({ 'Ass.': 'assistente', 'Lett.': 'lettore' }[r.ruolo2] || '') : ({ 'Stud.': 'studente', 'Cond.': 'conduttore' }[r.ruolo] || '');
        const base = r.ruolo === 'Presidente' ? 'Presidente' : r.tipo === 'cantico' ? 'Preghiera' : String(r.titolo || r.ruolo || z.titolo);
        const d = { k: r.id + ':' + campo, carta: ca.id, tipo: ca.tipo, testo: base + (ruolo ? ' (' + ruolo + ')' : ''), sezione: String(z.titolo || ''),
          col: colore(z.colore) || colore(ca.tipo === 'INFRA' ? '@infra' : '@fine'), off: r.tipo === 'parte' || r.tipo === 'cantico' ? off[r.id] : 0 };
        if (r.tipo === 'parte') {
          d.titolo = (num ? num + '. ' : '') + String(r.titolo || '') + (r.min ? ' (' + r.min + ' min)' : '');
          d.dett = [r.ambito ? String(r.ambito).toUpperCase() : '', r.rif || ''].filter(Boolean).join(' · ');
          d.ruolo = RUOLI[campo === 'chi2' ? r.ruolo2 : r.ruolo] || '';
          // la parte come sulla guida: numero, titolo, minuti, ambito, riferimento, tema
          d.kind = 'parte'; d.parte = { n: num, titolo: String(r.titolo || ''), min: r.min || null, ambito: r.ambito || '', rif: r.rif || '', tema: r.tema || '' };
          const altro = campo === 'chi' ? 'chi2' : 'chi';
          if ((r.campi || []).indexOf(altro) >= 0) { d.con = r.id + ':' + altro; d.conRuolo = RUOLI[altro === 'chi2' ? r.ruolo2 : r.ruolo] || ''; }
        } else if (r.tipo === 'cantico') {
          d.titolo = r === preghiere[0] && preghiere.length > 1 ? 'Preghiera iniziale' : 'Preghiera finale';
          d.dett = r.titolo ? 'Cantico ' + r.titolo : '';
          d.ruolo = 'Preghiera'; d.kind = 'preghiera';
        } else if (r.tipo === 'testa') {
          d.titolo = 'Presidente dell\'adunanza'; d.ruolo = 'Presidente'; d.kind = 'presidente'; d.dett = r.rif ? String(r.titolo || '') + ' · ' + r.rif : '';
        } else {
          // voce (Oratore, Conduttore, Lettore): la sezione e il suo tema
          const tema = (z.righe || []).find((x) => x.tipo === 'parte');
          d.titolo = String(z.titolo || ''); d.ruolo = String(r.titolo || ''); d.kind = 'voce';
          d.dett = tema ? String(tema.titolo || '') : '';
          if (tema) d.off = off[tema.id] || 0;
          if (tema && (tema.campi || []).indexOf('titolo') >= 0) d.tema = tema.id + ':titolo';
        }
        out.push(d);
      });
    }));
  }));
  try { c.put(key, JSON.stringify(out), 21600); } catch (e) {}
  return out;
}

/** Gli impegni di una persona alle pulizie in una settimana: una voce per tutta la settimana, oppure una con la data della sola adunanza. */
function impegniPul_(e, w, id, sett) {
  const out = [];
  [['c', 'Coordinatore'], ['r', 'Referente']].forEach(([x, nome]) => {
    const i = pulA_(e, x, 'I') === id, f = pulA_(e, x, 'F') === id;
    if (i && f) out.push({ data: w.lunedi, tipo: 'pul', testo: nome + ' pulizie' + sett });
    else if (i || f) { const a = w.adunanze.find((y) => y.tipo === (i ? 'inf' : 'fs')); out.push({ data: a ? a.data : w.lunedi, tipo: 'pul', testo: nome + ' pulizie (solo ' + (i ? 'infrasettimanale' : 'fine settimana') + ')' + sett }); }
  });
  return out;
}
/** La turnazione di un mese da pubblicare: con le pulizie com'erano in quel momento (anche i coordinatori diversi per adunanza). */
function repartiDaPubblicare_(mese) {
  const d = leggiImpostazione_('reparti:' + mese, null);
  if (!d) return null;
  applicaPulizie_(d, lunediDel_(mese), false);
  delete d.pulizieAMano;
  d.turni = compatta_(d.turni); d.conPulizie = 1;
  return d;
}

/** Il foglio dei reparti pubblicato, con quello che serve per disegnarlo. */
function repartiPubblicati_(mese) {
  const p = leggiImpostazione_('pub:reparti:' + mese, null);
  if (!p) return null;
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const sett = settimane_(cal, mese);
  const st = p.dati;
  st.turni = scompatta_(st.turni);
  ['gruppi', 'generali', 'nessuna'].forEach((x) => { st[x] = st[x] || {}; });
  st.pulizieProgramma = applicaPulizie_(st, sett.map((w) => w.lunedi), true);
  const ev = eventiSettimane_(sett, true);
  Object.keys(ev.sostituite).forEach((a) => { if (!(st.nessunaTolte && st.nessunaTolte[a])) st.nessuna[a] = true; });
  sett.forEach((w) => { if (w.speciale && w.speciale.adunanze === false) { st.nessuna[w.lunedi + '-INFRA'] = true; st.nessuna[w.lunedi + '-FINE'] = true; } });
  const servono = {}; st.turni.forEach((t) => { servono[t.persona_id] = true; });
  Object.keys(st.generali).forEach((s) => { const g = st.generali[s]; if (g.coord) servono[g.coord] = true; if (g.ref) servono[g.ref] = true; });
  Object.keys(st.pulizieCambi || {}).forEach((a) => { const x = st.pulizieCambi[a]; if (x.c) servono[x.c] = true; if (x.r) servono[x.r] = true; });
  const lista = persone_().filter((x) => servono[x.id]), sg = sigle_(lista);
  return { mese: mese, quando: p.quando, settimane: sett.map((w) => ({ id: w.lunedi, lunedi: w.lunedi })), adunanze: adunanzeReparti_(cal, sett, st.nessuna),
    orari: { infra: orarioTesto_(cal, sett, 'infra'), fs: orarioTesto_(cal, sett, 'fs') },
    persone: lista.map((x) => ({ id: x.id, sigla: sg[x.id], nome: x.n, cognome: x.cognome, gruppo: x.gruppo })), stato: st,
    eventi: ev.eventi, colori: coloriMese_(mese) };
}
function comitivePubblicate_(mese) {
  const p = leggiImpostazione_('pub:comitive:' + mese, null);
  if (!p) return null;
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const sett = settimane_(cal, mese), st = p.dati;
  ['assegnati', 'nascoste', 'note', 'domeniche'].forEach((x) => { st[x] = st[x] || {}; });
  const servono = {}; Object.keys(st.assegnati).forEach((c) => { servono[st.assegnati[c]] = true; });
  const lista = persone_().filter((x) => servono[x.id]), sg = sigle_(lista);
  return { mese: mese, nomeMese: nomeMese_(mese), quando: p.quando,
    settimane: sett.map((w) => ({ lunedi: w.lunedi, dal: w.dal, al: w.al, speciale: w.speciale, comitive: w.comitive, domenica: w.al })),
    conduttori: lista.map((x) => ({ id: x.id, sigla: sg[x.id], nome: x.n, cognome: x.cognome, abilitato: true })), offerte: {}, risposto: {}, previsti: [], storico: {}, stato: st,
    foglio: (function () {
      const f = datiFoglioComitive_(mese, cal, (st.dom || []).filter((r) => !r.nascosta));
      const usati = {}; Object.keys(st.assegnati).forEach((c) => { usati[st.assegnati[c]] = 1; }); f.domeniche.forEach((r) => { if (r.conduttore) usati[r.conduttore] = 1; });
      f.fratelli = f.fratelli.filter((x) => usati[x.id]);
      return f;
    })() };
}

/** La bacheca di una persona per un mese: solo programmi pubblicati, ognuno secondo le sue abilitazioni. */
function bacheca(k, mese) {
  const io = richiedi_(k);
  segnaAccesso_(io);
  return bachecaPer_(io, mese);
}
/** Bacheca, «I miei impegni»: tutto il pubblicato dal mese in corso a due mesi avanti (senza scegliere il mese; le settimane
 * a cavallo tra due mesi compaiono una volta sola) e, per i nostri oratori, tutti i discorsi futuri anche se lontani. */
function bachecaAgenda(k) {
  const io = richiedi_(k);
  const ora = oggi_().slice(0, 7), visti = {}, impegni = [];
  for (let m = 0; m <= 2; m++) {
    let b = null;
    try { b = bachecaPer_(io, meseDopo_(ora, m)); } catch (e) { b = null; }
    if (!b) continue;
    b.impegni.forEach((x) => {
      if (x.tipo === 'dis') return; // i discorsi hanno la loro sezione
      const chiave = [x.data, x.tipo, x.testo, x.titolo || '', x.ruolo || '', x.posto || ''].join('|');
      if (visti[chiave]) return;
      visti[chiave] = 1; impegni.push(x);
    });
  }
  impegni.sort((a, b) => (a.data + (a.ora || '').padStart(5, '0') < b.data + (b.ora || '').padStart(5, '0') ? -1 : 1));
  return { oggi: oggi_(), impegni: impegni, discorsi: discorsiFuturi_(io) };
}
/** Tutti i miei discorsi in uscita da oggi in poi (anche tra molti mesi), dalla sezione Appuntamenti discorsi pubblici. */
function discorsiFuturi_(io) {
  const oggi = oggi_();
  let lista = [];
  try { lista = discorsi_().filter((d) => d.tipo === 'uscita' && d.oratore === io.id && d.stato !== 'Annullato' && d.data >= oggi); } catch (e) { return []; }
  const temi = dsTemi_(), imp = dsImpostazioni_(), cong = {};
  imp.congregazioni.forEach((c) => { cong[c.nome] = c; });
  return lista.sort((a, b) => (a.data < b.data ? -1 : 1)).map((d) => {
    const c = cong[d.cong] || {};
    return { data: d.data, ora: d.ora || c.ora || '', cong: d.cong || '', sala: c.sala || '', schema: d.schema || '', tema: (temi[d.schema] || {}).tema || '', confermato: d.stato === 'Confermato' };
  });
}
/** La bacheca di una persona (io = { id, tutto }): la usano la pagina e gli avvisi Telegram. */
function bachecaPer_(io, mese) {
  mese = /^\d{4}-\d{2}$/.test(mese || '') ? mese : oggi_().slice(0, 7);
  const p = persone_().find((x) => x.id === io.id) || { nominato: false, reparti: false, oem: false, n: '', cognome: '' };
  const tutto = io.tutto;
  // chi vede cosa in bacheca: i ruoli della persona e la tabella «Chi vede cosa» (Luca e gli avvisi Telegram vedono tutto)
  const ch = tutto ? null : chiaviRuoli_(io), V = (v) => !!tutto || vedeVoce_(v, ch);
  const out = { mese: mese, nomeMese: nomeMese_(mese), oggi: oggi_(), io: { id: io.id, nominato: p.nominato || tutto, reparti: p.reparti || tutto, oem: p.oem || tutto, adrep: V('bc:adrep') }, impegni: [] };
  const pin = leggiImpostazione_('pub:programmi-inf:' + mese, null), pfs = leggiImpostazione_('pub:programmi-fs:' + mese, null);
  out.programmi = { inf: pin && V('bc:inf') ? pin.quando : '', fs: pfs && V('bc:fs') ? pfs.quando : '' };
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const ads = adunanzeReparti_(cal, settimane_(cal, mese), {});
  const dataDi = (carta) => { const id = String(carta).replace(/-inf$/, '-INFRA').replace(/-fs$/, '-FINE'); const a = ads.find((x) => x.id === id); return a ? a.data : String(carta).slice(0, 10); };
  // le mie parti, dai programmi pubblicati
  const idx = indiceNomi_();
  const mie = (nome) => { const ids = idx[chiaveNome_(nome)]; return ids && ids.length === 1 && ids[0] === io.id; };
  const val = Object.assign({}, pin ? pin.dati : {}, pfs ? pfs.dati : {});
  const adDi = (carta) => { const id = String(carta).replace(/-inf$/, '-INFRA').replace(/-fs$/, '-FINE'); return ads.find((x) => x.id === id) || null; };
  const nomeTesto = (v) => String(v || '').replace(/^txt:/, '').toUpperCase();
  righeGuida_(mese).forEach((r) => {
    if (!val[r.k] || !mie(val[r.k])) return;
    const a = adDi(r.carta);
    // l'orario della parte (inizio dell'adunanza + i minuti delle parti prima); l'orario dell'adunanza resta a parte
    const ora = a && a.ora ? piuMinuti_(a.ora, r.off || 0) : '';
    out.impegni.push({ data: dataDi(r.carta), tipo: r.tipo === 'INFRA' ? 'inf' : 'fs', testo: r.testo,
      col: r.col || '', ruolo: r.ruolo || '', titolo: r.titolo || r.testo, ora: a ? a.ora || '' : '', oraParte: r.off ? ora : '', kind: r.kind || '', sezione: r.sezione || '', parte: r.parte || null,
      dett: (r.tema && val[r.tema] ? String(val[r.tema]) : r.dett) || '',
      con: r.con && val[r.con] ? (r.conRuolo ? r.conRuolo + ': ' : 'Con ') + nomeTesto(val[r.con]) : '' });
  });
  // i miei discorsi fuori (dal calendario dei discorsi)
  impegniDiscorsi_(io, mese).forEach((x) => out.impegni.push(x));
  // reparti
  const rp = repartiPubblicati_(mese);
  if (rp) {
    const nomeInc = { USC_COORD: 'Coordinatore uscieri', USC_ING: 'Usciere all\'ingresso', USC_AUD: 'Usciere in auditorium', USC_PAR: 'Usciere al parcheggio', AV_POD: 'Podio', AV_MIC: 'Microfonista', AV_MIX: 'Mixer', AV_PC: 'PC', LET: 'Letteratura', TER: 'Territori', PUL_COORD: 'Coordinatore pulizie', PUL_REF: 'Referente pulizie' };
    // scheda della bacheca: reparto, il mio posto in sovrimpressione, gli altri dello stesso reparto in quella adunanza
    const REP = [['Reparto audio video', '#521F46', ['AV_POD', 'AV_MIC', 'AV_MIX', 'AV_PC']], ['Uscieri', '#4D5A68', ['USC_COORD', 'USC_ING', 'USC_AUD', 'USC_PAR']], ['Letteratura e territori', '#A86F00', ['LET', 'TER']]];
    const POSTO = { USC_COORD: 'Coordinatore', USC_ING: 'Ingresso', USC_AUD: 'Auditorium', USC_PAR: 'Parcheggio', AV_POD: 'Podio', AV_MIC: 'Microfono', AV_MIX: 'Mixer', AV_PC: 'PC', LET: 'Letteratura', TER: 'Territori' };
    const nomeP = {}; (rp.persone || []).forEach((x) => { nomeP[x.id] = (x.nome + ' ' + x.cognome).trim().toUpperCase(); });
    rp.stato.turni.filter((t) => t.persona_id === io.id && !/^PUL_/.test(t.incarico_id)).forEach((t) => {
      const a = rp.adunanze.find((x) => x.id === t.adunanza_id);
      const R = REP.find((x) => x[2].indexOf(t.incarico_id) >= 0);
      // niente nomi degli altri: la scheda dice solo cosa fa chi la legge
      out.impegni.push({ data: a ? a.data : t.settimana_id, tipo: 'rep', testo: nomeInc[t.incarico_id] + (a ? '' : ' · settimana del ' + t.settimana_id.slice(8) + '/' + t.settimana_id.slice(5, 7)),
        col: R ? R[1] : '#4D5A68', ruolo: POSTO[t.incarico_id] || '', titolo: R ? R[0] : nomeInc[t.incarico_id], ora: a ? a.ora || '' : '', posto: t.incarico_id, sett: !a });
    });
    if (!rp.stato.pulizieProgramma) {
      settimane_(cal, mese).forEach((w) => {
        const e = {}, cb = rp.stato.pulizieCambi || {}, I = cb[w.lunedi + '-INFRA'] || {}, F = cb[w.lunedi + '-FINE'] || {};
        [['c', 'PUL_COORD'], ['r', 'PUL_REF']].forEach(([x, inc]) => { const t = rp.stato.turni.find((y) => y.settimana_id === w.lunedi && y.incarico_id === inc); if (t) e[x] = t.persona_id; if (I[x]) e[x + 'I'] = I[x]; if (F[x]) e[x + 'F'] = F[x]; });
        impegniPul_(e, w, io.id, ' · settimana del ' + w.lunedi.slice(8) + '/' + w.lunedi.slice(5, 7)).forEach((x) => out.impegni.push(x));
      });
      Object.keys(rp.stato.generali).forEach((s) => { const g = rp.stato.generali[s]; if (g.attiva && (g.coord === io.id || g.ref === io.id)) out.impegni.push({ data: g.data, tipo: 'pul', testo: 'Pulizia generale · ' + (g.coord === io.id ? 'coordinatore' : 'referente') }); });
    }
    out.repTutti = V('bc:rep');
    if (out.repTutti || rp.stato.turni.some((t) => t.persona_id === io.id)) out.reparti = rp;
  }
  // pulizie, dal programma pulizie pubblicato
  settimane_(cal, mese).forEach((w) => {
    const e = puliziaSettimana_(w.lunedi, true);
    if (!e) return;
    const sett = ' · settimana del ' + w.lunedi.slice(8) + '/' + w.lunedi.slice(5, 7);
    impegniPul_(e, w, io.id, sett).forEach((x) => out.impegni.push(x));
    if (e.gc === io.id || e.gr === io.id) out.impegni.push({ data: e.gd || w.lunedi, tipo: 'pul', testo: 'Pulizia generale · ' + (e.gc === io.id ? 'coordinatore' : 'referente') });
  });
  const pp = V('bc:pul') ? puliziePubblicate_(mese) : null;
  if (pp) out.pulizie = pp;
  out.impegni.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  // comitive
  const cm = comitivePubblicate_(mese);
  if (cm) {
    cm.settimane.forEach((w) => w.comitive.forEach((c) => { if (!c.annullata && !cm.stato.nascoste[c.k] && cm.stato.assegnati[c.k] === io.id) out.impegni.push({ data: c.data, tipo: 'com', testo: 'Comitiva ' + c.ora + ' · ' + [c.luogo].concat((c.etichette || []).map((e) => e.nome)).filter(Boolean).join(' · ') }); }));
    (cm.foglio.domeniche || []).forEach((r) => { if (r.conduttore === io.id) out.impegni.push({ data: r.data, tipo: 'com', testo: (d_(r.data).getUTCDay() === 0 ? 'Comitiva della domenica ' : 'Comitiva del gruppo ') + r.ora + ' · ' + r.luogo + ' · ' + (r.gruppi.length > 1 && r.gruppi.length === cm.foglio.gruppi.length ? 'tutti i gruppi' : 'gruppi ' + r.gruppi.join(', ')) }); });
    out.versioniComitive = ['generale', 'personale', 'tabella'].filter((v) => V('bc:com:' + v));
    if (out.versioniComitive.length) out.comitive = cm;
  }
  // espositori
  if (out.io.oem) {
    try {
      const ss = foglioEspositori_(), pub = ss.getSheetByName('Pubblicati');
      const r = pub ? oemRiga_(ss, pub, mese) : 0;
      if (r) {
        out.espositori = { quando: iso_(pub.getRange(r, 3).getValue()) };
        const X = JSON.parse(String(pub.getRange(r, 2).getValue()));
        const posti = {}; (X.postazioni || []).forEach((x) => { posti[x.id] = x.nome; });
        Object.keys(X.turni || {}).forEach((kk) => {
          const chi = X.turni[kk] || [];
          if (!chi.some(mie)) return;
          const [d, pid, ora] = kk.split('|');
          const con = chi.filter((n) => n && !mie(n)).map((n) => String(n).replace(/^txt:/, '').toUpperCase());
          out.impegni.push({ data: d, tipo: 'oem', testo: 'Espositori · ' + (posti[pid] || pid) + ' · ' + ora, dett: con.length ? 'con ' + con.join(', ') : '' });
        });
      }
    } catch (e) { /* Foglio espositori non raggiungibile */ }
  }
  out.impegni.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  // schede della bacheca per pulizie, comitive ed espositori (parti e reparti hanno già i loro dettagli)
  out.impegni.forEach((x) => {
    if (x.titolo) return;
    if (x.tipo === 'pul') {
      const m = /^(Coordinatore|Referente) pulizie(?: \(solo ([^)]+)\))?(?: · (settimana del .+))?$/.exec(x.testo), g = /^Pulizia generale · (\w+)/.exec(x.testo);
      x.col = '#2E75B5';
      if (g) { x.titolo = 'Pulizia generale'; x.ruolo = g[1].charAt(0).toUpperCase() + g[1].slice(1); }
      else if (m) { x.titolo = 'Pulizie della Sala' + (m[2] ? ' · dopo l\'adunanza' : ''); x.ruolo = m[1]; x.sett = !m[2]; }
      else x.titolo = x.testo;
    } else if (x.tipo === 'com') {
      const m = /^Comitiva( della domenica| del gruppo)? (\d{1,2}:\d{2}) · (.*)$/.exec(x.testo);
      x.col = '#A86F00'; x.ruolo = 'Conduttore';
      if (m) { x.titolo = m[1] ? 'Comitiva' + m[1] : 'Comitiva di congregazione'; x.ora = m[2]; x.dett = m[3]; } else x.titolo = x.testo;
    } else if (x.tipo === 'oem') {
      const m = /^Espositori · (.*) · ([^·]+)$/.exec(x.testo);
      x.col = '#2F7F8C'; x.ruolo = 'Espositori';
      if (m) { x.titolo = 'Postazione ' + m[1]; x.ora = m[2].trim(); } else x.titolo = x.testo;
    }
  });
  if (out.espositori && !V('bc:oem')) delete out.espositori;
  // gruppi di servizio e organigramma: come pubblicati da Luca
  [['gruppi', 'gruppi', 'bc:gruppi'], ['org', 'organigramma', 'bc:org']].forEach(([k2, q, v]) => { if (!V(v)) return; const x = leggiImpostazione_('pub:' + q, null); if (x) out[k2] = x; });
  out.mieiPub = { reparti: !!rp, comitive: !!cm };
  out.impegni.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  return out;
}

/** Programmi pubblicati per la bacheca (la pagina dei programmi in sola lettura). */
function pa_bacheca(k) {
  const io = richiedi_(k);
  const p = persone_().find((x) => x.id === io.id) || {};
  const ss = foglioProgrammi_();
  const valori = {};
  valori_('Impostazioni').slice(1).forEach((r) => { if (/^pub:programmi-(inf|fs):/.test(String(r[0])) && r[1]) Object.assign(valori, JSON.parse(String(r[1])).dati || {}); });
  const adrep = vede_(io, 'bc:adrep');
  return { email: io.nome, ruolo: 'legge', impostazioni: coppie_(ss.getSheetByName('Impostazioni')), valori: valori, podio: {}, bacheca: true, conReparti: adrep, reparti: adrep ? repartiPerProgramma_(true) : {},
    cal: calendarioProgramma_(), mesiPubblicati: mesiPubblicati_() };
}
/** Espositori pubblicati per la bacheca. */
function oem_bacheca(k) {
  const io = richiedi_(k);
  const p = persone_().find((x) => x.id === io.id) || {};
  if (!p.oem && !io.tutto) throw new Error('Il programma espositori lo vedono gli abilitati all\'opera pubblica.');
  const ss = foglioEspositori_(), pub = ss.getSheetByName('Pubblicati'), mesi = {};
  if (pub && pub.getLastRow() > 1) pub.getRange(2, 1, pub.getLastRow() - 1, 2).getValues().forEach((r) => { if (r[0]) mesi[oemChiave_(ss, r[0])] = { dati: String(r[1]), rev: 0 }; });
  return { email: io.nome, ruolo: 'legge', mesi: mesi, carrelli: {}, catalogo: [] };
}

/** I reparti di ogni adunanza nella forma delle schede «Reparti» del programma (vista «Adunanze e reparti»).
 *  pubblicati = true: solo le turnazioni pubblicate (bacheca); altrimenti quelle in lavorazione (chi compila). */
function repartiPerProgramma_(pubblicati) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const out = {};
  const ET = { USC_COORD: 'Coordinatore', USC_ING: 'Ingresso', USC_AUD: 'Auditorium', USC_PAR: 'Parcheggio', AV_POD: 'Podio', AV_MIC: 'Mic.', AV_MIX: 'Mixer', AV_PC: 'PC', LET: 'Letteratura', TER: 'Territori' };
  const SEZ = [['Uscieri', ['USC_COORD', 'USC_ING', 'USC_AUD', 'USC_PAR']], ['Letteratura e territori', ['LET', 'TER']], ['Audio/Video', ['AV_POD', 'AV_MIC', 'AV_MIX', 'AV_PC']]];
  const POSTI = { USC_AUD: 2, USC_PAR: 2, AV_MIC: 2 };
  const tutti = persone_(), sg = sigle_(tutti);
  [-1, 0, 1, 2, 3].forEach((n) => {
    const m = meseDopo_(oggi_().slice(0, 7), n);
    const x = pubblicati ? (leggiImpostazione_('pub:reparti:' + m, null) || {}).dati : leggiImpostazione_('reparti:' + m, null);
    if (!x) return;
    x.turni = scompatta_(x.turni); x.gruppi = x.gruppi || {}; x.generali = x.generali || {};
    applicaPulizie_(x, settimane_(cal, m).map((w) => w.lunedi), pubblicati);
    const turni = x.turni;
    settimane_(cal, m).forEach((w) => {
      const chi = (inc, pos, ad) => { const t = turni.find((y) => y.settimana_id === w.lunedi && y.incarico_id === inc && y.posizione === pos && y.adunanza_id === ad); return t ? sg[t.persona_id] || '' : ''; };
      const sett = {};
      ['INFRA', 'FINE'].forEach((tipo) => {
        const ad = w.lunedi + '-' + tipo;
        if (!turni.some((y) => y.adunanza_id === ad)) return;
        sett[tipo] = SEZ.map(([titolo, incs]) => ({ titolo: titolo, righe: [].concat.apply([], incs.map((inc) => {
          const np = POSTI[inc] || 1, r = [];
          for (let p = 1; p <= np; p++) r.push([ET[inc] + (inc === 'AV_MIC' ? ' ' + p + (p === 1 ? ' (sx)' : ' (dx)') : ''), chi(inc, p, ad)]);
          return r;
        })) }));
      });
      if (!Object.keys(sett).length) return;
      const cb = x.pulizieCambi || {}, pulRighe = [];
      [['c', 'Coordinatore', 'PUL_COORD'], ['r', 'Referente', 'PUL_REF']].forEach(([r, et, inc]) => {
        const di = (suf) => { const v = (cb[w.lunedi + suf] || {})[r]; return v ? sg[v] || '' : chi(inc, 1, null); }, i = di('-INFRA'), f = di('-FINE');
        if (r === 'r' && !i && !f) return;
        if (i === f) pulRighe.push([et, i]);
        else w.adunanze.forEach((a) => pulRighe.push([et + ' ' + breveIt_(a.data).split(' ')[0].toLowerCase(), a.tipo === 'inf' ? i : f]));
      });
      sett.pulizie = { gruppo: (x.gruppi || {})[w.lunedi] || '', righe: pulRighe };
      out[w.lunedi] = sett;
    });
  });
  return out;
}


/* ═════════════════════ Ruoli, gruppi di servizio, chi vede cosa ═════════════════════
 * Una sola fonte: i ruoli stanno nell'anagrafica (sezioni «RUOLI NEI REPARTI» e «RUOLI DEGLI ANZIANI», colonna Ruolo
 * del gruppo). Le pagine Reparti, Ruoli degli anziani e Gruppi di servizio sono un altro modo di guardare le stesse celle:
 * scrivono con salva() come l'anagrafica. Il comitato di servizio si ricava dagli incaricati dei suoi tre compiti.
 * «Chi vede cosa» (solo Luca): per ogni cosa del portale (immagini WhatsApp, fogli della bacheca) i ruoli che la vedono. */

/** Crea in fondo all'anagrafica la sezione dei ruoli degli anziani (una volta sola). */
function og_prepara(k) {
  richiedi_(k, true);
  const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
  if (struttura_(sh).some((x) => x.tipoRuolo === 'anziani')) return portale(k);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ultima = sh.getLastColumn(), c0 = ultima + 1, n = COMPITI_ANZIANI_.length;
    if (sh.getMaxColumns() < c0 + n - 1) sh.insertColumnsAfter(sh.getMaxColumns(), c0 + n - 1 - sh.getMaxColumns());
    sh.getRange(RIGA_SEZIONI, ultima, 3, 1).copyFormatToRange(sh, c0, c0 + n - 1, RIGA_SEZIONI, RIGA_REGOLE);
    sh.getRange(RIGA_SEZIONI, c0).setValue(SEZ_ANZIANI_);
    sh.getRange(RIGA_TITOLI, c0, 1, n).setValues([COMPITI_ANZIANI_]);
    sh.getRange(RIGA_REGOLE, c0, 1, n).setValues([COMPITI_ANZIANI_.map(() => 'nominati')]);
    const righe = Math.max(sh.getMaxRows() - RIGA_DATI + 1, 1);
    sh.getRange(RIGA_DATI, c0, righe, n).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(RUOLI_ANZIANI_.slice(1), true).setAllowInvalid(false).build());
    scheda_('Registro').appendRow([new Date(), '', 'Portale', 'anagrafica', 'Aggiunta la sezione «' + SEZ_ANZIANI_ + '» (' + n + ' compiti)']);
  } finally { lock.releaseLock(); }
  dimentica_(FOGLIO); delete MEMO_.struttura;
  return portale(k);
}

/** Solo Luca: un nuovo reparto = una nuova colonna in «RUOLI NEI REPARTI», dopo l'ultimo reparto (stesse scelte: sorvegliante, coordinatore, assistente). */
function og_nuovoReparto(k, nome) {
  richiedi_(k, true);
  nome = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  if (!nome) throw new Error('Scrivi il nome del reparto.');
  const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
  const col = struttura_(sh);
  if (col.some((x) => x.ruolo && norm_(x.titolo) === norm_(nome))) throw new Error('Il reparto «' + nome + '» c\'è già.');
  const rep = col.filter((x) => x.tipoRuolo === 'reparto');
  if (!rep.length) throw new Error('In anagrafica non c\'è la sezione «RUOLI NEI REPARTI».');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const dopo = rep[rep.length - 1].c, c = dopo + 1;
    sh.insertColumnAfter(dopo);
    sh.getRange(RIGA_SEZIONI, dopo, sh.getMaxRows(), 1).copyFormatToRange(sh, c, c, RIGA_SEZIONI, sh.getMaxRows());
    sh.getRange(RIGA_SEZIONI, c).setValue('');
    sh.getRange(RIGA_TITOLI, c).setValue(nome);
    sh.getRange(RIGA_REGOLE, c).setValue('fratelli');
    const righe = Math.max(sh.getMaxRows() - RIGA_DATI + 1, 1);
    sh.getRange(RIGA_DATI, c, righe, 1).clearContent().setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(RUOLI_REPARTO_.slice(1), true).setAllowInvalid(false).build());
    scheda_('Registro').appendRow([new Date(), '', 'Portale', 'anagrafica', 'Aggiunto il reparto «' + nome + '» nei ruoli dei reparti']);
  } finally { lock.releaseLock(); }
  dimentica_(FOGLIO); delete MEMO_.struttura;
  return portale(k);
}

function strutturaMemo_() {
  return MEMO_.struttura || (MEMO_.struttura = struttura_(SpreadsheetApp.getActive().getSheetByName(FOGLIO)));
}
const rkReparto_ = (v) => (v === 'Sorvegliante' ? 'sorv' : eCoordinatore_(v) ? 'coord' : v === 'Assistente' ? 'ass' : '');

/** I ruoli di chi usa il portale, come chiavi: «tutti», «anziani», «comp:inf», «rep:Audio/Video:coord», «anz:Segretario:inc», «cs»… */
function chiaviRuoli_(io) {
  const out = { tutti: true };
  const p = persone_().find((x) => x.id === io.id);
  (io.ambiti || []).forEach((a) => { if (a !== 'tutto') out['comp:' + a] = true; });
  if (!p) return out;
  const r = p.riga, nomina = r[C.nomina - 1];
  if (nomina === 'Anziano') out.anziani = true;
  if (nomina === 'Servitore di ministero') out.servitori = true;
  if (p.reparti) out['abil:reparti'] = true;
  if (p.oem) out['abil:oem'] = true;
  const rg = String(r[C.ruolo - 1] || '');
  if (rg === 'SGS' || rg === 'SDG') out['grp:sorv'] = true;
  if (rg === 'ASS') out['grp:ass'] = true;
  strutturaMemo_().filter((x) => x.ruolo).forEach((x) => {
    const v = String(r[x.c - 1] || '');
    if (!v) return;
    if (x.tipoRuolo === 'reparto') { const s = rkReparto_(v); if (s) out['rep:' + x.titolo + ':' + s] = true; }
    if (x.tipoRuolo === 'anziani') {
      out['anz:' + x.titolo + ':' + (v === 'Incaricato' ? 'inc' : 'ass')] = true;
      if (v === 'Incaricato' && COMITATO_SERVIZIO_.indexOf(x.titolo) >= 0) out.cs = true;
    }
  });
  return out;
}
/** Le cose del portale che si possono mostrare o nascondere, con chi le vede se Luca non ha deciso altro (come prima). */
function vociPortale_() {
  const rep = (t) => ['rep:' + t + ':sorv', 'rep:' + t + ':coord', 'rep:' + t + ':ass'];
  return [
    { k: 'wa:pres:INFRA', g: 'Pronto per WhatsApp', n: 'Presidente · infrasettimanale', d: ['anziani', 'servitori', 'comp:inf', 'comp:fs'] },
    { k: 'wa:pres:FINE', g: 'Pronto per WhatsApp', n: 'Presidente · fine settimana', d: ['anziani', 'servitori', 'comp:inf', 'comp:fs'] },
    { k: 'wa:prove:INFRA', g: 'Pronto per WhatsApp', n: 'Audio/Video · prove · infrasettimanale', d: ['comp:inf'].concat(rep('Audio/Video')) },
    { k: 'wa:prove:FINE', g: 'Pronto per WhatsApp', n: 'Audio/Video · prove · fine settimana', d: ['comp:fs'].concat(rep('Audio/Video')) },
    { k: 'wa:rep:av', g: 'Pronto per WhatsApp', n: 'Reparto Audio/Video', d: rep('Audio/Video') },
    { k: 'wa:rep:usc', g: 'Pronto per WhatsApp', n: 'Reparto Uscieri', d: rep('Uscieri') },
    { k: 'wa:rep:let', g: 'Pronto per WhatsApp', n: 'Reparto Letteratura e territori', d: rep('Letteratura e territori') },
    { k: 'wa:rep:pul', g: 'Pronto per WhatsApp', n: 'Pulizie', d: rep('Pulizie') },
    { k: 'wa:sala', g: 'Pronto per WhatsApp', n: 'Pulizie · da proiettare in Sala', d: rep('Audio/Video').concat(rep('Pulizie')) },
    { k: 'bc:inf', g: 'Bacheca', n: 'Adunanza infrasettimanale', d: ['tutti'] },
    { k: 'bc:fs', g: 'Bacheca', n: 'Adunanza del fine settimana', d: ['tutti'] },
    { k: 'bc:adrep', g: 'Bacheca', n: 'Adunanze e reparti', d: ['anziani', 'servitori'] },
    { k: 'bc:rep', g: 'Bacheca', n: 'Turnazione reparti (foglio generale)', d: ['abil:reparti'] },
    { k: 'bc:pul', g: 'Bacheca', n: 'Programma pulizie', d: ['tutti'] },
    { k: 'bc:com:generale', g: 'Bacheca', n: 'Comitive · generale', d: ['anziani', 'servitori'] },
    { k: 'bc:com:personale', g: 'Bacheca', n: 'Comitive · le mie comitive', d: ['anziani', 'servitori'] },
    { k: 'bc:com:tabella', g: 'Bacheca', n: 'Comitive · tabella informazioni', d: ['tutti'] },
    { k: 'bc:oem', g: 'Bacheca', n: 'Programma espositori', d: ['abil:oem'] },
    { k: 'bc:gruppi', g: 'Bacheca', n: 'Gruppi di servizio', d: ['tutti'] },
    { k: 'bc:org', g: 'Bacheca', n: 'Organigramma della congregazione', d: ['tutti'] },
  ];
}
/** Tutti i ruoli che si possono scegliere, a gruppi, dall'anagrafica di oggi. */
function catalogoRuoli_() {
  const col = strutturaMemo_().filter((x) => x.ruolo);
  const g = [
    { t: 'Tutti', r: [['tutti', 'Tutti i proclamatori']] },
    { t: 'Nomine', r: [['anziani', 'Anziani'], ['servitori', 'Servitori di ministero'], ['cs', 'Comitato di servizio']] },
    { t: 'Ruoli degli anziani', r: [].concat.apply([], col.filter((x) => x.tipoRuolo === 'anziani').map((x) => [['anz:' + x.titolo + ':inc', x.titolo + ' · incaricato'], ['anz:' + x.titolo + ':ass', x.titolo + ' · assistenti']])) },
    { t: 'Reparti', r: [].concat.apply([], col.filter((x) => x.tipoRuolo === 'reparto').map((x) => [['rep:' + x.titolo + ':sorv', x.titolo + ' · sorvegliante'], ['rep:' + x.titolo + ':coord', x.titolo + ' · coordinatore'], ['rep:' + x.titolo + ':ass', x.titolo + ' · assistenti']])) },
    { t: 'Gruppi di servizio', r: [['grp:sorv', 'Sorveglianti e servitori dei gruppi'], ['grp:ass', 'Assistenti dei gruppi']] },
    { t: 'Chi compila', r: [['comp:inf', 'Programma infrasettimanale'], ['comp:fs', 'Programma del fine settimana'], ['comp:reparti', 'Turnazione reparti'], ['comp:comitive', 'Comitive'], ['comp:oem', 'Espositori']] },
    { t: 'Abilitati', r: [['abil:reparti', 'In turnazione reparti'], ['abil:oem', 'Opera pubblica (espositori)']] },
  ];
  return g.filter((x) => x.r.length);
}
function permessi_() { return MEMO_.permessi || (MEMO_.permessi = leggiImpostazione_('permessi', {})); }
function vedeVoce_(voce, chiavi) {
  const P = permessi_();
  const lista = P[voce] || (vociPortale_().find((v) => v.k === voce) || { d: [] }).d;
  return lista.some((x) => chiavi[x]);
}
/** Chi vede cosa per chi usa il portale (Luca sempre tutto). */
function vede_(io, voce) { return !!io.tutto || vedeVoce_(voce, chiaviRuoli_(io)); }

const nomePersona_ = (p) => (p.n + ' ' + p.cognome).trim();
/** Sui fogli dei gruppi e dell'organigramma: prima il cognome, poi il nome. */
const nomeCN_ = (p) => (p.cognome + ' ' + p.n).trim();
const perCognome_ = (a, b) => (a.cognome + ' ' + a.n).localeCompare(b.cognome + ' ' + b.n, 'it');
/** I numeri della congregazione (proclamatori attivi): anziani, servitori, pionieri, non battezzati. */
function numeriCongregazione_() {
  const pp = proclamatori_(), n = (f) => pp.filter(f).length, nomina = (p) => p.riga[C.nomina - 1];
  return { proclamatori: pp.length, anziani: n((p) => nomina(p) === 'Anziano'), servitori: n((p) => nomina(p) === 'Servitore di ministero'),
    pr: n((p) => p.servizio === 'PR'), pa: n((p) => p.servizio === 'PA'), nb: n((p) => p.servizio === 'NB') };
}
/** I gruppi di servizio per il foglio: intestazione dal cognome di chi lo guida; prima il sorvegliante (o il servitore)
 *  del gruppo, poi l'assistente, poi gli altri in ordine alfabetico per cognome. */
function datiGruppi_() {
  const per = {};
  proclamatori_().forEach((p) => { if (p.gruppo) (per[p.gruppo] = per[p.gruppo] || []).push(p); });
  const ord = (p) => ({ SGS: 0, SDG: 1, ASS: 2 })[String(p.riga[C.ruolo - 1] || '')] ?? 3;
  const gruppi = Object.keys(per).map((g) => {
    const m = per[g].slice().sort((a, b) => ord(a) - ord(b) || perCognome_(a, b));
    const capo = m.find((p) => ord(p) < 2);
    return { gruppo: g, titolo: capo ? capo.cognome : g, guida: capo ? String(capo.riga[C.ruolo - 1]) : '',
      membri: m.map((p) => ({ nome: nomeCN_(p), sigla: String(p.riga[C.sigla - 1] || ''), capo: ord(p) < 2, ass: ord(p) === 2 })) };
  });
  gruppi.sort((a, b) => a.titolo.localeCompare(b.titolo, 'it'));
  return { cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia'), gruppi: gruppi, n: proclamatori_().length, numeri: numeriCongregazione_(), quando: iso_(new Date()) };
}
/** Organigramma: ruoli degli anziani (con gli assistenti), comitato di servizio, reparti. Nomi: cognome e nome, in ordine alfabetico. */
function datiOrganigramma_() {
  const col = strutturaMemo_().filter((x) => x.ruolo), pp = persone_();
  const chi = (x, val) => pp.filter((p) => { const v = String(p.riga[x.c - 1] || ''); return typeof val === 'function' ? val(v) : v === val; }).sort(perCognome_).map(nomeCN_);
  const anziani = col.filter((x) => x.tipoRuolo === 'anziani').map((x) => ({ compito: x.titolo, incaricati: chi(x, 'Incaricato'), assistenti: chi(x, 'Assistente') }));
  const comitato = COMITATO_SERVIZIO_.map((t) => { const a = anziani.find((x) => x.compito === t); return { compito: t, chi: a ? a.incaricati : [] }; });
  const reparti = col.filter((x) => x.tipoRuolo === 'reparto').map((x) => ({ reparto: x.titolo, sorveglianti: chi(x, 'Sorvegliante'), coordinatori: chi(x, eCoordinatore_), assistenti: chi(x, 'Assistente') }));
  const nomina = (v) => pp.filter((p) => p.riga[C.nomina - 1] === v).sort(perCognome_).map(nomeCN_);
  return { cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia'), comitato: comitato, anziani: anziani, reparti: reparti, pronto: anziani.length > 0,
    elenchi: { anziani: nomina('Anziano'), servitori: nomina('Servitore di ministero') }, mostraElenchi: !!leggiImpostazione_('org:elenchi', false), quando: iso_(new Date()) };
}
/** Opzioni dei fogli di «Ruoli e gruppi» (solo Luca): per ora l'elenco di anziani e servitori nell'organigramma. */
function og_opzione(k, chiave, valore) {
  richiedi_(k, true);
  if (chiave !== 'org:elenchi') throw new Error('Opzione sconosciuta.');
  scriviImpostazione_(chiave, !!valore);
  return datiOrganigramma_();
}
/** La pagina «Ruoli e gruppi» (solo Luca). */
function og_stato(k) {
  richiedi_(k, true);
  const pub = (q) => { const x = leggiImpostazione_('pub:' + q, null); return x ? x.quando : ''; };
  const P = permessi_();
  return { voci: vociPortale_().map((v) => ({ k: v.k, g: v.g, n: v.n, d: v.d, scelti: P[v.k] || null })), catalogo: catalogoRuoli_(),
    gruppi: datiGruppi_(), org: datiOrganigramma_(), pub: { gruppi: pub('gruppi'), org: pub('organigramma') },
    persone: persone_().slice().sort(perCognome_).map((p) => ({ id: p.id, nome: nomePersona_(p) })) };
}
function og_salvaPermessi(k, perm) {
  const io = richiedi_(k, true);
  const voci = {}; vociPortale_().forEach((v) => { voci[v.k] = true; });
  const out = {};
  Object.keys(perm || {}).forEach((v) => { if (voci[v] && Array.isArray(perm[v])) out[v] = perm[v].map(String).filter((x) => x.length < 120).slice(0, 80); });
  scriviImpostazione_('permessi', out); delete MEMO_.permessi;
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'permessi', 'Chi vede cosa aggiornato (' + Object.keys(out).length + ' voci personalizzate)']);
  return true;
}
/** «Guarda come…»: le cose che una persona vede, con i suoi ruoli. */
function og_guardaCome(k, id) {
  richiedi_(k, true);
  const acc = Object.values(mappaAccessi_()).find((x) => x[0] === String(id));
  const amb = acc ? acc[2].split(',').map((y) => y.trim()).filter(Boolean) : [];
  const io = { id: String(id), ambiti: amb, tutto: amb.indexOf('tutto') >= 0 };
  const ch = chiaviRuoli_(io);
  return { tutto: io.tutto, ruoli: Object.keys(ch), voci: vociPortale_().filter((v) => io.tutto || vedeVoce_(v.k, ch)).map((v) => v.k) };
}
/** Pubblica in bacheca il foglio dei gruppi o l'organigramma così com'è adesso. */
function og_pubblica(k, quale) {
  const io = richiedi_(k, true);
  if (quale !== 'gruppi' && quale !== 'organigramma') throw new Error('Foglio sconosciuto.');
  scriviImpostazione_('pub:' + quale, { quando: iso_(new Date()), dati: quale === 'gruppi' ? datiGruppi_() : datiOrganigramma_() });
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'bacheca', (quale === 'gruppi' ? 'Gruppi di servizio' : 'Organigramma') + ' pubblicato']);
  return iso_(new Date());
}

/* ═════════════════════════ Pronto per WhatsApp ═════════════════════════
 * Settimana per settimana, le immagini da mandare nei gruppi:
 * - Presidente e «Audio/Video · prove» di ogni adunanza: le conferma chi compila quel programma (inf / fs);
 * - Reparti (Audio/Video, Uscieri, Letteratura e territori, Pulizie): confermate da sole quando Luca pubblica la turnazione.
 * Chi vede cosa: il presidente tutti i nominati; le prove chi compila e chi coordina l'Audio/Video;
 * ogni reparto chi lo coordina o lo assiste (colonne «RUOLI NEI REPARTI»). Luca vede tutto. */
const WA_REPARTI_ = { av: 'Audio/Video', usc: 'Uscieri', let: 'Letteratura e territori', pul: 'Pulizie' };
function ruoliReparto_(p) {
  const out = {};
  if (!p || !p.riga) return out;
  struttura_(SpreadsheetApp.getActive().getSheetByName(FOGLIO)).filter((x) => x.ruolo).forEach((x) => { const v = String(p.riga[x.c - 1] || ''); if (v) out[x.titolo] = v; });
  return out;
}
/** Coordinatore del reparto (anche il valore di prima «Coordinatore»). */
const eCoordinatore_ = (v) => v === 'Coordinatore del reparto' || v === 'Coordinatore';
/** Il programma pulizie lo compila Luca e il coordinatore del reparto Pulizie. */
function puoPulizie_(io) {
  if (io.tutto) return true;
  const p = persone_().find((x) => x.id === io.id);
  return !!p && eCoordinatore_(ruoliReparto_(p)['Pulizie']);
}
/** I gruppi di cui vede le immagini delle pulizie per il gruppo di servizio: Luca e il reparto Pulizie tutti ("*"),
 *  sorvegliante (SGS/SDG) e assistente (ASS) solo il proprio gruppo. */
function gruppiPulizieVisibili_(io) {
  if (io.tutto) return ['*'];
  const p = persone_().find((x) => x.id === io.id);
  if (!p) return [];
  if (rkReparto_(ruoliReparto_(p)['Pulizie'] || '')) return ['*'];
  const rg = String(p.riga[C.ruolo - 1] || '');
  return (rg === 'SGS' || rg === 'SDG' || rg === 'ASS') && p.gruppo ? [p.gruppo] : [];
}
function waVede_(io) {
  let comp = null; try { comp = ruoloProgrammi_(io); } catch (e) { /* non compila */ }
  const tutto = !!io.tutto, ch = chiaviRuoli_(io);
  const v = (voce) => tutto || vedeVoce_(voce, ch);
  const presT = { INFRA: v('wa:pres:INFRA'), FINE: v('wa:pres:FINE') };
  const rep = {}; Object.keys(WA_REPARTI_).forEach((k) => { rep[k] = v('wa:rep:' + k); });
  // chi compila un'adunanza vede sempre le sue immagini: le deve confermare
  return { comp: comp, pres: presT.INFRA || presT.FINE || !!comp, presT: presT,
    prove: { INFRA: v('wa:prove:INFRA') || comp === 'inf' || comp === 'tutto', FINE: v('wa:prove:FINE') || comp === 'fs' || comp === 'tutto' },
    rep: rep, sala: v('wa:sala'), grp: gruppiPulizieVisibili_(io), luca: tutto };
}
function waQualcosa_(v) { return v.pres || v.sala || v.prove.INFRA || v.prove.FINE || Object.keys(v.rep).some((k) => v.rep[k]) || !!(v.grp && v.grp.length); }
/** Le pulizie di una settimana per ogni gruppo di servizio di turno (immagini A e C per il gruppo). Dal programma pulizie
 *  pubblicato, altrimenti da quello in preparazione (come il messaggio Telegram del lunedì). */
function pulizieGruppiWA_(lunedi, ads, grp, nome) {
  const e = puliziaSettimana_(lunedi, true) || puliziaSettimana_(lunedi, false);
  if (!e || !grp || !grp.length) return [];
  const tutti = grp.indexOf('*') >= 0, uguale = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
  const ad = ads.map((a) => ({ tipo: a.tipo, data: a.data, ora: a.ora || '' })).sort((a, b) => (a.data < b.data ? -1 : 1));
  const gen = e.gg || e.gd || e.gc || e.gr, turno = gruppiPul_(e), genDi = e.gg ? gruppiGen_(e) : gen && !e.gs ? turno : []; // senza gruppo = i gruppi della settimana; data presa dal programma della Sala e gruppo non scelto = ancora nessuno
  const di = (x, t) => nome(pulA_(e, x, t === 'INFRA' ? 'I' : 'F')), sett = (x) => (pulA_(e, x, 'I') === pulA_(e, x, 'F') ? nome(pulA_(e, x, 'I')) : null);
  const out = [];
  turno.concat(genDi).filter((g, i, a) => g && a.findIndex((x) => uguale(x, g)) === i).forEach((g) => {
    if (!tutti && !grp.some((x) => uguale(x, g))) return;
    const dopo = turno.some((x) => uguale(x, g));
    out.push({ gruppo: g, con: dopo ? turno.filter((x) => !uguale(x, g)).join(', ') : '', adunanze: dopo ? ad.map((a) => Object.assign({ coord: di('c', a.tipo), ref: di('r', a.tipo) }, a)) : [],
      coord: dopo ? sett('c') : null, ref: dopo ? sett('r') : null,
      generale: genDi.some((x) => uguale(x, g)) ? { data: e.gd || '', ora: e.go || '', coord: nome(e.gc), ref: nome(e.gr) } : null });
  });
  return out;
}
/** La diapositiva da proiettare in Sala a fine adunanza: gruppi di turno e, se quella settimana c'è, la data della pulizia generale.
 *  Dal programma pulizie pubblicato, altrimenti da quello in preparazione (come le immagini per il gruppo); senza nomi di persone (scelta di Luca). */
function salaWA_(lunedi, ads) {
  const e = puliziaSettimana_(lunedi, true) || puliziaSettimana_(lunedi, false), g = gruppiPul_(e);
  if (!g.length || !ads.length) return null;
  return { gruppi: g, tutti: /^tutt/i.test(g[0]), adunanze: ads.map((a) => ({ tipo: a.tipo, data: a.data })), generale: e.gd ? { data: e.gd, gruppi: gruppiGen_(e) } : null };
}
/** Le turnazioni pubblicate, settimana per settimana, con i nomi interi (per le immagini). */
function repartiWA_(vede) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const nomi = {}; persone_().forEach((p) => { nomi[p.id] = { v: (p.n + ' ' + p.cognome).trim(), nome: p.n, cognome: p.cognome }; });
  const nome = (v) => { if (!v) return null; if (String(v).indexOf('txt:') === 0) return { v: String(v).slice(4) }; return nomi[v] || null; };
  const out = {};
  const SEZ = { usc: [['USC_COORD', 'Coordinatore', 1], ['USC_ING', 'Ingresso', 1], ['USC_AUD', 'Auditorium', 2], ['USC_PAR', 'Parcheggio', 2]],
    av: [['AV_POD', 'Podio', 1], ['AV_MIC', 'Mic.', 2], ['AV_MIX', 'Mixer', 1], ['AV_PC', 'PC', 1]], let: [['LET', 'Letteratura', 1], ['TER', 'Territori', 1]] };
  const vedeAd = vede.rep.av || vede.rep.usc || vede.rep.let;
  [-1, 0, 1, 2].forEach((n) => {
    const m = meseDopo_(oggi_().slice(0, 7), n), sett = settimane_(cal, m);
    const pub = vedeAd ? leggiImpostazione_('pub:reparti:' + m, null) : null;
    const x = pub && pub.dati ? JSON.parse(JSON.stringify(pub.dati)) : null;
    const turni = x ? scompatta_(x.turni) : [];
    const ads = adunanzeReparti_(cal, sett, (x && x.nessuna) || {});
    sett.forEach((w) => {
      if (out[w.lunedi] || w.lunedi < piu_(oggi_(), -6)) return;
      const chi = (inc, pos, ad) => { const t = turni.find((y) => y.settimana_id === w.lunedi && y.incarico_id === inc && y.posizione === pos && y.adunanza_id === ad); return t ? nome(t.persona_id) : null; };
      const s = { lunedi: w.lunedi, al: piu_(w.lunedi, 6), adunanze: [], pubblicato: pub ? pub.quando : '', colori: coloriMese_(m) };
      if (x) ads.filter((a) => a.settimana_id === w.lunedi && !a.nessuna).forEach((a) => {
        const ad = { tipo: a.tipo, data: a.data, ora: a.ora };
        Object.keys(SEZ).forEach((k) => {
          if (!vede.rep[k]) return;
          ad[k] = [];
          SEZ[k].forEach(([inc, et, np]) => { for (let p = 1; p <= np; p++) ad[k].push([np > 1 ? et + ' ' + p + (inc === 'AV_MIC' ? (p === 1 ? ' (sx)' : ' (dx)') : '') : et, chi(inc, p, a.id)]); });
        });
        s.adunanze.push(ad);
      });
      // pulizie: dal programma pulizie pubblicato
      const e = vede.rep.pul ? puliziaSettimana_(w.lunedi, true) : null;
      const ep = (x, t) => nome(pulA_(e, x, t)), stessa = (x) => pulA_(e, x, 'I') === pulA_(e, x, 'F');
      if (e && (e.g || e.gg || e.gd || ['c', 'r'].some((x) => pulA_(e, x, 'I') || pulA_(e, x, 'F')))) {
        s.pul = { gruppo: gruppiPulTesto_(e), coord: stessa('c') ? ep('c', 'I') : null, ref: stessa('r') ? ep('r', 'I') : null,
          diversi: stessa('c') && stessa('r') ? null : w.adunanze.map((a) => ({ data: a.data, coord: ep('c', a.tipo === 'inf' ? 'I' : 'F'), ref: ep('r', a.tipo === 'inf' ? 'I' : 'F') })),
          generale: e.gg || e.gd || e.gc || e.gr ? { gruppo: e.gg || '', data: e.gd || '', coord: nome(e.gc), ref: nome(e.gr) } : null };
        if (!s.adunanze.length) s.quando = ads.filter((a) => a.settimana_id === w.lunedi && !a.nessuna).map((a) => a.data + ' ' + (a.ora || '19:30')).sort()[0] || '';
      }
      const adW = ads.filter((a) => a.settimana_id === w.lunedi && !a.nessuna);
      const sala = vede.sala ? salaWA_(w.lunedi, adW) : null;
      if (sala) s.sala = sala;
      const pg = pulizieGruppiWA_(w.lunedi, adW, vede.grp, nome);
      if (pg.length) {
        s.pulG = pg;
        if (!s.adunanze.length && !s.quando) s.quando = adW.map((a) => a.data + ' ' + (a.ora || '19:30')).sort()[0] || '';
      }
      if (s.adunanze.length || s.pul || s.pulG || s.sala) out[w.lunedi] = s;
    });
  });
  return out;
}
function confermeRepartiWA_() {
  const out = {};
  valori_('Impostazioni').slice(1).forEach((r) => { const m = /^wa:reparti:(\d{4}-\d{2}-\d{2})$/.exec(String(r[0])); if (m && r[1]) try { out[m[1]] = JSON.parse(String(r[1])); } catch (e) { /* rovinato */ } });
  return out;
}
/** Tutto quello che serve a «Pronto per WhatsApp», filtrato per chi lo apre. */
function wa_stato(k) {
  const io = richiedi_(k);
  const v = waVede_(io);
  if (!waQualcosa_(v)) throw new Error('Non ci sono immagini WhatsApp per te.');
  const ss = foglioProgrammi_();
  const vuole = v.pres || v.prove.INFRA || v.prove.FINE;
  const valori = vuole ? valoriProgramma_(ss) : {};
  return { email: io.nome, ruolo: v.comp || 'legge', impostazioni: coppie_(ss.getSheetByName('Impostazioni')), valori: valori, podio: vuole ? podioPerProgramma_(valori) : {},
    senzaWA: true, cal: calendarioProgramma_(), wa: { vede: v, reparti: repartiWA_(v), conferme: v.luca ? confermeRepartiWA_() : {}, cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia') } };
}
/** Solo Luca: le immagini dei reparti di una settimana, appena generate (confermate in automatico). */
function wa_confermaReparti(k, lunedi, rec) {
  const io = richiedi_(k, true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lunedi))) throw new Error('Settimana non valida');
  scriviImpostazione_('wa:reparti:' + lunedi, { firma: String(rec.firma || ''), quando: String(rec.quando || ''), il: new Date().toISOString(), da: io.nome, png: rec.png || {}, testi: rec.testi || {} });
  registroUnaVolta_(io, 'whatsapp', 'immagini dei reparti generate');
  return true;
}
/** Telegram: le immagini dei reparti di ogni settimana, con lo stesso anticipo, prima della prima adunanza della settimana. */


/* ═════════════════════════ Programma pulizie (anno teocratico) ═════════════════════════
 * Una riga per settimana (lunedì): uno o due gruppi che puliscono dopo le adunanze (g, g2), coordinatore e referente (c, r per tutta
 * la settimana; cI/cF, rI/rF se cambiano fra infrasettimanale e fine settimana), pulizia generale
 * (gruppo, data, coordinatore, referente) e note. Chiave pulizie:AAAA = da settembre AAAA ad agosto AAAA+1.
 * Le persone sono id dell'anagrafica oppure «txt:Nome» (per lo storico, chi non c'è più). I gruppi sono testo:
 * così restano i nomi che i gruppi avevano allora. È l'unica fonte delle pulizie: la turnazione reparti, i fogli,
 * la bacheca e le immagini WhatsApp le leggono da qui (applicaPulizie_). Lo compilano Luca e il coordinatore del reparto Pulizie. */
function annoTeocratico_(lunedi) { const y = Number(lunedi.slice(0, 4)), m = Number(lunedi.slice(5, 7)); return m >= 9 ? y : y - 1; }
function lunediAnno_(anno) {
  const out = []; let d = d_(anno + '-09-01');
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  const fine = anno + 1 + '-08-31';
  while (s_(d) <= fine) { out.push(s_(d)); d.setUTCDate(d.getUTCDate() + 7); }
  return out;
}
function programmaPulizie_(anno, pubblicato) {
  MEMO_.pulizie = MEMO_.pulizie || {};
  const k = anno + (pubblicato ? 'p' : '');
  if (MEMO_.pulizie[k] !== undefined) return MEMO_.pulizie[k];
  const x = pubblicato ? (leggiImpostazione_('pub:pulizie:' + anno + '-09', null) || {}).dati : conSala_(leggiImpostazione_('pulizie:' + anno, null), anno);
  return MEMO_.pulizie[k] = x || null;
}
/* ── Pulizie generali della Sala del Regno ──
 * Il sabato le congregazioni che usano la Sala la puliscono a turno, sempre nello stesso ordine; a rotazione cambiano anche i lavori.
 * Impostazione sala:programma: cong (ordine), nostra, inizio (primo sabato della rotazione), dal (da quando la data della nostra pulizia
 * generale si legge da qui), salta { sabato: motivo } = nessuna pulizia, il turno passa al sabato dopo; cambi { sabato: { c, d } } = solo
 * quel sabato un'altra congregazione (c) o un altro giorno della stessa settimana (d), la rotazione non si sposta.
 * È l'unica fonte della data: nel Programma pulizie si scrivono solo gruppo, ora e incaricati. */
const SALA_BASE_ = { cong: ['Masseria', 'Provinciale', 'Monti', 'Trencia', 'Centro'], nostra: 'Trencia', inizio: '2026-01-03', dal: '2027-01-04',
  salta: { '2026-01-10': 'Assemblea di circoscrizione', '2026-07-18': 'Congresso di zona', '2027-01-02': 'Assemblea di circoscrizione', '2027-07-10': 'Congresso di zona' }, cambi: {} };
const SALA_LAVORI_ = 3; // sale e podio, deposito, acustica + mensili
function programmaSala_() { return MEMO_.sala = MEMO_.sala || Object.assign({}, SALA_BASE_, leggiImpostazione_('sala:programma', {})); }
/** Tutti i sabati di un anno solare: { sab, data, c, l } oppure { sab, salta: motivo }. */
function turniSala_(anno) {
  const P = programmaSala_(), out = []; let i = 0;
  for (let d = P.inizio; d <= anno + '-12-31'; d = piu_(d, 7)) {
    const via = P.salta[d], cb = P.cambi[d] || {}, suo = d.slice(0, 4) === String(anno);
    if (via !== undefined) { if (suo) out.push({ sab: d, salta: via || 'Nessuna pulizia' }); continue; }
    if (suo) { const t = { sab: d, data: cb.d || d, c: cb.c || P.cong[i % P.cong.length], l: i % SALA_LAVORI_ }; if (cb.c || cb.d) t.cambio = true; out.push(t); }
    i++;
  }
  return out;
}
/** I nostri turni: { lunedì: turno }, dall'inizio della lettura automatica. */
function nostriSala_(anno) {
  const P = programmaSala_(), out = {};
  [anno, anno + 1].forEach((y) => turniSala_(y).forEach((t) => { const l = piu_(t.sab, -5); if (t.c === P.nostra && l >= P.dal) out[l] = t; }));
  return out;
}
/** Il programma pulizie con la data della pulizia generale presa dal programma della Sala (gs = gruppo ancora da scegliere). */
function conSala_(x, anno) {
  if (!x) return x;
  const righe = Object.assign({}, x.righe), sett = lunediAnno_(Number(anno)), n = nostriSala_(Number(anno));
  Object.keys(n).forEach((l) => { if (sett.indexOf(l) < 0) return; const e = righe[l] = Object.assign({}, righe[l], { gd: n[l].data }); if (!e.gg) e.gs = true; });
  return Object.assign({}, x, { righe: righe });
}
/** I gruppi della pulizia generale: uno, o due scritti «A + B». */
function gruppiGen_(e) { return String((e && e.gg) || '').split('+').map((x) => x.trim()).filter(Boolean); }
/** Il programma della Sala per la pagina: i sabati dell'anno e, per il programma pulizie, i nostri turni. */
function salaPagina_(annoT) { const P = programmaSala_(); return { cong: P.cong, nostra: P.nostra, dal: P.dal, nostri: nostriSala_(annoT) }; }
function sala_programma(k, anno) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) throw new Error('Il programma pulizie lo compila il coordinatore del reparto Pulizie.');
  anno = Number(anno);
  if (!(anno >= 2026 && anno <= 2040)) throw new Error('Anno non valido.');
  const P = programmaSala_(), sp = {};
  (leggiImpostazione_('calendario', CALENDARIO_BASE_).speciali || []).forEach((x) => { if (x.adunanze === false) sp[piu_(x.lunedi, 5)] = x.nome; });
  return { anno: anno, oggi: oggi_(), cong: P.cong, nostra: P.nostra, turni: turniSala_(anno), eventi: sp };
}
/** Un sabato: cosa = 'salta' (v = motivo), 'cambia' (v = { c, d }) oppure 'normale' (torna alla rotazione). */
function sala_salva(k, anno, sab, cosa, v) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) throw new Error('Il programma pulizie lo compila il coordinatore del reparto Pulizie.');
  sab = String(sab);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sab) || d_(sab).getUTCDay() !== 6) throw new Error('Sabato non valido.');
  if (sab < oggi_()) throw new Error('Le pulizie già fatte non si cambiano.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    dimentica_('Impostazioni');
    const P = programmaSala_(), nuovo = JSON.parse(JSON.stringify(P));
    delete nuovo.salta[sab]; delete nuovo.cambi[sab];
    if (cosa === 'salta') nuovo.salta[sab] = String(v || '').trim().slice(0, 60);
    else if (cosa === 'cambia') {
      const c = {};
      if (v && v.c) { if (P.cong.indexOf(v.c) < 0) throw new Error('Congregazione non valida.'); c.c = v.c; }
      if (v && v.d && v.d !== sab) { if (!/^\d{4}-\d{2}-\d{2}$/.test(v.d) || v.d < piu_(sab, -5) || v.d > piu_(sab, 1)) throw new Error('Il giorno deve essere della stessa settimana (da lunedì a domenica).'); c.d = v.d; }
      if (Object.keys(c).length) nuovo.cambi[sab] = c;
    } else if (cosa !== 'normale') throw new Error('Richiesta non valida.');
    scriviImpostazione_('sala:programma', nuovo);
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'pulizie', 'programma pulizie generali della Sala modificato');
  return sala_programma(k, anno);
}
function puliziaSettimana_(lunedi, pubblicato) { const x = programmaPulizie_(annoTeocratico_(lunedi), pubblicato); return x && x.righe && x.righe[lunedi] || null; }
/** I gruppi di turno in una settimana: uno (g) o due insieme (g, g2). Il testo «Agnello + Muto» è quello di fogli e turnazione. */
function gruppiPul_(e) { return e ? [e.g, e.g2].map((x) => String(x || '').trim()).filter(Boolean) : []; }
function gruppiPulTesto_(e) { return gruppiPul_(e).join(' + '); }
/** Coordinatore ('c') o referente ('r') a un'adunanza ('I' infrasettimanale, 'F' fine settimana): quello dell'adunanza, altrimenti quello della settimana. */
function pulA_(e, ruolo, t) { return e ? e[ruolo + t] || e[ruolo] || '' : ''; }
/** Una sola forma per ogni riga: stessa persona alle due adunanze = campo della settimana (c, r); persone diverse = solo i campi dell'adunanza. */
function normalizzaPul_(e) {
  ['c', 'r'].forEach((x) => {
    const i = pulA_(e, x, 'I'), f = pulA_(e, x, 'F');
    delete e[x]; delete e[x + 'I']; delete e[x + 'F'];
    if (i && i === f) e[x] = i; else { if (i) e[x + 'I'] = i; if (f) e[x + 'F'] = f; }
  });
  return e;
}
/** Le date delle due adunanze di una settimana, dal Calendario: { I: 'AAAA-MM-GG', F: … } (manca quella che non si tiene). */
function datePul_(lunedi) {
  const w = settimane_(leggiImpostazione_('calendario', CALENDARIO_BASE_), lunedi.slice(0, 7)).find((x) => x.lunedi === lunedi), out = {};
  if (w) w.adunanze.forEach((a) => { out[a.tipo === 'inf' ? 'I' : 'F'] = a.data; });
  return out;
}
const idPersona_ = (v) => (v && String(v).indexOf('txt:') !== 0 ? String(v) : '');
/** Mette nello stato di una turnazione (reparti) le pulizie del programma, per le settimane che il programma ha. */
function applicaPulizie_(st, lunedis, pubblicato) {
  st.turni = scompatta_(st.turni); st.gruppi = st.gruppi || {}; st.generali = st.generali || {};
  const fatte = {};
  lunedis.forEach((lun) => {
    const e = puliziaSettimana_(lun, pubblicato);
    if (!e) return;
    fatte[lun] = true;
    st.turni = st.turni.filter((t) => !(t.settimana_id === lun && /^PUL_/.test(t.incarico_id)));
    if (idPersona_(e.c)) st.turni.push({ settimana_id: lun, adunanza_id: null, incarico_id: 'PUL_COORD', posizione: 1, persona_id: idPersona_(e.c) });
    if (idPersona_(e.r)) st.turni.push({ settimana_id: lun, adunanza_id: null, incarico_id: 'PUL_REF', posizione: 1, persona_id: idPersona_(e.r) });
    st.pulizieCambi = st.pulizieCambi || {};
    [['I', '-INFRA'], ['F', '-FINE']].forEach(([t, suf]) => {
      const c = idPersona_(e['c' + t]), r = idPersona_(e['r' + t]);
      if (c || r) st.pulizieCambi[lun + suf] = { c: c, r: r }; else delete st.pulizieCambi[lun + suf];
    });
    ['c', 'r'].forEach((x) => [x, x + 'I', x + 'F'].forEach((y) => { if (e[y] && String(e[y]).indexOf('txt:') === 0) (st.pulizieAMano = st.pulizieAMano || []).push({ settimana_id: lun, ruolo: x === 'c' ? 'coordinatore' : 'referente', nome: String(e[y]).slice(4) }); }));
    if (gruppiPul_(e).length) st.gruppi[lun] = gruppiPulTesto_(e); else delete st.gruppi[lun];
    if (e.gg || e.gd || e.gc || e.gr) st.generali[lun] = { attiva: true, gruppo: e.gg || '', data: e.gd || '', coord: idPersona_(e.gc), ref: idPersona_(e.gr) };
    else delete st.generali[lun];
  });
  return Object.keys(fatte).length ? fatte : null;
}
/** Il programma pulizie di un anno teocratico, per chi lo compila. */
function pulizie(k, anno) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) throw new Error('Il programma pulizie lo compila il coordinatore del reparto Pulizie.');
  const oggi = oggi_();
  anno = Number(anno) || annoTeocratico_(oggi);
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const speciali = {}, date = {};
  for (let m = 0; m < 12; m++) settimane_(cal, meseDopo_(anno + '-09', m)).forEach((w) => {
    if (w.speciale) speciali[w.lunedi] = w.speciale;
    const x = date[w.lunedi] = {}; w.adunanze.forEach((a) => { x[a.tipo === 'inf' ? 'I' : 'F'] = a.data; });
  });
  const abil = abilitazioniReparti_(), di = (inc) => { const ids = {}; abil.forEach((x) => { if (x.incarico_id === inc) ids[x.persona_id] = true; }); return ids; };
  const coord = di('PUL_COORD'), ref = di('PUL_REF');
  let x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} }; // come è scritto: le date della Sala vanno a parte (sala)
  // la prima volta: porto qui le pulizie già scritte nella turnazione reparti (così non si perde niente)
  const lun = lunediAnno_(anno), nuove = {};
  for (let m = 0; m < 12; m++) {
    const mese = meseDopo_(anno + '-09', m), st = leggiImpostazione_('reparti:' + mese, null);
    if (!st) continue;
    const t = scompatta_(st.turni), gen = st.generali || {}, gr = st.gruppi || {};
    lun.forEach((l) => {
      if (x.righe[l] || nuove[l]) return;
      const c = t.find((y) => y.settimana_id === l && y.incarico_id === 'PUL_COORD'), r = t.find((y) => y.settimana_id === l && y.incarico_id === 'PUL_REF'), g = gen[l];
      const e = {};
      if (gr[l]) { const gg = String(gr[l]).split(' + '); e.g = gg[0]; if (gg[1]) e.g2 = gg[1]; } if (c) e.c = c.persona_id; if (r) e.r = r.persona_id;
      if (g && g.attiva) { if (g.gruppo) e.gg = g.gruppo; if (g.data) e.gd = g.data; if (g.coord) e.gc = g.coord; if (g.ref) e.gr = g.ref; }
      if (Object.keys(e).length) nuove[l] = e;
    });
  }
  if (Object.keys(nuove).length) {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} }; Object.keys(nuove).forEach((l) => { if (!x.righe[l]) x.righe[l] = nuove[l]; }); scriviImpostazione_('pulizie:' + anno, x); } finally { lock.releaseLock(); }
  }
  const fratelli = persone_().filter((p) => p.sesso === 'Uomo').map((p) => ({ id: p.id, nome: p.n, cognome: p.cognome, gruppo: p.gruppo, coord: !!coord[p.id], ref: !!ref[p.id] }))
    .sort((a, b) => (a.cognome + a.nome).localeCompare(b.cognome + b.nome, 'it'));
  return { anno: anno, oggi: oggi, settimane: lunediAnno_(anno).map((l) => ({ lunedi: l, al: piu_(l, 6), speciale: speciali[l] || null, ad: date[l] || {} })),
    sala: salaPagina_(anno), turnazione: true, imp: x.imp || null, righe: x.righe || {}, assenti: assentiSettimane_(cal, anno), gruppi: gruppiServizio_(), fratelli: fratelli, cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia'), luca: !!io.tutto };
}
/** Per ogni settimana (lunedì) chi è assente a un'adunanza e in quali date: assenze segnate nella turnazione,
 * periodi «dal… al…» e risposte al sondaggio. Solo dal mese scorso a tre mesi avanti (gli altri non servono e costano). */
function assentiSettimane_(cal, anno) {
  const out = {}, ora = oggi_().slice(0, 7), da = meseDopo_(ora, -1), a = meseDopo_(ora, 3);
  for (let m = 0; m < 12; m++) {
    const mese = meseDopo_(anno + '-09', m);
    if (mese < da || mese > a) continue;
    const x = assentiMese_(cal, mese).adunanze;
    Object.keys(x).forEach((id) => {
      const lun = id.slice(0, 10);
      Object.keys(x[id].chi).forEach((p) => { const s = out[lun] = out[lun] || {}; (s[p] = s[p] || []).push(x[id].data); });
    });
  }
  return out;
}
/** Chi non ci sarà a ogni adunanza del mese — una sola fonte per turnazione, pulizie e Programmi adunanze:
 * assenze segnate nella turnazione, periodi «dal… al…» e risposte «non ci sono» al sondaggio (salvo quelle tolte a mano).
 * { adunanze: { 'lunedì-INFRA': { data, chi: { F001: true } } }, rd: risposte del sondaggio del mese }. */
function assentiMese_(cal, mese) {
  MEMO_.assentiMese = MEMO_.assentiMese || {};
  if (MEMO_.assentiMese[mese]) return MEMO_.assentiMese[mese];
  const st = leggiImpostazione_('reparti:' + mese, null) || {};
  const ass = st.assenze || {}, per = st.periodi || [], togli = st.togli || {}, sond = {};
  let rd = { risposte: {}, previsti: {} };
  try { rd = risposteDelMese_(mese, 'adunanze'); Object.keys(rd.risposte).forEach((id) => rd.risposte[id].r.assenze.forEach((x) => { sond[id + '|' + x] = true; })); } catch (e) {}
  const out = {};
  settimane_(cal, mese).forEach((w) => w.adunanze.forEach((ad) => {
    const id = w.lunedi + (ad.tipo === 'inf' ? '-INFRA' : '-FINE'), chi = {};
    Object.keys(ass).forEach((k) => { const [p, x] = k.split('|'); if (x === id && ass[k] === 'A') chi[p] = true; });
    per.forEach((x) => { if (x && x.tipo !== 'T' && x.dal <= ad.data && (x.al || x.dal) >= ad.data) chi[x.persona_id] = true; });
    Object.keys(sond).forEach((k) => { const [p, x] = k.split('|'); if (x === id && !togli[k] && !ass[k]) chi[p] = true; });
    out[id] = { data: ad.data, chi: chi };
  }));
  return MEMO_.assentiMese[mese] = { adunanze: out, rd: rd };
}
/** Programmi adunanze: per ogni adunanza da oggi a tre mesi avanti chi non ci sarà («no») e chi doveva rispondere
 * al sondaggio di quel mese e non l'ha fatto («nr»). Chi compila vede solo questo, non le risposte. */
function disponibilitaProgrammi_() {
  try {
    const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), oggi = oggi_(), ora = oggi.slice(0, 7), out = {};
    for (let m = 0; m <= 3; m++) {
      const mese = meseDopo_(ora, m), x = assentiMese_(cal, mese);
      const nr = Object.keys(x.rd.previsti).filter((id) => !x.rd.risposte[id]);
      Object.keys(x.adunanze).forEach((id) => {
        if (x.adunanze[id].data < oggi) return;
        out[id] = { no: Object.keys(x.adunanze[id].chi), nr: nr };
      });
    }
    return out;
  } catch (e) { return {}; }
}
/** Il codice scelto non ci sarà a quell'adunanza (secondo il sondaggio o la turnazione)? Solo adunanze da oggi in poi. */
function assenteAllAdunanza_(chiave, id) {
  const m = /^(\d{4}-\d{2}-\d{2})-(inf|fs)[-:]/.exec(chiave);
  if (!m || !idPersonaValido_(id)) return false;
  const ad = m[1] + (m[2] === 'inf' ? '-INFRA' : '-FINE');
  try {
    const x = assentiMese_(leggiImpostazione_('calendario', CALENDARIO_BASE_), m[1].slice(0, 7)).adunanze[ad];
    return !!(x && x.data >= oggi_() && x.chi[id]);
  } catch (e) { return false; }
}
/** Una riga del programma pulizie con i soli campi ammessi. */
function pulisciPul_(riga) {
  const pulita = {};
  ['g', 'g2', 'gg'].forEach((x) => { if (riga && String(riga[x] || '').trim()) pulita[x] = String(riga[x]).trim().slice(0, 40); });
  ['c', 'r', 'gc', 'gr', 'cI', 'rI', 'cF', 'rF'].forEach((x) => { const v = String((riga && riga[x]) || '').trim(); if (v) pulita[x] = v.indexOf('txt:') === 0 ? 'txt:' + v.slice(4).trim().slice(0, 60) : v; });
  if (riga && /^\d{4}-\d{2}-\d{2}$/.test(riga.gd || '')) pulita.gd = riga.gd;
  if (riga && /^\d{1,2}:\d{2}$/.test(String(riga.go || '').trim())) pulita.go = String(riga.go).trim().padStart(5, '0');
  if (riga && String(riga.n || '').trim()) pulita.n = String(riga.n).trim().slice(0, 120);
  if (pulita.g2 && (!pulita.g || pulita.g2.toLowerCase() === pulita.g.toLowerCase())) { if (!pulita.g) pulita.g = pulita.g2; delete pulita.g2; }
  if (pulita.g2) ['r', 'rI', 'rF'].forEach((x) => { delete pulita[x]; }); // con due gruppi insieme il referente non c'è
  return normalizzaPul_(pulita);
}
/** Più settimane in una volta (turnazione dei gruppi, coordinatori, cambio di nome di un gruppo): per ogni lunedì solo i campi da cambiare
 * ('' = togli), il resto della riga resta com'è. imp = scelte della turnazione (gruppi, quanti insieme), per ritrovarle la volta dopo. */
function pu_applica(k, anno, righe, imp) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) throw new Error('Il programma pulizie lo compila il coordinatore del reparto Pulizie.');
  anno = Number(anno);
  const lun = lunediAnno_(anno || 0), chiavi = Object.keys(righe || {});
  if (!anno || chiavi.some((l) => lun.indexOf(l) < 0)) throw new Error('Settimana non valida.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let x;
  try {
    x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} };
    chiavi.forEach((l) => {
      const e = pulisciPul_(Object.assign({}, x.righe[l] || {}, righe[l]));
      if (Object.keys(e).length) x.righe[l] = e; else delete x.righe[l];
    });
    if (imp && Array.isArray(imp.gruppi)) x.imp = { quanti: Number(imp.quanti) === 1 ? 1 : 2, gruppi: imp.gruppi.map((g) => String(g || '').trim().slice(0, 40)).filter(Boolean).slice(0, 20) };
    scriviImpostazione_('pulizie:' + anno, x);
    if (MEMO_.pulizie) delete MEMO_.pulizie[anno];
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'pulizie', 'programma pulizie ' + anno + '/' + (anno + 1) + ' modificato');
  return { righe: x.righe, imp: x.imp || null };
}
/** Una settimana del programma pulizie (salvata da sola: chi compila insieme non si sovrascrive). */
function salvaPulizia(k, anno, lunedi, riga) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) throw new Error('Il programma pulizie lo compila il coordinatore del reparto Pulizie.');
  anno = Number(anno);
  if (!anno || lunediAnno_(anno).indexOf(String(lunedi)) < 0) throw new Error('Settimana non valida.');
  const pulita = pulisciPul_(riga);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} };
    if (Object.keys(pulita).length) x.righe[lunedi] = pulita; else delete x.righe[lunedi];
    scriviImpostazione_('pulizie:' + anno, x);
    if (MEMO_.pulizie) delete MEMO_.pulizie[anno];
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'pulizie', 'programma pulizie ' + anno + '/' + (anno + 1) + ' modificato');
  return pulita;
}
/** Coordinatore o referente delle pulizie diverso per una sola adunanza (campo cI, rI, cF, rF; valore '' = nessuno a quell'adunanza).
 * Si scrive nel Programma pulizie, così la fonte resta una. Il referente deve essere di un gruppo di turno. */
function cambioPulizia(k, lunedi, campo, valore) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) richiediAmbito_(k, 'reparti');
  if (!/^[cr][IF]$/.test(String(campo))) throw new Error('Campo non valido.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lunedi))) throw new Error('Settimana non valida.');
  valore = String(valore || '');
  const anno = annoTeocratico_(lunedi);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} };
    const e = x.righe[lunedi] = x.righe[lunedi] || {};
    if (valore) {
      const p = persone_().find((y) => y.id === valore);
      if (!p) throw new Error('Persona non trovata in anagrafica.');
      if (campo.charAt(0) === 'r' && e.g2) throw new Error('Con due gruppi insieme il referente non c\'è.');
      if (campo.charAt(0) === 'r' && e.g && !gruppiPul_(e).some((g) => g.toLowerCase() === String(p.gruppo || '').toLowerCase())) throw new Error('Il referente deve essere di un gruppo di turno (' + gruppiPulTesto_(e) + ').');
    }
    const ru = campo.charAt(0), I = pulA_(e, ru, 'I'), F = pulA_(e, ru, 'F');
    delete e[ru]; e[ru + 'I'] = I; e[ru + 'F'] = F; e[campo] = valore;
    normalizzaPul_(e);
    scriviImpostazione_('pulizie:' + anno, x);
    if (MEMO_.pulizie) { delete MEMO_.pulizie[anno]; delete MEMO_.pulizie[anno + 'p']; }
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'pulizie', 'programma pulizie ' + anno + '/' + (anno + 1) + ' modificato');
  return true;
}
/** I coordinatori delle pulizie proposti dalla turnazione reparti: { 'lunedì-INFRA': persona, 'lunedì-FINE': persona }.
 *  Si scrivono qui, nel Programma pulizie (una sola fonte): fogli, bacheca, WhatsApp e Telegram li leggono da qui. Vuoto = nessuno. */
function pu_coordinatori(k, scelte) {
  const io = richiedi_(k);
  if (!puoPulizie_(io)) richiediAmbito_(k, 'reparti');
  const ids = {}, anni = {}; persone_().forEach((p) => { ids[p.id] = true; });
  Object.keys(scelte || {}).forEach((ad) => {
    const m = /^(\d{4}-\d{2}-\d{2})-(INFRA|FINE)$/.exec(ad), v = String(scelte[ad] || '');
    if (!m) throw new Error('Adunanza non valida.');
    if (v && !ids[v]) throw new Error('Persona non trovata in anagrafica.');
    const a = annoTeocratico_(m[1]); (anni[a] = anni[a] || []).push({ lun: m[1], t: m[2] === 'INFRA' ? 'I' : 'F', v: v });
  });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    Object.keys(anni).forEach((anno) => {
      const x = leggiImpostazione_('pulizie:' + anno, null) || { righe: {} };
      anni[anno].forEach((s) => {
        const e = x.righe[s.lun] = x.righe[s.lun] || {}, I = pulA_(e, 'c', 'I'), F = pulA_(e, 'c', 'F');
        delete e.c; e.cI = I; e.cF = F; e['c' + s.t] = s.v;
        normalizzaPul_(e);
        if (!Object.keys(e).length) delete x.righe[s.lun];
      });
      scriviImpostazione_('pulizie:' + anno, x);
      if (MEMO_.pulizie) { delete MEMO_.pulizie[anno]; delete MEMO_.pulizie[anno + 'p']; }
    });
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'pulizie', 'coordinatori delle pulizie proposti dalla turnazione reparti');
  return true;
}
/** Il programma pulizie pubblicato (bacheca): settimane del mese con gruppo, incaricati e pulizia generale. */
function puliziePubblicate_(mese) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), nomi = {};
  persone_().forEach((p) => { nomi[p.id] = { nome: p.n, cognome: p.cognome }; });
  const anno = annoTeocratico_(mese + '-15'), x = programmaPulizie_(anno, true);
  if (!x) return null;
  const pub = leggiImpostazione_('pub:pulizie:' + anno + '-09', null);
  const usati = {};
  Object.keys(x.righe || {}).forEach((l) => { const e = x.righe[l]; ['c', 'r', 'cI', 'cF', 'rI', 'rF', 'gc', 'gr'].forEach((f) => { if (idPersona_(e[f])) usati[e[f]] = nomi[e[f]]; }); });
  const speciali = {};
  for (let m = 0; m < 12; m++) settimane_(cal, meseDopo_(anno + '-09', m)).forEach((w) => { if (w.speciale) speciali[w.lunedi] = w.speciale; });
  return { anno: anno, quando: pub ? pub.quando : '', settimane: lunediAnno_(anno).map((l) => ({ lunedi: l, al: piu_(l, 6), speciale: speciali[l] || null })), righe: x.righe || {}, nomi: usati,
    cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia') };
}


/* ═════════════════════════ Giorni e orari delle adunanze: solo dal Calendario ═════════════════════════
 * Il programma delle adunanze prende giorno e orario di ogni adunanza dal Calendario del portale (periodo in vigore
 * quella settimana + variazioni). Se il compilatore tocca la data per spostare la sua adunanza, lo spostamento diventa
 * una variazione del Calendario (o un periodo nuovo, «da questa settimana in poi»): così sondaggi, reparti, comitive e
 * immagini seguono da soli. Orario vuoto nel Calendario = orario da definire (sul programma non se ne inventa uno). */
function calendarioProgramma_() {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), out = {};
  for (let n = -3; n <= 9; n++) settimane_(cal, meseDopo_(oggi_().slice(0, 7), n)).forEach((w) => {
    ['inf', 'fs'].forEach((t) => {
      const a = w.adunanze.find((x) => x.tipo === t);
      out[w.lunedi + '-' + t] = a ? { data: a.data, ora: String(a.ora || ''), spostata: !!a.spostata } : { nessuna: true };
    });
  });
  return out;
}
/** Il compilatore sposta la sua adunanza: giorno (data ISO della stessa settimana) e orario; seguenti = da questa settimana in poi. */
function pa_spostaAdunanza(k, cartaId, data, ora, seguenti) {
  const io = richiedi_(k);
  const ruolo = ruoloProgrammi_(io);
  const m = /^(\d{4}-\d{2}-\d{2})-(inf|fs)$/.exec(String(cartaId));
  if (!m) throw new Error('Adunanza non valida.');
  const lun = m[1], t = m[2];
  if (ruolo !== 'tutto' && ruolo !== t) throw new Error('Puoi spostare solo l\'adunanza che compili.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data)) || lunediDi_(data) !== lun) throw new Error('Il giorno deve essere nella stessa settimana.');
  ora = String(ora || '').trim();
  if (ora && !/^\d{1,2}:\d{2}$/.test(ora)) throw new Error('Orario non valido (es. 19:30).');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
    cal.variazioni = (cal.variazioni || []).filter((v) => !(v.tipo === 'spostata' && v.adunanza === t && v.data && lunediDi_(v.data) === lun));
    const adesso = Utilities.formatDate(new Date(), 'Europe/Rome', "yyyy-MM-dd'T'HH:mm:ss");
    if (seguenti) {
      const p = periodo_(cal, lun), nuovo = JSON.parse(JSON.stringify(p));
      nuovo.dal = lun;
      nuovo[t === 'inf' ? 'infra' : 'fs'] = { g: d_(data).getUTCDay(), ora: ora };
      cal.periodi = cal.periodi.filter((x) => x.dal !== lun).concat([nuovo]).sort((a, b) => (a.dal < b.dal ? -1 : 1));
    } else {
      const p = periodo_(cal, lun)[t === 'inf' ? 'infra' : 'fs'];
      const solito = piu_(lun, (p.g + 6) % 7);
      if (data !== solito || ora !== String(p.ora || '')) cal.variazioni.push({ tipo: 'spostata', adunanza: t, data: data, ora: ora, motivo: '', creata: adesso });
    }
    scriviImpostazione_('calendario', cal);
  } finally { lock.releaseLock(); }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'calendario', 'adunanza ' + (t === 'inf' ? 'infrasettimanale' : 'del fine settimana') + ' della settimana del ' + lun + ' → ' + data + (ora ? ' ' + ora : '') + (seguenti ? ' (anche le settimane dopo)' : '')]);
  return calendarioProgramma_();
}
/** Una volta: le date cambiate a mano nel programma (settimane da oggi in poi) diventano variazioni del Calendario. */
function migraDateProgramma_(valori) {
  if (leggiImpostazione_('migrato:dateProgramma', false)) return;
  const lun0 = lunediDi_(oggi_()), MM = MESI_LUNGHI_;
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  cal.variazioni = cal.variazioni || [];
  Object.keys(valori).forEach((key) => {
    const m = /^(\d{4}-\d{2}-\d{2})-(inf|fs):data$/.exec(key);
    if (!m || m[1] < lun0 || !valori[key]) return;
    const lun = m[1], t = m[2], testo = String(valori[key]).toLowerCase();
    let data = '';
    const x = /(\d{1,2})\s+([a-zàèéìòù]+)/.exec(testo);
    if (x && MM.indexOf(x[2]) >= 0) {
      const mm = MM.indexOf(x[2]) + 1;
      for (let i = 0; i < 7; i++) { const dd = piu_(lun, i); if (Number(dd.slice(8)) === Number(x[1]) && Number(dd.slice(5, 7)) === mm) data = dd; }
    }
    if (!data) return;
    if (cal.variazioni.some((v) => v.tipo === 'spostata' && v.adunanza === t && v.data && lunediDi_(v.data) === lun)) return;
    const p = periodo_(cal, lun)[t === 'inf' ? 'infra' : 'fs'];
    cal.variazioni.push({ tipo: 'spostata', adunanza: t, data: data, ora: String(valori[lun + '-' + t + ':ora'] || p.ora || ''), motivo: '', creata: iso_(new Date()) });
  });
  scriviImpostazione_('calendario', cal);
  scriviImpostazione_('migrato:dateProgramma', true);
}

/** I mesi del programma delle adunanze pubblicati (infrasettimanale o fine settimana): solo questi vanno in bacheca. */
function mesiPubblicati_() {
  const out = {};
  valori_('Impostazioni').slice(1).forEach((r) => { const m = /^pub:programmi-(inf|fs):(\d{4}-\d{2})$/.exec(String(r[0])); if (m && r[1]) (out[m[2]] = out[m[2]] || {})[m[1]] = true; });
  return out;
}

/* ═════════════════════════ Appuntamenti discorsi pubblici ═════════════════════════
 * Calendario degli oratori in visita (uno per adunanza del fine settimana) e dei nostri oratori in uscita.
 * Dati nella scheda «Discorsi» (una riga per appuntamento, anche lo storico); elenco schemi, congregazioni, campi in più
 * e promemoria nelle Impostazioni («discorsi:…»).
 * Chi scrive: Luca e chi ha un ruolo nel reparto «Appuntamenti discorsi pubblici» (colonna in «RUOLI NEI REPARTI»).
 * Chi compila il fine settimana vede il calendario in sola lettura (senza contatti né analisi).
 * Una sola fonte: oratore, congregazione, schema, tema e cantico degli oratori in visita si scrivono SOLO qui;
 * il programma del fine settimana, la bacheca e le immagini WhatsApp li leggono da qui (valoriProgramma_).
 * I nostri oratori fuori: impegno in bacheca, esclusi dalla turnazione reparti come chi ha una parte (se l'orario si sovrappone),
 * promemoria via email a chi ha dato il consenso (dal Gmail di chi possiede lo script). */
const DS_COLONNE_ = ['ID', 'Tipo', 'Data', 'Ora', 'Oratore', 'Congregazione', 'Schema', 'Cantico', 'Immagini aggiuntive', 'Ricevute', 'Stato', 'Note', 'Altro (non modificare a mano)', 'Modificato', 'Da'];
const DS_STATI_ = ['Da confermare', 'Confermato', 'Annullato'];
const DS_CONG_BASE_ = [
  ['Epomeo', 'Sala del Regno di Soccavo'], ['Loggetta', 'Sala del Regno di Soccavo'], ['Piave', 'Sala del Regno di Soccavo'], ['Soccavo', 'Sala del Regno di Soccavo'],
  ['Camaldoli', 'Via Soffritto, Marano'], ['Guantai', 'Via Soffritto, Marano'], ['Marano Giardino', 'Via Soffritto, Marano'],
  ['Chiaia', 'Via Leo'], ['Colli Aminei', 'Via Leo'], ['Marianella', 'Via Leo'],
  ['Bagnoli', 'Monteruscello'], ['Campi Flegrei', 'Monteruscello'], ['Cavalleggeri', 'Monteruscello'],
].map((x) => ({ nome: x[0], sala: x[1], g: '', ora: '' }));
/** Fin dove arriva il calendario dei nostri oratori (si cambia nelle Impostazioni della sezione). */
const DS_CAL_FINO_ = '2027-12-31';
const DS_PROMEMORIA_BASE_ = { giorni: [30, 15, 7, 3], riconferma: 14, ora: '08:00',
  testo: 'Caro {nome}, ti ricordiamo il discorso pubblico di {giorno} alle {ora} nella congregazione di {congregazione} ({sala}), schema n. {schema}. Grazie!' };

/** Il nome della colonna del reparto nei «RUOLI NEI REPARTI» (contiene «discors»), o ''. */
function repartoDiscorsi_() {
  const x = strutturaMemo_().find((c) => c.tipoRuolo === 'reparto' && /discors/i.test(c.titolo));
  return x ? x.titolo : '';
}
/** 'scrive' (Luca e il reparto), 'legge' (chi compila il fine settimana), '' (nessuno). */
function livelloDiscorsi_(io) {
  if (io.tutto) return 'scrive';
  const rep = repartoDiscorsi_(), ch = chiaviRuoli_(io);
  if (rep && (ch['rep:' + rep + ':sorv'] || ch['rep:' + rep + ':coord'] || ch['rep:' + rep + ':ass'])) return 'scrive';
  if (io.ambiti.indexOf('fs') >= 0) return 'legge';
  return '';
}
function dsScrittore_(k) {
  const io = richiedi_(k);
  if (livelloDiscorsi_(io) !== 'scrive') throw new Error('Non hai il permesso di modificare gli appuntamenti dei discorsi.');
  return io;
}
function dsScheda_() {
  const sh = scheda_('Discorsi');
  if (sh.getLastRow() === 0) {
    sh.appendRow(DS_COLONNE_);
    sh.getRange(1, 1, 1, DS_COLONNE_.length).setFontWeight('bold').setBackground('#F6F5F2').setFontFamily('Fira Sans');
    sh.setFrozenRows(1);
    sh.getRange('A:D').setNumberFormat('@'); sh.getRange('G:H').setNumberFormat('@');
  }
  return sh;
}
/** Tutti gli appuntamenti (anche lo storico), come oggetti. */
function discorsi_() {
  if (MEMO_.discorsi) return MEMO_.discorsi;
  dsScheda_();
  return MEMO_.discorsi = valori_('Discorsi').slice(1).filter((r) => r[0] && r[2]).map((r, i) => {
    let altro = {};
    try { altro = r[12] ? JSON.parse(String(r[12])) : {}; } catch (e) { altro = {}; }
    return { id: String(r[0]), tipo: String(r[1]) === 'uscita' ? 'uscita' : 'visita', data: testoCella_(r[2]).slice(0, 10), ora: dsOra_(r[3]),
      oratore: String(r[4] || ''), cong: String(r[5] || ''), schema: String(r[6] || '').trim(), cantico: String(r[7] || '').trim(),
      agg: String(r[8] || ''), ric: String(r[9] || ''), stato: String(r[10] || ''), note: String(r[11] || ''),
      tel: String(altro.tel || ''), email: String(altro.email || ''), campi: altro.campi || {}, cont: !!altro.cont, forz: !!altro.forz, riga: i + 2 };
  });
}
/** «10:00» anche quando il Foglio ha trasformato l'orario in una data. */
function dsOra_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone() || 'Europe/Rome', 'HH:mm');
  const m = /^(\d{1,2})[:.](\d{2})/.exec(String(v || '').trim());
  return m ? String(Number(m[1])).padStart(2, '0') + ':' + m[2] : '';
}
function dsSchemi_() { return MEMO_.dsSchemi || (MEMO_.dsSchemi = leggiImpostazione_('discorsi:schemi', [])); }
function dsTemi_() { const out = {}; dsSchemi_().forEach((x) => { out[String(x[0])] = { tema: String(x[1] || ''), img: !!x[2] }; }); return out; }
function dsImpostazioni_() {
  const x = leggiImpostazione_('discorsi:impostazioni', {});
  return { congregazioni: x.congregazioni || DS_CONG_BASE_, campi: x.campi || [], promemoria: Object.assign({}, DS_PROMEMORIA_BASE_, x.promemoria || {}),
    calFino: /^\d{4}-\d{2}-\d{2}$/.test(x.calFino || '') ? x.calFino : DS_CAL_FINO_ };
}
/** La colonna «Oratore esterno» dell'anagrafica (abilitazione), o null. */
function colonnaOratoreEsterno_() { return strutturaMemo_().find((x) => x.tipo === 'check' && /oratore\s+esterno/i.test(x.titolo)) || null; }
function dsNome_(v) { if (!v) return ''; if (String(v).indexOf('txt:') === 0) return String(v).slice(4); return nomeIntero_(String(v)) || String(v); }

/** Le adunanze del fine settimana di un anno teocratico (settembre–agosto), settimana per settimana. */
function dsSettimane_(anno) {
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  let sett = [];
  for (let i = 0; i < 12; i++) sett = sett.concat(settimane_(cal, meseDopo_(anno + '-09', i)));
  let ev = { eventi: {}, sostituite: {} };
  try { ev = eventiSettimane_(sett, false); } catch (e) {}
  return sett.map((w) => {
    const a = w.adunanze.find((x) => x.tipo === 'fs');
    const sost = ev.sostituite[w.lunedi + '-FINE'];
    return { lunedi: w.lunedi, al: w.al, data: a && !sost ? a.data : '', ora: a && !sost ? String(a.ora || '') : '', spostata: !!(a && a.spostata),
      evento: !a || sost ? ((ev.eventi[w.lunedi] || {}).tipo || (w.speciale && w.speciale.nome) || 'Nessuna adunanza') : '' };
  });
}

/** Tutto quello che serve alla pagina. */
function ds_stato(k, anno) {
  const io = richiedi_(k);
  const liv = livelloDiscorsi_(io);
  if (!liv) throw new Error('Non hai accesso agli appuntamenti dei discorsi.');
  const oggi = oggi_();
  anno = Number(anno) || annoTeocratico_(lunediDi_(oggi));
  const scrive = liv === 'scrive';
  const col = colonnaOratoreEsterno_();
  const contatti = scrive ? leggiImpostazione_('discorsi:contatti', {}) : {};
  const oratori = persone_().filter((p) => p.sesso === 'Uomo' && (!col || p.riga[col.c - 1] === true))
    .map((p) => ({ id: p.id, nome: p.n, cognome: p.cognome, tel: io.tutto ? p.tel : '', email: (contatti[p.id] || {}).email || '', consenso: !!(contatti[p.id] || {}).consenso }))
    .sort((a, b) => (a.cognome + ' ' + a.nome).localeCompare(b.cognome + ' ' + b.nome, 'it'));
  const lista = discorsi_().map((d) => {
    const x = { id: d.id, tipo: d.tipo, data: d.data, ora: d.ora, oratore: d.oratore, nome: d.tipo === 'uscita' ? dsNome_(d.oratore) : d.oratore, cong: d.cong, schema: d.schema,
      cantico: d.cantico, agg: d.agg, ric: d.ric, stato: d.stato, note: d.note, campi: d.campi, cont: d.cont, forz: d.forz };
    if (scrive) { x.tel = d.tel; x.email = d.email; }
    return x;
  });
  const imp = dsImpostazioni_();
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  return { livello: liv, tutto: !!io.tutto, oggi: oggi, anno: anno, settimane: dsSettimane_(anno), discorsi: lista, schemi: dsSchemi_(),
    congregazioni: imp.congregazioni, campi: imp.campi, promemoria: scrive ? imp.promemoria : null, oratori: oratori,
    colonnaOratori: col ? col.titolo : '', reparto: repartoDiscorsi_(), periodi: cal.periodi || [], repertorio: leggiImpostazione_('discorsi:repertorio', {}),
    cong: leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia'), quota: scrive && io.tutto ? quotaEmail_() : null,
    calFino: imp.calFino, assenti: scrive ? assentiOratori_(oratori.map((o) => o.id)) : {} };
}

function quotaEmail_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return null; } }
function dsPulisci_(d) {
  const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 120);
  const x = { tipo: d.tipo === 'uscita' ? 'uscita' : 'visita', data: t(d.data, 10), ora: dsOra_(d.ora), oratore: t(d.oratore), cong: t(d.cong), schema: t(d.schema, 6).replace(/[^\d]/g, ''),
    cantico: t(d.cantico, 6).replace(/[^\d]/g, ''), agg: ['Sì', 'No'].indexOf(d.agg) >= 0 ? d.agg : '', ric: ['Sì', 'No'].indexOf(d.ric) >= 0 ? d.ric : '',
    stato: DS_STATI_.indexOf(d.stato) >= 0 ? d.stato : 'Da confermare', note: t(d.note, 500), tel: t(d.tel, 40), email: t(d.email, 120), campi: {}, cont: !!d.cont };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.data)) throw new Error('Manca la data.');
  if (x.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email)) throw new Error('L\'email non sembra giusta.');
  Object.keys(d.campi || {}).slice(0, 30).forEach((c) => { const v = t(d.campi[c], 300); if (v) x.campi[String(c).slice(0, 40)] = v; });
  return x;
}
function dsRiga_(id, x, io) {
  const altro = {}; if (x.tel) altro.tel = x.tel; if (x.email) altro.email = x.email; if (Object.keys(x.campi).length) altro.campi = x.campi; if (x.cont) altro.cont = true; if (x.forz) altro.forz = true;
  return [id, x.tipo, x.data, x.ora, x.oratore, x.cong, x.schema, x.cantico, x.agg, x.ric, x.stato, x.note, Object.keys(altro).length ? JSON.stringify(altro) : '', new Date(), io.nome];
}
/** Nuovo appuntamento o modifica (d.id). Nel calendario degli oratori in visita c'è un solo discorso per adunanza. */
function ds_salva(k, d) {
  const io = dsScrittore_(k);
  const x = dsPulisci_(d || {});
  if (x.tipo === 'uscita' && !x.oratore) throw new Error('Scegli l\'oratore.');
  let forzato = null;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = dsScheda_(); dimentica_('Discorsi');
    const tutti = discorsi_();
    if (x.tipo === 'visita' && x.stato !== 'Annullato') {
      const doppio = tutti.find((y) => y.tipo === 'visita' && y.stato !== 'Annullato' && y.id !== d.id && lunediDi_(y.data) === lunediDi_(x.data));
      if (doppio) throw new Error('Per questa settimana c\'è già un oratore in visita (' + doppio.oratore + '). Modifica quello o segnalo «Annullato».');
    }
    const vecchio = d.id ? tutti.find((y) => y.id === String(d.id)) : null;
    // Nostri oratori: un solo discorso per fine settimana e niente discorsi quando hanno detto che non ci sono.
    // Chi scrive può forzare (l'oratore è d'accordo): resta segnato come eccezione e Luca riceve un avviso.
    if (x.tipo === 'uscita' && x.stato !== 'Annullato') {
      const motivi = conflittiUscita_(x, vecchio ? vecchio.id : '', tutti);
      const gia = vecchio && vecchio.forz && vecchio.oratore === x.oratore && vecchio.data === x.data; // eccezione già accettata
      if (motivi.length && !d.forza && !gia) throw new Error('FORZA|' + motivi.join('\n'));
      x.forz = motivi.length > 0;
      if (x.forz && !gia) forzato = motivi;
    }
    const id = vecchio ? vecchio.id : 'D' + nuovoCodice_().slice(0, 10);
    const riga = dsRiga_(id, x, io);
    if (vecchio) sh.getRange(vecchio.riga, 1, 1, riga.length).setValues([riga]);
    else sh.appendRow(riga);
    dimentica_('Discorsi');
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'discorsi', 'appuntamenti dei discorsi modificati');
  if (forzato) segnalaForzato_(io, x, forzato);
  return ds_stato(k, d.anno);
}
/** Perché un nostro oratore non dovrebbe uscire in quella data: un altro discorso lo stesso giorno o nello stesso fine settimana
 * (sabato e domenica), oppure ha detto che non ci sarà all'adunanza di quel fine settimana (sondaggio o assenze della turnazione). */
function conflittiUscita_(x, id, tutti) {
  const out = [], fs = (s) => [0, 6].indexOf(d_(s).getUTCDay()) >= 0, quando = (s) => GIORNI_IT_[d_(s).getUTCDay()] + ' ' + d_(s).getUTCDate() + ' ' + MESI_IT_[d_(s).getUTCMonth()];
  // (un fine settimana con due discorsi già accettato come eccezione non blocca le modifiche dell'altro discorso)
  tutti.filter((y) => y.tipo === 'uscita' && y.stato !== 'Annullato' && y.id !== id && y.oratore === x.oratore).forEach((y) => {
    if (y.data === x.data) out.push('Ha già un discorso lo stesso giorno' + (y.cong ? ' a ' + y.cong : '') + '.');
    else if (fs(x.data) && fs(y.data) && lunediDi_(y.data) === lunediDi_(x.data) && !y.forz) out.push('Ha già un discorso ' + quando(y.data) + (y.cong ? ' a ' + y.cong : '') + '.');
  });
  if (fs(x.data) && (assentiOratori_([x.oratore])[lunediDi_(x.data)] || []).length) out.push('Ha detto che non ci sarà all\'adunanza di quel fine settimana.');
  return out;
}
/** Per ogni settimana (lunedì) i nostri oratori che hanno detto che non ci saranno all'adunanza del fine settimana:
 * la stessa fonte dei Programmi adunanze (sondaggio, periodi «dal… al…», assenze della turnazione), da oggi a tre mesi. */
function assentiOratori_(ids) {
  const out = {}, d = disponibilitaProgrammi_();
  Object.keys(d).forEach((a) => {
    if (!/-FINE$/.test(a)) return;
    const chi = d[a].no.filter((p) => ids.indexOf(p) >= 0);
    if (chi.length) out[a.slice(0, 10)] = chi;
  });
  return out;
}
function segnalaForzato_(io, x, motivi) {
  try {
    const testo = dsNome_(x.oratore) + ' in uscita ' + x.data + (x.cong ? ' a ' + x.cong : '') + ' salvato lo stesso: ' + motivi.join(' ');
    scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'discorso forzato', testo]);
    const chat = PropertiesService.getUserProperties().getProperty('TELEGRAM_CHAT');
    if (chat) telegram_('sendMessage', { chat_id: chat, text: '⚠️ Discorsi: ' + testo + ' (da ' + io.nome + ').' });
  } catch (e) {}
}
function ds_elimina(k, id, anno) {
  const io = dsScrittore_(k);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    dimentica_('Discorsi');
    const x = discorsi_().find((y) => y.id === String(id));
    if (x) dsScheda_().deleteRow(x.riga);
    dimentica_('Discorsi');
  } finally { lock.releaseLock(); }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'discorsi', 'appuntamento eliminato']);
  return ds_stato(k, anno);
}
/** Lo storico (o tanti appuntamenti insieme): righe già lette e controllate dalla pagina. Non duplica: stessa data, tipo e oratore. */
function ds_importa(k, righe, anno) {
  const io = dsScrittore_(k);
  if (!Array.isArray(righe) || !righe.length) throw new Error('Nessuna riga da importare.');
  if (righe.length > 2000) throw new Error('Troppe righe in una volta (massimo 2000).');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  let n = 0, gia = 0, ko = 0;
  try {
    const sh = dsScheda_(); dimentica_('Discorsi');
    const visti = {}; discorsi_().forEach((y) => { visti[y.tipo + '|' + y.data + '|' + norm_(dsNome_(y.oratore))] = true; });
    const idx = indiceNomi_(), nuove = [];
    righe.forEach((r) => {
      let x;
      try { x = dsPulisci_(Object.assign({ stato: 'Confermato' }, r)); } catch (e) { ko++; return; }
      if (x.tipo === 'uscita' && x.oratore && x.oratore.indexOf('txt:') !== 0) {
        const ids = idx[chiaveNome_(x.oratore)];
        x.oratore = ids && ids.length === 1 ? ids[0] : 'txt:' + x.oratore;
      }
      const chiave = x.tipo + '|' + x.data + '|' + norm_(dsNome_(x.oratore));
      if (visti[chiave]) { gia++; return; }
      visti[chiave] = true;
      nuove.push(dsRiga_('D' + nuovoCodice_().slice(0, 10), x, io)); n++;
    });
    if (nuove.length) sh.getRange(sh.getLastRow() + 1, 1, nuove.length, DS_COLONNE_.length).setValues(nuove);
    dimentica_('Discorsi');
  } finally { lock.releaseLock(); }
  scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'discorsi', 'importati ' + n + ' appuntamenti']);
  const s = ds_stato(k, anno); s.esito = { nuovi: n, gia: gia, scartati: ko }; return s;
}
/** Elenco schemi: [[numero, tema, immagini incluse]] in ordine di numero. */
function ds_salvaSchemi(k, righe, anno) {
  const io = dsScrittore_(k);
  const visti = {}, out = [];
  (righe || []).forEach((r) => {
    const n = String((r || [])[0] || '').replace(/[^\d]/g, '');
    if (!n || visti[n]) return;
    visti[n] = true; out.push([Number(n), String(r[1] || '').trim().slice(0, 200), r[2] === true || r[2] === 'Sì']);
  });
  out.sort((a, b) => a[0] - b[0]);
  scriviImpostazione_('discorsi:schemi', out);
  registroUnaVolta_(io, 'discorsi', 'elenco schemi modificato');
  return ds_stato(k, anno);
}
/** Congregazioni, campi in più e promemoria (chi scrive); email e consenso dei nostri oratori. */
function ds_salvaImpostazioni(k, d, anno) {
  const io = dsScrittore_(k);
  const v = leggiImpostazione_('discorsi:impostazioni', {});
  if (d.congregazioni) v.congregazioni = d.congregazioni.filter((c) => c && String(c.nome || '').trim()).slice(0, 200)
    .map((c) => ({ nome: String(c.nome).trim().slice(0, 60), sala: String(c.sala || '').trim().slice(0, 120), g: c.g === '' || c.g == null ? '' : Number(c.g) % 7, ora: dsOra_(c.ora) }));
  if (d.campi) v.campi = d.campi.filter((c) => c && String(c.nome || '').trim()).slice(0, 20).map((c, i) => ({ id: String(c.id || 'c' + Date.now().toString(36) + i).slice(0, 40),
    nome: String(c.nome).trim().slice(0, 40), tipo: ['testo', 'sino', 'elenco'].indexOf(c.tipo) >= 0 ? c.tipo : 'testo',
    opzioni: String(c.opzioni || '').slice(0, 300), vale: ['visita', 'uscita', 'entrambi'].indexOf(c.vale) >= 0 ? c.vale : 'entrambi', bacheca: !!c.bacheca }));
  if (d.calFino && /^\d{4}-\d{2}-\d{2}$/.test(d.calFino)) v.calFino = d.calFino;
  if (d.promemoria) {
    const p = d.promemoria;
    v.promemoria = { giorni: (p.giorni || []).map(Number).filter((g) => g > 0 && g <= 120).sort((a, b) => b - a).slice(0, 8),
      riconferma: Math.max(0, Math.min(60, Number(p.riconferma) || 0)), ora: dsOra_(p.ora) || '08:00', testo: String(p.testo || DS_PROMEMORIA_BASE_.testo).slice(0, 800) };
  }
  scriviImpostazione_('discorsi:impostazioni', v);
  if (d.contatti) {
    const c = leggiImpostazione_('discorsi:contatti', {});
    Object.keys(d.contatti).forEach((id) => {
      const x = d.contatti[id] || {}, email = String(x.email || '').trim().slice(0, 120);
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Email non valida: ' + email);
      if (email || x.consenso) c[id] = { email: email, consenso: !!x.consenso && !!email }; else delete c[id];
    });
    scriviImpostazione_('discorsi:contatti', c);
  }
  registroUnaVolta_(io, 'discorsi', 'impostazioni dei discorsi modificate');
  return ds_stato(k, anno);
}
/** Solo Luca: un'email di prova a un indirizzo, con il testo dei promemoria. */
function ds_provaEmail(k, email) {
  richiedi_(k, true);
  email = String(email || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Scrivi un indirizzo email valido.');
  const pr = dsImpostazioni_().promemoria;
  const x = { nome: 'Luca', giorno: giornoIt_(piu_(oggi_(), 7)), ora: '10:00', congregazione: 'Piave', sala: 'Sala del Regno di Soccavo', schema: '1', tema: '' };
  dsEmail_(email, x, 7, pr);
  return 'Email di prova inviata a ' + email + '.';
}
function dsTesto_(t, x) { return String(t).replace(/\{(\w+)\}/g, (m, c) => (x[c] != null ? String(x[c]) : m)); }
function dsEmail_(to, x, giorni, pr) {
  const cong = leggiImpostazione_('nomeCongregazione', 'Napoli Pianura Trencia');
  const testo = dsTesto_(pr.testo, x);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = '<div style="font-family:\'Fira Sans\',Arial,sans-serif;max-width:520px;color:#1F2630">' +
    '<div style="font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:#4D5A68">' + esc(cong) + '</div>' +
    '<div style="width:116px;height:3px;background:#F2C66D;border-radius:2px;margin:6px 0 10px"></div>' +
    '<div style="background:#521F46;color:#fff;border-radius:6px;padding:9px 12px;font-weight:700;letter-spacing:.04em">' + (giorni === 1 ? 'DOMANI' : 'MANCANO ' + giorni + ' GIORNI') + '</div>' +
    '<p style="font-size:15px;line-height:1.5">' + esc(testo) + '</p>' + (x.tema ? '<p style="font-size:14px;color:#521F46"><b>' + esc(x.tema) + '</b></p>' : '') +
    '<p style="font-size:12px;color:#7A8590">Ricevi questi promemoria perché hai dato il consenso al reparto discorsi. Per non riceverli più, dillo al reparto.</p></div>';
  MailApp.sendEmail({ to: to, subject: 'Promemoria · discorso pubblico di ' + x.giorno, body: testo, htmlBody: html, name: 'Portale congregazione ' + cong });
}
/** Ogni giorno dopo l'ora scelta (dall'attivatore dei 15 minuti): email ai nostri oratori in uscita alle scadenze scelte. */
function promemoriaDiscorsi_(p, oggi, adesso) {
  const pr = dsImpostazioni_().promemoria;
  if (!pr.giorni.length || adesso < dataRoma_(oggi + ' ' + (pr.ora || '08:00'))) return;
  const giro = 'avv:dis:' + oggi;
  if (p.getProperty(giro)) return;
  const contatti = leggiImpostazione_('discorsi:contatti', {}), temi = dsTemi_(), cong = {};
  dsImpostazioni_().congregazioni.forEach((c) => { cong[c.nome] = c; });
  discorsi_().filter((d) => d.tipo === 'uscita' && d.stato !== 'Annullato' && d.data > oggi).forEach((d) => {
    const g = Math.round((d_(d.data) - d_(oggi)) / 86400000);
    if (pr.giorni.indexOf(g) < 0) return;
    const c = contatti[d.oratore];
    if (!c || !c.consenso || !c.email) return;
    const key = 'avv:dis:' + d.data + ':' + d.id + ':' + g;
    if (p.getProperty(key) || MailApp.getRemainingDailyQuota() < 1) return;
    const persona = persone_().find((x) => x.id === d.oratore) || {};
    dsEmail_(c.email, { nome: persona.n || dsNome_(d.oratore), giorno: giornoIt_(d.data), ora: d.ora || (cong[d.cong] || {}).ora || '—', congregazione: d.cong,
      sala: (cong[d.cong] || {}).sala || '—', schema: d.schema || '—', tema: (temi[d.schema] || {}).tema || '' }, g, pr);
    p.setProperty(key, '1');
  });
  p.setProperty(giro, '1');
}

/* ── collegamenti con le altre sezioni (una sola fonte) ── */

/** Le righe del discorso pubblico di ogni adunanza del fine settimana di un mese, dalla guida su GitHub (cache 6 ore):
 * «2026-12-07-fs» → { tema, oratore, cong, cantico } = id delle righe. */
function righeDiscorso_(mese) {
  if ((MEMO_.righeDs = MEMO_.righeDs || {})[mese]) return MEMO_.righeDs[mese];
  const c = CacheService.getScriptCache(), key = 'dsrighe2:' + mese, t = c.get(key);
  if (t) return MEMO_.righeDs[mese] = JSON.parse(t);
  const out = {};
  try {
    const r = UrlFetchApp.fetch(REPO + 'dati/' + mese + '.json', { muteHttpExceptions: true });
    // GitHub non risponde: niente in memoria, si riprova alla prossima apertura (prima restava vuoto per 6 ore)
    if (r.getResponseCode() !== 200) return out;
    (JSON.parse(r.getContentText()).settimane || []).forEach((w) => (w.carte || []).forEach((ca) => {
      if (ca.tipo !== 'FINE') return;
      const x = {};
      (ca.sezioni || []).forEach((z) => (z.righe || []).forEach((rr) => {
        const campi = rr.campi || [];
        if (!x.cantico && rr.tipo === 'cantico' && campi.indexOf('titolo') >= 0) x.cantico = rr.id;
        if (/discorso pubblico/i.test(z.titolo || '')) {
          if (rr.tipo === 'parte' && campi.indexOf('titolo') >= 0) x.tema = rr.id;
          if (rr.tipo === 'voce' && /oratore/i.test(rr.titolo) && campi.indexOf('chi') >= 0) x.oratore = rr.id;
          if (rr.tipo === 'voce' && /congregazione/i.test(rr.titolo) && campi.indexOf('chi') >= 0) x.cong = rr.id;
        }
        if (/torre/i.test(z.titolo || '') && rr.tipo === 'voce' && campi.indexOf('chi') >= 0) {
          if (/conduttore/i.test(rr.titolo)) x.cond = rr.id;
          if (/lettore/i.test(rr.titolo)) x.lett = rr.id;
        }
      }));
      out[ca.id] = x;
    }));
  } catch (e) { return out; }
  try { c.put(key, JSON.stringify(out), 21600); } catch (e) {}
  return MEMO_.righeDs[mese] = out;
}
/** I valori del programma del fine settimana che vengono dai discorsi: chiave del programma → valore. */
function valoriDiscorsi_() {
  if (MEMO_.valDis) return MEMO_.valDis;
  const out = {}, temi = dsTemi_(), mesi = {}, oggi = oggi_();
  let lista = [];
  try { lista = discorsi_().filter((d) => d.tipo === 'visita' && d.stato !== 'Annullato' && d.data >= piu_(oggi, -120) && d.data <= piu_(oggi, 400)); } catch (e) { lista = []; }
  lista.forEach((d) => {
    const lun = lunediDi_(d.data), mese = lun.slice(0, 7);
    const R = (mesi[mese] = mesi[mese] || righeDiscorso_(mese))[lun + '-fs'];
    if (!R) return;
    const tema = (temi[d.schema] || {}).tema;
    if (R.oratore && d.oratore) out[R.oratore + ':chi'] = d.oratore;
    if (R.cong && d.cong) out[R.cong + ':chi'] = d.cong;
    if (R.tema && tema) out[R.tema + ':titolo'] = tema;
    if (R.tema && d.schema) out[R.tema + ':schema'] = d.schema;
    if (R.cantico && d.cantico) out[R.cantico + ':titolo'] = d.cantico;
  });
  return MEMO_.valDis = out;
}
/** Il Foglio «Programmi adunanze» con sopra i dati dei discorsi: quello che leggono programma, bacheca e immagini WhatsApp. */
function valoriProgramma_(ss) {
  const grezzi = coppie_(ss.getSheetByName('Programma'));
  return Object.assign(nomiDaCodici_(Object.assign({}, predefinitiConduttore_(grezzi), grezzi)), valoriDiscorsi_());
}

/* ---- Conduttore della Torre di Guardia preimpostato ----
 * Una sola fonte: l'incaricato del compito «Conduttore della Torre di Guardia» in «Ruoli e gruppi».
 * Ogni fine settimana senza un nome salvato lo mostra da solo (programma, turnazione, bacheca, WhatsApp): non si copia.
 * Chi compila può sempre cambiarlo per una settimana; corretto dopo l'adunanza, il portale tiene anche chi era in programma
 * («~prima»). Quando cambia l'incaricato, le settimane già passate ricevono il nome di prima: lo storico non cambia. */
function colonnaCondTG_(col) { return (col || strutturaMemo_()).find((x) => x.ruolo && x.tipoRuolo === 'anziani' && /torre di guardia/i.test(x.titolo)) || null; }
function condTG_() {
  if (MEMO_.condTG) return MEMO_.condTG;
  const out = { inc: '', ass: [] };
  try {
    const x = colonnaCondTG_();
    if (x) persone_().forEach((p) => {
      const v = String(p.riga[x.c - 1] || '');
      if (v === 'Incaricato' && !out.inc) out.inc = p.id;
      if (v === 'Assistente') out.ass.push(p.id);
    });
  } catch (e) {}
  return MEMO_.condTG = out;
}
/** I mesi della guida pubblicati su GitHub (dati/indice.json). */
function mesiGuida_() {
  if (MEMO_.mesiGuida) return MEMO_.mesiGuida;
  const c = CacheService.getScriptCache(), t = c.get('mesiGuida');
  if (t) return MEMO_.mesiGuida = JSON.parse(t);
  const out = [];
  try {
    const r = UrlFetchApp.fetch(REPO + 'dati/indice.json', { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) (JSON.parse(r.getContentText()).bimestri || []).forEach((b) => (b.mesi || []).forEach((m) => out.push(m)));
  } catch (e) {}
  if (out.length) try { c.put('mesiGuida', JSON.stringify(out), 21600); } catch (e) {}
  return MEMO_.mesiGuida = out;
}
/** Il giorno dell'adunanza del fine settimana per ogni lunedì, dal Calendario; manca nelle settimane senza adunanza. */
function dateFine_() {
  if (MEMO_.dateFine) return MEMO_.dateFine;
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_), out = {};
  mesiGuida_().forEach((m) => {
    try { settimane_(cal, m).forEach((w) => { const a = w.adunanze.find((x) => x.tipo === 'fs'); if (a) out[w.lunedi] = a.data; }); } catch (e) {}
  });
  return MEMO_.dateFine = out;
}
/** Un evento (assemblea, congresso…) scritto dai Programmi adunanze sostituisce l'adunanza; l'adunanza speciale no. */
function fineSostituita_(val, lun) {
  const v = val[lun + '-fs:evento'];
  if (!v) return false;
  try { const x = JSON.parse(v); return !(x && x.tipo === 'Adunanza speciale'); } catch (e) { return false; }
}
/** { «<riga>:chi»: codice } nelle settimane con adunanza e senza un nome salvato. val = valori del Foglio (codici). */
function conduttoriVuoti_(val, id) {
  const out = {}, df = dateFine_();
  if (!id) return out;
  mesiGuida_().forEach((m) => {
    const R = righeDiscorso_(m);
    Object.keys(R).forEach((carta) => {
      const r = R[carta].cond, lun = carta.slice(0, 10);
      if (!r || !df[lun] || val[r + ':chi'] || fineSostituita_(val, lun)) return;
      out[r + ':chi'] = id;
    });
  });
  return out;
}
function predefinitiConduttore_(val) { return MEMO_.predCond || (MEMO_.predCond = conduttoriVuoti_(val, condTG_().inc)); }
/** La riga del conduttore della Torre di Guardia: il lunedì della settimana, oppure ''. */
function settimanaConduttore_(chiave) {
  const m = /^((\d{4}-\d{2})-\d{2})-fs-r\d+:chi$/.exec(chiave);
  if (!m) return '';
  const R = righeDiscorso_(m[2])[m[1] + '-fs'];
  return R && R.cond + ':chi' === chiave ? m[1] : '';
}
/** È cambiato l'incaricato: le settimane già passate senza nome ricevono chi conduceva fino a oggi. */
function fissaConduttore_(id, io) {
  const sh = foglioProgrammi_().getSheetByName('Programma');
  const val = coppie_(sh), df = dateFine_(), oggi = oggi_(), quando = new Date();
  const righe = Object.keys(conduttoriVuoti_(val, id)).filter((k) => df[k.slice(0, 10)] < oggi).map((k) => [k, id, io.nome + ' (conduttore fissato)', quando]);
  if (!righe.length) return 0;
  sh.getRange(sh.getLastRow() + 1, 1, righe.length, 4).setValues(righe);
  const reg = scheda_('Registro');
  reg.appendRow([quando, io.id, io.nome, 'storico', 'Conduttore della Torre di Guardia fissato in ' + righe.length + ' settimane passate: ' + (nomeIntero_(id) || id)]);
  return righe.length;
}
/** Suggerimenti nella finestra «scrivi e scegli»: { abilitazione: [{ id, nota }] } in ordine.
 * Conduttore: l'incaricato, poi gli assistenti. Lettore: per equità prima chi non legge da più tempo (o mai). */
function suggerimentiProgrammi_(val) {
  const out = {}, cond = condTG_();
  const c = (cond.inc ? [{ id: cond.inc, nota: 'designato' }] : []).concat(cond.ass.map((id) => ({ id: id, nota: 'assistente' })));
  if (c.length) out['fs:tdg-conduttore'] = c;
  const date = {}, df = dateFine_(), oggi = oggi_();
  const giorno = (d) => { const x = d_(d); return x.getUTCDate() + ' ' + MESI_[x.getUTCMonth()].toLowerCase(); };
  mesiGuida_().forEach((m) => {
    const R = righeDiscorso_(m);
    Object.keys(R).forEach((carta) => {
      const r = R[carta].lett, v = r ? val[r + ':chi'] : '';
      if (v && idPersonaValido_(v)) (date[v] = date[v] || []).push(df[carta.slice(0, 10)] || carta.slice(0, 10));
    });
  });
  out['fs:tdg-lettore'] = persone_().filter((p) => abilPersona_(p).indexOf('fs:tdg-lettore') >= 0).map((p) => {
    const ds = (date[p.id] || []).sort(), pass = ds.filter((d) => d < oggi), fut = ds.filter((d) => d >= oggi);
    return { id: p.id, k: (fut.length ? '2' : '1') + (pass.length ? pass[pass.length - 1] : '0000'), cn: nomeCN_(p),
      nota: fut.length ? 'già in programma il ' + giorno(fut[0]) : pass.length ? 'ultima volta il ' + giorno(pass[pass.length - 1]) : 'mai' };
  }).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.cn.localeCompare(b.cn, 'it'))).map((x) => ({ id: x.id, nota: x.nota }));
  return out;
}

/** I nostri oratori fuori nel mese, come «parte» che esclude dalla turnazione reparti (uscieri, audio/video)
 * quando il discorso è lo stesso giorno della nostra adunanza del fine settimana e gli orari si sovrappongono (meno di 2 ore e mezza). */
function partiDiscorsi_(mese) {
  const out = [];
  let lista = [];
  try { lista = discorsi_().filter((d) => d.tipo === 'uscita' && d.stato !== 'Annullato' && d.oratore && d.oratore.indexOf('txt:') !== 0 && d.data.slice(0, 7) >= meseDopo_(mese, -1) && d.data.slice(0, 7) <= meseDopo_(mese, 1)); } catch (e) { return out; }
  if (!lista.length) return out;
  const cal = leggiImpostazione_('calendario', CALENDARIO_BASE_);
  const ads = adunanzeReparti_(cal, settimane_(cal, mese), {}).filter((a) => a.tipo === 'FINE');
  const min = (o) => { const m = /^(\d{1,2}):(\d{2})/.exec(o || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  lista.forEach((d) => ads.forEach((a) => {
    if (a.data !== d.data) return;
    const x = min(d.ora), y = min(a.ora);
    if (x !== null && y !== null && Math.abs(x - y) >= 150) return;
    out.push({ adunanza_id: a.id, assegnata_id: d.oratore, effettiva_id: null, codice: 'Discorso pubblico a ' + (d.cong || 'un\'altra congregazione') });
  }));
  return out;
}
/** Bacheca: i miei discorsi fuori nel mese (scheda «Discorso pubblico» viola, come il fine settimana). */
function impegniDiscorsi_(io, mese) {
  const out = [];
  let lista = [];
  try { lista = discorsi_().filter((d) => d.tipo === 'uscita' && d.oratore === io.id && d.stato !== 'Annullato' && d.data.slice(0, 7) === mese); } catch (e) { return out; }
  if (!lista.length) return out;
  const temi = dsTemi_(), imp = dsImpostazioni_(), cong = {};
  imp.congregazioni.forEach((c) => { cong[c.nome] = c; });
  const extra = imp.campi.filter((c) => c.bacheca && c.vale !== 'visita');
  lista.forEach((d) => {
    const c = cong[d.cong] || {}, tema = (temi[d.schema] || {}).tema || '';
    const dett = [c.sala, tema].concat(extra.map((x) => (d.campi[x.id] ? x.nome + ': ' + d.campi[x.id] : ''))).filter(Boolean).join(' · ');
    out.push({ data: d.data, tipo: 'dis', testo: 'Discorso pubblico · ' + (d.cong || '') + (d.ora ? ' · ' + d.ora : '') + (d.schema ? ' · schema n. ' + d.schema : ''),
      col: '#521F46', ruolo: 'Oratore', titolo: 'Discorso pubblico' + (d.cong ? ' · ' + d.cong : ''), ora: d.ora || c.ora || '', schema: d.schema, dett: dett,
      daConfermare: d.stato !== 'Confermato' });
  });
  return out;
}
/** Le chiavi del programma che si cambiano solo nei discorsi (la pagina dei programmi le mostra ma non le fa modificare). */
function bloccatiDiscorsi_() { const out = {}; Object.keys(valoriDiscorsi_()).forEach((x) => { out[x] = 1; }); return out; }

/* ───────────────────────── Dizionario: codici al posto dei nomi ─────────────────────────
 * Nei campi dei nomi dei Programmi adunanze («<riga>:chi», «<riga>:chi2» e le versioni «~prima») il Foglio conserva il codice
 * della persona (F001). Il nome sta solo nell'anagrafica e il portale lo rimette al suo posto quando legge (nomiDaCodici_):
 * pagina, PDF, bacheca, turnazione e immagini WhatsApp continuano a vedere i nomi. Un nome scritto a mano che non
 * corrisponde a nessuno (o a più persone) resta testo, come prima. */
const CAMPO_NOME_ = /:chi2?(~prima)?$/;

/** Codice → nome di tutte le righe dell'anagrafica, anche trasferiti e non più attivi (lo storico deve restare leggibile). */
function tuttiNomi_() {
  if (MEMO_.tuttiNomi) return MEMO_.tuttiNomi;
  const m = {};
  valori_(FOGLIO).slice(RIGA_DATI - 1).forEach((r) => {
    const id = String(r[C.id - 1] || '').trim();
    if (id) m[id] = (String(r[C.n - 1] || '') + ' ' + String(r[C.cognome - 1] || '')).trim() || String(r[C.nome - 1] || '');
  });
  return MEMO_.tuttiNomi = m;
}
function idPersonaValido_(v) { return /^F\d+$/.test(String(v || '')) && !!tuttiNomi_()[String(v)]; }

/** Il valore da conservare nel Foglio: il codice se il nome corrisponde a una sola persona attiva, altrimenti il testo com'è. */
function codiceDaNome_(v) {
  v = String(v || '').trim();
  if (!v || idPersonaValido_(v)) return v;
  const ids = indiceNomi_()[chiaveNome_(v)];
  return ids && ids.length === 1 ? ids[0] : v;
}

/** Le coppie del Foglio dei programmi con i codici tradotti in nomi (solo nei campi dei nomi). */
function nomiDaCodici_(val) {
  const nomi = tuttiNomi_();
  Object.keys(val).forEach((k) => { if (CAMPO_NOME_.test(k) && nomi[val[k]]) val[k] = nomi[val[k]]; });
  return val;
}

/** La chiave di un'abilitazione dell'anagrafica (sezione + titolo della colonna), uguale a quella che calcola la pagina dalla guida. */
function chiaveTesto_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function chiaveAbil_(sezione, titolo) {
  const s = chiaveTesto_(sezione), t = chiaveTesto_(titolo);
  if (s.indexOf('fine-settimana') === 0 && s.indexOf('reparti') < 0) {
    return { 'presidente': 'fs:presidente', 'oratore-interno': 'fs:oratore-interno', 'conduttore-torre-di-guardia': 'fs:tdg-conduttore',
      'lettore-torre-di-guardia': 'fs:tdg-lettore', 'preghiera-finale': 'fs:preghiera-finale' }[t] || '';
  }
  if (s.indexOf('reparti') >= 0 || s.indexOf('comitive') >= 0 || s.indexOf('ruoli') >= 0) return '';
  if (s.indexOf('apertura') >= 0) return { 'presidente': 'inf:presidente', 'preghiera-iniziale': 'inf:preghiera-iniziale' }[t] || '';
  if (s.indexOf('tesori') >= 0) return { 'discorso': 'inf:tesori-discorso', 'gemme-spirituali': 'inf:gemme', 'lettura-biblica': 'inf:lettura' }[t] || '';
  if (s.indexOf('efficaci') >= 0) return 'inf:eff:' + t;
  if (s.indexOf('vita-cristiana') >= 0) return { 'parti': 'inf:vita-parti', 'bisogni-locali': 'inf:bisogni-locali',
    'conduttore-studio-biblico': 'inf:studio-conduttore', 'lettore-studio-biblico': 'inf:studio-lettore' }[t] || '';
  if (s.indexOf('chiusura') >= 0) return t === 'preghiera-finale' ? 'inf:preghiera-finale' : '';
  return '';
}
/** Le colonne delle abilitazioni dei programmi: [{ c, chiave }] (dalla scheda Fratelli, quindi seguono le colonne aggiunte da Luca). */
function colonneAbil_() {
  if (MEMO_.colAbil) return MEMO_.colAbil;
  const out = [];
  struttura_(SpreadsheetApp.getActive().getSheetByName(FOGLIO)).forEach((x) => {
    if (x.tipo !== 'check' || x.c < PRIMA_ABIL) return;
    const k = chiaveAbil_(x.sezione, x.titolo);
    if (k) out.push({ c: x.c, chiave: k });
  });
  return MEMO_.colAbil = out;
}
function abilPersona_(p) { return colonneAbil_().filter((x) => p.riga[x.c - 1] === true).map((x) => x.chiave); }

/** Per lo «scrivi e scegli»: le persone attive con le abilitazioni dell'ambito di chi compila (niente altri dati). */
function personeProgrammi_(ruolo) {
  try {
    const pref = ruolo === 'inf' ? 'inf:' : ruolo === 'fs' ? 'fs:' : '';
    return persone_().map((p) => ({ id: p.id, nome: nomePersona_(p), cn: nomeCN_(p), al: p.alias, ab: abilPersona_(p).filter((a) => !pref || a.indexOf(pref) === 0) }))
      .sort((a, b) => a.cn.localeCompare(b.cn, 'it'));
  } catch (e) { return null; } // senza elenco la pagina torna alla casella di testo di prima
}

/** Scelto qualcuno senza l'abilitazione per quella parte: si salva lo stesso, ma resta nel Registro e Luca riceve un avviso. */
function segnalaNonAbilitato_(io, id, abil, parte) {
  try {
    if (!/^(inf|fs):[a-z0-9:-]+$/.test(abil)) return;
    const p = persone_().find((x) => x.id === id);
    if (!p || abilPersona_(p).indexOf(abil) >= 0) return;
    const testo = nomePersona_(p) + ' scelto per «' + parte.slice(0, 80) + '» senza l\'abilitazione in anagrafica';
    scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'non abilitato', testo]);
    const chat = PropertiesService.getUserProperties().getProperty('TELEGRAM_CHAT');
    if (chat) telegram_('sendMessage', { chat_id: chat, text: '⚠️ Programmi adunanze: ' + testo + ' (da ' + io.nome + '). Controlla l\'abilitazione.' });
  } catch (e) { /* l'avviso non deve mai bloccare il salvataggio */ }
}

/* ── Conversione dei programmi già compilati (da lanciare a mano dall'editor, una volta) ──
 * 1. provaConversioneNomi(): non cambia niente, scrive solo la scheda «Nomi da controllare» con quello che succederebbe.
 * 2. convertiNomiInCodici(): copia la scheda Programma in «Programma · backup AAAA-MM-GG», poi sostituisce i nomi con i codici.
 *    I nomi che non corrispondono a una sola persona restano com'erano e finiscono in «Nomi da controllare». */
function provaConversioneNomi() { return conversioneNomi_(false); }
function convertiNomiInCodici() { return conversioneNomi_(true); }
function conversioneNomi_(scrivi) {
  const ss = foglioProgrammi_(), sh = ss.getSheetByName('Programma');
  if (!sh || sh.getLastRow() < 2) return 'Niente da convertire.';
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const n = sh.getLastRow() - 1, val = sh.getRange(2, 1, n, 2).getValues();
    const idx = indiceNomi_(), nomi = tuttiNomi_();
    const nuovi = [], dubbi = [];
    let cambiati = 0, gia = 0;
    val.forEach((r, i) => {
      const k = String(r[0] || ''), v = String(r[1] || '').trim();
      nuovi.push([r[1]]);
      if (!k || !v || !CAMPO_NOME_.test(k)) return;
      if (idPersonaValido_(v)) { gia++; return; }
      const ids = idx[chiaveNome_(v)] || [];
      if (ids.length === 1) { nuovi[i] = [ids[0]]; cambiati++; }
      else dubbi.push([k, v, ids.length ? 'Più persone con questo nome: ' + ids.map((x) => nomi[x] + ' (' + x + ')').join(', ') : 'Nessuna persona attiva con questo nome', i + 2]);
    });
    if (scrivi) {
      const oggi = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Europe/Rome', 'yyyy-MM-dd');
      const nomeBk = 'Programma · backup ' + oggi;
      if (!ss.getSheetByName(nomeBk)) sh.copyTo(ss).setName(nomeBk);
      sh.getRange(2, 2, n, 1).setValues(nuovi);
    }
    let rep = ss.getSheetByName('Nomi da controllare');
    if (!rep) rep = ss.insertSheet('Nomi da controllare'); else rep.clear();
    rep.appendRow(['Chiave', 'Scritto nel programma', 'Motivo', 'Riga nella scheda Programma']);
    if (dubbi.length) rep.getRange(2, 1, dubbi.length, 4).setValues(dubbi);
    rep.getRange(1, 1, 1, 4).setFontWeight('bold');
    const esito = (scrivi ? 'Convertiti ' : 'Da convertire: ') + cambiati + ' nomi · già codici: ' + gia + ' · da controllare: ' + dubbi.length + (scrivi ? ' · backup nella scheda «Programma · backup»' : ' (prova: nessun dato cambiato)');
    if (scrivi) scheda_('Registro').appendRow([new Date(), 'Luca', 'Luca', 'conversione nomi', esito]);
    Logger.log(esito);
    return esito;
  } finally { lock.releaseLock(); }
}

/** I proclamatori: le persone attive tranne chi è solo iscritto alla scuola di ministero (Servizio «S»). Contano nei numeri della
 *  congregazione, nei gruppi di servizio e nelle comitive; gli iscritti «S» compaiono solo nelle parti dei Programmi adunanze. */
function proclamatori_() { return persone_().filter((p) => p.servizio !== 'S'); }

/** «Abilita per questa parte» dallo «scrivi e scegli»: spunta l'abilitazione in anagrafica con le stesse regole e gli stessi permessi
 *  della pagina Anagrafica (salva). Restituisce le abilitazioni aggiornate della persona. */
function pa_abilita(k, id, abil) {
  const col = colonneAbil_().find((x) => x.chiave === String(abil || ''));
  if (!col) throw new Error('Questa parte non ha una colonna di abilitazione in anagrafica.');
  const esito = salva(k, [{ c: col.c, id: String(id), valore: true }]);
  if (esito && esito.errori && esito.errori.length) throw new Error(esito.errori.join(' '));
  dimentica_(FOGLIO);
  const p = persone_().find((x) => x.id === String(id));
  const ab = p ? abilPersona_(p) : [];
  if (ab.indexOf(String(abil)) < 0) throw new Error('Abilitazione non salvata in anagrafica. Riprova o avvisa Luca.');
  return ab;
}

/* ── Anagrafica: elenchi a tendina ed eliminazione ── */
/** Le tendine della scheda Fratelli (Sesso, Gruppo, Nomina, Servizio, Ruolo nel gruppo, Stato) seguono LISTE: quando una lista cambia
 *  (es. il Servizio «S») il Foglio la riceve una volta sola, così non rifiuta più i valori nuovi. */
const LISTE_VERSIONE_ = '2';
function aggiornaListe_(sh) {
  const pr = PropertiesService.getScriptProperties();
  if (pr.getProperty('LISTE_V') === LISTE_VERSIONE_) return;
  const righe = Math.max(sh.getMaxRows() - RIGA_DATI + 1, 1);
  Object.keys(LISTE).forEach((c) => {
    const o = LISTE[c].filter(Boolean);
    sh.getRange(RIGA_DATI, Number(c), righe, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(o, true).setAllowInvalid(false).build());
  });
  pr.setProperty('LISTE_V', LISTE_VERSIONE_);
}

/** Toglie una persona inserita per errore (solo Luca). Se il suo codice è già usato nei programmi o nelle turnazioni non si cancella:
 *  per chi si trasferisce o smette si usa lo Stato, così lo storico resta leggibile. */
function eliminaPersona(k, id) {
  const io = richiedi_(k, true);
  id = String(id || '');
  if (!/^F\d+$/.test(id)) throw new Error('Codice non valido.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO);
    const riga = rigaDi_(sh, id);
    if (!riga) throw new Error('Persona non trovata.');
    const usi = usiCodice_(id);
    if (usi) throw new Error('Non la elimino: il codice ' + id + ' è già usato in ' + usi + '. Se non fa più parte della congregazione, cambia lo Stato.');
    const nome = String(sh.getRange(riga, C.nome).getValue());
    sh.deleteRow(riga);
    const acc = scheda_('Accessi'), n = acc.getLastRow();
    if (n > 1) { const ids = acc.getRange(2, 1, n - 1, 1).getValues(); for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) acc.deleteRow(i + 2); }
    scheda_('Registro').appendRow([new Date(), io.id, io.nome, 'eliminato', nome + ' (' + id + ')']);
    dimentica_('Accessi'); dimentica_(FOGLIO);
    return portale(k);
  } finally { lock.releaseLock(); }
}
/** Dove compare già un codice: programmi adunanze, Impostazioni (turnazioni, pulizie, comitive…), discorsi. '' se da nessuna parte. */
function usiCodice_(id) {
  const re = new RegExp('(^|[^A-Za-z0-9])' + id + '(?![A-Za-z0-9])');
  const dove = [];
  try { const v = coppie_(foglioProgrammi_().getSheetByName('Programma')); if (Object.keys(v).some((x) => CAMPO_NOME_.test(x) && String(v[x]) === id)) dove.push('Programmi adunanze'); } catch (e) {}
  ['Impostazioni', 'Discorsi', 'Risposte'].forEach((nome) => {
    const sh = SpreadsheetApp.getActive().getSheetByName(nome);
    if (sh && sh.getLastRow() > 0 && sh.getDataRange().getValues().some((r) => r.some((c) => re.test(String(c))))) dove.push(nome);
  });
  return dove.join(', ');
}

/** Panoramica: segna in un tocco «contattato», «ha confermato», «immagini ricevute» di un appuntamento (chi scrive). */
function ds_segna(k, id, campo, valore, anno) {
  const io = dsScrittore_(k);
  if (['cont', 'conf', 'ric'].indexOf(campo) < 0) throw new Error('Campo non valido.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    dimentica_('Discorsi');
    const x = discorsi_().find((y) => y.id === String(id));
    if (!x) throw new Error('Appuntamento non trovato.');
    const sh = dsScheda_(), si = !!valore;
    if (campo === 'conf') sh.getRange(x.riga, 11).setValue(si ? 'Confermato' : 'Da confermare');
    else if (campo === 'ric') sh.getRange(x.riga, 10).setValue(si ? 'Sì' : 'No');
    else {
      let altro = {}; try { altro = JSON.parse(String(sh.getRange(x.riga, 13).getValue() || '{}')); } catch (e) { altro = {}; }
      if (si) altro.cont = true; else delete altro.cont;
      sh.getRange(x.riga, 13).setValue(Object.keys(altro).length ? JSON.stringify(altro) : '');
    }
    sh.getRange(x.riga, 14, 1, 2).setValues([[new Date(), io.nome]]);
    dimentica_('Discorsi');
  } finally { lock.releaseLock(); }
  registroUnaVolta_(io, 'discorsi', 'appuntamenti dei discorsi modificati');
  return ds_stato(k, anno);
}
