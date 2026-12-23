// PONTE del Portale: il codice vero sta su GitHub (ramo stabile, portale/Codice.gs) e si aggiorna da solo.
// Usa solo codice la cui impronta corrisponde a versione.txt; se GitHub non risponde resta l'ultima versione buona.
const GH_ = 'https://raw.githubusercontent.com/lucamasullo91-coder/programmi-adunanze/stabile/portale/';
let M_ = null;
function F_(nome, a) {
if (!M_) M_ = apri_(codice_());
if (/_$/.test(nome) || !Object.prototype.hasOwnProperty.call(M_, nome)) throw new Error('Funzione non disponibile: ' + nome);
return M_[nome].apply(null, a);
}
function chiama(nome, a) { return F_(String(nome), a || []); }
function apri_(testo) {
const n = (testo.match(/^function \w+/gm) || []).map((x) => x.slice(9));
return new Function(testo + '\nreturn {' + n.join(',') + '};')();
}
function impronta_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8).map((b) => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function scarica_(f) {
const r = UrlFetchApp.fetch(GH_ + f + '?t=' + Date.now(), { muteHttpExceptions: true });
if (r.getResponseCode() !== 200) throw new Error('GitHub ' + r.getResponseCode());
return r.getContentText('UTF-8');
}
function codice_() {
const c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties();
if (!c.get('ponte:ok')) try { aggiorna_(c, p); } catch (e) { console.warn('Ponte: ' + e.message); try { c.put('ponte:ok', '1', 120); } catch (x) {} }
const v = p.getProperty('PONTE_V'), n = Number(p.getProperty('PONTE_N'));
if (!v || !n) throw new Error('Il portale non riesce a leggere il codice: riprova tra un minuto.');
const k = []; for (let i = 0; i < n; i++) k.push('PONTE_' + v.slice(0, 8) + '_' + i);
let x = c.getAll(k);
if (k.some((y) => !x[y])) { x = p.getProperties(); const m = {}; k.forEach((y) => { m[y] = x[y]; }); try { c.putAll(m, 21600); } catch (e) {} }
const t = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(k.map((y) => x[y]).join('')), 'application/x-gzip')).getDataAsString('UTF-8');
if (impronta_(t) !== v) throw new Error('Codice del portale danneggiato: avvisa Luca.');
return t;
}
function aggiorna_(c, p) {
const nuova = scarica_('versione.txt').trim(), prima = p.getProperty('PONTE_V');
if (nuova !== prima) {
if (!/^[0-9a-f]{64}$/.test(nuova)) throw new Error('versione non valida');
const lock = LockService.getScriptLock();
if (!lock.tryLock(prima ? 100 : 20000)) return;
try {
if (p.getProperty('PONTE_V') === nuova) return;
const t = scarica_('Codice.gs');
if (impronta_(t) !== nuova) throw new Error('impronta diversa, tengo la versione di prima');
if (typeof apri_(t).doGet !== 'function') throw new Error('codice incompleto');
const b = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(t, 'text/plain', 'c')).getBytes()), d = {}, z = 8000;
let n = 0; for (; n * z < b.length; n++) d['PONTE_' + nuova.slice(0, 8) + '_' + n] = b.slice(n * z, n * z + z);
p.setProperties(d);
p.setProperties({ PONTE_V: nuova, PONTE_N: String(n), PONTE_PRIMA: prima || '' });
Object.keys(p.getProperties()).forEach((y) => { const m = /^PONTE_([0-9a-f]{8})_\d+$/.exec(y); if (m && m[1] !== nuova.slice(0, 8) && m[1] !== String(prima || '').slice(0, 8)) p.deleteProperty(y); });
avvisa_('🔄 Portale: è attiva una versione nuova del codice (' + nuova.slice(0, 8) + '). Se non l\'hai chiesta tu a Claude, controlla subito GitHub.');
} finally { lock.releaseLock(); }
}
c.put('ponte:ok', '1', 600);
}
function avvisa_(t) {
try {
const u = PropertiesService.getUserProperties(), k = u.getProperty('TELEGRAM_TOKEN'), chat = u.getProperty('TELEGRAM_CHAT');
if (k && chat) UrlFetchApp.fetch('https://api.telegram.org/bot' + k + '/sendMessage', { method: 'post', payload: { chat_id: chat, text: t }, muteHttpExceptions: true });
} catch (e) {}
}
function provaPonte() { const t0 = Date.now(), t = codice_(), t1 = Date.now(), m = apri_(t); Logger.log('Ponte ok: ' + Object.keys(m).length + ' funzioni, versione ' + impronta_(t).slice(0, 8) + ', lettura ' + (t1 - t0) + ' ms, avvio ' + (Date.now() - t1) + ' ms'); }
// Mai chiamata: Google ricava da qui i permessi del progetto, gli stessi che usa Codice.gs.
function scopiPonte_() {
SpreadsheetApp.getActive(); SpreadsheetApp.openById(''); SpreadsheetApp.getUi(); DriveApp.createFolder(''); DriveApp.getFileById('').makeCopy(); DriveApp.getFoldersByName(''); DriveApp.getRootFolder();
MailApp.sendEmail({}); MailApp.getRemainingDailyQuota(); ScriptApp.newTrigger(''); ScriptApp.getProjectTriggers(); ScriptApp.getService(); Session.getActiveUser().getEmail(); Session.getEffectiveUser().getEmail(); HtmlService.createHtmlOutput('');
}
function doGet(...a) { return F_('doGet', a); }
function portale(...a) { return F_('portale', a); }
function salva(...a) { return F_('salva', a); }
function aggiungi(...a) { return F_('aggiungi', a); }
function accessi(...a) { return F_('accessi', a); }
function impostaAccesso(...a) { return F_('impostaAccesso', a); }
function registro(...a) { return F_('registro', a); }
function impostazione(...a) { return F_('impostazione', a); }
function backupSettimanale(...a) { return F_('backupSettimanale', a); }
function onOpen(...a) { return F_('onOpen', a); }
function mioLink(...a) { return F_('mioLink', a); }
function aggiornaSblocchi(...a) { return F_('aggiornaSblocchi', a); }
function onEdit(...a) { return F_('onEdit', a); }
function postazioniSondaggio(...a) { return F_('postazioniSondaggio', a); }
function modulo(...a) { return F_('modulo', a); }
function rispondi(...a) { return F_('rispondi', a); }
function calendario(...a) { return F_('calendario', a); }
function salvaCalendario(...a) { return F_('salvaCalendario', a); }
function anteprima(...a) { return F_('anteprima', a); }
function sondaggiGestione(...a) { return F_('sondaggiGestione', a); }
function creaSondaggio(...a) { return F_('creaSondaggio', a); }
function impostaSondaggio(...a) { return F_('impostaSondaggio', a); }
function eliminaSondaggio(...a) { return F_('eliminaSondaggio', a); }
function invio(...a) { return F_('invio', a); }
function risultati(...a) { return F_('risultati', a); }
function reparti(...a) { return F_('reparti', a); }
function rep_badge(...a) { return F_('rep_badge', a); }
function salvaReparti(...a) { return F_('salvaReparti', a); }
function aggiungiAlias(...a) { return F_('aggiungiAlias', a); }
function cambiaComitiva(...a) { return F_('cambiaComitiva', a); }
function comitive(...a) { return F_('comitive', a); }
function salvaImpGruppi(...a) { return F_('salvaImpGruppi', a); }
function salvaGruppiMese(...a) { return F_('salvaGruppiMese', a); }
function salvaDomenica(...a) { return F_('salvaDomenica', a); }
function domenicheGruppo(...a) { return F_('domenicheGruppo', a); }
function aggiungiLuogo(...a) { return F_('aggiungiLuogo', a); }
function salvaLuoghi(...a) { return F_('salvaLuoghi', a); }
function salvaPiedeComitive(...a) { return F_('salvaPiedeComitive', a); }
function salvaComitive(...a) { return F_('salvaComitive', a); }
function autorizza(...a) { return F_('autorizza', a); }
function pa_stato(...a) { return F_('pa_stato', a); }
function pa_salva(...a) { return F_('pa_salva', a); }
function pa_caricaFoto(...a) { return F_('pa_caricaFoto', a); }
function pa_caricaImmagine(...a) { return F_('pa_caricaImmagine', a); }
function pa_foto(...a) { return F_('pa_foto', a); }
function riservate(...a) { return F_('riservate', a); }
function salvaRiservate(...a) { return F_('salvaRiservate', a); }
function attivaInvii(...a) { return F_('attivaInvii', a); }
function provaTelegram(...a) { return F_('provaTelegram', a); }
function inviiWhatsApp(...a) { return F_('inviiWhatsApp', a); }
function oem_stato(...a) { return F_('oem_stato', a); }
function oem_salvaMese(...a) { return F_('oem_salvaMese', a); }
function oem_salvaCarrelli(...a) { return F_('oem_salvaCarrelli', a); }
function oem_eliminaMese(...a) { return F_('oem_eliminaMese', a); }
function oem_salvaCatalogo(...a) { return F_('oem_salvaCatalogo', a); }
function oem_eliminaCatalogo(...a) { return F_('oem_eliminaCatalogo', a); }
function oem_jwPagina(...a) { return F_('oem_jwPagina', a); }
function oem_jwImmagine(...a) { return F_('oem_jwImmagine', a); }
function pubblica(...a) { return F_('pubblica', a); }
function statoPubblicazione(...a) { return F_('statoPubblicazione', a); }
function bacheca(...a) { return F_('bacheca', a); }
function bachecaAgenda(...a) { return F_('bachecaAgenda', a); }
function pa_bacheca(...a) { return F_('pa_bacheca', a); }
function oem_bacheca(...a) { return F_('oem_bacheca', a); }
function og_prepara(...a) { return F_('og_prepara', a); }
function og_nuovoReparto(...a) { return F_('og_nuovoReparto', a); }
function og_opzione(...a) { return F_('og_opzione', a); }
function og_stato(...a) { return F_('og_stato', a); }
function og_salvaPermessi(...a) { return F_('og_salvaPermessi', a); }
function og_guardaCome(...a) { return F_('og_guardaCome', a); }
function og_pubblica(...a) { return F_('og_pubblica', a); }
function wa_stato(...a) { return F_('wa_stato', a); }
function wa_confermaReparti(...a) { return F_('wa_confermaReparti', a); }
function sala_programma(...a) { return F_('sala_programma', a); }
function sala_salva(...a) { return F_('sala_salva', a); }
function pulizie(...a) { return F_('pulizie', a); }
function pu_applica(...a) { return F_('pu_applica', a); }
function salvaPulizia(...a) { return F_('salvaPulizia', a); }
function cambioPulizia(...a) { return F_('cambioPulizia', a); }
function pu_coordinatori(...a) { return F_('pu_coordinatori', a); }
function pa_spostaAdunanza(...a) { return F_('pa_spostaAdunanza', a); }
function ds_stato(...a) { return F_('ds_stato', a); }
function ds_salva(...a) { return F_('ds_salva', a); }
function ds_elimina(...a) { return F_('ds_elimina', a); }
function ds_importa(...a) { return F_('ds_importa', a); }
function ds_salvaSchemi(...a) { return F_('ds_salvaSchemi', a); }
function ds_salvaImpostazioni(...a) { return F_('ds_salvaImpostazioni', a); }
function ds_provaEmail(...a) { return F_('ds_provaEmail', a); }
function provaConversioneNomi(...a) { return F_('provaConversioneNomi', a); }
function convertiNomiInCodici(...a) { return F_('convertiNomiInCodici', a); }
function pa_abilita(...a) { return F_('pa_abilita', a); }
function eliminaPersona(...a) { return F_('eliminaPersona', a); }
function ds_segna(...a) { return F_('ds_segna', a); }
