/* Appuntamenti discorsi pubblici: calendario degli oratori in visita (una riga per adunanza del fine settimana dell'anno
 * teocratico, settembre–agosto) e dei nostri oratori in uscita; nuovo appuntamento, elenco schemi, analisi, impostazioni.
 * Chi scrive: Luca e il reparto «Appuntamenti discorsi pubblici». Chi compila il fine settimana vede il calendario in sola lettura.
 * I dati degli oratori in visita riempiono da soli il programma del fine settimana (lo fa il server: una sola fonte). */
(function () {
  'use strict';
  const P = window.PC, S = P.S, esc = P.esc;
  const VIOLA = '#521F46';
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const MESI3 = MESI.map((m) => m.slice(0, 3));
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const U = { anno: 0, d: null, carico: false, tab: 'pano', mese: '', lato: 'visita', form: null, schemi: null, imp: null, filtro: 'tutto', cerca: '' };

  const dt = (s) => { const [y, m, g] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, g)); };
  const piu = (s, n) => { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const giorni = (a, b) => Math.round((dt(b) - dt(a)) / 86400000);
  const lunedi = (s) => { const d = dt(s); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const lungo = (s) => { const d = dt(s); return (GIORNI[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI[d.getUTCMonth()]).toUpperCase(); };
  const giornoIt = (s) => { const d = dt(s); return GIORNI[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI[d.getUTCMonth()]; };
  const dmy = (s) => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
  const sett = (l, al) => { const a = dt(l), b = dt(al); return a.getUTCDate() + (a.getUTCMonth() !== b.getUTCMonth() ? ' ' + MESI3[a.getUTCMonth()] : '') + '–' + b.getUTCDate() + ' ' + MESI3[b.getUTCMonth()]; };
  const annoDi = (s) => { const y = +s.slice(0, 4); return +s.slice(5, 7) >= 9 ? y : y - 1; };
  const minuti = (o) => { const m = /^(\d{1,2}):(\d{2})/.exec(o || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const scrive = () => U.d && U.d.livello === 'scrive';
  const attivi = () => U.d.discorsi.filter((x) => x.stato !== 'Annullato');
  const temi = () => { const o = {}; (U.d.schemi || []).forEach((x) => { o[String(x[0])] = { tema: x[1], img: !!x[2] }; }); return o; };
  const congDi = (n) => (U.d.congregazioni || []).find((c) => c.nome === n) || {};
  const contatto = (id) => U.d.oratori.find((o) => o.id === id) || null;

  const css = document.createElement('style');
  css.textContent = `
  .ds-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
  .ds-seg{display:inline-flex;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:#fff}
  .ds-seg button{border:0;background:#fff;padding:9px 13px;font-weight:600;cursor:pointer;color:var(--slate);font:inherit;font-weight:600}
  .ds-seg button.on{background:${VIOLA};color:#fff;font-weight:700}
  .ds-seg.g button.on{background:#3E4A59}
  .ds-anno{display:flex;align-items:center;gap:4px;font-weight:800;font-size:16px;color:${VIOLA}}
  .ds-anno button{border:1px solid var(--rule);background:#fff;border-radius:6px;width:32px;height:32px;cursor:pointer;font-size:16px}
  .ds-ctrl{border:1px solid #F2C66D;background:#FFF6DA;border-radius:6px;padding:9px 12px;display:flex;gap:6px 18px;flex-wrap:wrap;font-size:13px;margin-bottom:12px}
  .ds-ctrl>b{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7A5A00;align-self:center}
  .ds-wa{border:1px solid #BFE0CB;background:#F1F8F3;border-radius:6px;padding:9px 12px;margin-bottom:12px;display:grid;gap:6px}
  .ds-wa>b{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#25804B}
  .ds-wa div{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px}
  .ds-wa a{background:#25804B;color:#fff;border-radius:6px;padding:7px 11px;font-weight:700;text-decoration:none;white-space:nowrap}
  .ds-wrap{overflow:auto;border:1px solid var(--rule);border-radius:6px;background:#fff}
  .ds-t{width:100%;border-collapse:collapse;font-size:13px}
  .ds-t th{background:${VIOLA};color:#fff;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:8px;text-align:left;white-space:nowrap;position:sticky;top:0;z-index:1}
  .ds-t th.w{white-space:normal;line-height:1.15;width:84px}
  .ds-t td{border-bottom:1px solid #ECEAE5;padding:8px;vertical-align:middle;border-right:0;white-space:normal;height:auto}
  .ds-t tr.mese td{background:#F4F3EF;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${VIOLA};padding:5px 8px}
  .ds-t tr.r{cursor:pointer}.ds-t tr.r:hover td{background:#FFF6DA}
  .ds-t tr.ora td{background:#FFF9E8}
  .ds-t tr.pass td{opacity:.62}
  .ds-t tr.ev td{background:#F4F3EF;color:#7A8590}
  .ds-t tr.vuota td{background:#FDF3F2}
  .ds-t tr.ann td{text-decoration:line-through;color:#9AA3AD}
  .ds-t .s{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--slate);text-transform:uppercase;white-space:nowrap}
  .ds-t .d{font-weight:700;color:${VIOLA};letter-spacing:.03em;white-space:nowrap}
  .ds-t .o{font-weight:700;text-transform:uppercase;color:#1F2630}
  .ds-t .n{font-weight:700;text-align:center}
  .ds-t .tm{color:var(--slate)}
  .ds-yn{display:inline-block;min-width:30px;text-align:center;font-size:11px;font-weight:700;letter-spacing:.06em;border-radius:4px;padding:3px 7px}
  .ds-yn.si{background:#E3F1E8;color:#2E7D4F}.ds-yn.no{background:#F0EFEB;color:#7A8590}.ds-yn.ko{background:#FBE3E1;color:#B3261E}.ds-yn.x{color:#B0B5BB}
  .ds-yn.em{background:#E3EEF8;color:#2E75B5}.ds-yn.wa{background:#E6F3EB;color:#25804B}.ds-yn.dc{background:#FFF6DA;color:#7A5A00}
  .ds-box{border:2px solid ${VIOLA};border-radius:6px;overflow:hidden;background:#fff}
  .ds-box.g{border-color:#3E4A59}
  .ds-box>header{background:${VIOLA};color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ds-box.g>header{background:#3E4A59}
  .ds-box>header small{display:block;font-size:10px;font-weight:600;letter-spacing:.24em;opacity:.85}
  .ds-box>header b{font-size:18px;letter-spacing:.02em}
  .ds-box>header button{width:36px;height:36px;border-radius:50%;border:0;background:#fff;color:${VIOLA};font-size:22px;font-weight:700;cursor:pointer}
  .ds-box.g>header button{color:#3E4A59}
  .ds-box .cp{padding:12px 14px;display:grid;gap:8px}
  .ds-due{display:grid;gap:16px;align-items:start}
  @media(min-width:900px){.ds-due{grid-template-columns:1fr 1fr}}
  .ds-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;background:#F4F3EF;padding:14px}
  .ds-f label,.ds-f .l{display:grid;gap:4px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--slate)}
  .ds-f input,.ds-f select,.ds-f textarea{font:inherit;font-size:14px;font-weight:600;border:1px solid var(--rule);border-radius:5px;padding:8px 9px;background:#fff;color:#1F2630;letter-spacing:0;text-transform:none;width:100%;box-sizing:border-box}
  .ds-f .w{grid-column:1/-1}
  .ds-f .v{font-size:14px;font-weight:600;letter-spacing:0;text-transform:none;color:#1F2630;background:#fff;border:1px dashed var(--rule);border-radius:5px;padding:8px 9px;min-height:20px}
  .ds-f .h{font-size:11.5px;font-weight:500;letter-spacing:0;text-transform:none;color:#7A8590}
  .ds-f .az{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
  .ds-ult{border-left:4px solid ${VIOLA};background:#F4F3EF;border-radius:4px;padding:8px 10px;font-size:13px;cursor:pointer}
  .ds-box.g .ds-ult{border-left-color:#3E4A59}
  .ds-sch td input[type=text]{width:100%;box-sizing:border-box;border:1px solid #ECEAE5;border-radius:4px;padding:6px 8px;font:inherit;font-size:13.5px}
  .ds-chips{display:flex;gap:6px;flex-wrap:wrap}
  .ds-chip{border:1px solid var(--rule);background:#fff;border-radius:5px;padding:4px 9px;min-width:92px}
  .ds-chip b{display:block;font-size:13px;color:#1F2630}.ds-chip small{font-size:10.5px;color:#7A8590}
  .ds-chip.rip{border-color:#B3261E;background:#FDF3F2}.ds-chip small.rip{color:#B3261E;font-weight:700}.ds-chip.fut{border-style:dashed}
  .ds-cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));margin-top:12px}
  .ds-card{border:1px solid var(--rule);border-top:5px solid var(--c);border-radius:5px;padding:12px 13px;display:grid;gap:5px;align-content:start;background:#fff}
  .ds-card>b{font-size:14px;text-transform:uppercase;letter-spacing:.03em;color:var(--c)}
  .ds-card>span{font-size:12.5px;color:var(--slate)}
  .ds-card div{font-size:13px;border-top:1px solid #EFEDE8;padding-top:5px}
  .ds-sez{border:1px solid var(--rule);border-radius:6px;overflow:hidden;margin-bottom:14px;background:#fff}
  .ds-sez h3{margin:0;padding:8px 12px;background:#4D5A68;color:#fff;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase}
  .ds-sez .cp{padding:12px;display:grid;gap:8px}
  .ds-sez table{width:100%;border-collapse:collapse;font-size:13px}
  .ds-sez td{padding:4px;border:0;border-bottom:1px solid #EFEDE8;white-space:normal;height:auto}
  .ds-sez input,.ds-sez select,.ds-sez textarea{font:inherit;font-size:13.5px;border:1px solid var(--rule);border-radius:5px;padding:6px 7px;background:#fff;width:100%;box-sizing:border-box}
  .ds-sez input[type=checkbox]{width:auto}
  .ds-warn{border:1px solid #E7B4AE;background:#FDF3F2;color:#8A1F17;border-radius:6px;padding:9px 12px;font-size:13px;margin-bottom:12px}
  @media(max-width:820px){
    .ds-wrap{border:0;overflow:visible;background:none}
    .ds-t thead{display:none}
    .ds-t,.ds-t tbody{display:block}
    .ds-t tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:10px;border:1px solid var(--rule);border-top:4px solid ${VIOLA};border-radius:8px;margin:0 0 9px;background:#fff}
    .ds-t tr.mese{border:0;background:none;padding:6px 2px 0;margin:0}
    .ds-t tr.mese td{background:none;padding:0}
    .ds-t td{display:block;border:0;padding:0}
    .ds-t td[data-l]:before{content:attr(data-l);display:block;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--slate);margin-bottom:2px}
    .ds-t td.s,.ds-t td.vuoto{display:none}
    .ds-t td.d,.ds-t td.o,.ds-t td.tm{grid-column:1/-1}
    .ds-t td.n{text-align:left}
    .ds-f{grid-template-columns:1fr}
  }`;
  document.head.appendChild(css);

  /* ── Panoramica: i nostri oratori (appuntamenti in uscita e schemi) e chi arriva, mese per mese ── */
  const cssP = document.createElement('style');
  cssP.textContent = `
  .dp-h{font-size:17px;margin:18px 0 4px}.dp-sub{margin:0 0 10px;color:var(--slate);font-size:13.5px}
  .dp-g{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))}
  .dp-c{background:#fff;border:1px solid var(--rule);border-radius:10px;overflow:hidden}
  .dp-b{background:${VIOLA};color:#fff;padding:9px 13px;display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}
  .dp-b b{font-family:'Fira Sans Condensed','Fira Sans',sans-serif;font-size:17px;letter-spacing:.02em}.dp-b span{font-size:12.5px;opacity:.85}
  .dp-c.buco .dp-b{background:#A8432B}.dp-c.ev .dp-b{background:#6B7480}
  .dp-a{padding:9px 13px;border-top:1px solid var(--rule)}.dp-a:first-of-type{border-top:0}
  .dp-a .d{font-family:'Fira Sans Condensed','Fira Sans',sans-serif;font-weight:700;color:${VIOLA};font-size:14.5px;letter-spacing:.02em}
  .dp-a .c{font-weight:600;font-size:15px}.dp-a .r{font-size:14px}.dp-a .r i{font-style:normal;color:var(--slate)}.dp-a .s{font-size:13px;color:var(--slate)}
  .dp-sch{display:flex;flex-wrap:wrap;gap:5px;padding:9px 13px 11px;border-top:1px solid var(--rule);background:#F6F4F0}
  .dp-sch b{width:100%;font-size:11px;color:var(--slate);letter-spacing:.05em}.dp-sch span{font-size:12.5px;background:#F1E6EE;border-radius:6px;padding:2px 7px}
  .dp-v{padding:10px 13px;color:var(--slate);font-size:13.5px}
  .dp-st{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
  .dp-p{font:inherit;font-size:12.5px;font-weight:600;border-radius:999px;padding:5px 11px;border:0;min-height:32px;cursor:pointer}
  .dp-p.ok{background:#E3F2E8;color:#2F7A4F}.dp-p.no{background:#FBE9E4;color:#A8432B}.dp-p.fx{cursor:default}
  .dp-m{display:flex;gap:6px;overflow-x:auto;margin:0 0 10px;padding-bottom:2px}
  .dp-m button{font:inherit;font-size:13.5px;border:1px solid var(--rule);background:#fff;border-radius:999px;padding:6px 12px;white-space:nowrap;cursor:pointer;min-height:36px}
  .dp-m button.on{background:${VIOLA};border-color:${VIOLA};color:#fff}`;
  document.head.appendChild(cssP);
  const anno4 = (s) => s.slice(0, 4);
  const lungoAnno = (s) => lungo(s) + ' ' + anno4(s);
  const Cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  function giornoOra(x) {
    const c = congDi(x.cong), g = GIORNI[dt(x.data).getUTCDay()], o = x.ora || c.ora || '';
    return Cap(g) + (o ? ' alle ' + o : '');
  }
  function schemaTesto(n, T) { return n ? 'Schema n. ' + esc(n) + (T[n] && T[n].tema ? ' <i>– ' + esc(T[n].tema) + '</i>' : '') : '<i>Schema da definire</i>'; }
  function nostriOratori() {
    const T = temi(), oggi = U.d.oggi, rep = U.d.repertorio || {}, per = {};
    const metti = (id, nome) => { if (!per[id]) per[id] = { id: id, nome: nome, usc: [] }; return per[id]; };
    (U.d.oratori || []).forEach((o) => metti(o.id, (o.nome + ' ' + o.cognome).trim()));
    U.d.discorsi.filter((x) => x.tipo === 'uscita' && x.oratore).forEach((x) => metti(x.oratore, x.nome).usc.push(x));
    Object.keys(rep).forEach((id) => metti(id, id.indexOf('txt:') === 0 ? id.slice(4) : id));
    const lista = Object.values(per).sort((a, b) => a.nome.split(' ').slice(-1)[0].localeCompare(b.nome.split(' ').slice(-1)[0], 'it'));
    return lista.map((o) => {
      const fut = o.usc.filter((x) => x.data >= oggi && x.stato !== 'Annullato').sort((a, b) => a.data.localeCompare(b.data));
      const fatti = o.usc.filter((x) => x.data < oggi && x.stato !== 'Annullato');
      const sch = (rep[o.id] && rep[o.id].length ? rep[o.id].map(String) : Array.from(new Set(o.usc.map((x) => x.schema).filter(Boolean)))).sort((a, b) => a - b);
      const fuori = o.id.indexOf('txt:') === 0;
      return '<article class="dp-c"><div class="dp-b"' + (!fuori && scrive() ? ' data-ds="dispOr" data-id="' + esc(o.id) + '" style="cursor:pointer"' : '') + '><b>' + esc(o.nome.toUpperCase()) + (!fuori && scrive() ? ' <small style="font-weight:500;opacity:.85">· calendario ›</small>' : '') + '</b><span>' + (fuori ? 'non è in anagrafica · ' : '') + fut.length + (fut.length === 1 ? ' appuntamento' : ' appuntamenti') + (fatti.length ? ' · ' + fatti.length + ' svolti' : '') + '</span></div>' +
        (fut.length ? fut.map((x) => { const c = congDi(x.cong); return '<div class="dp-a"' + (scrive() ? ' data-ds="apri" data-id="' + esc(x.id) + '" style="cursor:pointer"' : '') + '><div class="d">' + esc(lungoAnno(x.data)) + '</div><div class="c">' + esc(x.cong || 'Congregazione da indicare') + '</div><div class="r">' + schemaTesto(x.schema, T) + '</div><div class="r">' + esc(giornoOra(x)) + '</div>' + (c.sala ? '<div class="s">' + esc(c.sala) + '</div>' : '') + (x.stato === 'Da confermare' ? '' : '') + '</div>'; }).join('') : '<div class="dp-v">Nessun appuntamento in programma.</div>') +
        (sch.length ? '<div class="dp-sch"><b>SCHEMI CHE PRONUNCIA</b>' + sch.map((n) => '<span>n. ' + esc(n) + (T[n] && T[n].tema ? ' – ' + esc(T[n].tema) : '') + '</span>').join('') + '</div>' : '') + '</article>';
    }).join('');
  }
  function inArrivo() {
    const T = temi(), oggi = U.d.oggi, lun0 = lunedi(oggi), sc = scrive();
    const per = {};
    U.d.settimane.filter((w) => w.al >= oggi).forEach((w) => { per[w.lunedi] = { w: w, x: null }; });
    U.d.discorsi.filter((x) => x.tipo === 'visita' && x.stato !== 'Annullato' && lunedi(x.data) >= lun0).forEach((x) => { const l = lunedi(x.data); per[l] = per[l] || { w: null, x: null }; per[l].x = x; });
    const sett = Object.keys(per).sort();
    const mesi = Array.from(new Set(sett.map((l) => (per[l].x ? per[l].x.data : (per[l].w.data || l)).slice(0, 7))));
    if (!mesi.length) return '<p class="nota">Nessun appuntamento in arrivo.</p>';
    if (mesi.indexOf(U.mese) < 0) U.mese = mesi[0];
    const buchi = (m) => sett.filter((l) => { const r = per[l]; return !r.x && r.w && !r.w.evento && (r.w.data || l).slice(0, 7) === m; }).length;
    let h = '<div class="dp-m">' + mesi.map((m) => { const n = buchi(m); return '<button data-ds="pmese" data-v="' + m + '" class="' + (m === U.mese ? 'on' : '') + '">' + Cap(MESI[+m.slice(5) - 1]) + ' ' + m.slice(0, 4) + (n ? ' · ' + n + ' da prenotare' : '') + '</button>'; }).join('') + '</div><div class="dp-g">';
    const pill = (x, campo, si, testoSi, testoNo) => sc ? '<button class="dp-p ' + (si ? 'ok' : 'no') + '" data-ds="segna" data-id="' + esc(x.id) + '" data-c="' + campo + '" data-v="' + (si ? 0 : 1) + '">' + (si ? '✓ ' + testoSi : testoNo) + '</button>' : '<span class="dp-p fx ' + (si ? 'ok' : 'no') + '">' + (si ? '✓ ' + testoSi : testoNo) + '</span>';
    sett.forEach((l) => {
      const r = per[l], x = r.x, w = r.w, data = x ? x.data : (w.data || l);
      if (data.slice(0, 7) !== U.mese) return;
      if (!x && w && w.evento) { h += '<article class="dp-c ev"><div class="dp-b"><b>SETTIMANA DEL ' + esc(lungoAnno(l).replace(/^\S+ /, '')) + '</b></div><div class="dp-a"><div class="c">' + esc(w.evento) + '</div><div class="r"><i>Niente discorso pubblico questa settimana</i></div></div></article>'; return; }
      const ora = w && w.ora ? '<span>alle ' + esc(w.ora) + '</span>' : '';
      if (!x) { h += '<article class="dp-c buco"><div class="dp-b"><b>' + esc(lungoAnno(data)) + '</b>' + ora + '</div><div class="dp-a"' + (sc ? ' data-ds="apri" data-tipo="visita" data-data="' + esc(data) + '" style="cursor:pointer"' : '') + '><div class="c">Nessun oratore</div><div class="r"><i>Settimana da prenotare' + (sc ? ' · tocca per aggiungere' : '') + '</i></div></div></article>'; return; }
      const img = servonoImmagini(x, T);
      h += '<article class="dp-c"><div class="dp-b"><b>' + esc(lungoAnno(x.data)) + '</b>' + ora + '</div><div class="dp-a"><div class="c"' + (sc ? ' data-ds="apri" data-id="' + esc(x.id) + '" style="cursor:pointer"' : '') + '>' + esc(x.nome || x.oratore) + '</div><div class="r">' + esc(x.cong || 'Congregazione da indicare') + '</div><div class="r">' + schemaTesto(x.schema, T) + '</div>' +
        '<div class="dp-st">' + pill(x, 'cont', x.cont, 'Contattato', 'Da contattare') + pill(x, 'conf', x.stato === 'Confermato', 'Ha confermato', 'Conferma da chiedere') +
        (img ? pill(x, 'ric', x.ric === 'Sì', 'Immagini ricevute', 'Immagini da ricevere') : '<span class="dp-p fx ok">Senza immagini</span>') + '</div></div></article>';
    });
    return h + '</div>';
  }
  function vistaPano() {
    return '<h3 class="dp-h">I nostri oratori</h3><p class="dp-sub">Gli appuntamenti presi per ogni fratello, anche per il prossimo anno, e gli schemi che pronuncia.</p><div class="dp-g">' + nostriOratori() + '</div>' +
      '<h3 class="dp-h" style="margin-top:26px">In arrivo</h3><p class="dp-sub">Settimana per settimana, chi viene da noi e cosa manca ancora' + (scrive() ? ' (tocca un riquadro colorato per segnarlo)' : '') + '.</p>' + inArrivo();
  }

  /* ── Disponibilità dei nostri oratori: chi è libero in ogni fine settimana (tabella del mese) e il calendario di un oratore.
   * Occupato = un discorso quel giorno; non disponibile = un discorso l'altro giorno dello stesso fine settimana,
   * oppure ha detto che non ci sarà all'adunanza di quel fine settimana (sondaggio, assenze della turnazione: U.d.assenti). ── */
  const cssD = document.createElement('style');
  cssD.textContent = `
  .dd-wrap{overflow-x:auto;border:1px solid var(--rule);border-radius:8px;background:#fff}
  .dd-t{border-collapse:collapse;font-size:12px;min-width:100%}
  .dd-t th{background:${VIOLA};color:#fff;font-size:10.5px;font-weight:700;letter-spacing:.06em;padding:5px 4px;text-align:center;white-space:nowrap}
  .dd-t thead tr+tr th{background:#6E3A62;font-size:9.5px;padding:3px 4px}
  .dd-t tbody th{position:sticky;left:0;z-index:1;background:#fff;color:#1F2630;text-align:left;font-size:12.5px;letter-spacing:0;padding:6px 8px;border-bottom:1px solid #ECEAE5;cursor:pointer;min-width:118px;text-transform:none}
  .dd-t tbody th u{text-decoration:none;color:${VIOLA};font-size:11px;font-weight:600}
  .dd-t td{border:1px solid #fff;padding:0 2px;height:34px;min-width:44px;max-width:64px;text-align:center;font-size:10.5px;font-weight:700;line-height:1.1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .dd-c.lib{background:#E3F1E8;color:#2E7D4F;cursor:pointer}.dd-c.occ{background:${VIOLA};color:#fff;cursor:pointer}
  .dd-c.blk{background:#E4E3DF;color:#7A8590;cursor:pointer}.dd-c.ass{background:#FBE3E1;color:#B3261E;cursor:pointer}
  .dd-c.fz{box-shadow:inset 0 0 0 3px #F2C66D}.dd-c.pass{opacity:.4;cursor:default}
  .dd-leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--slate);margin:8px 0 0}
  .dd-leg span:before{content:'';display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-2px;background:var(--c)}
  .dd-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}
  .dd-mese{margin:16px 0 6px;font-family:'Fira Sans Condensed','Fira Sans',sans-serif;font-size:15px;font-weight:700;letter-spacing:.06em;color:${VIOLA};text-transform:uppercase}
  .dd-w{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px}
  .dd-g{border-radius:8px;padding:8px 10px;min-height:44px;display:grid;align-content:start;gap:2px}
  .dd-g b{font-family:'Fira Sans Condensed','Fira Sans',sans-serif;font-size:13.5px;letter-spacing:.04em}
  .dd-g small{font-size:12px;font-weight:500;line-height:1.25}
  .dd-g.lib{background:#E3F1E8;color:#2E7D4F;cursor:pointer}.dd-g.occ{background:${VIOLA};color:#fff;cursor:pointer}
  .dd-g.blk{background:#ECEAE5;color:#6B7480;cursor:pointer}.dd-g.ass{background:#FBE3E1;color:#8A1F17;cursor:pointer}
  .dd-g.fz{box-shadow:inset 0 0 0 3px #F2C66D}.dd-g.pass{opacity:.45;cursor:default}`;
  document.head.appendChild(cssD);
  const finoCal = () => U.d.calFino || '2027-12-31';
  const meseDopo = (m) => { const y = +m.slice(0, 4), n = +m.slice(5, 7); return n === 12 ? (y + 1) + '-01' : y + '-' + String(n + 1).padStart(2, '0'); };
  function mesiDisp() { const out = [], f = finoCal().slice(0, 7); let m = U.d.oggi.slice(0, 7); while (m <= f && out.length < 36) { out.push(m); m = meseDopo(m); } return out; }
  function sabati(m) {
    const out = [], d = dt(m + '-01');
    while (d.getUTCDay() !== 6) d.setUTCDate(d.getUTCDate() + 1);
    while (d.toISOString().slice(0, 7) === m) { const g = d.toISOString().slice(0, 10); if (g <= finoCal()) out.push(g); d.setUTCDate(d.getUTCDate() + 7); }
    return out;
  }
  const fineSett = (g) => [0, 6].indexOf(dt(g).getUTCDay()) >= 0;
  /** Lo stato di un nostro oratore in un giorno del fine settimana. */
  function giornoOr(oid, g) {
    const usc = attivi().filter((x) => x.tipo === 'uscita' && x.oratore === oid);
    const x = usc.find((y) => y.data === g);
    if (x) return { k: 'occ', x: x };
    const altro = usc.find((y) => fineSett(y.data) && lunedi(y.data) === lunedi(g));
    if (altro) return { k: 'blk', x: altro };
    if (((U.d.assenti || {})[lunedi(g)] || []).indexOf(oid) >= 0) return { k: 'ass' };
    return { k: 'lib' };
  }
  const corta = (c) => { const t = String(c || '').replace(/^napoli\s+/i, ''); return t.length > 8 ? t.slice(0, 7) + '.' : t || '?'; };
  /** Attributi per toccare un giorno: apre l'appuntamento, oppure un nuovo appuntamento con oratore e data già scelti. */
  function tocco(oid, g, st) {
    if (st.k === 'occ') return ' data-ds="apri" data-id="' + esc(st.x.id) + '"';
    if (g < U.d.oggi) return '';
    return ' data-ds="apri" data-tipo="uscita" data-oratore="' + esc(oid) + '" data-data="' + g + '"';
  }
  function testoGiorno(st, g) {
    if (st.k === 'occ') return (st.x.cong || 'Congregazione da indicare') + (st.x.schema ? ' · n. ' + st.x.schema : '') + (st.x.stato === 'Da confermare' ? ' · da confermare' : '') + (st.x.forz ? ' · eccezione voluta' : '');
    if (st.k === 'blk') return 'Ha già un discorso ' + GIORNI[dt(st.x.data).getUTCDay()];
    if (st.k === 'ass') return 'Ha detto che non ci sarà';
    return g < U.d.oggi ? '' : 'Libero';
  }
  const legenda = () => '<p class="dd-leg"><span style="--c:#E3F1E8">Libero (tocca per fissare)</span><span style="--c:' + VIOLA + '">Discorso fissato</span><span style="--c:#E4E3DF">Ha già un discorso nello stesso fine settimana</span><span style="--c:#FBE3E1">Ha detto che non ci sarà</span><span style="--c:#F2C66D">Eccezione voluta (due discorsi)</span></p>';
  function nomeOr(oid) { const o = contatto(oid); return o ? (o.nome + ' ' + o.cognome).trim() : oid; }
  function vistaDisp() {
    const mesi = mesiDisp(), O = U.d.oratori || [];
    if (!mesi.length) return '<p class="nota">Il calendario arriva fino al ' + esc(dmy(finoCal())) + ': spostalo più avanti nelle Impostazioni.</p>';
    if (U.oratore && contatto(U.oratore)) {
      const oid = U.oratore;
      let h = '<div class="dd-top"><button class="btn soft" data-ds="dtutti">‹ Tutti gli oratori</button><b style="font-size:17px;color:' + VIOLA + '">' + esc(nomeOr(oid).toUpperCase()) + '</b></div>' +
        '<p class="dp-sub">Mese per mese fino al ' + esc(dmy(finoCal())) + '. Tocca un giorno libero per fissare un discorso, uno viola per aprirlo.</p>';
      mesi.forEach((m) => {
        h += '<div class="dd-mese">' + esc(MESI[+m.slice(5) - 1] + ' ' + m.slice(0, 4)) + '</div>';
        sabati(m).forEach((sab) => {
          h += '<div class="dd-w">' + [sab, piu(sab, 1)].map((g) => {
            const st = giornoOr(oid, g);
            return '<div class="dd-g ' + st.k + (g < U.d.oggi ? ' pass' : '') + (st.x && st.x.forz && st.k === 'occ' ? ' fz' : '') + '"' + tocco(oid, g, st) + '><b>' + esc(lungo(g).replace(/(\S+) (\d+) (\S+)/, (a, x, y, z) => x.slice(0, 3) + ' ' + y + ' ' + z.slice(0, 3))) + '</b><small>' + esc(testoGiorno(st, g)) + '</small></div>';
          }).join('') + '</div>';
        });
      });
      return h + legenda();
    }
    if (mesi.indexOf(U.dmese) < 0) U.dmese = mesi[0];
    const sb = sabati(U.dmese);
    let h = '<p class="dp-sub">Chi è libero in ogni fine settimana del mese. Tocca un nome per il suo calendario fino al ' + esc(dmy(finoCal())) + ', un giorno libero per fissare un discorso.</p>' +
      '<div class="dp-m">' + mesi.map((m) => '<button data-ds="dmese" data-v="' + m + '" class="' + (m === U.dmese ? 'on' : '') + '">' + Cap(MESI[+m.slice(5) - 1]) + ' ' + m.slice(0, 4) + '</button>').join('') + '</div>';
    if (!O.length) return h + '<p class="nota">Nessun oratore: in anagrafica serve la spunta «Oratore esterno».</p>';
    h += '<div class="dd-wrap"><table class="dd-t"><thead><tr><th rowspan="2">Oratore</th>' + sb.map((g) => { const d = dt(g), e = dt(piu(g, 1)); return '<th colspan="2">' + d.getUTCDate() + (d.getUTCMonth() !== e.getUTCMonth() ? ' ' + MESI3[d.getUTCMonth()] : '') + '–' + e.getUTCDate() + ' ' + MESI3[e.getUTCMonth()].toUpperCase() + '</th>'; }).join('') + '</tr><tr>' +
      sb.map(() => '<th>SAB</th><th>DOM</th>').join('') + '</tr></thead><tbody>';
    O.forEach((o) => {
      const n = attivi().filter((x) => x.tipo === 'uscita' && x.oratore === o.id && x.data >= U.d.oggi).length;
      h += '<tr><th data-ds="dispOr" data-id="' + esc(o.id) + '">' + esc(o.cognome + ' ' + o.nome) + '<br><u>' + n + (n === 1 ? ' appuntamento' : ' appuntamenti') + ' ›</u></th>' +
        sb.map((sab) => [sab, piu(sab, 1)].map((g) => {
          const st = giornoOr(o.id, g), t = st.k === 'occ' ? corta(st.x.cong) : st.k === 'blk' ? '—' : st.k === 'ass' ? 'assente' : '';
          return '<td class="dd-c ' + st.k + (g < U.d.oggi ? ' pass' : '') + (st.x && st.x.forz && st.k === 'occ' ? ' fz' : '') + '"' + tocco(o.id, g, st) + ' title="' + esc(giornoIt(g) + ': ' + testoGiorno(st, g)) + '">' + esc(t) + '</td>';
        }).join('')).join('') + '</tr>';
    });
    return h + '</tbody></table></div>' + legenda();
  }

  function carica(anno) {
    U.carico = true;
    P.srv('ds_stato', anno || '').then((d) => { U.d = d; U.anno = d.anno; U.carico = false; U.schemi = null; if (S.vista === 'discorsi') P.disegna(); })
      .catch((e) => { U.carico = false; P.toast(e.message, true); if (S.vista === 'discorsi') P.disegna(); });
  }
  const rd = () => { const y = window.scrollY; P.disegna(); window.scrollTo(0, y); };
  /** Ogni salvataggio torna con lo stato aggiornato (stesso anno). */
  function dopo(pr, msg) {
    return pr.then((d) => { U.d = d; U.anno = d.anno; if (msg) P.toast(msg); rd(); return d; }).catch((e) => { P.toast(e.message, true); throw e; });
  }

  /* ── righe del calendario ── */
  const delAnno = (x) => annoDi(x.data) === U.anno;
  function visitaDi(lun) {
    const l = U.d.discorsi.filter((x) => x.tipo === 'visita' && lunedi(x.data) === lun);
    return l.find((x) => x.stato !== 'Annullato') || l[0] || null;
  }
  function servonoImmagini(x, T) { return !!((T[x.schema] || {}).img || x.agg === 'Sì'); }
  function cellaRicevute(x, T) {
    if (!servonoImmagini(x, T)) return '<span class="ds-yn x">—</span>';
    if (x.ric === 'Sì') return '<span class="ds-yn si">Sì</span>';
    const g = giorni(U.d.oggi, x.data);
    return '<span class="ds-yn ' + (g >= 0 && g <= 7 ? 'ko' : 'no') + '">No</span>';
  }
  const yn = (v) => (v === 'Sì' ? '<span class="ds-yn si">Sì</span>' : v === 'No' ? '<span class="ds-yn no">No</span>' : '<span class="ds-yn x">—</span>');
  const statoChip = (x) => (x.stato === 'Confermato' ? '' : x.stato === 'Annullato' ? ' <span class="ds-yn no">Annullato</span>' : ' <span class="ds-yn dc">Da confermare</span>');
  /** Un nostro oratore fuori nello stesso giorno della nostra adunanza, con orari vicini: esce dalla turnazione reparti. */
  function escluso(x) {
    const w = U.d.settimane.find((s) => s.lunedi === lunedi(x.data));
    if (!w || !w.data || w.data !== x.data) return false;
    const a = minuti(x.ora), b = minuti(w.ora);
    return a === null || b === null || Math.abs(a - b) < 150;
  }

  function tabellaVisita() {
    const T = temi(), oggi = U.d.oggi, lun0 = lunedi(oggi);
    let mp = '', h = '<div class="ds-wrap"><table class="ds-t"><thead><tr><th>Settimana</th><th>Adunanza pubblica</th><th>Oratore</th><th>Congregazione</th><th>Schema</th><th>Tema</th><th>Cantico</th>' +
      '<th class="w">Immagini nello schema</th><th class="w">Immagini aggiuntive</th><th>Ricevute</th></tr></thead><tbody>';
    U.d.settimane.forEach((w) => {
      const m = w.lunedi.slice(0, 7);
      if (m !== mp) { mp = m; h += '<tr class="mese"><td colspan="10">' + esc(MESI[+m.slice(5) - 1] + ' ' + m.slice(0, 4)) + '</td></tr>'; }
      const cl = (w.lunedi === lun0 ? ' ora' : '') + (w.al < oggi ? ' pass' : '');
      if (!w.data) { h += '<tr class="ev' + cl + '"><td class="s">' + esc(sett(w.lunedi, w.al)) + '</td><td colspan="9"><b>' + esc(w.evento) + '</b> · niente discorso pubblico</td></tr>'; return; }
      const x = visitaDi(w.lunedi);
      const dataTxt = x && x.data !== w.data ? lungo(x.data) : lungo(w.data) + (w.ora ? ' · ' + w.ora : '');
      const click = scrive() ? ' r" data-ds="apri" data-tipo="visita" data-data="' + w.data + '"' + (x ? ' data-id="' + esc(x.id) + '"' : '') : '"';
      if (!x) {
        h += '<tr class="vuota' + cl + click + '><td class="s">' + esc(sett(w.lunedi, w.al)) + '</td><td class="d" data-l="Adunanza pubblica">' + esc(dataTxt) + '</td>' +
          '<td class="o" colspan="8" style="color:#B3261E">Da assegnare' + (scrive() ? ' · tocca per aggiungere' : '') + '</td></tr>';
        return;
      }
      const t = T[x.schema] || {};
      h += '<tr class="' + (x.stato === 'Annullato' ? 'ann' : '') + cl + click + '><td class="s">' + esc(sett(w.lunedi, w.al)) + '</td>' +
        '<td class="d" data-l="Adunanza pubblica">' + esc(dataTxt) + '</td>' +
        '<td class="o" data-l="Oratore">' + esc(x.nome || '—') + statoChip(x) + '</td><td data-l="Congregazione">' + esc(x.cong) + '</td>' +
        '<td class="n" data-l="Schema">' + esc(x.schema || '—') + '</td><td class="tm" data-l="Tema">' + esc(t.tema || (x.schema ? 'Schema non nell\'elenco' : '')) + '</td>' +
        '<td class="n" data-l="Cantico">' + esc(x.cantico || '—') + '</td>' +
        '<td data-l="Immagini nello schema">' + (x.schema && T[x.schema] ? yn(t.img ? 'Sì' : 'No') : yn('')) + '</td><td data-l="Immagini aggiuntive">' + yn(x.agg) + '</td>' +
        '<td data-l="Ricevute">' + cellaRicevute(x, T) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function tabellaUscita() {
    const T = temi(), oggi = U.d.oggi, lun0 = lunedi(oggi);
    const l = U.d.discorsi.filter((x) => x.tipo === 'uscita' && delAnno(x)).sort((a, b) => (a.data + (a.ora || '') < b.data + (b.ora || '') ? -1 : 1));
    if (!l.length) return '<p class="nota">Nessun oratore in uscita nell\'anno teocratico ' + U.anno + '/' + (U.anno + 1) + '.' + (scrive() ? ' Aggiungili da «+ Nuovo appuntamento».' : '') + '</p>';
    let mp = '', h = '<div class="ds-wrap"><table class="ds-t"><thead><tr><th>Settimana</th><th>Data e ora</th><th>Oratore</th><th>Congregazione</th><th>Sala</th><th>Schema</th><th>Tema</th><th>Promemoria</th><th>Reparti</th></tr></thead><tbody>';
    l.forEach((x) => {
      const m = x.data.slice(0, 7);
      if (m !== mp) { mp = m; h += '<tr class="mese"><td colspan="9">' + esc(MESI[+m.slice(5) - 1] + ' ' + m.slice(0, 4)) + '</td></tr>'; }
      const c = congDi(x.cong), lun = lunedi(x.data), o = contatto(x.oratore);
      const cl = (lun === lun0 ? ' ora' : '') + (x.data < oggi ? ' pass' : '') + (x.stato === 'Annullato' ? ' ann' : '');
      const click = scrive() ? ' r" data-ds="apri" data-tipo="uscita" data-id="' + esc(x.id) + '"' : '"';
      h += '<tr class="' + cl + click + '><td class="s">' + esc(sett(lun, piu(lun, 6))) + '</td><td class="d" data-l="Data e ora">' + esc(lungo(x.data) + (x.ora || c.ora ? ' · ' + (x.ora || c.ora) : '')) + '</td>' +
        '<td class="o" data-l="Oratore">' + esc(x.nome || '—') + statoChip(x) + '</td><td data-l="Congregazione">' + esc(x.cong) + '</td><td class="tm" data-l="Sala">' + esc(c.sala || '') + '</td>' +
        '<td class="n" data-l="Schema">' + esc(x.schema || '—') + '</td><td class="tm" data-l="Tema">' + esc((T[x.schema] || {}).tema || '') + '</td>' +
        '<td data-l="Promemoria">' + (o && o.consenso ? '<span class="ds-yn em">Email</span>' : '<span class="ds-yn wa">WhatsApp</span>') + '</td>' +
        '<td data-l="Reparti">' + (x.stato !== 'Annullato' && escluso(x) ? '<span class="ds-yn ko">Escluso</span>' : '<span class="ds-yn x">—</span>') + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  /* ── controlli in cima al calendario ── */
  function controlli() {
    if (!scrive()) return '';
    const T = temi(), oggi = U.d.oggi, pr = U.d.promemoria || {}, out = [];
    if (U.lato === 'visita') {
      const scop = U.d.settimane.filter((w) => w.data && w.data >= oggi && w.data <= piu(oggi, 90) && !(visitaDi(w.lunedi) && visitaDi(w.lunedi).stato !== 'Annullato'));
      if (scop.length) out.push('<b>' + (scop.length === 1 ? '1 adunanza scoperta' : scop.length + ' adunanze scoperte') + '</b> nei prossimi 3 mesi: ' + scop.map((w) => esc(+w.data.slice(8) + ' ' + MESI3[+w.data.slice(5, 7) - 1])).join(', '));
      attivi().filter((x) => x.tipo === 'visita' && x.data >= oggi).forEach((x) => {
        const g = giorni(oggi, x.data);
        if (x.stato === 'Da confermare' && g <= (pr.riconferma || 14)) out.push('<b>' + esc(giornoIt(x.data)) + '</b>: da riconfermare con ' + esc(x.nome));
        if (g <= 14 && servonoImmagini(x, T) && x.ric !== 'Sì') out.push('<b>' + esc(giornoIt(x.data)) + '</b>: immagini non ancora ricevute');
      });
      const visti = {};
      attivi().filter((x) => x.tipo === 'visita' && x.schema && delAnno(x)).forEach((x) => { (visti[x.schema] = visti[x.schema] || []).push(x); });
      Object.keys(visti).filter((n) => visti[n].length > 1).forEach((n) => out.push('<b>Schema ' + esc(n) + '</b> ' + visti[n].length + ' volte in questo anno teocratico'));
    } else {
      attivi().filter((x) => x.tipo === 'uscita' && x.data >= oggi && escluso(x)).forEach((x) => out.push('<b>' + esc(x.nome) + '</b> ' + esc(giornoIt(x.data)) + ': escluso dai reparti (si sovrappone alla nostra adunanza)'));
      const c = {}; attivi().filter((x) => x.tipo === 'uscita' && delAnno(x)).forEach((x) => { c[x.nome] = (c[x.nome] || 0) + 1; });
      const v = Object.keys(c).map((k) => c[k]), media = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
      Object.keys(c).filter((k) => v.length > 1 && c[k] >= media * 2 && c[k] >= 3).forEach((k) => out.push('<b>' + esc(k) + '</b>: ' + c[k] + ' uscite nell\'anno (media ' + media.toFixed(1) + ')'));
    }
    return out.length ? '<div class="ds-ctrl"><b>Controlli</b>' + out.map((x) => '<span>• ' + x + '</span>').join('') + '</div>' : '';
  }
  /** I promemoria da mandare oggi a mano su WhatsApp: oratori senza email, riconferme degli oratori in visita. */
  function waOggi() {
    if (!scrive() || !U.d.promemoria) return '';
    const pr = U.d.promemoria, oggi = U.d.oggi, T = temi(), righe = [];
    const link = (tel, testo) => { let n = String(tel || '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, ''); if (/^3\d{8,9}$/.test(n)) n = '39' + n; return 'https://wa.me/' + (n.length >= 10 ? n : '') + '?text=' + encodeURIComponent(testo); };
    const testo = (t, x) => String(t).replace(/\{(\w+)\}/g, (m, c) => (x[c] != null ? String(x[c]) : m));
    attivi().filter((x) => x.data > oggi).forEach((x) => {
      const g = giorni(oggi, x.data), c = congDi(x.cong);
      if (x.tipo === 'uscita' && (pr.giorni || []).indexOf(g) >= 0) {
        const o = contatto(x.oratore);
        if (o && o.consenso) return;
        const msg = testo(pr.testo, { nome: o ? o.nome : x.nome, giorno: giornoIt(x.data), ora: x.ora || c.ora || '—', congregazione: x.cong, sala: c.sala || '—', schema: x.schema || '—', tema: (T[x.schema] || {}).tema || '' });
        righe.push('<div><span><b>' + esc(x.nome) + '</b> · ' + esc(x.cong) + ' · tra ' + g + ' giorni</span><a href="' + link(o && o.tel, msg) + '" target="_blank" rel="noopener">WhatsApp</a></div>');
      }
      if (x.tipo === 'visita' && x.stato === 'Da confermare' && g === (pr.riconferma || 14)) {
        const w = U.d.settimane.find((s) => s.lunedi === lunedi(x.data)) || {};
        const msg = 'Caro ' + x.nome.split(' ')[0] + ', ti scrivo per confermare il discorso pubblico di ' + giornoIt(x.data) + (w.ora ? ' alle ' + w.ora : '') + ' nella congregazione ' + U.d.cong + (x.schema ? ', schema n. ' + x.schema : '') + '. Ci confermi? Grazie!';
        righe.push('<div><span><b>' + esc(x.nome) + '</b> (in visita) · riconferma · tra ' + g + ' giorni</span><a href="' + link(x.tel, msg) + '" target="_blank" rel="noopener">WhatsApp</a></div>');
      }
    });
    return righe.length ? '<div class="ds-wa"><b>Promemoria di oggi</b>' + righe.join('') + '</div>' : '';
  }

  /* ── scheda di un appuntamento ── */
  function nuovoRec(tipo, data, oratore) {
    const w = U.d.settimane.find((s) => s.data && s.data >= U.d.oggi && !visitaDi(s.lunedi));
    return { tipo: tipo, data: data || (tipo === 'visita' && w ? w.data : ''), ora: '', oratore: oratore || '', cong: '', schema: '', cantico: '', agg: '', ric: '', stato: 'Da confermare', note: '', tel: '', email: '', campi: {} };
  }
  function scheda(f) {
    const T = temi(), vis = f.tipo === 'visita', t = T[f.schema] || {};
    const campi = (U.d.campi || []).filter((c) => c.vale === 'entrambi' || c.vale === f.tipo);
    const sel = (nome, v, opz) => '<select data-f="' + nome + '">' + opz.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    let h = '<div class="ds-f" id="dsForm">';
    if (vis) {
      const opz = U.d.settimane.filter((w) => w.data).map((w) => [w.data, lungo(w.data) + (w.ora ? ' · ' + w.ora : '')]);
      if (f.data && !opz.some((o) => o[0] === f.data)) opz.unshift([f.data, lungo(f.data)]);
      h += '<label>Adunanza pubblica' + sel('data', f.data, opz) + '</label>';
    } else {
      h += '<label>Data<input type="date" data-f="data" value="' + esc(f.data) + '"></label><label>Ora<input type="time" data-f="ora" value="' + esc(f.ora) + '"><span class="h">Vuota: quella della congregazione</span></label>';
    }
    h += '<label' + (vis ? '' : ' class="w"') + '>Congregazione<input data-f="cong" list="dsCong" value="' + esc(f.cong) + '" placeholder="Scegli o scrivi"></label>';
    if (vis) h += '<label class="w">Oratore · nome e cognome<input data-f="oratore" value="' + esc(f.oratore) + '" autocomplete="off"></label>';
    else {
      const ops = [['', '—']].concat(U.d.oratori.map((o) => [o.id, o.cognome + ' ' + o.nome]));
      if (f.oratore && !ops.some((o) => o[0] === f.oratore)) ops.push([f.oratore, (f.nome || f.oratore.replace(/^txt:/, '')) + ' (non abilitato)']);
      const fatti = U.d.discorsi.filter((x) => x.tipo === 'uscita' && x.oratore === f.oratore && x.schema && x.id !== f.id).map((x) => x.schema);
      const o = contatto(f.oratore);
      h += '<label class="w">Oratore' + sel('oratore', f.oratore, ops) + '<span class="h">' + (U.d.colonnaOratori ? 'Chi ha la spunta «' + esc(U.d.colonnaOratori) + '» in anagrafica.' : 'In anagrafica non c\'è la colonna «Oratore esterno»: compaiono tutti i fratelli.') +
        (fatti.length ? ' Schemi già portati fuori: ' + esc(Array.from(new Set(fatti)).join(', ')) + '.' : '') + (f.oratore ? (o && o.consenso ? ' Promemoria via email.' : ' Promemoria su WhatsApp (niente email o consenso).') : '') + '</span></label>';
    }
    h += '<label>Schema n.<input data-f="schema" inputmode="numeric" value="' + esc(f.schema) + '"></label>';
    h += vis ? '<label>Cantico iniziale<input data-f="cantico" inputmode="numeric" value="' + esc(f.cantico) + '" placeholder="se l\'oratore lo dice"></label>' : '<label>Stato' + sel('stato', f.stato, DS_STATI.map((s) => [s, s])) + '</label>';
    h += '<div class="l w">Tema<span class="v" id="dsTema">' + esc(t.tema || (f.schema ? 'Schema non nell\'elenco: aggiungilo in «Elenco schemi»' : '')) + '</span></div>';
    if (vis) {
      h += '<div class="l">Immagini nello schema<span class="v" id="dsImg">' + (f.schema && T[f.schema] ? (t.img ? 'Sì' : 'No') : '—') + '</span></div>' +
        '<label>Immagini aggiuntive' + sel('agg', f.agg, [['', '—'], ['Sì', 'Sì'], ['No', 'No']]) + '</label>' +
        '<label>Immagini ricevute' + sel('ric', f.ric, [['', '—'], ['Sì', 'Sì'], ['No', 'No']]) + '</label>' +
        '<label>Stato' + sel('stato', f.stato, DS_STATI.map((s) => [s, s])) + '</label>' +
        '<label>Telefono 🔒<input data-f="tel" inputmode="tel" value="' + esc(f.tel) + '"></label><label>Email 🔒<input data-f="email" type="email" value="' + esc(f.email) + '"></label>';
    }
    campi.forEach((c) => {
      const v = (f.campi || {})[c.id] || '';
      if (c.tipo === 'sino') h += '<label>' + esc(c.nome) + '<select data-c="' + esc(c.id) + '"><option value="">—</option><option' + (v === 'Sì' ? ' selected' : '') + '>Sì</option><option' + (v === 'No' ? ' selected' : '') + '>No</option></select></label>';
      else if (c.tipo === 'elenco') h += '<label>' + esc(c.nome) + '<select data-c="' + esc(c.id) + '"><option value="">—</option>' + String(c.opzioni || '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
      else h += '<label>' + esc(c.nome) + '<input data-c="' + esc(c.id) + '" value="' + esc(v) + '"></label>';
    });
    h += '<label class="w">Note<input data-f="note" value="' + esc(f.note) + '"></label>';
    if (vis) h += '<p class="h w" style="margin:0">🔒 Telefono ed email li vedete solo tu e il reparto. Salvando, oratore, congregazione, schema, tema e cantico vanno da soli nel <b>programma del fine settimana</b>.</p>';
    if (f.avviso) h += '<div class="ds-warn w" style="margin:0;display:grid;gap:8px"><b>Attenzione</b>' + f.avviso.split('\n').map((r) => '<span>' + esc(r) + '</span>').join('') +
      '<button class="btn" data-ds="salvaForza" style="justify-self:start;background:#B3261E;border-color:#B3261E">Salva lo stesso (l\'oratore è d\'accordo)</button></div>';
    h += '<div class="az">' + (f.id ? '<button class="btn soft" data-ds="elimina" style="color:#B3261E;border-color:#B3261E;margin-right:auto">Elimina</button>' : '') +
      '<button class="btn soft" data-ds="chiudi">Annulla</button><button class="btn" data-ds="salva" style="background:' + (vis ? VIOLA : '#3E4A59') + ';border-color:' + (vis ? VIOLA : '#3E4A59') + '">Salva appuntamento</button></div></div>';
    return h;
  }
  const DS_STATI = ['Da confermare', 'Confermato', 'Annullato'];
  function leggiScheda() {
    const f = Object.assign({}, U.form), el = document.getElementById('dsForm');
    if (!el) return f;
    el.querySelectorAll('[data-f]').forEach((i) => { f[i.dataset.f] = i.value.trim(); });
    f.campi = {}; el.querySelectorAll('[data-c]').forEach((i) => { if (i.value.trim()) f.campi[i.dataset.c] = i.value.trim(); });
    return f;
  }
  function datalist() { return '<datalist id="dsCong">' + (U.d.congregazioni || []).map((c) => '<option value="' + esc(c.nome) + '">').join('') + '</datalist>'; }

  function vistaNuovo() {
    const f = U.form, oggi = U.d.oggi;
    const ultimi = (tipo) => U.d.discorsi.filter((x) => x.tipo === tipo && x.data >= oggi).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 5)
      .map((x) => '<div class="ds-ult" data-ds="apri" data-tipo="' + tipo + '" data-id="' + esc(x.id) + '"><b>' + esc(lungo(x.data)) + '</b> · ' + esc(x.nome) + (tipo === 'uscita' ? ' → ' : ' · ') + esc(x.cong) + (x.schema ? ' · n. ' + esc(x.schema) : '') + statoChip(x) + '</div>').join('') || '<p class="nota" style="margin:0">Nessuno in programma.</p>';
    const box = (tipo, titolo, g) => '<section class="ds-box' + (g ? ' g' : '') + '"><header><div><small>' + esc(U.d.cong.toUpperCase()) + '</small><b>' + titolo + '</b></div>' +
      '<button data-ds="' + (f && f.tipo === tipo ? 'chiudi' : 'nuovo') + '" data-tipo="' + tipo + '" aria-label="' + (f && f.tipo === tipo ? 'Chiudi' : 'Nuovo appuntamento') + '">' + (f && f.tipo === tipo ? '−' : '+') + '</button></header>' +
      (f && f.tipo === tipo ? scheda(f) : '') + '<div class="cp"><b style="font-size:11px;letter-spacing:.12em;color:var(--slate)">PROSSIMI</b>' + ultimi(tipo) + '</div></section>';
    return datalist() + '<div class="ds-due">' + box('visita', 'ORATORI IN VISITA') + box('uscita', 'ORATORI IN USCITA', true) + '</div>';
  }

  /* ── elenco schemi ── */
  function vistaSchemi() {
    if (!U.schemi) U.schemi = (U.d.schemi || []).map((x) => [String(x[0]), x[1] || '', !!x[2]]);
    const sc = scrive(), q = U.cerca.trim().toLowerCase();
    let h = '<div class="ds-bar"><input type="search" data-ds-cerca value="' + esc(U.cerca) + '" placeholder="Cerca numero o parola del tema" style="flex:1 1 240px;border:1px solid var(--rule);border-radius:6px;padding:9px 11px;font:inherit">' +
      (sc ? '<button class="btn soft" data-ds="fino">Righe fino al n…</button><button class="btn soft" data-ds="incolla">Incolla elenco</button><button class="btn" data-ds="salvaSchemi" style="background:' + VIOLA + ';border-color:' + VIOLA + '">Salva elenco</button>' : '') + '</div>';
    if (U.incolla) h += '<div class="ds-sez"><h3>Incolla elenco</h3><div class="cp"><p class="nota" style="margin:0">Copia da Excel o da un Foglio le colonne <b>numero</b>, <b>tema</b> e (facoltativa) <b>immagini incluse</b> (sì/no), poi incolla qui. Le righe con un numero già presente lo aggiornano.</p>' +
      '<textarea id="dsIncolla" rows="8" placeholder="1&#9;Tema dello schema&#9;No"></textarea><div><button class="btn" data-ds="leggiSchemi">Aggiungi all\'elenco</button> <button class="btn soft" data-ds="incolla">Chiudi</button></div></div></div>';
    const righe = U.schemi.filter((x) => !q || x[0] === q || String(x[1]).toLowerCase().indexOf(q) >= 0);
    h += '<div class="ds-wrap"><table class="ds-t ds-sch"><thead><tr><th style="width:90px;text-align:center">Schema n.</th><th>Tema</th><th style="width:150px;text-align:center">Immagini incluse</th></tr></thead><tbody>' +
      (righe.length ? righe.map((x) => {
        const i = U.schemi.indexOf(x);
        return '<tr><td class="n" style="color:' + VIOLA + ';font-size:15px;font-weight:800">' + esc(x[0]) + '</td><td data-l="Tema">' + (sc ? '<input type="text" data-sch="' + i + '" value="' + esc(x[1]) + '">' : esc(x[1])) + '</td>' +
          '<td data-l="Immagini incluse" style="text-align:center">' + (sc ? '<label style="display:inline-flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" data-img="' + i + '"' + (x[2] ? ' checked' : '') + '> Sì</label>' : yn(x[2] ? 'Sì' : 'No')) + '</td></tr>';
      }).join('') : '<tr><td colspan="3" class="nota">L\'elenco è vuoto.' + (sc ? ' Usa «Righe fino al n…» oppure «Incolla elenco».' : '') + '</td></tr>') + '</tbody></table></div>' +
      (U.schemiCambiati ? '<p class="nota" style="color:#B3261E;margin-top:8px"><b>Modifiche non salvate:</b> premi «Salva elenco».</p>' : '');
    return h;
  }

  /* ── analisi ── */
  function vistaAnalisi() {
    const T = temi(), oggi = U.d.oggi, tutti = attivi();
    const inPeriodo = (x) => U.filtro === 'tutto' || delAnno(x);
    const vis = tutti.filter((x) => x.tipo === 'visita' && x.schema && inPeriodo(x)), usc = tutti.filter((x) => x.tipo === 'uscita' && inPeriodo(x));
    const perSchema = {};
    vis.forEach((x) => { (perSchema[x.schema] = perSchema[x.schema] || []).push(x); });
    Object.keys(perSchema).forEach((n) => perSchema[n].sort((a, b) => (a.data < b.data ? 1 : -1)));
    const q = U.cerca.trim();
    let h = '<div class="ds-bar"><div class="ds-seg"><button data-ds="filtro" data-v="tutto" class="' + (U.filtro === 'tutto' ? 'on' : '') + '">Tutto lo storico</button><button data-ds="filtro" data-v="anno" class="' + (U.filtro === 'anno' ? 'on' : '') + '">Anno ' + U.anno + '/' + (U.anno + 1) + '</button></div>' +
      '<input type="search" data-ds-cerca value="' + esc(q) + '" placeholder="Schema n." inputmode="numeric" style="width:120px;border:1px solid var(--rule);border-radius:6px;padding:9px 11px;font:inherit"></div>';
    h += '<h3 class="t">Storico per schema · dal più recente</h3>';
    const numeri = Object.keys(perSchema).filter((n) => !q || n === q).sort((a, b) => a - b);
    h += numeri.length ? '<div class="ds-wrap"><table class="ds-t"><thead><tr><th style="width:80px;text-align:center">Schema n.</th><th style="width:260px">Tema</th><th>Date in cui è stato pronunciato da noi</th></tr></thead><tbody>' +
      numeri.map((n) => {
        const l = perSchema[n], perAnno = {}, perOr = {};
        l.forEach((x) => { const a = annoDi(x.data); perAnno[a] = (perAnno[a] || 0) + 1; const k = x.nome.toLowerCase(); perOr[k] = (perOr[k] || 0) + 1; });
        return '<tr><td class="n" style="color:' + VIOLA + ';font-size:15px;font-weight:800">' + esc(n) + '</td><td class="tm" data-l="Tema">' + esc((T[n] || {}).tema || '') + '</td><td data-l="Date"><div class="ds-chips">' +
          l.map((x) => '<div class="ds-chip' + (perAnno[annoDi(x.data)] > 1 ? ' rip' : '') + (x.data > oggi ? ' fut' : '') + '"><b>' + dmy(x.data) + '</b><small' + (perOr[x.nome.toLowerCase()] > 1 ? ' class="rip"' : '') + '>' + esc(x.nome) + '</small></div>').join('') + '</div></td></tr>';
      }).join('') + '</tbody></table></div><p class="nota" style="margin-top:6px">Riquadro rosso: stesso schema più volte nello stesso anno teocratico. Nome in rosso: stesso oratore con lo stesso schema. Bordo tratteggiato: in programma.</p>'
      : '<p class="nota">Ancora nessun discorso con lo schema' + (q ? ' n. ' + esc(q) : '') + '. Lo storico si importa da «Impostazioni».</p>';
    // statistiche
    const carta = (col, tit, sotto, righe) => '<div class="ds-card" style="--c:' + col + '"><b>' + tit + '</b><span>' + sotto + '</span>' + (righe.length ? righe.slice(0, 8).map((r) => '<div>' + r + '</div>').join('') : '<div style="color:#7A8590">Niente da segnalare.</div>') + '</div>';
    const ripAnno = [];
    Object.keys(perSchema).forEach((n) => { const c = {}; perSchema[n].forEach((x) => { const a = annoDi(x.data); c[a] = (c[a] || 0) + 1; }); Object.keys(c).filter((a) => c[a] > 1).forEach((a) => ripAnno.push('Schema <b>' + esc(n) + '</b> · ' + c[a] + ' volte nel ' + a + '/' + (+a + 1))); });
    const stesso = [];
    Object.keys(perSchema).forEach((n) => { const c = {}; perSchema[n].forEach((x) => { c[x.nome] = (c[x.nome] || 0) + 1; }); Object.keys(c).filter((o) => c[o] > 1).forEach((o) => stesso.push('<b>' + esc(o) + '</b> · schema ' + esc(n) + ' · ' + c[o] + ' volte')); });
    const da24 = piu(oggi, -730), freq = {};
    tutti.filter((x) => x.tipo === 'visita' && x.data >= da24 && x.data <= oggi).forEach((x) => { freq[x.nome] = (freq[x.nome] || 0) + 1; });
    const freqR = Object.keys(freq).filter((o) => freq[o] > 1).sort((a, b) => freq[b] - freq[a]).map((o) => '<b>' + esc(o) + '</b> · ' + freq[o] + ' volte in 24 mesi');
    const ultimo = {}; tutti.filter((x) => x.tipo === 'visita' && x.schema).forEach((x) => { if (!ultimo[x.schema] || x.data > ultimo[x.schema]) ultimo[x.schema] = x.data; });
    const mai = (U.d.schemi || []).map((x) => String(x[0])).filter((n) => !ultimo[n]);
    const vecchi = Object.keys(ultimo).filter((n) => ultimo[n] <= oggi).sort((a, b) => (ultimo[a] < ultimo[b] ? -1 : 1)).slice(0, 6).map((n) => 'Schema <b>' + esc(n) + '</b> · ultima volta ' + dmy(ultimo[n]));
    const sc = {}; vis.concat(tutti.filter((x) => x.tipo === 'visita' && !x.schema && inPeriodo(x))).forEach((x) => { if (x.cong) (sc[x.cong] = sc[x.cong] || { r: 0, m: 0 }).r++; });
    usc.forEach((x) => { if (x.cong) (sc[x.cong] = sc[x.cong] || { r: 0, m: 0 }).m++; });
    const scR = Object.keys(sc).sort((a, b) => (sc[b].r + sc[b].m) - (sc[a].r + sc[a].m)).map((c) => '<b>' + esc(c) + '</b> · ricevuti ' + sc[c].r + ' · mandati ' + sc[c].m + (sc[c].r - sc[c].m >= 3 ? ' <span style="color:#B3261E">↑</span>' : ''));
    const car = {}; tutti.filter((x) => x.tipo === 'uscita' && delAnno(x)).forEach((x) => { car[x.nome] = (car[x.nome] || 0) + 1; });
    const carR = Object.keys(car).sort((a, b) => car[b] - car[a]).map((o) => '<b>' + esc(o) + '</b> · ' + car[o]);
    const senza = U.d.oratori.filter((o) => !car[(o.nome + ' ' + o.cognome).trim()]).map((o) => esc(o.cognome + ' ' + o.nome));
    if (senza.length) carR.push('Nessuna uscita: ' + senza.join(', '));
    h += '<h3 class="t" style="margin-top:18px">Controlli e statistiche</h3><div class="ds-cards">' +
      carta('#B3261E', 'Schemi ripetuti nell\'anno', 'Stesso schema più di una volta nello stesso anno teocratico', ripAnno) +
      carta('#B3261E', 'Stesso oratore, stesso schema', 'Un oratore che da noi ha portato più volte lo stesso schema', stesso) +
      carta(VIOLA, 'Oratori più frequenti', 'Quante volte è venuto da noi negli ultimi 24 mesi (2 o più)', freqR) +
      carta('#A86F00', 'Schemi mai fatti o da più tempo', 'Utile per chiedere all\'oratore uno schema «nuovo» per noi', (mai.length ? ['Mai da noi: ' + mai.slice(0, 40).join(', ') + (mai.length > 40 ? '…' : '')] : []).concat(vecchi)) +
      carta('#2F7F8C', 'Scambi con le congregazioni', 'Oratori ricevuti da ciascuna congregazione e oratori nostri mandati lì' + (U.filtro === 'anno' ? ' (anno)' : ''), scR) +
      carta('#3E4A59', 'Uscite dei nostri oratori', 'Nell\'anno ' + U.anno + '/' + (U.anno + 1) + ', per distribuirle con equità', carR) + '</div>';
    return h;
  }

  /* ── impostazioni ── */
  function vistaImpostazioni() {
    const D = U.d;
    if (!U.imp) U.imp = { cong: JSON.parse(JSON.stringify(D.congregazioni || [])), campi: JSON.parse(JSON.stringify(D.campi || [])), pr: JSON.parse(JSON.stringify(D.promemoria || {})),
      contatti: {}, testo: '', righe: null, map: [], tipo: 'visita', calFino: D.calFino || '2027-12-31' };
    const I = U.imp, GG = ['', 'domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    let h = '';

    if (!D.colonnaOratori) h += '<div class="ds-warn">In anagrafica non c\'è la colonna <b>Oratore esterno</b> tra le abilitazioni: nella scelta dei nostri oratori compaiono tutti i fratelli.</div>';
    // fin dove arriva la disponibilità dei nostri oratori
    h += '<section class="ds-sez"><h3>Disponibilità oratori</h3><div class="cp"><p class="nota" style="margin:0">Il calendario dei nostri oratori arriva fino a questa data.</p>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="date" data-icf-fino value="' + esc(I.calFino) + '" style="width:auto"><button class="btn small" data-ds="salvaImp" data-q="fino">Salva</button></div></div></section>';
    // congregazioni
    h += '<section class="ds-sez"><h3>Congregazioni</h3><div class="cp"><p class="nota" style="margin:0">Sala, giorno e ora dell\'adunanza del fine settimana: per gli oratori in uscita si compilano da soli.</p><table>' +
      I.cong.map((c, i) => '<tr><td><input data-ic="' + i + '" data-k="nome" value="' + esc(c.nome) + '" placeholder="Congregazione"></td><td><input data-ic="' + i + '" data-k="sala" value="' + esc(c.sala) + '" placeholder="Sala"></td>' +
        '<td style="width:130px"><select data-ic="' + i + '" data-k="g">' + GG.map((g, j) => '<option value="' + (j ? j % 7 : '') + '"' + (String(c.g) === String(j ? j % 7 : '') ? ' selected' : '') + '>' + (g || 'giorno') + '</option>').join('') + '</select></td>' +
        '<td style="width:100px"><input type="time" data-ic="' + i + '" data-k="ora" value="' + esc(c.ora) + '"></td><td style="width:34px"><button class="btn soft small" data-ds="togliCong" data-i="' + i + '" aria-label="Togli">✕</button></td></tr>').join('') +
      '</table><div><button class="btn soft small" data-ds="piuCong">+ Nuova congregazione</button> <button class="btn small" data-ds="salvaImp" data-q="cong">Salva congregazioni</button></div></div></section>';
    // campi in più
    h += '<section class="ds-sez"><h3>Campi in più della scheda</h3><div class="cp"><p class="nota" style="margin:0">Oltre ai campi fissi (oratore, congregazione, schema, tema, cantico, immagini, stato, telefono, email, note).</p><table>' +
      I.campi.map((c, i) => '<tr><td><input data-icf="' + i + '" data-k="nome" value="' + esc(c.nome) + '" placeholder="Nome del campo"></td>' +
        '<td style="width:120px"><select data-icf="' + i + '" data-k="tipo">' + [['testo', 'Testo'], ['sino', 'Sì / No'], ['elenco', 'Elenco']].map((o) => '<option value="' + o[0] + '"' + (c.tipo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></td>' +
        '<td><input data-icf="' + i + '" data-k="opzioni" value="' + esc(c.opzioni || '') + '" placeholder="Voci dell\'elenco, separate da virgola"' + (c.tipo === 'elenco' ? '' : ' disabled') + '></td>' +
        '<td style="width:130px"><select data-icf="' + i + '" data-k="vale">' + [['entrambi', 'Visita e uscita'], ['visita', 'Solo in visita'], ['uscita', 'Solo in uscita']].map((o) => '<option value="' + o[0] + '"' + (c.vale === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></td>' +
        '<td style="width:120px"><label style="display:flex;gap:5px;align-items:center;font-size:12px"><input type="checkbox" data-icf="' + i + '" data-k="bacheca"' + (c.bacheca ? ' checked' : '') + '> In bacheca</label></td>' +
        '<td style="width:34px"><button class="btn soft small" data-ds="togliCampo" data-i="' + i + '" aria-label="Togli">✕</button></td></tr>').join('') +
      '</table><div><button class="btn soft small" data-ds="piuCampo">+ Nuovo campo</button> <button class="btn small" data-ds="salvaImp" data-q="campi">Salva campi</button></div></div></section>';
    // nostri oratori: email e consenso
    h += '<section class="ds-sez"><h3>Nostri oratori · promemoria via email</h3><div class="cp"><p class="nota" style="margin:0">L\'email parte solo a chi ha dato il consenso. Agli altri il promemoria lo mandate voi su WhatsApp dal riquadro «Promemoria di oggi».</p><table>' +
      D.oratori.map((o) => { const c = I.contatti[o.id] || o; return '<tr><td style="width:40%"><b>' + esc(o.cognome + ' ' + o.nome) + '</b></td><td><input type="email" data-io="' + esc(o.id) + '" data-k="email" value="' + esc(c.email || '') + '" placeholder="email"></td>' +
        '<td style="width:120px"><label style="display:flex;gap:5px;align-items:center;font-size:12px"><input type="checkbox" data-io="' + esc(o.id) + '" data-k="consenso"' + (c.consenso ? ' checked' : '') + '> Consenso</label></td></tr>'; }).join('') +
      '</table><div><button class="btn small" data-ds="salvaImp" data-q="contatti">Salva email e consensi</button></div></div></section>';
    // promemoria
    const pr = I.pr;
    h += '<section class="ds-sez"><h3>Promemoria</h3><div class="cp">' +
      '<label class="nota" style="margin:0">Giorni prima del discorso (separati da virgola)<input data-ip="giorni" value="' + esc((pr.giorni || []).join(', ')) + '"></label>' +
      '<label class="nota" style="margin:0">Riconferma degli oratori in visita: giorni prima<input type="number" min="0" max="60" data-ip="riconferma" value="' + esc(pr.riconferma) + '"></label>' +
      '<label class="nota" style="margin:0">Ora dell\'invio delle email<input type="time" data-ip="ora" value="' + esc(pr.ora) + '"></label>' +
      '<label class="nota" style="margin:0">Testo del messaggio · {nome} {giorno} {ora} {congregazione} {sala} {schema} {tema}<textarea rows="4" data-ip="testo">' + esc(pr.testo) + '</textarea></label>' +
      '<div><button class="btn small" data-ds="salvaImp" data-q="pr">Salva promemoria</button>' + (D.tutto ? ' <button class="btn soft small" data-ds="provaEmail">Email di prova</button>' : '') + '</div>' +
      (D.tutto ? '<p class="nota" style="margin:0">Le email partono ogni giorno all\'ora scelta dal tuo Gmail (con il nome «Portale congregazione»), insieme agli avvisi automatici del portale.' + (D.quota != null ? ' Email ancora disponibili oggi: ' + D.quota + '.' : '') + '</p>' : '') + '</div></section>';
    // importa storico
    h += '<section class="ds-sez"><h3>Importa lo storico (da Excel)</h3><div class="cp">' +
      '<p class="nota" style="margin:0">Apri il file Excel, seleziona le righe <b>con la riga dei titoli</b> (data, oratore, congregazione, schema…), copia e incolla qui. Poi controlli quale colonna è cosa e importi. Gli appuntamenti già presenti (stessa data e oratore) non si duplicano.</p>' +
      '<textarea id="dsStorico" rows="6" placeholder="Data&#9;Oratore&#9;Congregazione&#9;Schema">' + esc(I.testo) + '</textarea>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="nota" style="margin:0">Le righe senza colonna «Tipo» sono:</span><select data-ds-tipo style="width:auto"><option value="visita"' + (I.tipo === 'visita' ? ' selected' : '') + '>oratori in visita</option><option value="uscita"' + (I.tipo === 'uscita' ? ' selected' : '') + '>nostri oratori in uscita</option></select>' +
      '<button class="btn small" data-ds="leggiStorico">Leggi</button></div>' + anteprimaStorico() + '</div></section>';
    return h;
  }

  /* ── lettura dello storico incollato ── */
  const CAMPI_IMP = [['', 'Non importare'], ['data', 'Data'], ['ora', 'Ora'], ['oratore', 'Oratore'], ['cong', 'Congregazione'], ['schema', 'Schema n.'], ['cantico', 'Cantico'], ['tipo', 'Tipo (visita/uscita)'], ['note', 'Note']];
  function indovina(t) {
    t = String(t || '').toLowerCase();
    if (/data|giorno|quando/.test(t)) return 'data';
    if (/oratore|fratello|nome/.test(t)) return 'oratore';
    if (/^ora|orario/.test(t)) return 'ora';
    if (/congreg|cong\.?$|provenienza|da dove/.test(t)) return 'cong';
    if (/schema|n\.|num|discorso/.test(t)) return 'schema';
    if (/cantic/.test(t)) return 'cantico';
    if (/tipo|uscita|visita/.test(t)) return 'tipo';
    if (/note/.test(t)) return 'note';
    return '';
  }
  function dataDa(v) {
    v = String(v || '').trim().toLowerCase();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
    if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(v);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    m = /(\d{1,2})\s+([a-zàèéìòù]+)\.?\s+(\d{4})/.exec(v);
    if (m) { const i = MESI.findIndex((x) => x.indexOf(m[2].slice(0, 3)) === 0); if (i >= 0) return m[3] + '-' + String(i + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    if (/^\d{5}$/.test(v)) { const d = new Date(Date.UTC(1899, 11, 30) + Number(v) * 86400000); return d.toISOString().slice(0, 10); } // numero di serie di Excel
    return '';
  }
  function righeStorico() {
    const I = U.imp;
    if (!I.righe) return [];
    return I.righe.slice(1).map((r) => {
      const x = { tipo: I.tipo };
      I.map.forEach((c, i) => { if (c) x[c] = String(r[i] || '').trim(); });
      if (x.data) x.data = dataDa(x.data);
      if (x.tipo) x.tipo = /usc|fuori|esterno|nostro/i.test(x.tipo) ? 'uscita' : 'visita';
      if (x.schema) x.schema = (/\d+/.exec(x.schema) || [''])[0];
      if (x.cantico) x.cantico = (/\d+/.exec(x.cantico) || [''])[0];
      x.ok = !!(x.data && /^\d{4}-\d{2}-\d{2}$/.test(x.data) && (x.oratore || x.schema));
      return x;
    }).filter((x) => Object.keys(x).length > 2);
  }
  function anteprimaStorico() {
    const I = U.imp;
    if (!I.righe) return '';
    const r = righeStorico(), ok = r.filter((x) => x.ok);
    let h = '<div style="overflow:auto"><table><tr>' + I.righe[0].map((t, i) => '<td><select data-map="' + i + '">' + CAMPI_IMP.map((c) => '<option value="' + c[0] + '"' + (I.map[i] === c[0] ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select><div class="nota" style="margin:2px 0 0">' + esc(t) + '</div></td>').join('') + '</tr></table></div>';
    h += '<p class="nota" style="margin:0"><b>' + ok.length + '</b> appuntamenti validi su ' + r.length + ' righe' + (r.length > ok.length ? ' (le altre non hanno una data leggibile o un oratore)' : '') + '. Prime righe:</p>';
    h += '<table>' + ok.slice(0, 6).map((x) => '<tr><td>' + dmy(x.data) + '</td><td>' + (x.tipo === 'uscita' ? 'uscita' : 'visita') + '</td><td><b>' + esc(x.oratore || '') + '</b></td><td>' + esc(x.cong || '') + '</td><td>' + esc(x.schema ? 'n. ' + x.schema : '') + '</td></tr>').join('') + '</table>';
    return h + (ok.length ? '<div><button class="btn" data-ds="importa" style="background:' + VIOLA + ';border-color:' + VIOLA + '">Importa ' + ok.length + ' appuntamenti</button></div>' : '');
  }

  /* ── pagina ── */
  P.viste.discorsi = function () {
    const h0 = P.testata('Appuntamenti discorsi pubblici', U.d ? 'Anno teocratico ' + U.d.anno + '/' + (U.d.anno + 1) : '', 'home');
    if (!U.d) { if (!U.carico) carica(U.anno); return h0 + '<p class="nota">Carico…</p>'; }
    const sc = scrive();
    const tabs = (sc ? [['pano', 'Panoramica'], ['disp', 'Disponibilità oratori']] : []).concat([['cal', 'Calendario']]).concat(sc ? [['nuovo', '+ Nuovo appuntamento']] : []).concat([['schemi', 'Elenco schemi']]).concat(sc ? [['analisi', 'Analisi'], ['imp', 'Impostazioni']] : []);
    if (!tabs.some((t) => t[0] === U.tab)) U.tab = tabs[0][0];
    let h = h0 + '<div class="ds-bar"><div class="ds-seg">' + tabs.map((t) => '<button data-ds="tab" data-v="' + t[0] + '" class="' + (U.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>';
    if (U.tab === 'cal' || U.tab === 'analisi') h += '<span class="ds-anno" style="margin-left:auto"><button data-ds="anno" data-v="-1" aria-label="Anno prima">‹</button>' + U.anno + '/' + (U.anno + 1) + '<button data-ds="anno" data-v="1" aria-label="Anno dopo">›</button></span>';
    h += '</div>';
    const D = U.d;
    if (sc && !D.reparto) h += '<div class="ds-warn">In anagrafica manca ancora il reparto <b>Appuntamenti discorsi pubblici</b> (sezione «Ruoli nei reparti»): finché manca, la sezione la vedi solo tu (e in sola lettura chi compila il fine settimana).' +
      (D.tutto ? ' <button class="btn small" data-ds="creaReparto" style="margin-left:6px">Aggiungi il reparto</button>' : '') + '</div>';
    if (U.tab === 'pano') h += vistaPano();
    else if (U.tab === 'disp') h += vistaDisp();
    else if (U.tab === 'cal') {
      h += '<div class="ds-bar"><div class="ds-seg g"><button data-ds="lato" data-v="visita" class="' + (U.lato === 'visita' ? 'on' : '') + '">Oratori in visita</button><button data-ds="lato" data-v="uscita" class="' + (U.lato === 'uscita' ? 'on' : '') + '">Oratori in uscita</button></div></div>';
      if (U.form && sc) h += datalist() + '<section class="ds-box' + (U.form.tipo === 'uscita' ? ' g' : '') + '" style="margin-bottom:14px"><header><div><small>' + esc(U.form.id ? 'MODIFICA' : 'NUOVO APPUNTAMENTO') + '</small><b>' + (U.form.tipo === 'visita' ? 'ORATORE IN VISITA' : 'ORATORE IN USCITA') + '</b></div><button data-ds="chiudi" aria-label="Chiudi">−</button></header>' + scheda(U.form) + '</section>';
      h += waOggi() + controlli() + (U.lato === 'visita' ? tabellaVisita() : tabellaUscita());
      h += '<p class="nota" style="margin-top:8px">' + (U.lato === 'visita' ? 'Giorni e orari vengono dal Calendario del portale. Tema e «Immagini nello schema» arrivano dall\'Elenco schemi. ' : 'Sala e orario vengono dalle Impostazioni (congregazioni). ') + (sc ? 'Tocca una riga per modificarla.' : 'Sola lettura.') + '</p>';
    } else if (U.tab === 'nuovo') h += vistaNuovo();
    else if (U.tab === 'schemi') h += vistaSchemi();
    else if (U.tab === 'analisi') h += vistaAnalisi();
    else if (U.tab === 'imp') h += vistaImpostazioni();
    return h;
  };

  /* ── azioni ── */
  function aggiornaTema() {
    const el = document.getElementById('dsForm'); if (!el) return;
    const n = (el.querySelector('[data-f="schema"]') || {}).value || '', t = temi()[String(n).trim()];
    const a = document.getElementById('dsTema'); if (a) a.textContent = t ? t.tema : n ? 'Schema non nell\'elenco: aggiungilo in «Elenco schemi»' : '';
    const b = document.getElementById('dsImg'); if (b) b.textContent = t ? (t.img ? 'Sì' : 'No') : '—';
  }
  function salvaScheda(forza) {
    const f = leggiScheda();
    delete f.avviso;
    if (forza) f.forza = true;
    if (!f.data) return P.toast('Manca la data', true);
    if (f.tipo === 'visita' && !f.oratore) return P.toast('Scrivi nome e cognome dell\'oratore', true);
    if (f.tipo === 'uscita' && !f.oratore) return P.toast('Scegli l\'oratore', true);
    f.anno = U.anno;
    return P.srv('ds_salva', f).then((d) => {
      U.d = d; U.anno = d.anno; P.toast(forza ? 'Appuntamento salvato come eccezione' : 'Appuntamento salvato');
      U.form = null;
      if (U.tab !== 'nuovo') U.lato = f.tipo;
      if (U.ritorno) { U.tab = U.ritorno; U.ritorno = null; return P.disegna(); }
      rd();
    }).catch((e) => {
      // un altro discorso nello stesso fine settimana o un'assenza dichiarata: si può salvare lo stesso
      // Apps Script può aggiungere davanti «Error: » o «Exception: »: si cerca il segno dovunque sia
      const m = /FORZA\|([\s\S]*)$/.exec(String(e.message || ''));
      if (m) { U.form = Object.assign(leggiScheda(), { avviso: m[1] }); return rd(); }
      P.toast(e.message, true);
    });
  }
  P.app.addEventListener('click', (e) => {
    if (S.vista !== 'discorsi') return;
    const u = e.target.closest('[data-ds]');
    if (!u || u.tagName === 'SELECT' || (u.tagName === 'INPUT')) return;
    const k = u.dataset.ds, I = U.imp;
    if (k === 'tab') { U.tab = u.dataset.v; U.form = null; U.ritorno = null; if (U.tab === 'disp') U.oratore = null; U.cerca = ''; return P.disegna(); }
    if (k === 'lato') { U.lato = u.dataset.v; U.form = null; return rd(); }
    if (k === 'pmese') { U.mese = u.dataset.v; return rd(); }
    if (k === 'dmese') { U.dmese = u.dataset.v; return rd(); }
    if (k === 'dispOr') { U.tab = 'disp'; U.oratore = u.dataset.id; U.form = null; window.scrollTo(0, 0); return P.disegna(); }
    if (k === 'dtutti') { U.oratore = null; return P.disegna(); }
    if (k === 'salvaForza') return salvaScheda(true);
    if (k === 'segna') { u.disabled = true; return dopo(P.srv('ds_segna', u.dataset.id, u.dataset.c, u.dataset.v === '1', U.anno)).catch(() => { u.disabled = false; }); }
    if (k === 'anno') { U.anno += Number(u.dataset.v); U.d = null; U.form = null; return P.disegna(); }
    if (k === 'filtro') { U.filtro = u.dataset.v; return rd(); }
    if (k === 'apri') {
      if (!scrive()) return;
      const x = u.dataset.id ? U.d.discorsi.find((y) => y.id === u.dataset.id) : null;
      U.form = x ? JSON.parse(JSON.stringify(x)) : nuovoRec(u.dataset.tipo, u.dataset.data, u.dataset.oratore);
      if (x && x.tipo === 'visita') U.form.oratore = x.nome;
      U.ritorno = U.tab === 'disp' ? 'disp' : null; // dopo il salvataggio si torna alla disponibilità
      if (U.tab === 'pano' || U.tab === 'disp') { U.tab = 'cal'; U.lato = x ? x.tipo : (u.dataset.tipo || 'visita'); } // la scheda si apre nel calendario
      if (U.tab !== 'nuovo') window.scrollTo(0, 0);
      return U.tab === 'nuovo' ? rd() : P.disegna();
    }
    if (k === 'nuovo') { U.form = nuovoRec(u.dataset.tipo); return rd(); }
    if (k === 'chiudi') { U.form = null; if (U.ritorno) { U.tab = U.ritorno; U.ritorno = null; return P.disegna(); } return rd(); }
    if (k === 'salva') return salvaScheda();
    if (k === 'elimina') {
      if (!U.form || !U.form.id || !confirm('Elimino questo appuntamento? Se l\'oratore non viene più puoi anche segnarlo «Annullato».')) return;
      return dopo(P.srv('ds_elimina', U.form.id, U.anno), 'Eliminato').then(() => { U.form = null; rd(); }).catch(() => {});
    }
    // elenco schemi
    if (k === 'incolla') { U.incolla = !U.incolla; return rd(); }
    if (k === 'fino') {
      const n = Number(prompt('Fino a quale numero di schema? (le righe che mancano si aggiungono vuote)', '194'));
      if (!n || n < 1 || n > 400) return;
      const c = {}; U.schemi.forEach((x) => { c[x[0]] = 1; });
      for (let i = 1; i <= n; i++) if (!c[String(i)]) U.schemi.push([String(i), '', false]);
      U.schemi.sort((a, b) => a[0] - b[0]); U.schemiCambiati = true; return rd();
    }
    if (k === 'leggiSchemi') {
      const t = (document.getElementById('dsIncolla') || {}).value || '';
      let n = 0;
      t.split(/\r?\n/).forEach((r) => {
        const c = r.split('\t'), num = (/\d+/.exec(c[0] || '') || [''])[0];
        if (!num) return;
        const img = /^(s[iì]|x|1|true|vero)$/i.test(String(c[2] || '').trim());
        const x = U.schemi.find((y) => y[0] === num);
        if (x) { if (c[1]) x[1] = c[1].trim(); if (c.length > 2) x[2] = img; } else U.schemi.push([num, String(c[1] || '').trim(), img]);
        n++;
      });
      U.schemi.sort((a, b) => a[0] - b[0]); U.incolla = false; U.schemiCambiati = !!n;
      P.toast(n ? n + ' righe lette: ora premi «Salva elenco»' : 'Nessuna riga con un numero', !n); return rd();
    }
    if (k === 'salvaSchemi') {
      u.disabled = true;
      return dopo(P.srv('ds_salvaSchemi', U.schemi.map((x) => [x[0], x[1], x[2]]), U.anno), 'Elenco salvato').then(() => { U.schemi = null; U.schemiCambiati = false; rd(); }).catch(() => { u.disabled = false; });
    }
    // impostazioni
    if (k === 'piuCong') { I.cong.push({ nome: '', sala: '', g: '', ora: '' }); return rd(); }
    if (k === 'togliCong') { I.cong.splice(Number(u.dataset.i), 1); return rd(); }
    if (k === 'piuCampo') { I.campi.push({ nome: '', tipo: 'testo', opzioni: '', vale: 'entrambi', bacheca: false }); return rd(); }
    if (k === 'togliCampo') { I.campi.splice(Number(u.dataset.i), 1); return rd(); }
    if (k === 'salvaImp') {
      const q = u.dataset.q, d = {};
      if (q === 'cong') d.congregazioni = I.cong;
      if (q === 'campi') d.campi = I.campi;
      if (q === 'fino') d.calFino = I.calFino;
      if (q === 'contatti') { d.contatti = {}; U.d.oratori.forEach((o) => { const c = I.contatti[o.id]; if (c) d.contatti[o.id] = c; }); }
      if (q === 'pr') d.promemoria = { giorni: String(I.pr.giorni).split(/[,; ]+/).map(Number).filter(Boolean), riconferma: Number(I.pr.riconferma) || 0, ora: I.pr.ora, testo: I.pr.testo };
      u.disabled = true;
      return dopo(P.srv('ds_salvaImpostazioni', d, U.anno), 'Salvato').then(() => { const t = U.imp.testo, r = U.imp.righe, m = U.imp.map, ti = U.imp.tipo; U.imp = null; vistaImpostazioni(); Object.assign(U.imp, { testo: t, righe: r, map: m, tipo: ti }); rd(); }).catch(() => { u.disabled = false; });
    }
    if (k === 'creaReparto') {
      u.disabled = true;
      return P.srv('og_nuovoReparto', 'Appuntamenti discorsi pubblici').then((d) => { S.dati = d; P.toast('Reparto aggiunto: assegna i ruoli da Ruoli e gruppi → Reparti'); U.imp = null; carica(U.anno); })
        .catch((x) => { u.disabled = false; P.toast(x.message, true); });
    }
    if (k === 'provaEmail') {
      const em = prompt('A quale indirizzo mando l\'email di prova?');
      if (!em) return;
      return P.srv('ds_provaEmail', em).then((m) => P.toast(m)).catch((err) => P.toast(err.message, true));
    }
    if (k === 'leggiStorico') {
      const t = (document.getElementById('dsStorico') || {}).value || '';
      const righe = t.split(/\r?\n/).filter((r) => r.trim()).map((r) => r.split('\t'));
      if (righe.length < 2) return P.toast('Incolla almeno la riga dei titoli e una riga di dati', true);
      I.testo = t; I.righe = righe; I.map = righe[0].map(indovina);
      if (I.map.indexOf('data') < 0) { const i = righe[1].findIndex((c) => dataDa(c)); if (i >= 0) I.map[i] = 'data'; }
      return rd();
    }
    if (k === 'importa') {
      const ok = righeStorico().filter((x) => x.ok).map((x) => { const y = Object.assign({}, x); delete y.ok; return y; });
      if (!ok.length || !confirm('Importo ' + ok.length + ' appuntamenti?')) return;
      u.disabled = true;
      return dopo(P.srv('ds_importa', ok, U.anno)).then((d) => {
        const es = d.esito || {}; P.toast('Importati ' + es.nuovi + (es.gia ? ' · già presenti ' + es.gia : '') + (es.scartati ? ' · scartati ' + es.scartati : ''));
        const ti = U.imp.tipo; U.imp = null; vistaImpostazioni(); U.imp.tipo = ti; rd();
      }).catch(() => { u.disabled = false; });
    }
  });
  P.app.addEventListener('input', (e) => {
    if (S.vista !== 'discorsi') return;
    const t = e.target;
    if (t.matches('#dsForm [data-f="schema"]')) return aggiornaTema();
    if (t.matches('[data-ds-cerca]')) { U.cerca = t.value; const p = t.selectionStart; rd(); const n = P.app.querySelector('[data-ds-cerca]'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (x) {} } return; }
    if (t.dataset.sch != null) { U.schemi[Number(t.dataset.sch)][1] = t.value; U.schemiCambiati = true; return; }
  });
  P.app.addEventListener('change', (e) => {
    if (S.vista !== 'discorsi') return;
    const t = e.target, I = U.imp;
    if (t.dataset.img != null) { U.schemi[Number(t.dataset.img)][2] = t.checked; U.schemiCambiati = true; return rd(); }
    if (t.matches('#dsForm [data-f="oratore"]') && U.form && U.form.tipo === 'uscita') { U.form = leggiScheda(); return rd(); }
    if (t.matches('#dsForm [data-f="cong"]') && U.form && U.form.tipo === 'uscita') {
      const c = congDi(t.value.trim()), oraEl = document.querySelector('#dsForm [data-f="ora"]');
      if (c.ora && oraEl && !oraEl.value) oraEl.value = c.ora;
      return;
    }
    if (!I) return;
    if (t.dataset.ic != null) { I.cong[Number(t.dataset.ic)][t.dataset.k] = t.value; return; }
    if (t.dataset.icf != null) { const c = I.campi[Number(t.dataset.icf)]; c[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.k === 'tipo') rd(); return; }
    if (t.dataset.io != null) { const o = U.d.oratori.find((x) => x.id === t.dataset.io); const c = I.contatti[t.dataset.io] = I.contatti[t.dataset.io] || { email: o.email, consenso: o.consenso }; c[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value.trim(); return; }
    if (t.dataset.ip != null) { I.pr[t.dataset.ip] = t.value; return; }
    if (t.hasAttribute('data-icf-fino')) { I.calFino = t.value; return; }
    if (t.dataset.map != null) { I.map[Number(t.dataset.map)] = t.value; return rd(); }
    if (t.matches('[data-ds-tipo]')) { I.tipo = t.value; if (I.righe) rd(); return; }
  });
})();
