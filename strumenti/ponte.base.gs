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
