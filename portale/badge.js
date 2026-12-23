/* Badge degli uscieri e dell'Audio/Video (scheda «Badge» della Turnazione reparti): uno per compito, non per persona, così si stampano una volta sola.
 * Misura del portabadge e quante copie di ogni compito si scelgono qui (Impostazione badge:uscieri); il foglio A4 si impagina da solo a grandezza reale. */
(function () {
  'use strict';
  const P = window.PC, S = P.S, esc = P.esc;
  const MM = 794 / 210, BORDO = 10, SPAZIO = 5; // foglio A4 largo 794 px; margine e distanza fra i badge in mm
  const BASE = { w: 90, h: 55, n: { COORD: 1, ING: 2, AUD: 3, PAR: 2, AV_POD: 1, AV_MIC: 2, AV_MIX: 1, AV_PC: 1 } };
  const COMPITI = [
    ['COORD', 'Coordinatore', '#1F2630', '#F2C66D', '<circle cx="24" cy="14" r="6"/><path d="M13 38v-4a9 9 0 0 1 9-9h4a9 9 0 0 1 9 9v4"/><circle cx="9" cy="19" r="4"/><path d="M3 37v-3a6 6 0 0 1 6-6"/><circle cx="39" cy="19" r="4"/><path d="M45 37v-3a6 6 0 0 0-6-6"/>'],
    ['ING', 'Ingresso', '#2E6E7C', '#fff', '<path d="M5 42h38"/><path d="M11 42V7h26v35"/><path d="M11 7l14 5v33.5l-14-3.5"/><path d="M21.5 27v3"/>'],
    ['AUD', 'Auditorium', '#521F46', '#fff', '<path d="M14 24V10a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v14"/><path d="M8 20a3 3 0 0 1 6 0v8h20v-8a3 3 0 0 1 6 0v12a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z"/><path d="M14 36v6M34 36v6"/>'],
    ['PAR', 'Parcheggio', '#2467A3', '#fff', '<path d="M6 36V26l5-3 4-9a4 4 0 0 1 3.6-2.4h10.8A4 4 0 0 1 33 14l4 9 5 3v10z"/><path d="M11 23h26"/><path d="M10 36v4h5v-4M33 36v4h5v-4"/><path d="M12 30h4M32 30h4"/>'],
    ['AV_POD', 'Podio', '#A8432B', '#fff', '<circle cx="24" cy="10" r="6"/><path d="M13 27v-1a7 7 0 0 1 7-6h8a7 7 0 0 1 7 6v1"/><path d="M8 27h32"/><path d="M12 27l2.500 16h19l2.500-16"/><path d="M24 33v4"/>', 'av'],
    ['AV_MIC', 'Microfonista', '#8A5A00', '#fff', '<rect x="18" y="4" width="12" height="23" rx="6"/><path d="M11 21v2a13 13 0 0 0 26 0v-2"/><path d="M24 36v8M16 44h16"/>', 'av'],
    ['AV_MIX', 'Operatore audio', '#3B6B3F', '#fff', '<path d="M11 6v36M24 6v36M37 6v36"/><path d="M6 30h10M19 15h10M32 25h10" stroke-width="6"/>', 'av'],
    ['AV_PC', 'Operatore video', '#3F4E8C', '#fff', '<rect x="6" y="8" width="36" height="24" rx="2.5"/><path d="M24 32v8M15 41h18"/><path d="M20.5 14.5l8.5 5.500-8.500 5.500z"/>', 'av'],
  ];
  const REP = [['usc', 'Uscieri', 'Usciere', 114, 45, 'Badge uscieri'], ['av', 'Audio/Video', 'Audio/Video', 72, 38, 'Badge Audio Video']]; // chiave, scheda, titolo, corpo del titolo, corpo del compito, file
  const rep = () => REP.find((r) => r[0] === B.rep), miei = () => COMPITI.filter((c) => (c[5] || 'usc') === B.rep);
  const B = { rep: 'usc', d: null, carico: false, coda: 0, salvo: '' };

  const css = document.createElement('style');
  css.textContent = `
  .bd-seg{display:inline-flex;border:1px solid var(--slate);border-radius:7px;overflow:hidden;margin:0 0 10px}.bd-seg button{border:0;background:#fff;color:var(--slate);padding:10px 16px;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer}.bd-seg button.on{background:var(--slate);color:#fff}
  .bd-f{display:flex;flex-wrap:wrap;gap:10px;align-items:end;background:#fff;border:1px solid var(--rule);border-radius:8px;padding:12px;margin:0 0 12px}
  .bd-f label{display:grid;gap:4px;font-size:12px;font-weight:600;color:var(--slate)}.bd-f input{width:92px;box-sizing:border-box;border:1px solid var(--rule);border-radius:6px;padding:9px;font:inherit;font-size:15px;font-weight:600;background:#fff}
  .bd-pr{background:#EDEBE6;border-radius:8px;padding:12px;overflow:hidden}.bd-fit{max-width:794px;margin:0 auto;overflow:hidden}.bd-sc{transform-origin:top left;width:794px;display:grid;gap:18px}
  .bd-a4{position:relative;width:794px;height:1123px;background:#fff;box-sizing:border-box;overflow:hidden;font-family:"Fira Sans","Segoe UI",system-ui,sans-serif}.bd-a4 *{box-sizing:border-box}
  .bd{position:absolute;background:#fff;display:flex;flex-direction:column;overflow:hidden;outline:1px solid #A9AFB6}
  .bd .su{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}.bd .cg{font-weight:600;letter-spacing:.3em;line-height:1;text-transform:uppercase;white-space:nowrap;color:#4D5A68}.bd .or{background:#F2C66D}
  .bd .us{font-weight:800;line-height:.86;text-transform:uppercase;color:#1F2630;white-space:nowrap}.bd .gi{display:flex;align-items:center;color:#fff;font-weight:700;line-height:1;text-transform:uppercase;white-space:nowrap}.bd .gi svg{flex:none}
  .bd-pie{position:absolute;left:38px;right:38px;bottom:14px;font-size:10px;line-height:1.2;color:#4D5A68}`;
  document.head.appendChild(css);

  function badge(c, x, y, w, h) {
    const R = rep(), k = Math.min(w / 510, h / 312), p = (n) => (n * k).toFixed(2) + 'px';
    return '<div class="bd" style="left:' + x.toFixed(2) + 'px;top:' + y.toFixed(2) + 'px;width:' + w.toFixed(2) + 'px;height:' + h.toFixed(2) + 'px">' +
      '<div class="su" style="padding:0 ' + p(32) + '"><div class="cg" style="font-size:' + p(15) + '">Napoli Pianura Trencia</div><div class="or" style="width:' + p(116) + ';height:' + p(4) + ';margin:' + p(11) + ' 0 ' + p(18) + '"></div><div class="us" style="font-size:' + p(R[3]) + '">' + R[2] + '</div></div>' +
      '<div class="gi" style="background:' + c[2] + ';height:' + (h * 108 / 312).toFixed(2) + 'px;padding:0 ' + p(32) + ';gap:' + p(20) + ';font-size:' + p(R[4]) + '"><svg width="' + p(72) + '" height="' + p(72) + '" viewBox="0 0 48 48" fill="none" stroke="' + c[3] + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + c[4] + '</svg><span>' + c[1] + '</span></div></div>';
  }
  function fogli(d) {
    const col = Math.floor((210 - 2 * BORDO + SPAZIO) / (d.w + SPAZIO)), rig = Math.floor((297 - 2 * BORDO + SPAZIO) / (d.h + SPAZIO));
    const tutti = []; miei().forEach((c) => { for (let i = 0; i < (d.n[c[0]] || 0); i++) tutti.push(c); });
    if (col < 1 || rig < 1 || !tutti.length) return '';
    const x0 = (210 - col * d.w - (col - 1) * SPAZIO) / 2, out = [];
    for (let i = 0; i < tutti.length; i += col * rig) out.push('<article class="bd-a4">' + tutti.slice(i, i + col * rig).map((c, j) =>
      badge(c, (x0 + (j % col) * (d.w + SPAZIO)) * MM, (BORDO + Math.floor(j / col) * (d.h + SPAZIO)) * MM, d.w * MM, d.h * MM)).join('') +
      '<div class="bd-pie">Badge ' + String(d.w).replace('.', ',') + ' × ' + String(d.h).replace('.', ',') + ' mm · stampa al 100% (dimensioni reali), poi ritaglia lungo il filo grigio</div></article>');
    return out.join('');
  }
  P.badge = {
    vista: function () {
      if (!B.d) {
        if (!B.carico) { B.carico = true; P.srv('rep_badge', '').then((x) => { B.d = Object.assign({}, BASE, x || {}); B.d.n = Object.assign({}, BASE.n, (x && x.n) || {}); B.carico = false; P.disegna(); }).catch((e) => { B.carico = false; B.d = JSON.parse(JSON.stringify(BASE)); P.toast(e.message, true); P.disegna(); }); }
        return '<p class="nota">Carico…</p>';
      }
      const d = B.d, num = (k, v, et, a, b, st) => '<label>' + et + '<input type="number" inputmode="decimal" data-bd="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '"></label>';
      return '<p class="rp-aiuto">Un badge per compito: chi è di turno lo prende all\'arrivo. Scrivi la misura del cartoncino che entra nel portabadge e quante copie ti servono; il foglio si sistema da solo.</p>' +
        '<div class="bd-seg">' + REP.map((r) => '<button data-bd="rep" data-v="' + r[0] + '" class="' + (r[0] === B.rep ? 'on' : '') + '">' + r[1] + '</button>').join('') + '</div>' +
        '<div class="bd-f">' + num('w', d.w, 'Larghezza (mm)', 40, 190, 0.5) + num('h', d.h, 'Altezza (mm)', 25, 270, 0.5) + miei().map((c) => num('n.' + c[0], d.n[c[0]] || 0, c[1], 0, 20, 1)).join('') +
        '<button class="btn" data-bd="pdf">Prepara PDF</button><span class="rp-salvo ok" id="bdSalvo">' + esc(B.salvo) + '</span></div>' +
        '<div class="bd-pr"><div class="bd-fit"><div class="bd-sc" id="bdScala">' + (fogli(d) || '<p class="nota">Scegli almeno una copia.</p>') + '</div></div></div>';
    },
  };
  function adatta() {
    const s = document.getElementById('bdScala'); if (!s) return;
    const k = Math.min(1, s.parentElement.clientWidth / 794);
    s.style.transform = k < 1 ? 'scale(' + k + ')' : ''; s.parentElement.style.height = s.offsetHeight * k + 'px';
  }
  new MutationObserver(() => requestAnimationFrame(adatta)).observe(P.app, { childList: true, subtree: true });
  window.addEventListener('resize', adatta);
  P.app.addEventListener('change', (ev) => {
    const u = ev.target.closest('input[data-bd]'); if (!u || S.vista !== 'reparti') return;
    const k = u.dataset.bd, v = Number(String(u.value).replace(',', '.')), a = Number(u.min), b = Number(u.max), cor = Math.min(b, Math.max(a, isFinite(v) ? v : a));
    if (cor !== v) P.toast('Valore fra ' + a + ' e ' + b, true);
    if (k.indexOf('n.') === 0) B.d.n = Object.assign({}, B.d.n, { [k.slice(2)]: Math.round(cor) }); else B.d[k] = cor;
    B.salvo = 'Salvo…'; P.disegna();
    clearTimeout(B.coda);
    B.coda = setTimeout(() => P.srv('rep_badge', B.d).then(() => { B.salvo = 'Salvato'; }).catch((e) => { B.salvo = 'Non salvato'; P.toast(e.message, true); }).then(() => { const x = document.getElementById('bdSalvo'); if (x) x.textContent = B.salvo; }), 700);
  });
  P.app.addEventListener('click', (ev) => {
    const s = ev.target.closest('button[data-bd="rep"]'); if (s) { B.rep = s.dataset.v; P.disegna(); return; }
    const u = ev.target.closest('button[data-bd="pdf"]'); if (!u) return;
    const el = [...document.querySelectorAll('#bdScala .bd-a4')]; if (!el.length) return;
    P.toast('Preparo il PDF…');
    (window.PdfPortale ? Promise.resolve() : P.carica('pdf.js')).then(() => window.PdfPortale.salva(el, rep()[5])).catch((e) => P.toast('PDF non riuscito: ' + e.message, true));
  });
})();
