/* Bacheca: per tutti, con il link personale. Solo programmi pubblicati, ognuno secondo le sue abilitazioni.
 * In cima «I miei impegni»: il prossimo impegno in grande, i miei discorsi (tutti quelli futuri), poi l'agenda
 * settimana per settimana (data a sinistra nel colore della sezione, icona, cosa fai); i passati in fondo, chiusi.
 * Sotto la biblioteca dei programmi del mese scelto: una copertina con
 * l'anteprima per ogni programma (e per ogni versione); toccandola si apre il foglio intero, con «Prepara PDF». */
(function () {
  'use strict';
  const P = window.PC, S = P.S, esc = P.esc;
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const GB = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
  const GL = ['DOMENICA', 'LUNEDÌ', 'MARTEDÌ', 'MERCOLEDÌ', 'GIOVEDÌ', 'VENERDÌ', 'SABATO'];
  const B = { mese: '', d: null, carico: false, apri: null };
  const COL = { dis: '#521F46', inf: '#A8432B', fs: '#521F46', rep: '#4D5A68', pul: '#2E75B5', com: '#A86F00', oem: '#2F7F8C' };
  const TAG = { inf: 'Infrasettimanale', fs: 'Fine settimana', rep: 'Reparti', pul: 'Pulizie', com: 'Comitive', oem: 'Espositori' };
  const meseDopo = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  const nomeMese = (m) => MESI[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  const dt = (s) => new Date(s + 'T12:00:00Z');

  const css = document.createElement('style');
  css.textContent = `
  .bc-vuoto{color:var(--slate);font-size:14px;padding:6px 0 14px}
  .bc-full .rp-bar{position:sticky;top:0;z-index:5;background:var(--paper,#F6F5F2);padding:6px 0}
  .bc-sett{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--slate);margin:16px 2px 8px;border-bottom:1px solid var(--rule);padding-bottom:4px}
  .bc-sett:first-child{margin-top:2px}
  .bc-imps{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}
  .bc-ic{border-radius:8px;overflow:hidden;border:1px solid rgba(0,0,0,.08);background:var(--t)}
  .bc-ic.pass{opacity:.5}
  .bc-ic .bnd{background:var(--c);color:#fff;padding:7px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .bc-ic .bnd b{font-size:14.5px;font-weight:700;letter-spacing:.04em}
  .bc-ic .bnd span{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;border:1px solid rgba(255,255,255,.75);border-radius:4px;padding:2px 6px;white-space:nowrap}
  .bc-ic .cp{padding:9px 12px 10px}
  .bc-ic .sot{display:block;background:none;padding:0;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--c);margin-bottom:3px}
  .bc-ic .fr{font-size:14.5px;color:#1F2630;margin:0;line-height:1.4}
  .bc-ic .fr b{font-weight:700;color:var(--c)}
  .bc-ic .gp{margin:6px 0 0;font-size:14.5px;line-height:1.35}
  .bc-ic .gt{color:var(--c);font-weight:700}
  .bc-ic .gm{color:#4D5A68}
  .bc-ic .ga{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#4D5A68;margin-left:4px}
  .bc-ic .gr{font-size:13px;color:#4D5A68;margin-left:4px}
  .bc-ic .gq{margin:3px 0 0;font-size:13.5px;font-style:italic;color:#4D5A68}
  .bc-ic .s{font-size:13.5px;color:#4D5A68;margin:2px 0 0;line-height:1.45}
  .bc-ic .s b{color:#1F2630;font-weight:600}
  .bc-lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:16px 14px;margin-bottom:10px}
  .bc-book{cursor:pointer;display:grid;gap:7px;align-content:start;border:0;background:none;padding:0;font:inherit;text-align:center}
  .bc-book .pg{position:relative;aspect-ratio:1/1.414;overflow:hidden;border-radius:6px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.14);border-top:4px solid var(--c)}
  .bc-book .pg iframe{position:absolute;inset:0;border:0;width:100%;height:100%;pointer-events:none;background:#fff}
  .bc-book .pg .pgm-fit{pointer-events:none}
  .bc-book .pg .vuota{position:absolute;inset:14px 12px;display:grid;gap:7px;align-content:start}
  .bc-book .pg .vuota i{display:block;height:5px;border-radius:2px;background:#E4E2DB}
  .bc-book .pg .vuota i:first-child{height:8px;width:70%;background:var(--c)}
  .bc-book b{font-size:13px;font-weight:600;color:#1F2630;line-height:1.25}
  .bc-book small{display:block;font-size:11.5px;color:var(--slate);font-weight:400;margin-top:2px}
  .bc-hero{background:var(--c);color:#fff;border-radius:14px;padding:13px 15px 14px;margin:2px 0 6px;max-width:560px}
  .bc-hero .tp{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
  .bc-hero .tp span{background:rgba(255,255,255,.2);border-radius:999px;padding:3px 10px;letter-spacing:.02em;text-transform:none;font-weight:600;white-space:nowrap}
  .bc-hero .md{display:flex;gap:13px;align-items:center;margin-top:9px}
  .bc-hero .md .ic{width:38px;height:38px;flex:none}
  .bc-hero .md b{display:block;font-size:21px;font-weight:700;line-height:1.15}
  .bc-hero .md small{display:block;font-size:13.5px;opacity:.88;margin-top:2px}
  .bc-lab{font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--slate);margin:18px 2px 7px}
  .bc-ag{display:grid;gap:8px;max-width:640px}
  .bc-r{display:grid;grid-template-columns:56px minmax(0,1fr);gap:10px;align-items:stretch}
  .bc-r .dt{background:var(--c);color:#fff;border-radius:10px;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:6px 0;line-height:1.05}
  .bc-r .dt small{font-size:11px;font-weight:700;letter-spacing:.08em}.bc-r .dt b{font-size:23px;font-weight:700;margin:1px 0}
  .bc-r .cd{background:#fff;border:1px solid var(--rule);border-radius:10px;padding:8px 11px;min-width:0}
  .bc-r .k{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--c)}
  .bc-r .k .ic{width:16px;height:16px;flex:none}
  .bc-r .t{font-size:16px;font-weight:700;color:#1F2630;margin:2px 0 1px;line-height:1.25}
  .bc-r .s{font-size:13px;color:#4D5A68;line-height:1.4}
  .bc-r .q{font-size:13px;color:#4D5A68;font-style:italic;margin-top:2px}
  .bc-r.pass{opacity:.55}
  .bc-av{display:inline-flex;align-items:center;gap:6px;margin:4px 10px 0 0;font-size:13px;color:#1F2630}
  .bc-av i{font-style:normal;width:24px;height:24px;border-radius:50%;background:var(--t);color:var(--c);display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700}
  .bc-dis{display:grid;gap:8px;max-width:640px}
  .bc-d{background:#fff;border:1px solid var(--rule);border-left:4px solid #521F46;padding:8px 11px}
  .bc-d .a{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
  .bc-d .a b{font-size:14px;font-weight:700;letter-spacing:.04em;color:#521F46}
  .bc-d .a span{font-size:12px;color:var(--slate);white-space:nowrap}
  .bc-d .c{font-size:15px;font-weight:700;color:#1F2630;margin-top:1px}
  .bc-d .s{font-size:13px;color:#4D5A68}
  .bc-d .st{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;margin-top:4px}
  .bc-d .st.ok{background:#E3F2E8;color:#2F7A4F}.bc-d .st.no{background:#FFF1D6;color:#8A5A00}
  .bc-pas{margin:16px 0 6px;max-width:640px}
  .bc-pas summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;color:var(--slate);font-size:13.5px;border-top:1px solid var(--rule);padding:10px 2px}
  .bc-pas summary::-webkit-details-marker{display:none}
  .bc-pas[open] summary b{transform:rotate(180deg)}
  .bc-pas .bc-ag{margin-top:6px}
  .bc-book.solo-nom .pg::after{content:"Nominati";position:absolute;top:6px;right:6px;font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:#1F2630;color:#fff;padding:2px 6px;border-radius:4px}`;
  document.head.appendChild(css);

  function carica() {
    B.carico = true; B.d = null;
    P.srv('bacheca', B.mese).then((d) => { B.d = d; B.mese = d.mese; B.carico = false; if (S.vista === 'bacheca') P.disegna(); })
      .catch((e) => { B.carico = false; P.toast(e.message, true); });
  }
  const quando = (q) => (q ? 'Pubblicato il ' + q.slice(8, 10) + '/' + q.slice(5, 7) : '');
  const rd = () => { const y = window.scrollY; P.disegna(); window.scrollTo(0, y); };

  /* I fogli che la bacheca sa disegnare: tipo → { versioni, foglio(versione), classe } */
  function fogli(d) {
    const out = [];
    if (d.reparti) {
      const mio = d.reparti.stato.turni.some((t) => t.persona_id === d.io.id);
      out.push({ t: 'rep', titolo: 'Turnazione reparti', c: '#4D5A68', q: d.reparti.quando, classe: 'fa4', versioni: (mio ? [['mio', 'Il mio foglio']] : []).concat(d.repTutti === false ? [] : [['tutti', 'Foglio generale']]),
        foglio: (v) => P.fogli.reparti(d.reparti, v === 'mio' ? d.io.id : '') });
    }
    if (d.pulizie) out.push({ t: 'pul', titolo: 'Programma pulizie', c: '#9A7A1E', q: d.pulizie.quando, classe: 'pu4', versioni: [['anno', 'Anno ' + d.pulizie.anno + '/' + (d.pulizie.anno + 1)]], foglio: () => P.fogli.pulizie(d.pulizie) });
    if (d.comitive) {
      const mie = Object.values(d.comitive.stato.assegnati).indexOf(d.io.id) >= 0 || (d.comitive.foglio.domeniche || []).some((r) => r.conduttore === d.io.id);
      const nomi = { generale: 'Generale', personale: 'Le mie comitive', tabella: 'Tabella informazioni' };
      const vv = d.versioniComitive.filter((v) => v !== 'personale' || mie);
      out.push({ t: 'com', titolo: 'Programma comitive', c: '#A86F00', q: d.comitive.quando, classe: 'cm4', versioni: vv.map((v) => [v, nomi[v]]),
        foglio: (v) => P.fogli.comitive(d.comitive, v === 'personale' ? 'p:' + d.io.id : v) });
    }
    // gruppi di servizio e organigramma (pubblicati da Luca da «Ruoli e gruppi»)
    if (d.gruppi && P.fogli.gruppi) out.push({ t: 'gruppi', titolo: 'Gruppi di servizio', c: '#4D5A68', q: d.gruppi.quando, classe: 'fa4', versioni: [['tutti', 'Gruppi di servizio']], foglio: () => P.fogli.gruppi(d.gruppi.dati, d.gruppi.quando) });
    if (d.org && P.fogli.organigramma) out.push({ t: 'org', titolo: 'Organigramma', c: '#A8432B', q: d.org.quando, classe: 'fa4', versioni: [['tutti', 'Organigramma']], foglio: () => P.fogli.organigramma(d.org.dati, d.org.quando) });
    return out.filter((f) => f.versioni.length);
  }
  const anteprima = (classe, html) => '<div class="rp-anteprima ' + classe + '" style="padding:0;background:none"><div class="pgm-fit" data-fit="1"><div class="pgm-scale">' + html + '</div></div></div>';

  /** Colore tenue per il riquadro sotto la fascia (il colore della sezione schiarito). */
  const tenue = (hex) => { const h = String(hex || '#4D5A68').replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); return 'rgb(' + c.map((x) => Math.round(x + (255 - x) * 0.88)).join(',') + ')'; };
  const lunedi = (iso) => { const g = dt(iso); g.setUTCDate(g.getUTCDate() - ((g.getUTCDay() + 6) % 7)); return g.toISOString().slice(0, 10); };
  const giornoMese = (g) => g.getUTCDate() + ' ' + MESI[g.getUTCMonth()];
  /* ── I miei impegni: in cima il prossimo, poi i miei discorsi, poi l'agenda da oggi in poi; i passati in fondo, chiusi.
   * Tutto il pubblicato dal mese in corso a due mesi avanti (bachecaAgenda), senza scegliere il mese. ── */
  const ICO = {"multimedia": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"9\" width=\"38\" height=\"26\" rx=\"3\"/><path d=\"M17 41h14M24 35v6\"/><path d=\"M20.5 16.5v11l9-5.5z\" fill=\"currentColor\"/></svg>", "microfono": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"17\" y=\"5\" width=\"14\" height=\"22\" rx=\"7\"/><path d=\"M11 22a13 13 0 0 0 26 0M24 35v8M17 43h14\"/></svg>", "audio": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 30v-6a16 16 0 0 1 32 0v6\"/><rect x=\"5\" y=\"28\" width=\"8\" height=\"13\" rx=\"3\"/><rect x=\"35\" y=\"28\" width=\"8\" height=\"13\" rx=\"3\"/></svg>", "discorso": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 18h20l-3 24H17z\"/><path d=\"M11 18h26\"/><path d=\"M24 18v-6\"/><circle cx=\"24\" cy=\"9\" r=\"3\"/><path d=\"M19 30h10\"/></svg>", "libro": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"322 105 238 122\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M386 117 L327 181 C352 184 380 189 403 197 L408 204 C420 203 432 207 442 212 C468 215 495 218 520 223 L556 151 L547 145\"/><path d=\"M409 111 L353 177 C378 179 402 184 425 192 L465 121 C449 115 430 111 409 111 Z\"/><path d=\"M465 121 C488 120 512 125 532 134 C536 139 540 145 543 150\"/><path d=\"M532 134 L499 208\"/><path d=\"M425 192 C450 195 475 200 499 208\"/><path d=\"M425 192 C430 196 434 202 437 208\"/></svg>", "territorio": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m5 11 12-5 14 5 12-5v31l-12 5-14-5-12 5z\"/><path d=\"M17 6v31M31 11v31\"/></svg>", "carrello": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"13\" y=\"5\" width=\"22\" height=\"28\" rx=\"2\"/><path d=\"M18 12h12M18 18h12M18 24h8\"/><path d=\"M13 33v6M35 33v6\"/><circle cx=\"13\" cy=\"41.5\" r=\"2.5\"/><circle cx=\"35\" cy=\"41.5\" r=\"2.5\"/></svg>", "pulizia": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M30 5 22 25\"/><path d=\"M14 25h18l2 17H12z\"/><path d=\"M18 31v11M24 31v11M30 31v11\"/></svg>", "persona": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"24\" cy=\"14\" r=\"7\"/><path d=\"M9 42c1.5-9 7.5-14 15-14s13.5 5 15 14\"/></svg>", "gruppo": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"24\" cy=\"13\" r=\"5.5\"/><circle cx=\"11\" cy=\"18\" r=\"4.2\"/><circle cx=\"37\" cy=\"18\" r=\"4.2\"/><path d=\"M13 40c1-7.5 5.5-12 11-12s10 4.5 11 12\"/><path d=\"M3 37c.6-5 3.6-8.4 8-8.6M45 37c-.6-5-3.6-8.4-8-8.6\"/></svg>", "sala": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20 24 8l20 12\"/><path d=\"M8 18v23h32V18\"/><path d=\"M4 41h40\"/><path d=\"M15 41V27M33 41V27M21 41v-8h6v8\"/></svg>", "luogo": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 4a13 13 0 0 0-13 13c0 9.7 13 26 13 26s13-16.3 13-26A13 13 0 0 0 24 4z\"/><circle cx=\"24\" cy=\"17\" r=\"4.5\"/></svg>", "preghiera": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 22V8.5a3 3 0 0 0-6 0V24l-5.5 6.5V42H24\"/><path d=\"M24 22V8.5a3 3 0 0 1 6 0V24l5.5 6.5V42H24\"/><path d=\"M24 22v20\"/></svg>", "lettura": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 13c-5-4-12-4-19-3v27c7-1 14-1 19 3 5-4 12-4 19-3V10c-7-1-14-1-19 3z\"/><path d=\"M24 13v27\"/><path d=\"M33 9v10l3-2 3 2V9.6\"/></svg>", "studio": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 16c-4-3-9.5-3-15-2.4V37c5.5-.6 11-.6 15 2.4 4-3 9.5-3 15-2.4V13.6c-5.5-.6-11-.6-15 2.4z\"/><path d=\"M24 16v23.4\"/><circle cx=\"17\" cy=\"7.5\" r=\"3\"/><circle cx=\"31\" cy=\"7.5\" r=\"3\"/></svg>", "orario": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"24\" cy=\"24\" r=\"18\"/><path d=\"M24 13v11l7 5\"/></svg>"};
  const ico = (id) => '<span class="ic" aria-hidden="true">' + (ICO[id] || ICO.persona).replace('<svg ', '<svg width="100%" height="100%" ') + '</span>';
  const ICONA_POSTO = { USC_COORD: 'persona', USC_ING: 'sala', USC_AUD: 'gruppo', USC_PAR: 'luogo', AV_POD: 'discorso', AV_MIC: 'microfono', AV_MIX: 'audio', AV_PC: 'multimedia', LET: 'libro', TER: 'territorio' };
  const TITOLO_POSTO = { USC_COORD: 'Coordinatore degli uscieri', USC_ING: 'All\'ingresso', USC_AUD: 'In auditorium', USC_PAR: 'Al parcheggio', AV_POD: 'Al podio', AV_MIC: 'Al microfono',
    AV_MIX: 'Al mixer', AV_PC: 'Al PC', LET: 'Alla letteratura', TER: 'Ai territori' };
  const MESI3 = MESI.map((m) => m.slice(0, 3).toUpperCase());
  const Cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  const fineDi = (x) => { if (!x.sett) return x.data; const f = dt(x.data); f.setUTCDate(f.getUTCDate() + 6); return f.toISOString().slice(0, 10); };
  const giorni = (a, b) => Math.round((dt(b) - dt(a)) / 86400000);
  function traQuanto(oggi, data) {
    const n = giorni(oggi, data);
    if (n <= 0) return 'oggi'; if (n === 1) return 'domani'; if (n < 7) return 'tra ' + n + ' giorni';
    if (n < 14) return 'tra 1 settimana'; if (n < 60) return 'tra ' + Math.round(n / 7) + ' settimane';
    return 'tra ' + Math.round(n / 30.4) + ' mesi';
  }
  const iniziali = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
  /** Cosa mostra la riga: icona, intestazione (sezione · ora), titolo grande, dettagli. */
  function voce(x) {
    const c = x.col || COL[x.tipo] || '#4D5A68';
    const V = { c: c, ico: 'persona', k: '', t: '', s: [], q: '', con: [] };
    const nomeAd = x.tipo === 'inf' ? 'Infrasettimanale' : 'Fine settimana';
    if ((x.tipo === 'inf' || x.tipo === 'fs') && x.kind === 'parte' && x.parte) {
      const p = x.parte, sez = String(x.sezione || '').toLowerCase();
      V.ico = /tesori/.test(sez) ? 'libro' : /efficaci|ministero/.test(sez) ? 'gruppo' : /vita/.test(sez) ? 'persona' : 'discorso';
      V.k = (x.sezione || nomeAd) + (x.oraParte || x.ora ? ' · ' + (x.oraParte || x.ora) : '');
      V.t = (p.n ? p.n + '. ' : '') + p.titolo;
      if (x.ruolo) V.s.push('Come ' + x.ruolo.toLowerCase());
      if (p.min) V.s.push(p.min + ' min'); if (p.ambito) V.s.push(p.ambito); if (p.rif) V.s.push(p.rif); if (x.con) V.s.push(x.con.replace(/[A-ZÀ-Ý'][A-ZÀ-Ý' ]+$/, (m) => m.toLowerCase().split(' ').map(Cap).join(' ')));
      if (p.tema) V.q = '«' + p.tema + '»';
    } else if (x.tipo === 'inf' || x.tipo === 'fs') {
      V.k = nomeAd + (x.oraParte || x.ora ? ' · ' + (x.oraParte || x.ora) : '');
      if (x.kind === 'preghiera') { V.ico = 'preghiera'; V.t = Cap(x.titolo); if (x.dett) V.s.push(x.dett); }
      else if (x.kind === 'presidente') { V.ico = 'discorso'; V.t = 'Presidente'; if (x.dett) V.s.push(x.dett); }
      else { V.ico = 'studio'; V.k = (x.titolo || nomeAd) + (x.oraParte || x.ora ? ' · ' + (x.oraParte || x.ora) : ''); V.t = Cap(x.ruolo); if (x.dett) V.s.push(x.dett); }
    } else if (x.tipo === 'rep') {
      V.ico = ICONA_POSTO[x.posto] || 'persona';
      V.k = String(x.titolo || '').replace(/^Reparto /i, '') + (x.ora ? ' · ' + x.ora : '');
      V.t = TITOLO_POSTO[x.posto] || Cap(x.ruolo);
      if (x.sett) V.s.push('Per tutta la settimana');
    } else if (x.tipo === 'com') {
      V.ico = 'gruppo'; V.k = 'Comitiva' + (x.ora ? ' · ' + x.ora : ''); V.t = x.dett || x.titolo; V.s.push('Sei il conduttore · ' + String(x.titolo || '').replace(/^Comitiva /, 'comitiva '));
    } else if (x.tipo === 'pul') {
      V.ico = 'pulizia'; V.k = 'Pulizie'; V.t = Cap(x.ruolo || 'Pulizie'); V.s.push(x.titolo || x.testo); if (x.sett) V.s.push('Per tutta la settimana');
    } else if (x.tipo === 'oem') {
      const m = /^Espositori · (.*) · ([^·]+)$/.exec(x.testo || '');
      V.ico = 'carrello'; V.k = 'Opera pubblica' + (m ? ' · ' + m[2] : ''); V.t = m ? m[1] : (x.titolo || x.testo);
      V.con = String(x.dett || '').replace(/^con /i, '').split(/,\s*/).filter(Boolean).map((n) => n.toLowerCase().split(' ').map(Cap).join(' '));
    } else { V.t = x.titolo || x.testo; if (x.dett) V.s.push(x.dett); }
    return V;
  }
  function riga(x, oggi) {
    const V = voce(x), g = dt(x.data);
    const pass = fineDi(x) < oggi;
    return '<div class="bc-r' + (pass ? ' pass' : '') + '" style="--c:' + V.c + ';--t:' + tenue(V.c) + '"><div class="dt"><small>' + (x.sett ? 'SETT' : GB[g.getUTCDay()]) + '</small><b>' + g.getUTCDate() + '</b><small>' + MESI3[g.getUTCMonth()] + '</small></div>' +
      '<div class="cd"><div class="k">' + ico(V.ico) + '<span>' + esc(V.k) + '</span></div><div class="t">' + esc(V.t) + '</div>' +
      (V.s.length ? '<div class="s">' + V.s.map(esc).join(' · ') + '</div>' : '') + (V.q ? '<div class="q">' + esc(V.q) + '</div>' : '') +
      (V.con.length ? '<div>' + V.con.map((n) => '<span class="bc-av"><i>' + esc(iniziali(n)) + '</i>con ' + esc(n) + '</span>').join('') + '</div>' : '') + '</div></div>';
  }
  function eroe(x, oggi) {
    const V = voce(x), g = dt(x.data);
    const quando = x.sett ? 'Settimana dal ' + giornoMese(g) : Cap(GL[g.getUTCDay()].toLowerCase()) + ' ' + giornoMese(g) + (x.ora ? ' · ' + x.ora : '');
    return '<div class="bc-lab" style="margin-top:4px">Prossimo impegno</div><div class="bc-hero" style="--c:' + V.c + '"><div class="tp">' + esc(V.k.split(' · ')[0]) + '<span>' + esc(traQuanto(oggi, x.data)) + '</span></div>' +
      '<div class="md">' + ico(V.ico) + '<div><b>' + esc(V.t) + '</b><small>' + esc(quando) + (V.con.length ? ' · con ' + esc(V.con.join(', ')) : '') + '</small></div></div></div>';
  }
  function mieiDiscorsi(A) {
    if (!A.discorsi || !A.discorsi.length) return '';
    return '<div class="bc-lab">I miei discorsi</div><div class="bc-dis">' + A.discorsi.map((d) => {
      const g = dt(d.data);
      return '<div class="bc-d"><div class="a"><b>' + esc(GL[g.getUTCDay()] + ' ' + giornoMese(g).toUpperCase() + ' ' + d.data.slice(0, 4)) + '</b><span>' + esc(traQuanto(A.oggi, d.data)) + '</span></div>' +
        '<div class="c">' + esc(d.cong || 'Congregazione da indicare') + (d.ora ? ' · ' + esc(d.ora) : '') + '</div>' +
        '<div class="s">' + (d.schema ? 'Schema n. ' + esc(d.schema) + (d.tema ? ' – ' + esc(d.tema) : '') : 'Schema da definire') + (d.sala ? '<br>' + esc(d.sala) : '') + '</div>' +
        '<span class="st ' + (d.confermato ? 'ok' : 'no') + '">' + (d.confermato ? 'Confermato' : 'Da confermare') + '</span></div>';
    }).join('') + '</div>';
  }
  function agenda(A) {
    const oggi = A.oggi, fut = A.impegni.filter((x) => fineDi(x) >= oggi), pas = A.impegni.filter((x) => fineDi(x) < oggi).reverse();
    let h = '';
    if (fut.length) h += eroe(fut[0], oggi);
    h += mieiDiscorsi(A);
    if (!fut.length && !(A.discorsi || []).length) h += '<p class="bc-vuoto">Nei programmi pubblicati non hai impegni in arrivo.</p>';
    const l0 = lunedi(oggi), sett = {};
    fut.forEach((x) => { const l = lunedi(x.data) < l0 ? l0 : lunedi(x.data); (sett[l] = sett[l] || []).push(x); });
    Object.keys(sett).sort().forEach((l) => {
      const n = giorni(l0, l) / 7, a = dt(l), b = dt(l); b.setUTCDate(b.getUTCDate() + 6);
      const tit = n === 0 ? 'Questa settimana' : n === 1 ? 'Prossima settimana' : 'Settimana dal ' + a.getUTCDate() + (a.getUTCMonth() !== b.getUTCMonth() ? ' ' + MESI[a.getUTCMonth()] : '') + ' al ' + giornoMese(b);
      h += '<div class="bc-lab">' + esc(tit) + '</div><div class="bc-ag">' + sett[l].map((x) => riga(x, oggi)).join('') + '</div>';
    });
    if (pas.length) h += '<details class="bc-pas"><summary><span>Impegni passati (' + pas.length + ')</span><b>▾</b></summary><div class="bc-ag">' + pas.map((x) => riga(x, oggi)).join('') + '</div></details>';
    return h;
  }
  function caricaAgenda() {
    B.agCarico = true;
    P.srv('bachecaAgenda').then((a) => { B.ag = a; B.agCarico = false; if (S.vista === 'bacheca') rd(); })
      .catch((e) => { B.agCarico = false; B.agErr = e.message; if (S.vista === 'bacheca') rd(); });
  }

  P.viste.bacheca = function () {
    const h0 = P.testata('Bacheca', B.d ? esc(B.d.nomeMese) : '', 'home');
    if (!B.d) { if (!B.carico) carica(); return h0 + '<p class="nota">Carico la bacheca…</p>'; }
    const d = B.d, F = fogli(d);
    // un foglio aperto per intero
    if (B.apri) {
      const f = F.find((x) => x.t === B.apri.t);
      if (f) {
        const v = B.apri.v || f.versioni[0][0];
        return P.testata(f.titolo, esc(d.nomeMese), 'bacheca') + '<div class="bc-full"><div class="rp-bar"><button class="back" data-bc="chiudi">‹ Bacheca</button>' +
          (f.versioni.length > 1 ? '<select data-bc="ver">' + f.versioni.map((x) => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>' : '') +
          '<button class="btn" data-bc="pdf" style="background:' + f.c + ';border-color:' + f.c + '">Prepara PDF</button></div>' +
          '<p class="rp-aiuto"><b>Prepara PDF</b> crea il file A4 del foglio: poi scegli <b>Invia…</b> (WhatsApp, senza scaricarlo) o <b>Scarica</b>.</p>' +
          '<div class="rp-anteprima ' + f.classe + '"><div class="pgm-fit" data-fit="1"><div class="pgm-scale">' + f.foglio(v) + '</div></div></div></div>';
      }
      B.apri = null;
    }
    let h = h0;
    if (!B.ag && !B.agCarico && !B.agErr) caricaAgenda();
    h += B.ag ? '<div style="margin-bottom:22px">' + agenda(B.ag) + '</div>' : '<p class="bc-vuoto">' + (B.agErr ? 'Non riesco a caricare i tuoi impegni: ' + esc(B.agErr) : 'Carico i tuoi impegni…') + '</p>';
    h += '<h3 class="t">Programmi</h3><div class="rp-bar"><select data-bc="mese">' + [-1, 0, 1, 2].map((n) => meseDopo(d.oggi.slice(0, 7), n)).map((m) => '<option value="' + m + '"' + (m === d.mese ? ' selected' : '') + '>' + P.cap(nomeMese(m)) + '</option>').join('') + '</select></div><div class="bc-lib">';
    let n = 0;
    const libro = (attr, c, titolo, sotto, pagina, soloNom) => { n++; return '<button class="bc-book' + (soloNom ? ' solo-nom' : '') + '" style="--c:' + c + '" ' + attr + '><span class="pg">' + pagina + '</span><b>' + esc(titolo) + (sotto ? '<small>' + esc(sotto) + '</small>' : '') + '</b></button>'; };
    if (d.programmi.inf || d.programmi.fs) {
      const pr = [['inf', 'Adunanza infrasettimanale', !!d.programmi.inf, '#A8432B'], ['fs', 'Adunanza del fine settimana', !!d.programmi.fs, '#521F46'],
        ['uni', 'Programma combinato', !!(d.programmi.inf && d.programmi.fs), '#4D5A68']].filter((x) => x[2]);
      if (d.io.adrep != null ? d.io.adrep : d.io.nominato) pr.push(['rep', 'Adunanze e reparti', true, '#4D5A68']);
      pr.forEach((x) => { h += libro('data-bc="prog" data-v="' + x[0] + '"', x[3], x[1], quando(d.programmi.inf || d.programmi.fs), '<iframe data-anteprima="' + x[0] + '" title="Anteprima: ' + esc(x[1]) + '" tabindex="-1"></iframe>', x[4]); });
    }
    F.forEach((f) => f.versioni.forEach((x) => {
      h += libro('data-bc="apri" data-t="' + f.t + '" data-v="' + x[0] + '"', f.c, f.titolo, (f.versioni.length > 1 ? x[1] + ' · ' : '') + quando(f.q), anteprima(f.classe, f.foglio(x[0])));
    }));
    if (d.espositori) h += libro('data-bc="oem"', '#2F7F8C', 'Programma espositori', quando(d.espositori.quando), '<span class="vuota"><i></i><i></i><i></i><i style="width:60%"></i><i></i><i style="width:75%"></i></span>');
    h += '</div>';
    if (!n) h += '<p class="bc-vuoto">Per ' + esc(nomeMese(d.mese)) + ' non è ancora stato pubblicato niente.</p>';
    return h;
  };

  function adatta() {
    P.app.querySelectorAll('[data-fit]').forEach((fit) => {
      const sc = fit.firstElementChild; if (!sc) return;
      const k = Math.min(1, fit.clientWidth / 794);
      sc.style.transform = 'scale(' + k + ')'; fit.style.height = (sc.scrollHeight * k) + 'px';
    });
    P.app.querySelectorAll('iframe[data-anteprima]:not([data-q])').forEach((fr) => { if (P.anteprimaProgrammi) P.anteprimaProgrammi(fr, fr.dataset.anteprima); });
  }
  new MutationObserver(() => { if (S.vista === 'bacheca') requestAnimationFrame(adatta); }).observe(P.app, { childList: true });
  window.addEventListener('resize', () => { if (S.vista === 'bacheca') adatta(); });

  P.app.addEventListener('click', (e) => {
    if (S.vista !== 'bacheca') return;
    const u = e.target.closest('[data-bc]');
    if (!u || u.tagName === 'SELECT') return;
    const k = u.dataset.bc;
    if (k === 'prog') { S.paVista = u.dataset.v; S.vista = 'bachecaProgrammi'; window.scrollTo(0, 0); return P.disegna(); }
    if (k === 'oem') { S.vista = 'bachecaEspositori'; window.scrollTo(0, 0); return P.disegna(); }
    if (k === 'apri') { B.apri = { t: u.dataset.t, v: u.dataset.v }; window.scrollTo(0, 0); return P.disegna(); }
    if (k === 'chiudi') { B.apri = null; return P.disegna(); }
    if (k === 'pdf') {
      // PDF diretto (niente finestra di stampa: niente link del portale a piè di pagina)
      const el = P.app.querySelector('.bc-full .pgm-print');
      if (!el) return;
      const f = fogli(B.d).find((x) => x.t === B.apri.t), v = f && f.versioni.find((x) => x[0] === (B.apri.v || f.versioni[0][0]));
      P.toast('Preparo il PDF…');
      (window.PdfPortale ? Promise.resolve() : P.carica('pdf.js')).then(() => window.PdfPortale.salva([el], (f ? f.titolo : 'Programma') + ' ' + B.d.nomeMese + (v && f.versioni.length > 1 ? ' – ' + v[1] : '')))
        .catch((e2) => P.toast('PDF non riuscito: ' + e2.message, true));
    }
  });
  P.app.addEventListener('change', (e) => {
    if (S.vista !== 'bacheca') return;
    const u = e.target.closest('[data-bc]');
    if (!u) return;
    if (u.dataset.bc === 'mese') { B.mese = u.value; B.apri = null; return carica(); }
    if (u.dataset.bc === 'ver') { B.apri.v = u.value; return rd(); }
  });
})();
