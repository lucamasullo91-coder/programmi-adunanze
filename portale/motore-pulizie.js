/* Motore delle pulizie: turnazione dei gruppi (uno o due insieme) e distribuzione di coordinatori e referenti.
 * Solo calcoli, nessun nome in questo file. Lo usa pulizie.js; si può provare da solo con Node.
 *
 * gruppi({ settimane, gruppi, quanti, prima, seme }) → [[g, g2], …] una voce per settimana
 *   primi: abbinamenti già decisi per le prime settimane (il primo giro, nell'ordine dei gruppi);
 *   0. a giri: nessun gruppo torna finché non hanno pulito tutti gli altri;
 *   1. ogni abbinamento si ripete solo quando sono stati fatti tutti gli altri (tutti con tutti);
 *   2. stesso numero di turni per ogni gruppo; 3. mai due settimane di fila; 4. riposi il più possibile uguali.
 * persone({ posti, coord, ref, ... }) → sceglie coordinatori (per adunanza o per settimana) e referenti. */
(function (G) {
  'use strict';
  const caso = (seme) => { let t = (seme || 7) >>> 0 || 1; return () => { t ^= t << 13; t >>>= 0; t ^= t >>> 17; t ^= t << 5; t >>>= 0; return (t % 100000) / 100000; }; };
  const chiave = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

  function gruppi(o) {
    const nomi = o.gruppi, n = nomi.length, q = Math.min(o.quanti === 1 ? 1 : 2, n), W = o.settimane.length, r = caso(o.seme);
    if (!n || !W) return [];
    const ix = new Map(nomi.map((g, i) => [g.toLowerCase(), i]));
    // quello che è già stato fatto prima: abbinamenti (per non ripeterli subito) e da quante settimane riposa ogni gruppo
    const cp0 = new Map(), ultimo0 = nomi.map(() => -99), c0 = nomi.map(() => 0);
    (o.prima || []).forEach((gg, i) => {
      const id = gg.map((g) => ix.get(String(g).toLowerCase())).filter((x) => x !== undefined);
      id.forEach((x) => { ultimo0[x] = i - o.prima.length; if (gg.length === q) c0[x]++; });
      if (id.length === 2) cp0.set(chiave(id[0], id[1]), (cp0.get(chiave(id[0], id[1])) || 0) + 1);
    });
    const min0 = Math.min.apply(null, c0);
    const comb = [];
    for (let a = 0; a < n; a++) { if (q === 1) comb.push([a]); else for (let b = a + 1; b < n; b++) comb.push([a, b]); }
    const passo = n / q; // ogni quante settimane tocca a un gruppo
    const primi = (o.primi || []).map((gg) => gg.map((g) => ix.get(String(g).toLowerCase()))).filter((k) => k.length === q && k.every((x) => x !== undefined));
    let meglio = null, costoM = Infinity;
    const giri = Math.max(60, Math.min(20000, Math.round(9000000 / (W * comb.length))));
    for (let g = 0; g < giri; g++) {
      const cp = new Map(cp0), c = c0.map((x) => x - min0), ult = ultimo0.slice(), out = [];
      let costo = 0;
      for (let w = 0; w < W && costo < costoM; w++) {
        const minP = q === 2 ? Math.min.apply(null, comb.map(([a, b]) => cp.get(chiave(a, b)) || 0)) : 0, minC = Math.min.apply(null, c);
        let sc = null, ss = Infinity;
        const attesa = c.filter((x) => x === minC).length, giusti = Math.min(q, attesa); // chi deve ancora pulire in questo giro viene prima
        if (primi[w]) sc = primi[w]; else comb.forEach((k) => {
          if (k.filter((x) => c[x] === minC).length < giusti) return;
          let s = q === 2 ? ((cp.get(chiave(k[0], k[1])) || 0) - minP) * 90 : 0;
          k.forEach((x) => { const rip = w - ult[x]; s += (c[x] - minC) * 30 + (rip <= 1 ? 40 : 0) + Math.max(0, passo - rip) * 5 - Math.min(rip, passo * 2) * 0.8; });
          s += r() * 9;
          if (s < ss) { ss = s; sc = k; }
        });
        if (q === 2) { const kk = chiave(sc[0], sc[1]), v = cp.get(kk) || 0; costo += (v - minP) * 500; cp.set(kk, v + 1); }
        sc.forEach((x) => { const rip = w - ult[x]; costo += (c[x] - minC) * 45; if (rip <= 1) costo += 150; if (rip < 50) costo += (rip - passo) * (rip - passo) * 1.5; c[x]++; ult[x] = w; });
        const d = Math.max.apply(null, c) - Math.min.apply(null, c);
        costo += d > 1 ? (d - 1) * 8 : 0;
        out.push(sc);
      }
      const d = Math.max.apply(null, c) - Math.min.apply(null, c); costo += d > 1 ? d * 50 : 0;
      if (costo < costoM) { costoM = costo; meglio = out; }
    }
    return meglio.map((k) => k.map((x) => nomi[x]));
  }

  /** posti: [{ id, l (settimana, numero progressivo), ruolo 'c'|'r', t 'I'|'F'|'S' (S = tutta la settimana), gruppi: [nomi], fisso: id|'' , assenti: {id: true} }]
   *  coord, ref: [{ id, gruppo }] · prima: { c: {id: turni}, r: {id: turni} } (turni già fatti, in adunanze). Restituisce { idPosto: persona }. */
  function persone(o) {
    const min = (s) => String(s || '').toLowerCase();
    const lista = { c: o.coord || [], r: o.ref || [] }, base = { c: {}, r: {} };
    ['c', 'r'].forEach((k) => {
      const pr = (o.prima || {})[k] || {}, v = lista[k].map((p) => pr[p.id] || 0).filter((x) => x > 0), m = v.length ? Math.min.apply(null, v) : 0;
      lista[k].forEach((p) => { base[k][p.id] = pr[p.id] || m; }); // chi comincia adesso parte dal più basso, non da zero
    });
    const gr = {}; lista.c.concat(lista.r).forEach((p) => { gr[p.id] = min(p.gruppo); });
    const posti = o.posti.map((p) => {
      const di = p.gruppi.map(min), dentro = (id) => di.indexOf(gr[id]) >= 0;
      const cand = p.fisso ? [p.fisso] : lista[p.ruolo].map((x) => x.id).filter((id) => !(p.assenti || {})[id] && (p.ruolo === 'c' || dentro(id)));
      return { p: p, cand: cand, dentro: dentro, haGruppo: p.ruolo === 'c' && cand.some(dentro), peso: p.t === 'S' ? 2 : 1 };
    });
    const sett = new Map(); posti.forEach((x, i) => { const a = sett.get(x.p.l) || []; a.push(i); sett.set(x.p.l, a); });
    const tocca = (a, b) => a === 'S' || b === 'S' || a === b;
    function costo(s) {
      let z = 0; const car = { c: Object.assign({}, base.c), r: Object.assign({}, base.r) }, diff = {}, dove = {};
      posti.forEach((x, i) => {
        const id = s[i], k = x.p.ruolo; if (!id) { z += 400; return; }
        car[k][id] = (car[k][id] || 0) + x.peso;
        if (k === 'c') { if (x.p.t !== 'S') diff[id] = (diff[id] || 0) + (x.p.t === 'I' ? 1 : -1); if (x.haGruppo && !x.dentro(id)) z += 7; }
        (dove[id] = dove[id] || new Set()).add(x.p.l);
      });
      ['c', 'r'].forEach((k) => lista[k].forEach((p) => { const v = car[k][p.id]; z += v * v * (k === 'c' ? 10 : 6); }));
      Object.keys(diff).forEach((id) => { z += diff[id] * diff[id] * 1.5; });
      Object.keys(dove).forEach((id) => dove[id].forEach((l) => { if (dove[id].has(l + 1)) z += 5; }));
      sett.forEach((ii) => {
        for (let a = 0; a < ii.length; a++) for (let b = a + 1; b < ii.length; b++) {
          const x = posti[ii[a]].p, y = posti[ii[b]].p, u = s[ii[a]], v = s[ii[b]];
          if (!u || !v) continue;
          if (x.ruolo !== y.ruolo) { if (u === v) z += tocca(x.t, y.t) ? 200 : 12; } // mai coordinatore e referente insieme
          else if (u === v) z += 30; // due adunanze, due coordinatori
          else if (x.ruolo === 'c' && gr[u] === gr[v]) z += 3; // se si può, uno per gruppo
        }
      });
      return z;
    }
    const r = caso(o.seme || 7); let meglio = null, cm = Infinity;
    for (let giro = 0; giro < 10; giro++) {
      const s = posti.map((x) => (x.cand.length ? x.cand[Math.floor(r() * x.cand.length)] : ''));
      let c = costo(s), va = true, n = 0;
      while (va && n++ < 30) {
        va = false;
        for (let i = 0; i < s.length; i++) for (const id of posti[i].cand) { if (id === s[i]) continue; const v = s[i]; s[i] = id; const k = costo(s); if (k < c - 1e-9) { c = k; va = true; } else s[i] = v; }
        for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
          if (s[i] === s[j] || posti[i].p.ruolo !== posti[j].p.ruolo || posti[i].cand.indexOf(s[j]) < 0 || posti[j].cand.indexOf(s[i]) < 0) continue;
          const u = s[i], v = s[j]; s[i] = v; s[j] = u; const k = costo(s); if (k < c - 1e-9) { c = k; va = true; } else { s[i] = u; s[j] = v; }
        }
      }
      if (c < cm) { cm = c; meglio = s.slice(); }
    }
    const out = {}; posti.forEach((x, i) => { let id = meglio[i]; if (id && !x.p.fisso) { // meglio vuoto che la stessa persona in due ruoli alla stessa adunanza
      const doppio = posti.some((y, j) => j !== i && y.p.l === x.p.l && y.p.ruolo !== x.p.ruolo && meglio[j] === id && tocca(x.p.t, y.p.t)); if (doppio && x.p.ruolo === 'r') id = ''; } out[x.p.id] = id || ''; });
    return out;
  }
  G.MotorePulizie = { gruppi: gruppi, persone: persone, chiave: chiave };
})(typeof window !== 'undefined' ? window : globalThis);
