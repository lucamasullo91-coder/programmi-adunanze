/* Programma pulizie della Sala, anno teocratico (settembre–agosto), come in Congregation Manager:
 * una riga per settimana con uno o due gruppi, coordinatore di ogni adunanza, referente, pulizia generale (gruppo, data, coordinatore, referente) e note.
 * «Crea la turnazione» compone gruppi (tutti con tutti) e coordinatori con motore-pulizie.js: prima si vede l'anteprima, poi si applica.
 * Ogni riga si salva da sola. I gruppi si scrivono (anche i nomi che avevano allora, per lo storico);
 * le persone si scelgono dall'anagrafica o si scrivono a mano (chi non c'è più). Foglio A4 e pubblicazione in bacheca. */
(function () {
  'use strict';
  const P = window.PC, S = P.S, esc = P.esc;
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const GG = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  const U = { anno: 0, d: null, carico: false, pub: null, scrivi: {}, tz: null };
  const dm = (iso) => iso.slice(8) + '/' + iso.slice(5, 7);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const piu = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const dow = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };

  const css = document.createElement('style');
  css.textContent = `
  .pu-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
  .pu-anno{display:flex;align-items:center;gap:4px;font-weight:800;font-size:16px;color:#A86F00}
  .pu-anno button{border:1px solid var(--rule);background:#fff;border-radius:6px;width:32px;height:32px;cursor:pointer;font-size:16px}
  .pu-lay{display:grid;gap:14px}
  @media(min-width:1180px){.pu-lay{grid-template-columns:minmax(0,1fr) 270px}}
  .pu-t{width:100%;border-collapse:collapse;font-size:12.5px;background:#fff}
  .pu-t th{background:#FBF1DC;color:#7A5200;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;text-align:left;padding:6px;border-bottom:2px solid #A86F00;position:sticky;top:0;z-index:1}
  .pu-t td{padding:3px 4px;border-bottom:1px solid #EFEBE2;vertical-align:middle;white-space:nowrap;border-right:0}
  .pu-t tr.m td{border-top:2px solid #A86F00}
  .pu-t tr.pass td{background:#FAF9F6}.pu-t tr.pass td:not(:first-child){opacity:.75}
  .pu-t td.me{font-weight:800;color:#A86F00;text-transform:uppercase;font-size:11.5px}
  .pu-t td.c{text-align:center;color:var(--slate)}
  .pu-t input,.pu-t select{width:100%;min-width:92px;border:1px solid var(--rule);border-radius:5px;padding:4px 5px;background:#fff;font:inherit;font-size:12.5px}
  .pu-t input[type=date]{min-width:118px}
  .pu-t .sp{font-weight:700;color:#521F46}
  .pu-wrap{overflow:auto;max-height:78vh;border:1px solid var(--rule);border-radius:8px}
  .pu-side{display:grid;gap:10px;align-content:start}
  .pu-side section{background:#fff;border:1px solid var(--rule);border-radius:8px;padding:8px 10px}
  .pu-side h4{margin:0 0 6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#A86F00}
  .pu-side table{width:100%;font-size:12.5px;border-collapse:collapse}.pu-side td{padding:2px 0;border:0;white-space:nowrap}.pu-side td.n{text-align:right;font-weight:700}
  @media(max-width:820px){
    .pu-wrap{max-height:none;border:0;overflow:visible}
    .pu-t thead{display:none}
    .pu-t,.pu-t tbody{display:block}
    .pu-t tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px;padding:10px;border:1px solid var(--rule);border-radius:10px;margin:0 0 10px;background:#fff}
    .pu-t tr.m{border-top:4px solid #A86F00}
    .pu-t tr.m td{border-top:0}
    .pu-t td{display:block;border:0;padding:0;white-space:normal}
    .pu-t td[data-l]:before{content:attr(data-l);display:block;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--slate);margin-bottom:2px}
    .pu-t td.me,.pu-t td.c{display:none}
    .pu-t td.dal{grid-column:1/-1;font-weight:800;font-size:15px;color:#7A5200}
    .pu-t td.g2{border-top:1px dashed var(--rule);padding-top:6px}
    .pu-t td.nota,.pu-t td.sp{grid-column:1/-1}
  }
  .pu-t td.ad{white-space:normal}.pu-t td.ad select,.pu-t td.ad input{min-width:138px}.pu-side{min-width:0}.pu-side section{min-width:0;overflow:hidden}.pu-t td small.g{display:block;font-size:10.5px;color:var(--slate);font-weight:600}
  .pu-tz{background:#fff;border:1px solid #E3CF9F;border-top:4px solid #A86F00;border-radius:8px;padding:14px;margin:0 0 14px;display:grid;gap:14px}
  .pu-tz h3{margin:0;font-size:16px;color:#7A5200}.pu-tz h4{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#A86F00}
  .pu-tz .pu-sez{border-top:1px solid var(--rule);padding-top:12px;display:grid;gap:10px}
  .pu-tz .rg{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:13.5px}
  .pu-tz input[type=text],.pu-tz select{border:1px solid var(--rule);border-radius:6px;padding:8px;background:#fff;font:inherit;font-size:14px;max-width:100%;box-sizing:border-box}
  .pu-tz label{display:flex;gap:7px;align-items:center;cursor:pointer}
  .pu-gg{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:8px}
  .pu-gg div{display:flex;gap:4px}.pu-gg input{width:100%;min-width:0;font-weight:700}.pu-gg button{border:1px solid var(--rule);background:#fff;border-radius:6px;width:36px;cursor:pointer;color:#B3261E;font-size:16px;flex:none}
  .pu-gg button.su{color:#7A5200}.pu-gg button:disabled{opacity:.3}.pu-seg{display:inline-flex;border:1px solid #A86F00;border-radius:7px;overflow:hidden}.pu-seg button{border:0;background:#fff;color:#7A5200;padding:8px 13px;font:inherit;font-weight:700;font-size:13px;cursor:pointer}.pu-seg button.on{background:#A86F00;color:#fff}
  .pu-ch{display:flex;flex-wrap:wrap;gap:6px}.pu-ch button{border:1px solid var(--rule);background:#F5F3EF;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;color:var(--slate);text-decoration:line-through}.pu-ch button.on{background:#FBF1DC;border-color:#A86F00;color:#7A5200;font-weight:700;text-decoration:none}
  .pu-av{margin:0;padding:8px 10px;background:#FFF6E5;border-left:4px solid #D79A1E;font-size:13px;line-height:1.4}.pu-av.no{background:#FCEDEC;border-color:#B3261E}.pu-av.ok{background:#EEF5E8;border-color:#5B8C3A}
  .pu-ant{display:grid;gap:14px}.pu-ant>*{min-width:0}@media(min-width:980px){.pu-ant{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)}}
  .pu-ant table{border-collapse:collapse;width:100%;font-size:13px}.pu-ant th{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#7A5200;text-align:left;padding:5px 6px;background:#FBF1DC;position:static}.pu-ant td{padding:5px 6px;border-bottom:1px solid #EFEBE2;vertical-align:top;border-right:0;text-align:left;height:auto}
  .pu-ant td.n,.pu-ant th.n{text-align:center}.pu-ant td small{display:block;color:var(--slate);font-size:11px}
  .pu-mx{overflow:auto}.pu-mx table{font-size:11.5px;width:auto}.pu-mx td,.pu-mx th{text-align:center!important;padding:4px 6px!important}.pu-side .pu-mx table{font-size:11px}.pu-side .pu-mx td,.pu-side .pu-mx th{padding:4px 3.5px!important}.pu-t td.dal .sp{display:block;white-space:normal}.pu-mx td.x{background:#F0EEE9}
  @media(max-width:820px){.pu-ant .set tr{display:grid;grid-template-columns:86px 1fr;padding:6px 0;border-bottom:1px solid #EFEBE2}.pu-ant .set thead{display:none}.pu-ant .set td{border:0;padding:1px 4px}.pu-ant .set td:first-child{grid-row:1/9;font-weight:700}.pu-ant .set td:not(:first-child){grid-column:2}.pu-ant .set td[data-l]:not(.gr):before{content:attr(data-l) ': ';color:var(--slate)}}
  .pu4 .pgm-fit{width:100%;overflow:hidden;margin:0 auto;max-width:794px}.pu4 .pgm-scale{transform-origin:top left;width:794px}
  .pu4{--ink2:#1F2630;--slate:#4D5A68;--gold:#F2C66D;--rule:#D9D6D0;--mgold:#A86F00}
  .pu4 .pgm.pul{width:794px;min-height:1123px;background:#fff;color:var(--ink2);font-family:"Fira Sans","Segoe UI",system-ui,sans-serif;padding:26px 36px 16px;display:flex;flex-direction:column;margin:0 auto;box-sizing:border-box}
  .pu4 .pgm.pul *{box-sizing:border-box}
  .pu4 .ph{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid var(--slate);padding-bottom:10px}
  .pu4 .ph .cong{font-size:10px;font-weight:600;letter-spacing:.32em;color:var(--slate);text-transform:uppercase}
  .pu4 .ph .gold{width:116px;height:3px;background:var(--gold);border-radius:2px;margin:6px 0 7px}
  .pu4 .ph .kick{font-size:10.5px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--mgold)}
  .pu4 .ph h1{margin:0;font-weight:800;font-size:32px;line-height:1;color:var(--mgold);text-transform:uppercase}
  .pu4 .ph .anno{font-weight:700;font-size:13px;letter-spacing:.12em;color:var(--slate);text-transform:uppercase;text-align:right}
  .pu4 table{width:100%;border-collapse:collapse;margin-top:10px;font-size:9.6px;table-layout:fixed}
  .pu4 th{font-size:7.6px;letter-spacing:.1em;text-transform:uppercase;color:#7A5200;background:#FBF1DC;text-align:left;padding:4px 5px;border:0;position:static}
  .pu4 th.gen{background:#EAF2FA;color:#235C90}
  .pu4 td{padding:1.9px 5px;border:0;border-bottom:1px solid #EEE9DE;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:auto;text-align:left;background:transparent}
  .pu4 td.mese{font-weight:800;color:var(--mgold);text-transform:uppercase;font-size:8.6px;letter-spacing:.06em}
  .pu4 tr.m td{border-top:1.5px solid var(--mgold)}
  .pu4 td.g{font-weight:800;text-transform:uppercase}
  .pu4 td.g.due{font-size:8.8px;letter-spacing:-.01em}
  .pu4 td.p{text-transform:uppercase;font-weight:600}
  .pu4 td.gen{background:#F6F9FD;color:#235C90}
  .pu4 td.sp{font-weight:700;color:#521F46;text-transform:uppercase;font-size:8.6px;letter-spacing:.04em}
  .pu4 td.n{color:var(--slate);font-style:italic}
  .pu4 .pf{margin-top:auto;border-top:1px solid var(--slate);padding-top:7px;display:flex;justify-content:space-between;font-size:8.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--slate)}
  .pu4 .pf b{font-weight:600}
  .rp-anteprima.pu4{background:#EDEBE6;border-radius:8px;padding:12px;overflow:hidden}
  @media print{.pu4 .pgm-print,.pu4 .pgm-print *{visibility:visible}.pu4 .pgm-fit{height:auto!important;overflow:visible;max-width:none}.pu4 .pgm-scale{transform:none!important}
    .pu4 .pgm-print{position:absolute;left:0;top:0;width:210mm;min-height:297mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;
  document.head.appendChild(css);

  function carica(anno) {
    U.carico = true; U.d = null; U.pub = null;
    P.srv('pulizie', anno || '').then((d) => { U.d = d; U.anno = d.anno; U.carico = false; if (S.vista === 'pulizie') P.disegna(); }).catch((e) => { U.carico = false; P.toast(e.message, true); });
  }
  const rd = () => { const y = window.scrollY; P.disegna(); window.scrollTo(0, y); };
  const nomePers = (D, v, sigla) => {
    if (!v) return '';
    if (String(v).indexOf('txt:') === 0) return String(v).slice(4);
    const p = (D.fratelli || []).find((x) => x.id === v) || (D.nomi || {})[v];
    if (!p) return '?';
    return sigla ? (p.nome ? p.nome.charAt(0) + '. ' : '') + p.cognome : p.nome + ' ' + p.cognome;
  };
  /* ── una riga: gruppi di turno, chi c'è a ogni adunanza ── */
  const min = (x) => String(x || '').trim().toLowerCase();
  const gruppiDi = (e) => (e ? [e.g, e.g2].filter(Boolean) : []);
  const ha = (e, g) => gruppiDi(e).some((x) => min(x) === min(g));
  /** Coordinatore ('c') o referente ('r') all'adunanza t ('I' infrasettimanale, 'F' fine settimana). */
  const chiA = (e, x, t) => (e ? e[x + t] || e[x] || '' : '');
  /** Come sul server: stessa persona alle due adunanze = campo della settimana, persone diverse = una per adunanza. */
  function metti(e, x, i, f) { delete e[x]; delete e[x + 'I']; delete e[x + 'F']; if (i && i === f) e[x] = i; else { if (i) e[x + 'I'] = i; if (f) e[x + 'F'] = f; } return e; }
  const giorno = (iso) => (iso ? GG[dow(iso)] + ' ' + +iso.slice(8) : '');
  const TUTTI = 'Tutta la congregazione', eTutti = (e) => min(e && e.g) === min(TUTTI);
  const saltata = (w, e) => (w.speciale && w.speciale.adunanze === false) || /tutti/i.test((e && e.n) || '') || eTutti(e);
  /** Le settimane con le adunanze di agosto (conta la data dell'adunanza infrasettimanale): pulisce tutta la congregazione. */
  const diAgosto = (w) => ((w.ad && w.ad.I) || piu(w.lunedi, 2)).slice(5, 7) === '08';
  const pers = (id) => (U.d.fratelli || []).find((x) => x.id === id);
  /* Avviso sotto il nome: assente a quell'adunanza (t vuoto = a tutte e due), scritto a mano, referente di un altro gruppo. */
  function avviso(w, v, x, t) {
    if (!v) return '';
    const st = 'display:block;margin-top:3px;font-size:11px;line-height:1.3;color:#B3261E;font-weight:600', no = (m) => '<small style="' + st + '">' + m + '</small>';
    if (String(v).indexOf('txt:') === 0) return no('Scritto a mano: non entra nella turnazione');
    let h = '';
    const giorni = (((U.d.assenti || {})[w.lunedi] || {})[v] || []).filter((g) => !t || !w.ad || g === w.ad[t]);
    if (giorni.length) h += no('⚠ Assente ' + giorni.map((g) => dm(g)).join(' e '));
    const e = U.d.righe[w.lunedi], p = pers(v);
    if (x === 'r' && p && gruppiDi(e).length && !ha(e, p.gruppo) && w.al >= U.d.oggi) h += no('⚠ Non è di un gruppo di turno');
    return h;
  }
  function selPersona(w, campo, v, tipo, t) {
    const lun = w.lunedi, D = U.d, txt = v && String(v).indexOf('txt:') === 0, e = D.righe[lun];
    if (txt || U.scrivi[lun + campo]) return '<input data-pu="txt" data-l="' + lun + '" data-c="' + campo + '" value="' + esc(txt ? v.slice(4) : '') + '" placeholder="Nome e cognome">';
    const turno = campo.charAt(0) === 'g' ? [e && e.gg ? { g: e.gg } : e] : [e], di = (p) => ha(turno[0], p.gruppo);
    const via = (((D.assenti || {})[lun]) || {}), manca = (p) => (via[p.id] || []).some((g) => !t || !w.ad || g === w.ad[t]);
    const o = (p) => '<option value="' + p.id + '"' + (v === p.id ? ' selected' : '') + '>' + esc(p.cognome + ' ' + p.nome) + (manca(p) ? ' (assente)' : '') + '</option>';
    const gruppo = (et, l) => (l.length ? '<optgroup label="' + esc(et) + '">' + l.map(o).join('') + '</optgroup>' : '');
    const A = D.fratelli, nomiG = gruppiDi(turno[0]).join(' + ');
    const rigido = tipo === 'ref' && nomiG && campo.charAt(0) !== 'g' && w.al >= D.oggi; // il referente è sempre di un gruppo di turno
    const altri = A.filter((p) => !p[tipo] && !(tipo === 'ref' && di(p)));
    return '<select data-pu="p" data-l="' + lun + '" data-c="' + campo + '"><option value="">—</option>' +
      gruppo('Abilitati di turno' + (nomiG ? ' · ' + nomiG : ''), A.filter((p) => p[tipo] && di(p))) +
      (tipo === 'ref' ? gruppo('Altri fratelli di turno', A.filter((p) => !p.ref && di(p))) : '') +
      (rigido ? gruppo('Di un altro gruppo', A.filter((p) => p.id === v && !di(p))) : gruppo('Altri abilitati', A.filter((p) => p[tipo] && !di(p))) + gruppo('Altri fratelli', altri)) +
      '<optgroup label="Altro"><option value="@scrivi">Scrivo io il nome…</option></optgroup></select>';
  }
  function pubblicazione() {
    if (!U.pub) { U.pub = { carico: true }; P.srv('statoPubblicazione', 'pulizie', U.anno + '-09').then((x) => { U.pub = x; rd(); }).catch(() => { U.pub = { pubblicato: false }; }); }
    const x = U.pub;
    if (x.carico) return '';
    return '<span class="rp-pub">' + (x.pubblicato ? (x.cambiato ? '<b style="color:#9A6A00">Modificato dopo la pubblicazione del ' + esc(x.quando.slice(8, 10) + '/' + x.quando.slice(5, 7)) + '</b>' : 'Pubblicato il ' + esc(x.quando.slice(8, 10) + '/' + x.quando.slice(5, 7))) : 'Non ancora in bacheca') +
      ' <button class="btn small" data-pu="pubblica" style="background:#A86F00;border-color:#A86F00">' + (x.pubblicato ? 'Pubblica di nuovo' : 'Pubblica in bacheca') + '</button></span>';
  }

  P.viste.pulizie = function () {
    const h0 = P.testata('Programma pulizie', U.d ? 'Anno teocratico ' + U.d.anno + '/' + (U.d.anno + 1) : '', 'home');
    if (!U.d) { if (!U.carico) carica(U.anno); return h0 + '<p class="nota">Carico…</p>'; }
    const D = U.d;
    let h = h0 + '<div class="pu-bar"><span class="pu-anno"><button data-pu="anno" data-v="-1" aria-label="Anno prima">‹</button>' + D.anno + '/' + (D.anno + 1) + '<button data-pu="anno" data-v="1" aria-label="Anno dopo">›</button></span>' +
      (D.turnazione ? '<button class="btn" data-pt="apri" style="background:#A86F00;border-color:#A86F00">Crea la turnazione</button>' : '') + '<button class="btn soft" data-pu="foglio">' + (U.foglio ? 'Torna al programma' : 'Foglio A4') + '</button>' + pubblicazione() + '<span class="rp-salvo" id="puSalvo"></span></div>' +
      '<datalist id="puGruppi">' + D.gruppi.map((g) => '<option value="' + esc(g) + '">').join('') + '</datalist>' +
      '<p class="rp-aiuto">Una riga per settimana, da settembre ad agosto. Ogni cambio si salva da solo e vale anche per la Turnazione reparti, i fogli, la bacheca e le immagini WhatsApp. I coordinatori si scelgono adunanza per adunanza. Per lo storico puoi scrivere il nome che il gruppo aveva allora e, con «Scrivo io il nome…», anche chi oggi non è più in anagrafica.</p>';
    if (U.foglio) return h + '<div class="rp-bar"><button class="btn" data-pu="pdf" style="background:#A86F00;border-color:#A86F00">Prepara PDF</button></div><div class="rp-anteprima pu4"><div class="pgm-fit" id="puFit"><div class="pgm-scale" id="puScale">' + P.fogli.pulizie(D) + '</div></div></div>';
    if (!D.turnazione) h += '<p class="pu-av">Per usare i due gruppi insieme e la turnazione equa serve il nuovo <b>Codice.gs</b> in Apps Script (dal PC).</p>';
    if (U.tz) h += pannello();
    let mp = -1;
    h += '<div class="pu-lay"><div class="pu-wrap"><table class="pu-t"><thead><tr><th>Mese</th><th>Sett.</th><th>Dal – al</th><th>1° gruppo</th><th>2° gruppo</th><th>Coord. infrasett.</th><th>Coord. fine sett.</th><th>Referente</th><th>Pulizia generale</th><th>Data</th><th>Ora</th><th>Coord. generale</th><th>Ref. generale</th><th>Note</th></tr></thead><tbody>';
    D.settimane.forEach((w) => {
      const l = w.lunedi, m = +l.slice(5, 7) - 1, nuovo = m !== mp; mp = m;
      const n = D.settimane.filter((x) => +x.lunedi.slice(5, 7) - 1 === m && x.lunedi <= l).length;
      const e = D.righe[l] || {}, pass = piu(l, 6) < D.oggi;
      h += '<tr class="' + (nuovo ? 'm ' : '') + (pass ? 'pass' : '') + '"><td class="me">' + (nuovo ? cap(MESI[m]) : '') + '</td><td class="c">' + n + '</td><td class="dal">' + dm(l) + ' – ' + dm(w.al) + (w.speciale ? ' <span class="sp">' + esc(w.speciale.nome) + '</span>' : '') + '</td>' +
        '<td data-l="1° gruppo"><input list="puGruppi" data-pu="f" data-l="' + l + '" data-c="g" value="' + esc(e.g || '') + '" placeholder="—"></td>' +
        '<td data-l="2° gruppo"><input list="puGruppi" data-pu="f" data-l="' + l + '" data-c="g2" value="' + esc(e.g2 || '') + '" placeholder="—"' + (D.turnazione ? '' : ' disabled') + '></td>' +
        cella(w, e, 'I') + cella(w, e, 'F') + referente(w, e) +
        '<td data-l="Pulizia generale · gruppo" class="g2"><input list="puGruppi" data-pu="f" data-l="' + l + '" data-c="gg" value="' + esc(e.gg || '') + '" placeholder="—"></td>' +
        '<td data-l="Data"><input type="date" min="' + l + '" max="' + w.al + '" data-pu="f" data-l="' + l + '" data-c="gd" value="' + esc(e.gd || '') + '"></td>' +
        '<td data-l="Ora"><input type="time" data-pu="f" data-l="' + l + '" data-c="go" value="' + esc(e.go || '') + '" title="Vuoto = orario da comunicare"></td>' +
        '<td data-l="Coord. generale">' + selPersona(w, 'gc', e.gc, 'coord') + '</td><td data-l="Ref. generale">' + selPersona(w, 'gr', e.gr, 'ref') + '</td>' +
        '<td data-l="Note" class="nota"><input data-pu="f" data-l="' + l + '" data-c="n" value="' + esc(e.n || '') + '" placeholder=""></td></tr>';
    });
    h += '</tbody></table></div>';
    // conteggi come nel foglio di CM («N° turnazioni in un anno»)
    const g = {}, co = {}, re = {}, cg = {};
    Object.keys(D.righe).forEach((l) => { const e = D.righe[l];
      gruppiDi(e).forEach((x) => { (g[x] = g[x] || { p: 0, q: 0 }).p++; }); if (e.gg) (g[e.gg] = g[e.gg] || { p: 0, q: 0 }).q++;
      [['c', co], ['r', re]].forEach(([x, o]) => ['I', 'F'].forEach((t) => { const id = chiA(e, x, t); if (id) o[id] = (o[id] || 0) + 1; })); if (e.gc) cg[e.gc] = (cg[e.gc] || 0) + 1; });
    const elenco = (o) => { const k = Object.keys(o).sort((a, b) => o[b] - o[a]); return k.length ? '<table>' + k.map((id) => '<tr><td>' + esc(nomePers(D, id, true)) + '</td><td class="n">' + o[id] + '</td></tr>').join('') + '</table>' : '<p class="nota" style="margin:0">Nessuno.</p>'; };
    h += '<div class="pu-side"><section><h4>Turnazioni ' + D.anno + '/' + (D.anno + 1) + '</h4><table><tr><td></td><td class="n" title="Dopo le adunanze">Post</td><td class="n" title="Pulizia generale">Gen.</td></tr>' +
      Object.keys(g).sort((a, b) => a.localeCompare(b, 'it')).map((x) => '<tr><td>' + esc(x) + '</td><td class="n">' + g[x].p + '</td><td class="n">' + g[x].q + '</td></tr>').join('') + '</table></section>' +
      (coppie(D.righe, D.settimane.map((w) => w.lunedi)).tot ? '<section><h4>Chi è stato con chi</h4>' + matrice(D.righe, D.settimane.map((w) => w.lunedi)) + '</section>' : '') +
      '<section><h4>Coordinatori <span style="font-weight:400;text-transform:none;letter-spacing:0">(adunanze)</span></h4>' + elenco(co) + (Object.keys(cg).length ? '<h4 style="margin-top:8px">Pulizia generale</h4>' + elenco(cg) : '') + '</section><section><h4>Referenti <span style="font-weight:400;text-transform:none;letter-spacing:0">(adunanze)</span></h4>' + elenco(re) + '</section></div></div>';
    return h;
  };

  /* ── foglio A4 ── */
  P.fogli = P.fogli || {};
  P.fogli.pulizie = function (D) {
    let mp = -1;
    const righe = D.settimane.map((w) => {
      const l = w.lunedi, m = +l.slice(5, 7) - 1, nuovo = m !== mp; mp = m;
      const e = D.righe[l] || {};
      const gen = e.gg || e.gd || e.gc ? [e.gg, e.gd ? GG[dow(e.gd)] + ' ' + +e.gd.slice(8) : '', nomePers(D, e.gc, true)].filter(Boolean).join(' · ') : '';
      const c = ['I', 'F'].map((t) => nomePers(D, chiA(e, 'c', t), true)), rr = ['I', 'F'].map((t) => nomePers(D, chiA(e, 'r', t), true)), rif = rr[0] === rr[1] ? rr[0] : rr.filter(Boolean).join(' / ');
      const vuota = !e.g && !c[0] && !c[1] && !rif && !gen;
      return '<tr class="' + (nuovo ? 'm' : '') + '"><td class="mese">' + (nuovo ? MESI[m] : '') + '</td><td>' + dm(l) + ' – ' + dm(w.al) + '</td>' +
        (vuota && w.speciale ? '<td colspan="5" class="sp">' + esc(w.speciale.nome) + '</td>' :
          '<td class="g' + (e.g2 || eTutti(e) ? ' due' : '') + '">' + esc(gruppiDi(e).join(' + ')) + '</td>' + (c[0] === c[1] ? '<td class="p" colspan="2">' + esc(c[0]) + '</td>' : '<td class="p">' + esc(c[0]) + '</td><td class="p">' + esc(c[1]) + '</td>') + '<td class="p">' + esc(rif) + '</td><td class="gen">' + esc(gen) + '</td>') +
        '<td class="n">' + esc(e.n || (w.speciale && !vuota ? w.speciale.nome : '')) + '</td></tr>';
    }).join('');
    return '<article class="pgm pul pgm-print"><header class="ph"><div><div class="cong">' + esc(D.cong || 'Napoli Pianura Trencia') + '</div><div class="gold"></div><div class="kick">Programma</div><h1>Pulizie della Sala</h1></div>' +
      '<div class="anno">Anno teocratico<br>' + D.anno + '/' + (D.anno + 1) + '</div></header>' +
      '<table><colgroup><col style="width:66px"><col style="width:72px"><col style="width:126px"><col style="width:83px"><col style="width:83px"><col style="width:83px"><col><col style="width:56px"></colgroup>' +
      '<thead><tr><th>Mese</th><th>Settimana</th><th>Gruppi</th><th>Coord. infrasett.</th><th>Coord. fine sett.</th><th>Referente</th><th class="gen">Pulizia generale</th><th>Note</th></tr></thead><tbody>' + righe + '</tbody></table>' +
      '<footer class="pf"><span><b>Programma pulizie</b> · dopo le adunanze e pulizia generale</span><span>pulpgm' + String(D.anno).slice(2) + String(D.anno + 1).slice(2) + '</span></footer></article>';
  };
  function adatta() {
    document.querySelectorAll('.pu4 .pgm-fit').forEach((fit) => {
      const sc = fit.firstElementChild; if (!sc) return;
      const k = Math.min(1, fit.clientWidth / 794);
      sc.style.transform = 'scale(' + k + ')'; fit.style.height = sc.scrollHeight * k + 'px';
    });
  }
  new MutationObserver(() => requestAnimationFrame(adatta)).observe(P.app, { childList: true, subtree: true });
  window.addEventListener('resize', adatta);

  /* ── salvataggio di una riga ── */
  function salva(l) {
    const el = document.getElementById('puSalvo');
    if (el) { el.textContent = 'Salvo…'; el.className = 'rp-salvo'; }
    return P.srv('salvaPulizia', U.anno, l, U.d.righe[l] || {}).then((r) => {
      if (Object.keys(r).length) U.d.righe[l] = r; else delete U.d.righe[l];
      if (U.pub && U.pub.pubblicato) U.pub.cambiato = true;
      const e2 = document.getElementById('puSalvo'); if (e2) { e2.textContent = 'Salvato'; e2.className = 'rp-salvo ok'; }
    }).catch((e) => { const e2 = document.getElementById('puSalvo'); if (e2) { e2.textContent = 'Non salvato'; e2.className = 'rp-salvo err'; } P.toast(e.message, true); });
  }
  function imposta(l, c, v) { const e = U.d.righe[l] = Object.assign({}, U.d.righe[l] || {}); if (v) e[c] = v; else delete e[c]; return salva(l); }
  /** Una persona in un posto: cI, cF, rI, rF = una sola adunanza; r = tutta la settimana; gc, gr = pulizia generale. */
  function persona(l, c, v) {
    const m = /^([cr])([IF]?)$/.exec(c);
    if (!m) return imposta(l, c, v);
    const e = U.d.righe[l] = Object.assign({}, U.d.righe[l] || {});
    if (m[2] && U.d.turnazione) metti(e, m[1], m[2] === 'I' ? v : chiA(e, m[1], 'I'), m[2] === 'F' ? v : chiA(e, m[1], 'F'));
    else metti(e, m[1], v, v);
    return salva(l);
  }
  function cella(w, e, t) {
    const v = chiA(e, 'c', t), d = w.ad && w.ad[t], et = t === 'I' ? 'infrasett.' : 'fine sett.';
    if (w.ad && !d && !v) return '<td data-l="Coord. ' + et + '" class="ad"><small class="g">non si tiene</small></td>';
    return '<td data-l="Coord. ' + et + '" class="ad"><small class="g">' + giorno(d) + '</small>' + selPersona(w, 'c' + t, v, 'coord', t) + avviso(w, v, 'c', t) + '</td>';
  }
  /* Referente: uno per la settimana; se è stato cambiato per una sola adunanza (dalla Turnazione reparti) si vedono tutti e due. */
  function referente(w, e) {
    const i = chiA(e, 'r', 'I'), f = chiA(e, 'r', 'F');
    if ((e.g2 || eTutti(e)) && !i && !f) return '<td></td>'; // con due gruppi il referente non c'è
    if (i === f) return '<td data-l="Referente" class="ad"><small class="g">settimana</small>' + selPersona(w, 'r', i, 'ref') + avviso(w, i, 'r') + '</td>';
    return '<td data-l="Referente" class="ad">' + [['I', i], ['F', f]].map(([t, v]) => '<small class="g">' + giorno(w.ad && w.ad[t]) + '</small>' + selPersona(w, 'r' + t, v, 'ref', t) + avviso(w, v, 'r', t)).join('') + '</td>';
  }

  /* ── tutti con tutti ── */
  function coppie(righe, sett) {
    const m = {}, nomi = []; let tot = 0;
    sett.forEach((l) => { const g = gruppiDi(righe[l]); if (g.length < 2) return; tot++; g.forEach((x) => { if (nomi.indexOf(x) < 0) nomi.push(x); }); const k = window.MotorePulizie ? window.MotorePulizie.chiave(g[0], g[1]) : g.slice().sort().join('|'); m[k] = (m[k] || 0) + 1; });
    return { m: m, tot: tot, nomi: nomi.sort((a, b) => a.localeCompare(b, 'it', { numeric: true })) };
  }
  const corta = (g, tutti) => { let n = 3; while (n < g.length && tutti.some((x) => x !== g && x.slice(0, n).toLowerCase() === g.slice(0, n).toLowerCase())) n++; return g.slice(0, n); };
  function matrice(righe, sett, elenco) {
    const c = coppie(righe, sett), N = elenco && elenco.length ? elenco : c.nomi;
    return '<div class="pu-mx"><table><tr><th></th>' + N.map((g) => '<th title="' + esc(g) + '">' + esc(corta(g, N)) + '</th>').join('') + '</tr>' + N.map((a) => '<tr><th style="text-align:left!important">' + esc(a) + '</th>' +
      N.map((b) => (a === b ? '<td class="x"></td>' : '<td>' + (c.m[a < b ? a + '|' + b : b + '|' + a] || 0) + '</td>')).join('') + '</tr>').join('') + '</table></div>';
  }

  /* ── Crea la turnazione ── */
  const primaLibera = () => { const l = U.d.settimane.filter((w) => w.lunedi > U.d.oggi && !saltata(w, U.d.righe[w.lunedi])); return (l[0] || U.d.settimane[U.d.settimane.length - 1]).lunedi; };
  /** I gruppi nell'ordine in cui toccano nel calendario da «dal» in poi (poi gli altri dell'anagrafica): così il primo giro segue l'ordine di adesso. */
  function ordineCalendario(dal) {
    const out = [], D = U.d, metti1 = (g) => { if (g && !out.some((x) => min(x) === min(g))) out.push(g); };
    D.settimane.forEach((w) => { if (w.lunedi >= dal) gruppiDi(D.righe[w.lunedi]).forEach(metti1); });
    const v = out.filter((g) => D.gruppi.some((x) => min(x) === min(g))); // solo i gruppi di oggi
    D.gruppi.forEach((g) => { if (!v.some((x) => min(x) === min(g))) v.push(g); });
    return v;
  }
  /** Il primo giro: 1° + 2°, 3° + 4°… nell'ordine dell'elenco. Solo se la turnazione comincia adesso (niente settimane già fatte con lo stesso sistema). */
  function primoGiro() {
    const T = U.tz, G = puliti(), out = [];
    if (U.d.settimane.some((w) => w.lunedi < T.dal && gruppiDi(U.d.righe[w.lunedi]).length === 2) && T.quanti === 2) return out;
    for (let i = 0; i + T.quanti <= G.length; i += T.quanti) out.push(G.slice(i, i + T.quanti));
    return out;
  }
  function apriPannello() {
    const D = U.d, imp = D.imp || {}, dal = primaLibera(), dopo = D.settimane.filter((w) => w.lunedi >= dal && !saltata(w, D.righe[w.lunedi]));
    // prima i gruppi (tutto l'anno), poi i coordinatori un bimestre alla volta: si apre sul passo che manca
    const fatti = dopo.some((w) => (D.righe[w.lunedi] || {}).g2), senza = dopo.filter((w) => !diAgosto(w) && !['I', 'F'].some((t) => chiA(D.righe[w.lunedi], 'c', t)))[0];
    U.tz = { gruppi: (imp.gruppi && imp.gruppi.length ? imp.gruppi : ordineCalendario(dal)).slice(), quanti: imp.quanti || 2, dal: dal, al: D.settimane[D.settimane.length - 1].lunedi, agosto: true, bim: bimestre((senza || dopo[0] || { lunedi: dal }).lunedi),
      faiG: !fatti, faiC: fatti, faiR: false, due: true, rifai: false, storico: false, esclusi: {}, seme: 7, ris: null };
  }
  /** I bimestri della guida: gennaio–febbraio, marzo–aprile… (chiave = primo mese). La settimana conta nel mese del suo lunedì, come nella turnazione reparti. */
  const bimestre = (l) => { const m = +l.slice(5, 7); return l.slice(0, 5) + String(m - (m % 2 ? 0 : 1)).padStart(2, '0'); };
  const nomeBim = (b) => MESI[+b.slice(5, 7) - 1] + '–' + MESI[+b.slice(5, 7)];
  const bimestri = () => U.d.settimane.filter((w) => w.lunedi > U.d.oggi && !saltata(w, U.d.righe[w.lunedi]) && !(U.tz.agosto && diAgosto(w) && !gruppiDi(U.d.righe[w.lunedi]).length)).map((w) => bimestre(w.lunedi)).filter((b, i, a) => a.indexOf(b) === i);
  const nelBim = (w) => w.lunedi > U.d.oggi && bimestre(w.lunedi) === U.tz.bim;
  const mesePiu = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  const puliti = () => { const v = []; U.tz.gruppi.forEach((g) => { g = String(g || '').trim(); if (g && !v.some((x) => min(x) === min(g))) v.push(g); }); return v; };

  /* Una settimana entra nei conti dell'equità? Sempre quelle con lo stesso sistema (due gruppi insieme), quelle di prima solo con la spunta. */
  const conta = (w) => U.tz.storico || U.tz.quanti === 1 || gruppiDi(U.d.righe[w.lunedi]).length === 2;
  function calcola() {
    const T = U.tz, D = U.d, M = window.MotorePulizie, G = puliti(), nuove = {}, tutte = D.settimane;
    const righe = {}; Object.keys(D.righe).forEach((l) => { righe[l] = Object.assign({}, D.righe[l]); });
    const ferma = (w) => w.speciale && w.speciale.adunanze === false;
    if (T.faiG) {
      if (G.length < T.quanti + 1) throw new Error('Scrivi almeno ' + (T.quanti + 1) + ' gruppi');
      const W = tutte.filter((w) => w.lunedi >= T.dal && w.lunedi <= T.al && !(T.agosto && diAgosto(w)) && (eTutti(D.righe[w.lunedi]) ? !ferma(w) : !saltata(w, D.righe[w.lunedi])));
      if (!W.length) throw new Error('Nessuna settimana nel periodo scelto');
      const x = M.gruppi({ settimane: W, gruppi: G, quanti: T.quanti, seme: T.seme, primi: primoGiro(), prima: tutte.filter((w) => w.lunedi < T.dal && gruppiDi(D.righe[w.lunedi]).length).map((w) => gruppiDi(D.righe[w.lunedi])) });
      W.forEach((w, i) => {
        const e = righe[w.lunedi] = Object.assign({}, righe[w.lunedi] || {}); e.g = x[i][0]; if (x[i][1]) e.g2 = x[i][1]; else delete e.g2;
        if (e.g2) { metti(e, 'r', '', ''); nuove[w.lunedi] = true; return; } // con due gruppi il referente non c'è
        const ok = ['I', 'F'].map((t) => { const v = chiA(e, 'r', t), p = pers(v); return v && p && !ha(e, p.gruppo) ? '' : v; }); // via il referente che non è più di turno
        metti(e, 'r', ok[0], ok[1]); nuove[w.lunedi] = true;
      });
      if (T.agosto) tutte.filter((w) => w.lunedi >= T.dal && diAgosto(w) && !ferma(w)).forEach((w) => {
        const e = righe[w.lunedi] = Object.assign({}, righe[w.lunedi] || {}); e.g = TUTTI; delete e.g2; metti(e, 'r', '', ''); nuove[w.lunedi] = true;
      });
    }
    if (T.faiC || T.faiR) {
      const W = tutte.filter((w) => nelBim(w) && !saltata(w, D.righe[w.lunedi])), posti = [], conto = { c: {}, r: {} }, dentro = {};
      if (!W.length) throw new Error('In questo bimestre non ci sono settimane da assegnare');
      W.forEach((w) => { dentro[w.lunedi] = true; });
      const scelti = D.fratelli.filter((p) => p.coord && !T.esclusi['c' + p.id]), refs = D.fratelli.filter((p) => p.ref && !T.esclusi['r' + p.id]);
      if (T.faiC && !scelti.length) throw new Error('Scegli almeno un coordinatore');
      // i turni già fatti: sempre quelli di questa turnazione (due gruppi), quelli di prima solo se si sceglie di contarli
      tutte.forEach((w) => { if (!dentro[w.lunedi] && conta(w)) ['c', 'r'].forEach((x) => ['I', 'F'].forEach((t) => { const id = chiA(D.righe[w.lunedi], x, t); if (id) conto[x][id] = (conto[x][id] || 0) + 1; })); });
      W.forEach((w) => {
        const l = w.lunedi, e = righe[l] || {}, ad = ['I', 'F'].filter((t) => !w.ad || w.ad[t]), n = tutte.indexOf(w);
        const via = (tt) => { const o = {}, a = (D.assenti || {})[l] || {}; Object.keys(a).forEach((id) => { if (a[id].some((g) => tt.some((t) => w.ad && w.ad[t] === g))) o[id] = true; }); return o; };
        const posto = (x, t, fisso) => { if (String(fisso).indexOf('txt:') !== 0) posti.push({ id: l + '|' + x + '|' + t, l: n, ruolo: x, t: t, gruppi: gruppiDi(e), fisso: fisso || '', assenti: via(t === 'S' ? ad : [t]) }); };
        [['c', T.faiC, T.due], ['r', T.faiR, false]].forEach(([x, fai, separati]) => {
          const ora = ad.map((t) => chiA(e, x, t)), rifai = fai && T.rifai, qualcuno = ora.some(Boolean);
          if (!fai) return ad.forEach((t, i) => { if (ora[i]) posto(x, t, ora[i]); });
          if (separati || ad.length < 2 || (!rifai && qualcuno)) ad.forEach((t, i) => posto(x, t, rifai ? '' : ora[i])); else posto(x, 'S', '');
        });
      });
      const s = M.persone({ posti: posti, coord: scelti, ref: refs, prima: conto, seme: T.seme });
      W.forEach((w) => {
        const l = w.lunedi, e = righe[l] = Object.assign({}, righe[l] || {});
        [['c', T.faiC], ['r', T.faiR]].forEach(([x, fai]) => {
          if (!fai) return;
          const v = (t) => { const S = s[l + '|' + x + '|S'], y = s[l + '|' + x + '|' + t]; return S !== undefined ? S : y !== undefined ? y : chiA(e, x, t); };
          const una = w.ad && (!w.ad.I || !w.ad.F); // una sola adunanza quella settimana
          metti(e, x, una && !w.ad.I ? '' : v('I'), una && !w.ad.F ? '' : v('F'));
        });
        nuove[l] = true;
      });
    }
    T.ris = { righe: righe, nuove: Object.keys(nuove).sort(), gruppi: G };
  }
  /** Settimane di agosto con due gruppi già segnati: si cambiano da sole, senza rifare la turnazione degli altri mesi. */
  const agostoDaFare = () => U.d.settimane.filter((w) => w.lunedi > U.d.oggi && diAgosto(w) && (U.d.righe[w.lunedi] || {}).g2);
  /* Il sondaggio dei mesi del bimestre: chi non ha risposto conta come disponibile, quindi va detto prima di proporre. */
  const mesiBim = () => [U.tz.bim, mesePiu(U.tz.bim, 1)].filter((m) => U.d.settimane.some((w) => w.lunedi.slice(0, 7) === m && w.lunedi > U.d.oggi && !(U.tz.agosto && diAgosto(w))));
  const muto = (id) => mesiBim().some((m) => (((U.d.risposte || {})[m] || {}).mancano || []).indexOf(id) >= 0);
  function sondaggioBim() {
    if (!U.d.risposte) return '';
    return mesiBim().map((m) => {
      const x = U.d.risposte[m], nome = cap(MESI[+m.slice(5, 7) - 1]);
      if (!x || !x.chiesto) return '<p class="pu-av"><b>' + nome + ':</b> il sondaggio non è ancora stato mandato. La proposta tiene conto solo delle assenze segnate da te.</p>';
      if (x.mancano.length) return '<p class="pu-av"><b>' + nome + ':</b> non hanno ancora risposto ' + x.mancano.map((id) => esc(nomePers(U.d, id, true))).join(', ') + '. La proposta li considera disponibili.</p>';
      return '<p class="pu-av ok"><b>' + nome + ':</b> tutti i coordinatori interpellati hanno risposto.</p>';
    }).join('');
  }
  function pannello() {
    const T = U.tz, D = U.d, opz = (v, da) => D.settimane.filter((w) => w.lunedi >= (da || D.oggi) || w.lunedi === v).map((w) => '<option value="' + w.lunedi + '"' + (w.lunedi === v ? ' selected' : '') + '>' + dm(w.lunedi) + ' – ' + dm(w.al) + '</option>').join('');
    const spunta = (k, t) => '<label><input type="checkbox" data-pt="spunta" data-v="' + k + '"' + (T[k] ? ' checked' : '') + '> ' + t + '</label>', G = puliti();
    const chips = (x, tipo) => '<div class="pu-ch">' + D.fratelli.filter((p) => p[tipo]).map((p) => '<button type="button" class="' + (T.esclusi[x + p.id] ? '' : 'on') + '" data-pt="chip" data-v="' + x + p.id + '" aria-pressed="' + !T.esclusi[x + p.id] + '">' + esc(p.nome.charAt(0) + '. ' + p.cognome) + ' · ' + esc(p.gruppo || 'senza gruppo') + (x === 'c' && muto(p.id) ? ' · ?' : '') + '</button>').join('') + '</div>';
    const senza = (tipo, x) => G.filter((g) => !D.fratelli.some((p) => p[tipo] && !T.esclusi[x + p.id] && min(p.gruppo) === min(g)));
    const ignoti = G.filter((g) => !D.gruppi.some((x) => min(x) === min(g))), sc = senza('coord', 'c'), sr = senza('ref', 'r'), n = G.length;
    let h = '<div class="pu-tz" id="puTz"><div class="rg" style="justify-content:space-between"><h3>Crea la turnazione</h3><button class="btn small soft" data-pt="chiudi">Chiudi</button></div>' +
      '<div class="rg"><span class="pu-seg"><button type="button" data-pt="modo" data-v="g" class="' + (T.faiG ? 'on' : '') + '">1 · Gruppi</button><button type="button" data-pt="modo" data-v="c" class="' + (T.faiG ? '' : 'on') + '">2 · Coordinatori</button></span></div>' +
      (agostoDaFare().length ? '<p class="pu-av">Ad agosto ' + agostoDaFare().length + ' settimane hanno ancora i gruppi in turnazione. <button class="btn small" data-pt="agosto" style="background:#A86F00;border-color:#A86F00;margin-left:6px">Agosto: tutta la congregazione</button></p>' : '') +
      '<div class="pu-sez">';
    if (T.faiG) h += '<div class="rg"><span>A partire dalla settimana</span><select data-pt="campo" data-v="dal">' + opz(T.dal) + '</select></div>' +
      '<div class="rg"><span>Ogni settimana puliscono</span><span class="pu-seg"><button type="button" data-pt="quanti" data-v="1" class="' + (T.quanti === 1 ? 'on' : '') + '">1 gruppo</button><button type="button" data-pt="quanti" data-v="2" class="' + (T.quanti === 2 ? 'on' : '') + '">2 gruppi insieme</button></span>' +
      '<span>fino al</span><select data-pt="campo" data-v="al">' + opz(T.al, T.dal) + '</select></div>' +
      '<div class="rg">' + spunta('agosto', 'Ad agosto pulisce tutta la congregazione') + '</div>' +
      '<div><h4>I gruppi (' + n + ')</h4><div class="pu-gg">' + T.gruppi.map((g, i) => '<div><button type="button" class="su" data-pt="su" data-v="' + i + '" aria-label="Sposta prima"' + (i ? '' : ' disabled') + '>↑</button><input type="text" data-pt="nome" data-v="' + i + '" value="' + esc(g) + '" placeholder="Nome del gruppo" aria-label="Gruppo ' + (i + 1) + '"><button type="button" data-pt="via" data-v="' + i + '" aria-label="Togli ' + esc(g) + '">×</button></div>').join('') + '</div>' +
      '<div class="rg" style="margin-top:8px"><button class="btn small soft" data-pt="piu">+ Aggiungi gruppo</button><button class="btn small soft" data-pt="anag">Riprendi dall\'anagrafica</button></div></div>' +
      (primoGiro().length ? '<p class="pu-av ok"><b>Primo giro:</b> ' + primoGiro().map((k) => esc(k.join(' + '))).join(' · ') + '. Segue l\'ordine dell\'elenco: per cambiarlo usa le frecce ↑.</p>' : '') +
      (T.quanti === 2 && n > 2 ? '<p class="rp-aiuto" style="margin:0">Con ' + n + ' gruppi gli abbinamenti sono ' + n * (n - 1) / 2 + ': in ' + n * (n - 1) / 2 + ' settimane ognuno pulisce una volta con ciascuno degli altri, poi si ricomincia.</p>' : '') +
      (ignoti.length ? '<p class="pu-av">Non ' + (ignoti.length > 1 ? 'sono' : 'è') + ' in anagrafica: <b>' + esc(ignoti.join(', ')) + '</b>. La turnazione dei gruppi funziona lo stesso; per i coordinatori e i referenti serve che i fratelli abbiano quel gruppo in anagrafica.</p>' : '');
    if (!T.faiG) h += '<div class="rg"><span class="pu-seg" style="flex-wrap:wrap">' + bimestri().map((b) => '<button type="button" data-pt="bim" data-v="' + b + '" class="' + (T.bim === b ? 'on' : '') + '">' + cap(nomeBim(b)) + '</button>').join('') + '</span></div>' + sondaggioBim() +
      (T.quanti === 1 ? '<div class="rg">' + spunta('faiR', 'Anche i referenti') + '</div>' : '') + (T.faiC ? '<div class="rg"><span class="pu-seg"><button type="button" data-pt="due" data-v="1" class="' + (T.due ? 'on' : '') + '">Uno per adunanza</button><button type="button" data-pt="due" data-v="" class="' + (T.due ? '' : 'on') + '">Uno per tutta la settimana</button></span></div>' : '') +
      (T.faiC ? '<div><h4>Coordinatori in turnazione</h4>' + chips('c', 'coord') + '</div>' : '') + (T.faiR ? '<div><h4>Referenti in turnazione</h4>' + chips('r', 'ref') + '</div>' : '') +
      '<div class="rg">' + (T.quanti === 2 ? spunta('storico', 'Conta anche i turni di prima, con un gruppo alla volta') : '') + spunta('rifai', 'Rifai anche quelli già scelti') + '</div>' +
      (T.faiC && sc.length ? '<p class="pu-av">Senza un coordinatore abilitato: <b>' + esc(sc.join(', ')) + '</b>. Quando tocca a loro propongo i coordinatori del reparto, a rotazione.</p>' : '') +
      (T.faiR && sr.length ? '<p class="pu-av">Senza un referente abilitato: <b>' + esc(sr.join(', ')) + '</b>.</p>' : '');
    h += '</div><div class="rg"><button class="btn" data-pt="calcola" style="background:#A86F00;border-color:#A86F00">' + (T.ris ? 'Ricalcola' : 'Mostra l\'anteprima') + '</button>' + (T.ris ? '<button class="btn soft" data-pt="altra">Un\'altra proposta</button>' : '') + '</div>';
    if (T.ris) h += anteprima();
    const usati = []; D.settimane.forEach((w) => { if (w.al >= D.oggi) gruppiDi(D.righe[w.lunedi]).concat((D.righe[w.lunedi] || {}).gg || []).forEach((g) => { if (usati.indexOf(g) < 0) usati.push(g); }); });
    if (usati.length) h += '<details class="pu-sez"><summary style="cursor:pointer;font-weight:600;color:#7A5200">Un gruppo ha cambiato nome?</summary><div class="rg" style="margin-top:8px"><select id="puDa">' + usati.sort((a, b) => a.localeCompare(b, 'it')).map((g) => '<option>' + esc(g) + '</option>').join('') + '</select><span>diventa</span><input type="text" id="puA" list="puGruppi" placeholder="Nuovo nome"><button class="btn small" data-pt="rinomina">Cambia nel programma</button></div><p class="rp-aiuto">Cambia il nome nelle settimane da oggi in poi: la turnazione resta la stessa.</p></details>';
    return h + '</div>';
  }
  function anteprima() {
    const T = U.tz, D = U.d, R = T.ris, N = R.nuove, sett = D.settimane.filter((w) => N.indexOf(w.lunedi) >= 0), nm = (id) => esc(nomePers(D, id, true)) || '<span style="color:#B3261E">nessuno</span>';
    const haP = () => T.faiC || T.faiR;
    let h = '<div class="pu-sez"><h4>Anteprima · non ancora salvata</h4><div class="pu-ant"><div style="max-height:900px;overflow:auto"><table class="set"><thead><tr><th>Settimana</th><th>Gruppi</th><th>Coordinatori</th>' + (T.faiR ? '<th>Referente</th>' : '') + '</tr></thead><tbody>' + sett.map((w) => {
      const e = R.righe[w.lunedi], ad = ['I', 'F'].filter((t) => !w.ad || w.ad[t]);
      const righe = (x) => { const v = ad.map((t) => chiA(e, x, t)); return !haP(w) && !v.some(Boolean) ? '' : v.every((y) => y === v[0]) ? nm(v[0]) : ad.map((t, i) => '<span style="white-space:nowrap">' + giorno(w.ad && w.ad[t]) + ' ' + nm(v[i]) + '</span>').join('<br>'); };
      const c = righe('c'), rr = righe('r');
      return '<tr><td>' + dm(w.lunedi) + '</td><td class="gr" data-l="Gruppi"><b>' + esc(gruppiDi(e).join(' + ')) + '</b></td>' + (c ? '<td data-l="Coord.">' + c + '</td>' : '<td></td>') + (!T.faiR ? '' : rr ? '<td data-l="Referente">' + rr + '</td>' : '<td></td>') + '</tr>';
    }).join('') + '</tbody></table></div><div style="display:grid;gap:12px;align-content:start">';
    if (T.faiG) {
      const G = R.gruppi, per = {}; N.filter((l) => !eTutti(R.righe[l])).forEach((l) => gruppiDi(R.righe[l]).forEach((g) => { per[g] = (per[g] || 0) + 1; }));
      const v = G.map((g) => per[g] || 0), a = Math.min.apply(null, v), b = Math.max.apply(null, v);
      if (T.quanti === 2) {
        const c = coppie(R.righe, D.settimane.map((w) => w.lunedi)), k = G.length * (G.length - 1) / 2; let mancano = 0, visti = {}, quando = '';
        G.forEach((x, i) => G.slice(i + 1).forEach((y) => { if (!c.m[x < y ? x + '|' + y : y + '|' + x]) mancano++; }));
        D.settimane.some((w) => { const g = gruppiDi(R.righe[w.lunedi]); if (g.length === 2 && g.every((q) => G.indexOf(q) >= 0)) visti[g.slice().sort().join('|')] = 1; if (Object.keys(visti).length === k) { quando = w.al; return true; } return false; });
        h += '<p class="pu-av ' + (mancano ? '' : 'ok') + '">' + (mancano ? 'Nel periodo scelto mancano ' + mancano + ' abbinamenti su ' + k + '.' : 'Tutti con tutti: i ' + k + ' abbinamenti sono completi entro il ' + dm(quando) + '.') + ' Turni per gruppo: ' + (a === b ? a : 'da ' + a + ' a ' + b) + '.</p>';
      }
      h += '<div><h4>Turni dei gruppi</h4><table>' + G.map((g, i) => '<tr><td>' + esc(g) + '</td><td class="n"><b>' + v[i] + '</b></td></tr>').join('') + '</table></div>' + (T.quanti === 2 ? '<div><h4>Chi pulisce con chi</h4>' + matrice(R.righe, D.settimane.map((w) => w.lunedi), G) + '</div>' : '');
    }
    [['c', T.faiC, 'coord', 'Coordinatori'], ['r', T.faiR, 'ref', 'Referenti']].forEach(([x, fai, tipo, tit]) => {
      if (!fai) return;
      const per = {}, dentro = sett.filter(haP).map((w) => w.lunedi);
      D.settimane.forEach((w) => ['I', 'F'].forEach((t) => { const id = chiA(R.righe[w.lunedi], x, t); if (!id) return; const o = per[id] = per[id] || { p: 0, I: 0, F: 0 }; if (dentro.indexOf(w.lunedi) >= 0) o[t]++; else if (conta(w)) o.p++; }));
      D.fratelli.forEach((p) => { if (p[tipo] && !T.esclusi[x + p.id] && !per[p.id]) per[p.id] = { p: 0, I: 0, F: 0 }; });
      h += '<div><h4>' + tit + ' · adunanze</h4><table><tr><th></th><th class="n">Prima</th><th class="n">Infra</th><th class="n">Fine s.</th><th class="n">Totale</th></tr>' + Object.keys(per).sort((a, b) => nomePers(D, a).localeCompare(nomePers(D, b), 'it')).map((id) => { const o = per[id], p = pers(id); return '<tr><td>' + nm(id) + (p ? '<small>' + esc(p.gruppo || '') + '</small>' : '') + '</td><td class="n">' + o.p + '</td><td class="n">' + o.I + '</td><td class="n">' + o.F + '</td><td class="n"><b>' + (o.p + o.I + o.F) + '</b></td></tr>'; }).join('') + '</table></div>';
    });
    return h + '</div></div><div class="rg"><button class="btn" data-pt="applica" style="background:#A86F00;border-color:#A86F00">Applica a ' + N.length + ' settimane</button><span class="rp-aiuto" style="margin:0">Dopo puoi sempre ritoccare ogni settimana a mano.</span></div></div>';
  }
  /** Manda al server solo i campi che cambiano (le note e la pulizia generale restano com'erano). */
  function applica(righe, imp, messaggio) {
    return P.srv('pu_applica', U.anno, righe, imp || null).then((x) => { U.d.righe = x.righe; U.d.imp = x.imp; const l = U.tz && U.tz.dal; U.tz = null; if (U.pub && U.pub.pubblicato) U.pub.cambiato = true; rd(); P.toast(messaggio);
      const q = l && document.querySelector('.pu-t [data-l="' + l + '"]'); if (q) q.scrollIntoView({ block: 'center' }); });
  }
  P.app.addEventListener('click', (ev) => {
    if (S.vista !== 'pulizie') return;
    const u = ev.target.closest('[data-pt]'); if (!u || u.tagName === 'SELECT' || u.tagName === 'INPUT') return;
    const k = u.dataset.pt, v = u.dataset.v, T = U.tz;
    if (k === 'apri') { if (T) U.tz = null; else apriPannello(); return rd(); }
    if (!T) return;
    if (k === 'chiudi') { U.tz = null; return rd(); }
    if (k === 'calcola' || k === 'altra') {
      if (k === 'altra') T.seme = Math.floor(Math.random() * 1e6) + 1;
      u.disabled = true; u.textContent = 'Calcolo…';
      return setTimeout(() => { try { calcola(); } catch (e) { T.ris = null; P.toast(e.message, true); } rd(); }, 30);
    }
    if (k === 'applica') {
      const out = {}, R = T.ris;
      R.nuove.forEach((l) => { const e = R.righe[l] || {}, o = out[l] = {}; ['g', 'g2', 'c', 'cI', 'cF', 'r', 'rI', 'rF'].forEach((f) => { o[f] = e[f] || ''; }); });
      if (!confirm('Applico la turnazione a ' + R.nuove.length + ' settimane? ' + (T.faiG ? 'I gruppi che c\'erano in quelle settimane vengono sostituiti.' : 'Cambiano solo i coordinatori.'))) return;
      u.disabled = true; u.textContent = 'Salvo…';
      return applica(out, T.faiG ? { quanti: T.quanti, gruppi: R.gruppi } : null, 'Turnazione salvata').catch((e) => { u.disabled = false; u.textContent = 'Riprova'; P.toast(e.message, true); });
    }
    if (k === 'agosto') {
      const out = {}, W = agostoDaFare();
      W.forEach((w) => { out[w.lunedi] = { g: TUTTI, g2: '', c: '', cI: '', cF: '', r: '', rI: '', rF: '' }; });
      if (!confirm('Dal ' + dm(W[0].lunedi) + ' al ' + dm(W[W.length - 1].al) + ' scrivo «' + TUTTI + '» al posto dei gruppi? Gli altri mesi restano come sono.')) return;
      u.disabled = true;
      return applica(out, null, 'Agosto: tutta la congregazione').catch((e) => { u.disabled = false; P.toast(e.message, true); });
    }
    if (k === 'rinomina') {
      const da = document.getElementById('puDa').value, a = document.getElementById('puA').value.trim(), out = {};
      if (!a || min(a) === min(da)) return P.toast('Scrivi il nuovo nome', true);
      U.d.settimane.forEach((w) => { if (w.al < U.d.oggi) return; const e = U.d.righe[w.lunedi] || {}, o = {}; ['g', 'g2', 'gg'].forEach((f) => { if (min(e[f]) === min(da)) o[f] = a; }); if (Object.keys(o).length) out[w.lunedi] = o; });
      if (Object.keys(out).some((l) => { const e = Object.assign({}, U.d.righe[l], out[l]); return e.g2 && min(e.g) === min(e.g2); })) return P.toast('«' + a + '» è già un altro gruppo della turnazione', true);
      if (!confirm('«' + da + '» diventa «' + a + '» in ' + Object.keys(out).length + ' settimane?')) return;
      u.disabled = true;
      const imp = U.d.imp ? { quanti: U.d.imp.quanti, gruppi: U.d.imp.gruppi.map((g) => (min(g) === min(da) ? a : g)) } : null;
      return applica(out, imp, 'Nome cambiato').catch((e) => { u.disabled = false; P.toast(e.message, true); });
    }
    T.ris = null; // ogni scelta diversa toglie l'anteprima vecchia
    if (k === 'modo') { T.faiG = v === 'g'; T.faiC = !T.faiG; T.faiR = false; }
    if (k === 'bim') T.bim = v;
    if (k === 'quanti') { T.quanti = Number(v); if (T.quanti === 2) T.faiR = false; }
    if (k === 'su') { const i = Number(v); T.gruppi.splice(i - 1, 0, T.gruppi.splice(i, 1)[0]); }
    if (k === 'due') T.due = !!v;
    if (k === 'via') T.gruppi.splice(Number(v), 1);
    if (k === 'piu') T.gruppi.push('');
    if (k === 'anag') T.gruppi = ordineCalendario(T.dal);
    if (k === 'chip') T.esclusi[v] = !T.esclusi[v];
    rd();
    if (k === 'piu') { const x = document.querySelectorAll('#puTz [data-pt="nome"]'); if (x.length) x[x.length - 1].focus(); }
  });
  P.app.addEventListener('change', (ev) => {
    const u = ev.target.closest('[data-pt]'), T = U.tz; if (S.vista !== 'pulizie' || !u || !T) return;
    const k = u.dataset.pt, v = u.dataset.v;
    if (k === 'nome') { T.gruppi[Number(v)] = u.value.trim(); if (T.ris) { T.ris = null; setTimeout(rd, 200); } return; } // senza anteprima non ridisegno: la tastiera del telefono resta aperta
    if (k === 'spunta') T[v] = u.checked;
    if (k === 'campo') { T[v] = u.value; if (T.al < T.dal) T.al = T.dal; }
    T.ris = null; rd();
  });

  P.app.addEventListener('click', (e) => {
    if (S.vista !== 'pulizie') return;
    const u = e.target.closest('[data-pu]');
    if (!u || u.tagName === 'SELECT' || u.tagName === 'INPUT') return;
    const k = u.dataset.pu;
    if (k === 'anno') { U.anno += Number(u.dataset.v); U.d = null; U.tz = null; return P.disegna(); }
    if (k === 'foglio') { U.foglio = !U.foglio; return P.disegna(); }
    if (k === 'pdf') {
      // PDF diretto (niente finestra di stampa: niente link del portale a piè di pagina)
      const el = document.querySelector('#puScale .pgm-print');
      if (!el) return;
      P.toast('Preparo il PDF…');
      return (window.PdfPortale ? Promise.resolve() : P.carica('pdf.js')).then(() => window.PdfPortale.salva([el], 'Programma pulizie ' + U.anno + '-' + (U.anno + 1)))
        .catch((e) => P.toast('PDF non riuscito: ' + e.message, true));
    }
    if (k === 'pubblica') {
      if (!confirm('Pubblico in bacheca il programma pulizie ' + U.anno + '/' + (U.anno + 1) + ' così com\'è adesso?')) return;
      u.disabled = true;
      return P.srv('pubblica', 'pulizie', U.anno + '-09').then((x) => { U.pub = x; P.toast('Pubblicato in bacheca'); rd(); }).catch((err) => { u.disabled = false; P.toast(err.message, true); });
    }
  });
  P.app.addEventListener('change', (e) => {
    if (S.vista !== 'pulizie') return;
    const u = e.target.closest('[data-pu]');
    if (!u) return;
    const k = u.dataset.pu, l = u.dataset.l, c = u.dataset.c;
    if (k === 'f') { const p = imposta(l, c, u.value.trim()); if (c === 'g' || c === 'g2' || c === 'gg') p.then(rd); return p; }
    if (k === 'txt') return persona(l, c, u.value.trim() ? 'txt:' + u.value.trim() : '').then(() => { delete U.scrivi[l + c]; });
    if (k === 'p') { if (u.value === '@scrivi') { U.scrivi[l + c] = true; return rd(); } return persona(l, c, u.value).then(rd); }
  });
})();
