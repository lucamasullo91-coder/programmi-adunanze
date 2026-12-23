/* Foglio A4 delle comitive: lo stesso di Congregation Manager (src/components/programmi/Foglio.tsx, CartaComitive),
 * stesso markup e stesse classi, con il CSS di CM (foglio-comitive.css, tutto sotto .cm4).
 * Versioni: generale (chi = ''), tabella informazioni (chi = '@sala', senza i conduttori della domenica), personale (chi = id).
 * Impaginazione «schede» o «tabella», margini, caratteri per zona e per riquadro, orario/luogo per comitiva, piè di pagina. */
(function () {
  'use strict';
  const P = window.PC, esc = P.esc;
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const MESI3 = MESI.map((m) => m.slice(0, 3));
  const GIORNI = ['', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
  const GG = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
  const SALA = '@sala';
  const MARGINI = { standard: { label: 'Standard', pad: '28px 42px 18px' }, stretti: { label: 'Stretti', pad: '18px 24px 12px' }, ampi: { label: 'Ampi', pad: '48px 64px 32px' } };
  const ZONE = [['globale', 'Tutto il foglio'], ['testata', 'Testata e orari'], ['giorni', 'Giorni e settimane'], ['nomi', 'Nomi dei conduttori'], ['orario', 'Orario e luogo'], ['note', 'Note e piè di pagina']];
  const PARTI_PIEDE = [['titolo', 'A sinistra', 'Programma per le adunanze di servizio'], ['sotto', 'Accanto (mese)', '{mese}'], ['centro', 'Al centro', 'Sorv. del servizio {sorvegliante} · Assistenti {assistenti}'], ['codice', 'A destra (codice)', 'es. nptfsmpropgm{aamm}-I']];
  const MIN_SCALA = 0.7, MAX_SCALA = 1.5;

  const day = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
  const giornoSigla = (iso) => GG[day(iso).dow] || '';
  const ora = (t) => (t ? String(t).slice(0, 5) : '');
  const titolo = (s) => String(s || '').toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase()).replace(/ (Del|Della|Dei|Degli|Delle|Di|Da|E|Al|Alla|In) /g, (m) => m.toLowerCase());
  const settimanaLabel = (lunedi) => {
    const a = day(lunedi), f = new Date(Date.UTC(a.y, a.m - 1, a.d + 6)), b = { d: f.getUTCDate(), m: f.getUTCMonth() + 1 };
    return a.m === b.m ? a.d + '–' + b.d + ' ' + MESI[a.m - 1] : a.d + ' ' + MESI[a.m - 1] + ' – ' + b.d + ' ' + MESI[b.m - 1];
  };
  const codice = (mese, tipo) => 'dspgm' + mese.slice(2, 4) + mese.slice(5, 7) + '-' + tipo;
  const clamp = (n) => Math.min(MAX_SCALA, Math.max(MIN_SCALA, Number.isFinite(n) ? n : 1));

  /** Le etichette di una comitiva fissa (es. Zoom): riquadrino con i colori scelti nel Calendario, sotto il luogo. */
  const etq = (xs) => (xs || []).map((e) => '<em class="etq" style="background:' + esc(e.sfondo) + ';color:' + esc(e.testo) + '">' + esc(e.nome) + '</em>').join('');
  /* ── layout (lib/layout-comitive.ts) ── */
  function leggiLayout(imp) {
    const l = imp && imp.layout;
    if (!l || typeof l !== 'object') return {};
    return { caratteri: l.caratteri || {}, meta: l.meta || {}, testo: l.testo || {}, riquadri: l.riquadri || {}, predefinito: l.predefinito };
  }
  const scala = (l, z) => Math.round(clamp((l.caratteri || {}).globale || 1) * clamp((l.caratteri || {})[z] || 1) * 1000) / 1000;
  const stileScale = (l) => ['testata', 'giorni', 'nomi', 'orario', 'note'].map((z) => '--z-' + z + ':' + scala(l, z)).join(';');
  function stileRiquadro(l, chiave) {
    const k = chiave ? (l.riquadri || {})[chiave] : undefined;
    if (!k || k === 1) return '';
    const r = clamp(k);
    return ' style="' + ['testata', 'giorni', 'nomi', 'orario', 'note'].map((z) => '--z-' + z + ':' + Math.round(scala(l, z) * r * 1000) / 1000).join(';') + '"';
  }
  function rigaMeta(l, id, o) {
    const modo = (l.meta || {})[id] || 'auto';
    const parti = (a, b) => [a ? (o.ora && 'ore ' + o.ora) : '', b ? o.luogo : ''].filter(Boolean).join(' · ') || null;
    switch (modo) {
      case 'nascondi': return null;
      case 'testo': return (((l.testo || {})[id]) || '').trim() || null;
      case 'ora': return parti(true, false);
      case 'luogo': return parti(false, true);
      case 'ora_luogo': return parti(true, true);
      default: { if (o.standard) return null; const p = l.predefinito || 'ora_luogo'; return parti(p !== 'luogo', p !== 'ora'); }
    }
  }
  /** Le comitive di una settimana sotto le colonne della testata (stesso giorno, ora e luogo; poi stesso giorno). */
  function disponiSettimana(uscite, colonne) {
    const celle = colonne.map(() => []), extra = [], libere = [];
    const ord = uscite.slice().sort((a, b) => (a.data + (a.ora || '')).localeCompare(b.data + (b.ora || '')));
    ord.forEach((u) => {
      const i = colonne.findIndex((o) => day(u.data).dow === o.giorno % 7 && ora(u.ora) === ora(o.ora) && u.luogo_id === o.luogo);
      if (i >= 0 && celle[i].length === 0) celle[i].push(u); else libere.push(u);
    });
    libere.forEach((u) => {
      const stesso = colonne.map((o, i) => [o, i]).filter(([o]) => day(u.data).dow === o.giorno % 7);
      if (!stesso.length) { extra.push(u); return; }
      const vuota = stesso.find(([, i]) => celle[i].length === 0), i = vuota ? vuota[1] : stesso[0][1];
      celle[i].push(u); celle[i].sort((a, b) => (a.ora || '').localeCompare(b.ora || ''));
    });
    return { celle, extra };
  }
  /* ── domeniche (lib/domeniche.ts) ── */
  /* Un riquadro per formazione (gli stessi gruppi insieme). Ora e luogo del riquadro sono quelli più frequenti;
   * una domenica con ora o luogo diversi lo dice sulla sua riga; un luogo mancante non crea un riquadro nuovo. */
  function formazioni(slots, tutti) {
    const pos = (g) => { const i = tutti.indexOf(g); return i < 0 ? 999 : i; };
    const per = new Map();
    slots.forEach((s) => {
      const g = s.gruppi.slice().sort((a, b) => pos(a) - pos(b));
      const k = g.join(','); // un riquadro per formazione; il giorno del riquadro è quello più frequente, gli altri si vedono nella data
      if (!per.has(k)) per.set(k, { chiave: k, gruppi: g, dow: 0, ora: '', luogo: '', righe: [] });
      per.get(k).righe.push({ data: s.data, ora: s.ora || '', luogo: s.luogo || '', conduttore: s.conduttore || '', esterno: s.esterno || '', visita: !!s.visita });
    });
    const piuFrequente = (xs) => { const n = new Map(); xs.filter(Boolean).forEach((x) => n.set(x, (n.get(x) || 0) + 1)); let best = '', c = 0; n.forEach((v, x) => { if (v > c) { best = x; c = v; } }); return best; };
    per.forEach((f) => {
      f.righe.sort((a, b) => a.data.localeCompare(b.data));
      f.dow = Number(piuFrequente(f.righe.map((r) => String(day(r.data).dow))) || 0);
      f.ora = piuFrequente(f.righe.map((r) => r.ora));
      f.luogo = piuFrequente(f.righe.map((r) => r.luogo));
      f.righe.forEach((r) => { r.diversa = [r.ora && r.ora !== f.ora ? 'ore ' + r.ora : '', r.luogo && r.luogo !== f.luogo ? r.luogo : ''].filter(Boolean).join(' · '); });
    });
    // in ordine alfabetico del primo gruppo (Agnello-Ciotola, Colasante, Guerrazzi-Sodano, Muto…)
    return [...per.values()].sort((a, b) => String(a.gruppi[0]).localeCompare(String(b.gruppi[0]), 'it') || ((a.dow || 7) - (b.dow || 7)) || a.ora.localeCompare(b.ora));
  }
  const titoloFormazione = (gruppi, tutti) => (tutti.length > 1 && gruppi.length === tutti.length ? 'Tutti i gruppi' : gruppi.join(' - '));
  const etichettaGruppi = (ids, tutti) => {
    if (tutti.length > 1 && ids.length === tutti.length && tutti.every((g) => ids.indexOf(g) >= 0)) return 'Tutti i gruppi';
    return ids.length === 1 ? 'Gruppo ' + ids[0] : 'Gruppi ' + ids.slice(0, -1).join(', ') + ' e ' + ids[ids.length - 1];
  };
  function coppiaDellaDomenica(gruppi, n) {
    if (gruppi.length <= 2) return gruppi.slice();
    const c = []; for (let i = 0; i < gruppi.length; i += 2) c.push(gruppi.slice(i, i + 2));
    return c[n % c.length];
  }
  /* ── piè di pagina (lib/piede-comitive.ts) ── */
  const visibile = (p, k) => !(p.nascosti || []).includes(k);
  /** La sigla del foglio segue il mese: {aamm} diventa anno e mese (gennaio 2027 → 2701); in una sigla scritta a mano le 4 cifre
   *  prima del trattino finale (es. «…2612-I», «…26.12-I») si aggiornano da sole, con lo stesso separatore. */
  const siglaMese = (t, aamm) => t.replace(/\{aamm\}/g, aamm).replace(/(\d{2})([./]?)(\d{2})(?=-[A-Za-z]{1,3}$)/, (m, a, sep) => aamm.slice(0, 2) + sep + aamm.slice(2));
  const testoPiede = (p, k, d) => { let t = p[k]; if (!t) return null; if (k === 'codice') t = siglaMese(t, d.aamm); return t.replace(/\{mese\}/g, d.mese).replace(/\{sorvegliante\}/g, d.sorvegliante || '').replace(/\{assistenti\}/g, d.assistenti || '').replace(/\s{2,}/g, ' ').trim(); };

  /** Dai dati del portale alla forma del foglio di CM. */
  function modello(D) {
    const st = D.stato || {}, F = D.foglio || {};
    const nasc = st.nascoste || {}, ass = st.assegnati || {};
    const persone = new Map();
    (F.fratelli || []).forEach((p) => persone.set(p.id, { nome: p.nome, cognome: p.cognome }));
    (D.conduttori || []).forEach((p) => persone.set(p.id, { nome: p.nome, cognome: p.cognome }));
    const uscite = [];
    D.settimane.forEach((w) => (w.comitive || []).forEach((c) => {
      if (nasc[c.k]) return;
      uscite.push({ id: c.k, settimana_id: w.lunedi, data: c.data, ora: c.ora, luogo_id: c.luogo, conduttore_id: ass[c.k] || null, annullata: !!c.annullata, nota: c.motivo || '', notaPortale: (st.note || {})[c.k] || '' });
    }));
    const settimane = D.settimane.map((w) => ({ id: w.lunedi, lunedi: w.lunedi, nota: w.speciale ? w.speciale.nome : '' }));
    const slots = (F.domeniche || []).filter((r) => !r.nascosta && (r.gruppi || []).length).map((r) => ({ chiave: r.id, data: r.data, ora: ora(r.ora), luogo: r.luogo, conduttore: r.conduttore, esterno: r.esterno, gruppi: r.gruppi, visita: false }));
    return { st, imp: st.impostazioni || {}, persone, uscite, settimane, colonne: (F.colonne || []).slice().sort((a, b) => a.giorno - b.giorno || ora(a.ora).padStart(5, '0').localeCompare(ora(b.ora).padStart(5, '0'))),
      gruppi: F.gruppi || [], slots, piede: F.piede || {}, servizio: F.servizio || null, cong: F.cong || 'Napoli Pianura Trencia', mese: D.mese };
  }
  /** I fratelli che conducono almeno una comitiva del mese (per le versioni personali). */
  function conduttoriComitive(D) {
    const M = modello(D), ids = new Set();
    M.uscite.forEach((u) => { if (u.conduttore_id && !u.annullata) ids.add(u.conduttore_id); });
    M.slots.forEach((s) => { if (s.conduttore) ids.add(s.conduttore); });
    return [...ids].map((id) => Object.assign({ id }, M.persone.get(id) || { nome: '', cognome: id })).sort((a, b) => (a.cognome + a.nome).localeCompare(b.cognome + b.nome, 'it'));
  }

  /* ── Foglio 2027 (impaginazione «schede»): settimana tipo in testata; ogni settimana le comitive di congregazione (oro) e sotto,
   *  dopo la riga «Comitive dei gruppi di servizio», quelle dei gruppi (viola), riquadri tutti uguali sulle stesse colonne.
   *  Generale (nominati): gruppi in ordine di data con il conduttore. Tabella informazioni: gruppi sempre nello stesso ordine,
   *  i gruppi in grande al posto del conduttore. Personale: «Quando sono in programma» accanto al titolo e le sue comitive in giallo. ── */
  const ICONE = {
    video: '<svg width="15" height="15" viewBox="0 -2.5 15 15" aria-hidden="true"><rect x="0.6" y="0.6" width="9.8" height="8.8" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M11 3.6 14.4 1.6v6.8L11 6.4z" fill="currentColor"/></svg>',
    info: '<svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><circle cx="7.5" cy="7.5" r="6.6" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7.5" cy="4.5" r="1" fill="currentColor"/><path d="M7.5 6.7v4.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
  const nota27 = (testo, icona) => '<div class="z">' + (ICONE[icona] || '') + '<span>' + esc(testo) + '</span></div>';
  /** Impaginazione del foglio: «riquadri» (congregazione sopra, sotto un riquadro per gruppo; predefinita dal 2027),
   *  «gruppiSett» (congregazione sopra, gruppi settimana per settimana), «settimane» (ogni settimana congregazione e gruppi insieme). */
  const IMPAGINAZIONI = [['riquadri', 'Congregazione sopra · un riquadro per gruppo'], ['gruppiSett', 'Congregazione sopra · gruppi per settimana'], ['settimane', 'Settimana per settimana']];
  function impaginazione(imp, mese) {
    imp = imp || {};
    if (['riquadri', 'gruppiSett', 'settimane'].indexOf(imp.impaginazione) >= 0) return imp.impaginazione;
    if (imp.ordine === 'tipo') return imp.gruppiVista === 'gruppo' ? 'riquadri' : 'gruppiSett';
    return String(mese || '') >= '2027-01' ? 'riquadri' : 'settimane';
  }
  function carta27(D, chi, margini) {
    const M = modello(D), sala = chi === SALA, io = sala ? '' : chi || '';
    const impag = impaginazione(M.imp, M.mese), perTipo = impag !== 'settimane', perGruppo = impag === 'riquadri';
    const imp = M.imp, piede = M.piede, nomeM = MESI[+M.mese.slice(5, 7) - 1];
    const sv = M.servizio || {};
    const datiPiede = { mese: titolo(nomeM) + ' ' + M.mese.slice(0, 4), aamm: M.mese.slice(2, 4) + M.mese.slice(5, 7), sorvegliante: sv.sorvegliante || imp.sorvegliante, assistenti: sv.sorvegliante ? sv.assistenti : imp.assistenti };
    const colonne = M.colonne, nc = Math.max(1, colonne.length), gruppiIds = M.gruppi, nW = M.settimane.length;
    const layout = leggiLayout(imp);
    const slotStd = (u) => colonne.some((o) => day(u.data).dow === o.giorno % 7 && ora(u.ora) === ora(o.ora) && u.luogo_id === o.luogo);
    const meta = (u) => rigaMeta(layout, u.id, { ora: ora(u.ora), luogo: titolo(u.luogo_id), standard: slotStd(u) }) || (u.notaPortale && !(layout.meta || {})[u.id] ? u.notaPortale : null);
    const nomeDiviso = (id, esterno) => {
      if (id) { const q = M.persone.get(id); if (q) return [q.nome, q.cognome]; }
      const v = String(esterno || '').trim().split(/\s+/).filter(Boolean);
      return v.length > 1 ? [v[0], v.slice(1).join(' ')] : ['', v[0] || ''];
    };
    const nome = (id, est) => { const [fn, ln] = nomeDiviso(id, est); return ln ? '<span class="nm"><span class="fn">' + esc(fn) + '</span> <span class="ln">' + esc(ln) + '</span></span>' : '<span class="nm da">Da comunicare</span>'; };
    const dq = (data) => { const x = day(data); return '<div class="dq"><small>' + giornoSigla(data) + '</small><b>' + x.d + '</b></div>'; };
    const fine = (lun) => { const a = day(lun); return new Date(Date.UTC(a.y, a.m - 1, a.d + 6)).toISOString().slice(0, 10); };
    const gruppiTesto = (g) => g.map(esc).join(' + ');
    const luogoCol = (u) => { const o = colonne.find((x) => day(u.data).dow === x.giorno % 7 && ora(u.ora) === ora(x.ora)); return u.luogo_id || (o ? o.luogo : ''); };
    // le mie comitive
    const mie = io ? M.uscite.filter((u) => u.conduttore_id === io && !u.annullata).map((u) => ({ data: u.data, ora: ora(u.ora), g: '', luogo: luogoCol(u), cong: true }))
      .concat(M.slots.filter((s) => s.conduttore === io).map((s) => ({ data: s.data, ora: s.ora, g: gruppiTesto(s.gruppi), luogo: s.luogo })))
      .sort((a, b) => (a.data + ora(a.ora).padStart(5, '0')).localeCompare(b.data + ora(b.ora).padStart(5, '0'))) : [];
    const [cf, cl] = io ? nomeDiviso(io) : ['', ''];
    let h = '<article class="pgm c27 pgm-print' + (nW >= 5 ? ' w5' : '') + (io ? ' pers' : '') + (perTipo ? ' tp' : '') + '" style="padding:' + (!margini || margini === 'standard' ? '20px 40px 14px' : (MARGINI[margini] || MARGINI.standard).pad) + '">';
    const tit = '<div class="ti"><div class="cong">' + esc(M.cong) + '</div><div class="gold"></div><div class="kick">Programma per le</div><h1>Adunanze di servizio</h1><div class="mese">' + nomeM.toUpperCase() + ' ' + M.mese.slice(0, 4) + '</div></div>';
    if (io) {
      h += '<header class="hio">' + tit + '<aside class="mio"><div class="mh"><span>Quando sono in programma</span><span>' + mie.length + ' ' + (mie.length === 1 ? 'comitiva' : 'comitive') + '</span></div><div class="mn">' + esc(cf) + ' <b>' + esc(cl) + '</b></div><div class="ml">' +
        (mie.length ? mie.map((x) => '<div class="mt' + (x.cong ? '' : ' g') + '">' + dq(x.data) + '<div class="x"><b class="o">' + esc(x.ora) + '</b><span class="gq">' + (x.g || 'Congregazione') + '</span><span class="lq">' + esc(x.luogo ? titolo(x.luogo) : 'Luogo comunicato di volta in volta') + '</span></div></div>').join('')
          : '<div class="vuoto">Questo mese non sei in programma.</div>') + '</div></aside></header>';
    } else h += '<header>' + tit + '</header>';
    // settimana tipo
    h += '<section class="ttipo"><div class="tlab">' + (perTipo ? '<span>Comitive di congregazione</span>' : 'Comitive di congregazione · ogni settimana') + '</div><div class="trow" style="grid-template-columns:repeat(' + nc + ',minmax(0,1fr))">' +
      colonne.map((o) => '<div class="tq"><div class="d">' + GIORNI[o.giorno] + '</div><div class="b"><span class="o">' + esc(ora(o.ora)) + '</span></div>' +
        (o.luogo ? '<div class="lg"><span>' + esc(titolo(o.luogo)) + '</span></div>' : '<div class="lg">' + ICONE.info + '<span>Luogo comunicato di volta in volta</span></div>') +
        (o.etichette || []).map((e) => nota27(e.nome, e.icona)).join('') + '</div>').join('') + '</div></section><div class="body">';
    const grid = '" style="grid-template-columns:repeat(' + nc + ',minmax(0,1fr))">';
    const congW = [], grW = [];
    M.settimane.forEach((s, w) => {
      const us = M.uscite.filter((u) => u.settimana_id === s.id);
      const { celle, extra } = disponiSettimana(us, colonne);
      const prima = celle.map((c) => c[0] || null), altre = celle.reduce((a, c) => a.concat(c.slice(1)), []).concat(extra);
      const card = (u) => {
        if (!u) return '<div class="cc vuota" aria-hidden="true"></div>';
        const m = meta(u), me = !!io && u.conduttore_id === io && !u.annullata;
        return '<div class="cc' + (me ? ' me' : '') + (u.annullata ? ' off' : '') + '"' + stileRiquadro(layout, u.id) + '>' + dq(u.data) + '<div class="who">' +
          (u.annullata ? (u.nota ? '<span class="mt">' + esc(u.nota) + '</span>' : '') + '<span class="nm da">Non si tiene</span>' : (m ? '<span class="mt">' + esc(m) + '</span>' : '') + nome(u.conduttore_id)) + '</div></div>';
      };
      const testa = (cls) => '<h2' + (cls ? ' class="' + cls + '"' : '') + '><b>' + (w + 1) + 'ª settimana</b><i>|</i><span>' + settimanaLabel(s.lunedi) + '</span>' + (s.nota ? '<em class="sp">' + esc(s.nota) + '</em>' : '') + '</h2>';
      let hc = '<div class="cg' + grid + prima.map(card).join('') + altre.map(card).join('') + '</div>', hg = '';
      let gs = M.slots.filter((x) => x.data >= s.lunedi && x.data <= fine(s.lunedi));
      if (gs.length) {
        gs = sala ? gs.slice().sort((a, b) => gruppiIds.indexOf(a.gruppi[0]) - gruppiIds.indexOf(b.gruppi[0]) || a.data.localeCompare(b.data))
          : gs.slice().sort((a, b) => (a.data + ora(a.ora).padStart(5, '0')).localeCompare(b.data + ora(b.ora).padStart(5, '0')));
        hg = '<div class="cg gx' + grid + gs.map((x) => {
          const me = !!io && x.conduttore === io, ol = esc(ora(x.ora)) + (x.luogo ? ' · ' + esc(titolo(x.luogo)) : '');
          return '<div class="cc gc' + (me ? ' me' : '') + '"' + stileRiquadro(layout, x.chiave) + '>' + dq(x.data) + '<div class="who">' +
            (sala ? '<span class="mt">' + ol + '</span><span class="gs">' + gruppiTesto(x.gruppi) + '</span>'
              : '<span class="grp">' + gruppiTesto(x.gruppi) + '</span><span class="mt">' + ol + '</span>' + nome(x.conduttore, x.esterno)) + '</div></div>';
        }).join('') + '</div>';
      }
      if (perTipo) { congW.push('<section class="wk">' + testa('') + hc + '</section>'); if (hg) grW.push('<section class="wk wg">' + testa('pl') + hg + '</section>'); }
      else h += '<section class="wk">' + testa('') + hc + (hg ? '<div class="gh">Comitive dei gruppi di servizio</div>' + hg : '') + '</section>';
    });
    // ordine «per tipo»: sopra tutte le settimane della congregazione, sotto tutte quelle dei gruppi
    // gruppi «per gruppo»: un riquadro per gruppo (ora e luogo di solito, poi le date); per i nominati accanto a ogni data chi conduce
    const riquadriGruppi = () => {
      const slots = M.slots.slice().sort((a, b) => (a.data + ora(a.ora).padStart(5, '0')).localeCompare(b.data + ora(b.ora).padStart(5, '0')));
      const ids = gruppiIds.filter((g) => slots.some((x) => x.gruppi.indexOf(g) >= 0));
      const piuSpesso = (xs) => { const n = {}; let m = '', k = 0; xs.forEach((v) => { n[v] = (n[v] || 0) + 1; if (n[v] > k) { k = n[v]; m = v; } }); return m; };
      return '<div class="gsez"><span>Comitive dei gruppi di servizio</span></div><div class="gbx" style="grid-template-columns:repeat(' + Math.min(ids.length, nc > 1 ? nc : 3) + ',minmax(0,1fr))">' + ids.map((g) => {
        const mie = slots.filter((x) => x.gruppi.indexOf(g) >= 0);
        const o0 = piuSpesso(mie.map((x) => ora(x.ora))), l0 = piuSpesso(mie.map((x) => x.luogo || ''));
        const g0 = piuSpesso(mie.map((x) => String(day(x.data).dow)));
        const diverso = (x) => { const v = []; if (ora(x.ora) !== o0) v.push('ore ' + ora(x.ora)); if ((x.luogo || '') !== l0) v.push(x.luogo ? titolo(x.luogo) : 'luogo da comunicare'); return v.join(' · '); };
        const con = (x) => { const a = x.gruppi.filter((y) => y !== g); return a.length ? 'con ' + a.map(esc).join(' + ') : ''; };
        let r = '<div class="gb"><div class="gbh"><span>' + esc(g) + '</span></div><div class="gbt"><b>' + esc(o0) + '</b><span>' + esc(l0 ? titolo(l0) : 'Luogo da comunicare') + '</span></div>';
        if (sala) {
          r += '<div class="gbd">' + mie.map((x) => '<div class="dq' + (diverso(x) || con(x) ? ' seg' : '') + '"><small>' + giornoSigla(x.data) + '</small><b>' + day(x.data).d + '</b></div>').join('') + '</div>';
          const note = mie.filter((x) => diverso(x) || con(x));
          if (note.length) r += '<div class="gbn">' + note.map((x) => '<div><b>' + giornoSigla(x.data) + ' ' + day(x.data).d + '</b> ' + [esc(diverso(x)), con(x)].filter(Boolean).join(' · ') + '</div>').join('') + '</div>';
        } else {
          r += '<div class="gbl">' + mie.map((x) => {
            const me = !!io && x.conduttore === io, extra = [esc(diverso(x)), con(x)].filter(Boolean).join(' · ');
            return '<div class="gr' + (me ? ' me' : '') + '">' + dq(x.data) + '<div class="who">' + (extra ? '<span class="mt">' + extra + '</span>' : '') + nome(x.conduttore, x.esterno) + '</div></div>';
          }).join('') + '</div>';
        }
        return r + '</div>';
      }).join('') + '</div>';
    };
    if (perTipo) h += congW.join('') + (!M.slots.length ? '' : perGruppo ? riquadriGruppi() : '<div class="gsez"><span>Comitive dei gruppi di servizio</span></div>' + grW.join(''));
    h += '</div><footer class="pgm-foot cfoot"><span>' +
      (visibile(piede, 'titolo') ? '<b>' + esc(testoPiede(piede, 'titolo', datiPiede) || 'Programma per le adunanze di servizio') + '</b>' : '') +
      (visibile(piede, 'sotto') ? '<span>' + esc(testoPiede(piede, 'sotto', datiPiede) || datiPiede.mese) + '</span>' : '') + '</span><span class="sv">' +
      (!visibile(piede, 'centro') ? '' : testoPiede(piede, 'centro', datiPiede) != null ? esc(testoPiede(piede, 'centro', datiPiede)) :
        (datiPiede.sorvegliante ? 'Sorv. del servizio <b>' + esc(datiPiede.sorvegliante) + '</b>' : '') + (datiPiede.assistenti ? '<i>·</i>' + (datiPiede.assistenti.indexOf(',') >= 0 ? 'Assistenti' : 'Assistente') + ' <b>' + esc(datiPiede.assistenti) + '</b>' : '')) + '</span>' +
      (visibile(piede, 'codice') ? '<span class="code">' + esc(testoPiede(piede, 'codice', datiPiede) || codice(M.mese, 'C')) + '</span>' : '') + '</footer></article>';
    return h;
  }

  /** Il foglio A4. «schede» = foglio 2027 (carta27); «tabella» = la tabella di Congregation Manager. */
  function carta(D, chi, variante, margini) {
    if (variante !== 'tabella') return carta27(D, chi, margini);
    const M = modello(D), sala = chi === SALA, io = sala ? '' : chi || '';
    const imp = M.imp, piede = M.piede;
    const nomeM = MESI[+M.mese.slice(5, 7) - 1];
    // Sorvegliante del servizio e assistenti: da Ruoli e gruppi (una sola fonte); quelli scritti a mano nelle impostazioni solo se lì manca.
    const sv = M.servizio || {};
    const datiPiede = { mese: titolo(nomeM) + ' ' + M.mese.slice(0, 4), aamm: M.mese.slice(2, 4) + M.mese.slice(5, 7), sorvegliante: sv.sorvegliante || imp.sorvegliante, assistenti: sv.sorvegliante ? sv.assistenti : imp.assistenti };
    const colonne = M.colonne, gruppiIds = M.gruppi;
    const forme = formazioni(M.slots, gruppiIds);
    // Domenica: con una comitiva fissa della domenica nel Calendario è una colonna come le altre; altrimenti (es. visita del
    // sorvegliante) la comitiva di congregazione va accanto al titolo della sezione dei gruppi.
    const domCol = M.colonne.some((o) => o.giorno % 7 === 0);
    const domVisita = domCol ? [] : M.uscite.filter((u) => day(u.data).dow === 0 && !u.annullata);
    const nW = M.settimane.length;
    const nomeDiviso = (id, esterno) => {
      if (id) { const q = M.persone.get(id); if (q) return [q.nome, q.cognome]; }
      const v = String(esterno || '').trim().split(/\s+/).filter(Boolean);
      return v.length > 1 ? [v[0], v.slice(1).join(' ')] : ['', v[0] || ''];
    };
    const nomeIntero = (fn, ln) => (fn ? '<span class="fn">' + esc(fn) + '</span> ' : '') + '<b class="ln">' + esc(ln) + '</b>';
    const mie = io ? M.uscite.filter((u) => u.conduttore_id === io && !u.annullata).map((u) => ({ id: u.id, data: u.data, ora: ora(u.ora), luogo: u.luogo_id }))
      .concat(M.slots.filter((s) => s.conduttore === io).map((s) => ({ id: s.chiave, data: s.data, ora: s.ora, luogo: s.luogo, gruppi: titoloFormazione(s.gruppi, gruppiIds) })))
      .sort((a, b) => (a.data + ora(a.ora).padStart(5, '0')).localeCompare(b.data + ora(b.ora).padStart(5, '0'))) : [];
    const [cf, cl] = nomeDiviso(io);
    const slotStd = (u) => colonne.some((o) => day(u.data).dow === o.giorno % 7 && ora(u.ora) === ora(o.ora) && u.luogo_id === o.luogo);
    const layout = leggiLayout(imp);
    const meta = (u) => rigaMeta(layout, u.id, { ora: ora(u.ora), luogo: titolo(u.luogo_id), standard: slotStd(u) }) || (u.notaPortale && !(layout.meta || {})[u.id] ? u.notaPortale : null);
    const tag = (s) => (s.nota ? '<span class="wslot al-sx"><em class="wtag t-min">' + esc(s.nota) + '</em></span>' : '');
    const nc = Math.max(1, colonne.length);
    let h = '<article class="pgm com a4 lay pgm-print v-' + variante + (sala ? ' sala' : '') + (nW >= 5 ? ' w5' : '') + (nW <= 4 && !io ? ' roomy' : '') + '" style="padding:' + (MARGINI[margini] || MARGINI.standard).pad + ';' + stileScale(layout) + '">';
    h += '<header class="pgm-head"><div class="htop ' + (io ? '' : 'solo') + '" style="--nc:' + Math.max(4, colonne.length) + '"><div class="left">' +
      '<div class="cong">' + esc(M.cong) + '</div><div class="gold"></div><div class="kick">Programma per le</div><h1>Adunanze di servizio</h1><div class="mese">' + nomeM.toUpperCase() + ' ' + M.mese.slice(0, 4) + '</div></div>';
    if (io) {
      h += '<aside class="mioh"><div class="mh"><small>Quando sono in programma</small><span>' + mie.length + ' ' + (mie.length === 1 ? 'comitiva' : 'comitive') + '</span></div>' +
        '<div class="mn"><span class="fn">' + esc(cf) + '</span> <span class="ln">' + esc(cl) + '</span></div><div class="ml ' + (mie.length > 3 ? 'two' : '') + '">' +
        (mie.length ? mie.map((u) => { const d = day(u.data);
          return '<div class="mr ' + (d.dow === 0 ? 'dom' : '') + '"><div class="dq"><small>' + giornoSigla(u.data) + '</small><b>' + d.d + '</b></div><div><b>' + titolo(GIORNI[d.dow === 0 ? 7 : d.dow]) + ' ' + d.d + ' ' + MESI[d.m - 1] + '</b><span>ore ' + esc(u.ora) + (u.luogo ? ' · ' + esc(titolo(u.luogo)) : '') + (u.gruppi ? ' · ' + esc(u.gruppi) : '') + '</span></div></div>';
        }).join('') : '<div class="mr none">Questo mese non sei in programma.</div>') + '</div></aside>';
    }
    h += '</div><div class="orari c4" style="grid-template-columns:repeat(' + nc + ',1fr)">' + colonne.map((o) => '<div class="o n"><span>' + GIORNI[o.giorno] + '</span><b>' + esc(ora(o.ora)) + '</b>' + (o.luogo ? '<i>' + esc(titolo(o.luogo)) + '</i>' : '') + etq(o.etichette) + '</div>').join('') + '</div></header><div class="body">';
    if (variante === 'tabella') {
      h += '<table class="ctab"><colgroup><col class="cw">' + colonne.map(() => '<col>').join('') + '</colgroup><thead><tr><th></th>' + colonne.map((o) => '<th><b>' + GIORNI[o.giorno] + '</b></th>').join('') + '</tr></thead><tbody>';
      M.settimane.forEach((s, w) => {
        const us = M.uscite.filter((u) => u.settimana_id === s.id);
        if (s.nota) h += '<tr class="nt"><td></td><td colspan="' + colonne.length + '">' + tag(s) + '</td></tr>';
        h += '<tr><th class="wk"><b>' + (w + 1) + 'ª settimana</b><span>' + settimanaLabel(s.lunedi) + '</span></th>' + colonne.map((o) => {
          const u = us.find((q) => day(q.data).dow === o.giorno % 7 && ora(q.ora) === ora(o.ora) && q.luogo_id === o.luogo) || us.find((q) => day(q.data).dow === o.giorno % 7);
          if (!u) return '<td><span class="none">—</span></td>';
          const [fn, ln] = nomeDiviso(u.conduttore_id), me = !!io && u.conduttore_id === io;
          return '<td><div class="cc ' + (me ? 'me' : '') + ' ' + (u.annullata ? 'off' : '') + '"' + stileRiquadro(layout, u.id) + '><div class="dq"><small>' + giornoSigla(u.data) + '</small><b>' + day(u.data).d + '</b></div><div class="who">' +
            (u.annullata ? '<span class="none">' + esc(u.nota || 'Nessuna adunanza') + '</span>' : '<span class="fn">' + esc(fn) + '</span><span class="ln ' + (ln.length >= 10 ? 'long' : '') + '">' + esc(ln) + '</span>') + '</div></div></td>';
        }).join('') + '</tr>';
      });
      h += '</tbody></table>';
    } else {
      M.settimane.forEach((s, w) => {
        const us = M.uscite.filter((u) => u.settimana_id === s.id && (day(u.data).dow !== 0 || domCol));
        const { celle, extra } = disponiSettimana(us, colonne);
        const card = (gruppo) => {
          if (!gruppo.length) return '<div class="sc vuota" aria-hidden="true"></div>';
          const d = day(gruppo[0].data), multi = gruppo.length > 1, tuttiOff = gruppo.every((u) => u.annullata);
          const meMulti = gruppo.some((u) => !!io && u.conduttore_id === io && !u.annullata);
          return '<div class="sc ' + (multi ? 'multi cp' : '') + ' ' + (!multi && meMulti ? 'me' : '') + ' ' + (tuttiOff ? 'off' : '') + '"' + stileRiquadro(layout, gruppo[0].id) + '><div class="bd">' +
            '<div class="dq"><small>' + giornoSigla(gruppo[0].data) + '</small><b>' + d.d + '</b><small>' + MESI3[d.m - 1] + '</small></div><div class="' + (multi ? 'whos' : 'who') + '">' +
            gruppo.map((u) => {
              const [fn, ln] = nomeDiviso(u.conduttore_id), m = meta(u), me = !!io && u.conduttore_id === io && !u.annullata;
              const corpo = u.annullata ? '<span class="none">' + esc(u.nota || 'Nessuna adunanza') + '</span>' : '<span class="nm"><span class="fn">' + esc(fn) + '</span> <span class="ln">' + esc(ln) + '</span></span>';
              return multi ? '<div class="ent ' + (me ? 'me' : '') + '">' + (m ? '<span class="mt">' + esc(m) + '</span>' : '') + corpo + '</div>' : '<div class="one">' + (m ? '<span class="mt">' + esc(m) + '</span>' : '') + corpo + '</div>';
            }).join('') + '</div></div></div>';
        };
        h += '<section class="mwk"><h2><b>' + (w + 1) + 'ª settimana</b><i>|</i><span>' + settimanaLabel(s.lunedi) + '</span>' + tag(s) + '</h2>' +
          '<div class="mrow" style="grid-template-columns:repeat(' + nc + ',minmax(0,1fr))">' + celle.map((g) => card(g)).join('') + '</div>';
        if (extra.length) h += '<div class="mrow xtra" style="grid-template-columns:repeat(' + nc + ',minmax(0,1fr))">' + [...new Set(extra.map((u) => u.data))].map((dt) => card(extra.filter((u) => u.data === dt))).join('') + '</div>';
        h += '</section>';
      });
    }
    const visH = domVisita.map((u) => { const [fn, ln] = nomeDiviso(u.conduttore_id), d = day(u.data);
      return '<span class="dvis ' + (io && u.conduttore_id === io ? 'me' : '') + '"><span class="d"><small>DOM</small><b>' + d.d + '</b><small>' + MESI3[d.m - 1] + '</small></span><span class="t">ore ' + esc(ora(u.ora)) + (u.luogo_id ? ' · ' + esc(titolo(u.luogo_id)) : '') + '</span>' + (u.conduttore_id ? '<span class="n">' + nomeIntero(fn, ln) + '</span>' : '') + '</span>'; }).join('');
    // Comitive dei gruppi: se sono tutte di domenica la sezione si chiama «Domenica» come prima; se no ogni riquadro dice il giorno.
    const soloDom = forme.every((f) => f.dow === 0);
    const titoloSez = soloDom ? '<b>Domenica</b><i>|</i><span>Comitive dei gruppi di servizio</span>' : '<b>Comitive dei gruppi di servizio</b>';
    const quando = (f) => (soloDom ? '' : esc(GIORNI[f.dow || 7]) + ' · ') + 'ore ' + esc(f.ora);
    if (forme.length && sala) {
      /* Tabella informazioni: le comitive dei gruppi si tengono tutte le domeniche, quindi niente date. Per ogni formazione
       * gruppi, orario e luogo; le date solo se la formazione non vale per tutto il mese. In fondo, solo se ci sono,
       * le domeniche senza comitiva (tutti o alcuni gruppi), con il motivo della settimana (assemblea, congresso…). */
      const domeniche = M.settimane.map((s) => { const a = day(s.lunedi), f = new Date(Date.UTC(a.y, a.m - 1, a.d + 6)); return { data: f.toISOString().slice(0, 10), nota: s.nota }; });
      const conVisita = new Set(domVisita.map((u) => String(u.data).slice(0, 10)));
      const attivi = gruppiIds.filter((g) => M.slots.some((x) => x.gruppi.indexOf(g) >= 0 && day(x.data).dow === 0));
      const dataCorta = (iso) => { const d = day(iso); return d.d + ' ' + MESI3[d.m - 1]; };
      const elenco = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1] : xs[0] || '');
      const eccezioni = [], senzaNessuno = new Set();
      domeniche.forEach((dd) => {
        if (conVisita.has(dd.data)) return;
        const mancano = attivi.filter((g) => !M.slots.some((x) => x.data === dd.data && x.gruppi.indexOf(g) >= 0));
        if (!mancano.length) return;
        const d = day(dd.data), quando = 'Domenica ' + d.d + ' ' + MESI[d.m - 1];
        if (mancano.length === attivi.length) { senzaNessuno.add(dd.data); eccezioni.push(quando + ': nessuna comitiva' + (dd.nota ? ' (' + dd.nota.toLowerCase() + ')' : '')); }
        else eccezioni.push(quando + ': nessuna comitiva per ' + (mancano.length === 1 ? 'il gruppo ' : 'i gruppi ') + mancano.join(', ').toUpperCase() + (dd.nota ? ' (' + dd.nota.toLowerCase() + ')' : ''));
      });
      const valide = domeniche.map((x) => x.data).filter((x) => !conVisita.has(x) && !senzaNessuno.has(x));
      h += '<section class="mwk dom"><h2>' + titoloSez + visH + '</h2><div class="dform-row" style="grid-template-columns:repeat(' + Math.min(forme.length, colonne.length > 1 ? colonne.length : 4) + ',minmax(0,1fr))">' +
        forme.map((f) => {
          const date = f.righe.map((r) => r.data);
          // «Solo …» quando in qualche domenica questi gruppi stanno in un'altra formazione (se mancano del tutto lo dice la riga in fondo);
          // negli altri giorni quando la comitiva non c'è in tutte le settimane del mese.
          const fine = (lun) => { const a = day(lun); return new Date(Date.UTC(a.y, a.m - 1, a.d + 6)).toISOString().slice(0, 10); };
          const tutte = f.dow === 0 ? !valide.some((x) => date.indexOf(x) < 0 && M.slots.some((q) => q.data === x && q.gruppi.some((g) => f.gruppi.indexOf(g) >= 0)))
            : M.settimane.every((s) => date.some((x) => x >= s.lunedi && x <= fine(s.lunedi)));
          const diverse = f.righe.filter((r) => r.diversa).map((r) => dataCorta(r.data) + ': ' + r.diversa);
          return '<div class="dform"' + stileRiquadro(layout, f.chiave) + '><div class="hd"><b>' + esc(titoloFormazione(f.gruppi, gruppiIds)) + '</b><span>' + quando(f) + '</span>' + (f.luogo ? '<em>' + esc(titolo(f.luogo)) + '</em>' : '') +
            (tutte ? '' : '<small class="solo">Solo ' + esc(elenco(date.map(dataCorta))) + '</small>') + '</div>' +
            (diverse.length ? '<div class="dvn">' + diverse.map(esc).join(' · ') + '</div>' : '') + '</div>';
        }).join('') + '</div>' + (eccezioni.length ? '<div class="dex">' + eccezioni.map(esc).join('<br>') + '</div>' : '') + '</section>';
    } else if (forme.length) {
      h += '<section class="mwk dom"><h2>' + titoloSez + visH + '</h2><div class="dform-row" style="grid-template-columns:repeat(' + Math.min(forme.length, colonne.length > 1 ? colonne.length : 4) + ',minmax(0,1fr))">' +
        forme.map((f) => '<div class="dform"' + stileRiquadro(layout, f.chiave) + '><div class="hd"><b>' + esc(titoloFormazione(f.gruppi, gruppiIds)) + '</b><span>' + quando(f) + '</span>' + (f.luogo ? '<em>' + esc(titolo(f.luogo)) + '</em>' : '') + '</div><div class="rr">' +
          f.righe.map((r) => {
            const id = sala && !r.visita ? null : r.conduttore, est = sala && !r.visita ? '' : r.esterno;
            const [fn, ln] = nomeDiviso(id, est), d = day(r.data);
            return '<div class="r ' + (r.visita ? 'vis' : '') + ' ' + (io && r.conduttore === io ? 'me' : '') + '"><span class="d">' + (sala && r.diversa ? '<i class="ast">*</i>' : '') + '<small>' + giornoSigla(r.data) + '</small><b>' + d.d + '</b><small>' + MESI3[d.m - 1] + '</small></span><span class="n">' + (id || est ? nomeIntero(fn, ln) : sala ? '' : '—') + (!sala && r.diversa ? '<small class="dv">' + esc(r.diversa) + '</small>' : '') + '</span></div>';
          }).join('') + '</div>' + (sala && f.righe.some((r) => r.diversa) ? '<div class="dvn">' + f.righe.filter((r) => r.diversa).map((r) => { const d = day(r.data); return '* ' + d.d + ' ' + MESI3[d.m - 1] + ': ' + esc(r.diversa); }).join(' · ') + '</div>' : '') + '</div>').join('') + '</div></section>';
    } else if (domVisita.length) {
      h += '<section class="mwk dom"><h2><b>Domenica</b><i>|</i><span>Gruppi di servizio · ' + esc((imp.domeniche || 'tutte le domeniche').toLowerCase()) + '</span>' + visH + '</h2></section>';
    }
    h += '</div><footer class="pgm-foot cfoot"><span>' +
      (visibile(piede, 'titolo') ? '<b>' + esc(testoPiede(piede, 'titolo', datiPiede) || 'Programma per le adunanze di servizio') + '</b>' : '') +
      (visibile(piede, 'sotto') ? '<span>' + esc(testoPiede(piede, 'sotto', datiPiede) || datiPiede.mese) + '</span>' : '') + '</span><span class="sv">' +
      (!visibile(piede, 'centro') ? '' : testoPiede(piede, 'centro', datiPiede) != null ? esc(testoPiede(piede, 'centro', datiPiede)) :
        (datiPiede.sorvegliante ? 'Sorv. del servizio <b>' + esc(datiPiede.sorvegliante) + '</b>' : '') + (datiPiede.assistenti ? '<i>·</i>' + (datiPiede.assistenti.indexOf(',') >= 0 ? 'Assistenti' : 'Assistente') + ' <b>' + esc(datiPiede.assistenti) + '</b>' : '')) + '</span>' +
      (visibile(piede, 'codice') ? '<span class="code">' + esc(testoPiede(piede, 'codice', datiPiede) || codice(M.mese, 'C')) + '</span>' : '') + '</footer></article>';
    return h;
  }

  /** Rimpicciolisce i nomi che non entrano nel loro riquadro (fino al 70%), come useAdattaNomi di CM. */
  function adattaNomi(root) {
    if (!root) return;
    const fai = () => {
      root.querySelectorAll('.sc.multi .mt').forEach((el) => {
        el.style.fontSize = '';
        const base = parseFloat(getComputedStyle(el).fontSize);
        for (let k = 0.96; k >= 0.72 && el.scrollWidth > el.clientWidth + 0.5; k -= 0.04) el.style.fontSize = base * k + 'px';
      });
      root.querySelectorAll('.sc .nm, .dform .r .n, .c27 .cc .nm, .c27 .cc .grp, .c27 .cc .gs, .c27 .gr .nm, .c27 .gr .mt, .c27 .mio .gq, .c27 .mio .lq').forEach((el) => {
        el.style.fontSize = '';
        const dentro = [...el.querySelectorAll('.fn,.ln')], parti = dentro.length ? dentro : [el];
        parti.forEach((t) => { t.style.fontSize = ''; });
        const base = parti.map((t) => parseFloat(getComputedStyle(t).fontSize));
        const sfora = () => parti.some((t) => t.scrollWidth > t.clientWidth + 0.5) || el.scrollWidth > el.clientWidth + 0.5;
        const min = dentro.length ? 0.7 : 0.58; // i nomi dei gruppi uniti (es. AGNELLO + CIOTOLA + COLASANTE) possono stringersi di più
        for (let k = 0.96; k >= min && sfora(); k -= 0.04) parti.forEach((t, i) => { t.style.fontSize = base[i] * k + 'px'; });
      });
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fai);
    setTimeout(fai, 300);
  }
  /** I riquadri del foglio (per le regolazioni «per riquadro»): una scheda per colonna di ogni settimana, una per formazione della domenica. */
  function riquadri(D) {
    const M = modello(D), out = [];
    const domCol = M.colonne.some((o) => o.giorno % 7 === 0);
    M.settimane.forEach((s, w) => {
      const us = M.uscite.filter((u) => u.settimana_id === s.id && (day(u.data).dow !== 0 || domCol));
      const { celle, extra } = disponiSettimana(us, M.colonne);
      const carte = celle.filter((g) => g.length).concat([...new Set(extra.map((u) => u.data))].map((d) => extra.filter((u) => u.data === d)));
      if (carte.length) out.push({ titolo: (w + 1) + 'ª settimana', voci: carte.map((g) => ({ chiave: g[0].id, label: giornoSigla(g[0].data) + ' ' + day(g[0].data).d + (g.length > 1 ? ' · ' + g.length + ' comitive' : ' · ' + ora(g[0].ora)) })) });
    });
    const forme = formazioni(M.slots, M.gruppi);
    if (forme.length) out.push({ titolo: 'Comitive dei gruppi', voci: forme.map((f) => ({ chiave: f.chiave, label: titoloFormazione(f.gruppi, M.gruppi) + (f.dow ? ' · ' + GIORNI[f.dow] : '') + ' · ore ' + f.ora })) });
    return out;
  }
  const standard = (D, u) => modello(D).colonne.some((o) => day(u.data).dow === o.giorno % 7 && ora(u.ora) === ora(o.ora) && u.luogo === o.luogo);

  // Ogni foglio comitive che compare nella pagina: nomi adattati ai riquadri, come in CM.
  new MutationObserver(() => {
    P.app.querySelectorAll('.cm4 .pgm.com:not([data-adattato]), .cm4 .pgm.c27:not([data-adattato])').forEach((el) => { el.setAttribute('data-adattato', '1'); adattaNomi(el); });
  }).observe(P.app, { childList: true, subtree: true });

  P.fogliCM = { carta, impaginazione, IMPAGINAZIONI, adattaNomi, conduttoriComitive, riquadri, standard, leggiLayout, formazioni, titoloFormazione, etichettaGruppi, coppiaDellaDomenica,
    SALA, MARGINI, ZONE, PARTI_PIEDE, MIN_SCALA, MAX_SCALA, day, ora, giornoSigla, titolo };
})();
