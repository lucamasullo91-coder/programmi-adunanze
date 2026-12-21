/* Motore delle pulizie: turnazione dei gruppi (uno o due insieme). I coordinatori li propone motore-reparti.js.
 * Solo calcoli, nessun nome in questo file. Lo usa pulizie.js; si può provare da solo con Node.
 *
 * gruppi({ settimane, gruppi, quanti, prima, seme }) → [[g, g2], …] una voce per settimana
 *   primi: abbinamenti già decisi per le prime settimane (il primo giro, nell'ordine dei gruppi);
 *   0. a giri: nessun gruppo torna finché non hanno pulito tutti gli altri;
 *   1. ogni abbinamento si ripete solo quando sono stati fatti tutti gli altri (tutti con tutti);
 *   2. stesso numero di turni per ogni gruppo; 3. mai due settimane di fila; 4. riposi il più possibile uguali. */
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

  G.MotorePulizie = { gruppi: gruppi, chiave: chiave };
})(typeof window !== 'undefined' ? window : globalThis);
