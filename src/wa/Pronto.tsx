// "Pronto per WhatsApp": week by week, the images to send in the groups.
// - Each meeting: the chairman's image and the Audio/Video rehearsal one (podium + parts with an assistant),
//   confirmed by who compiles that program (Pannello);
// - The departments (Audio/Video, Uscieri, Letteratura e territori, Pulizie): from the published rotation, confirmed
//   by themselves. For Luca they are also turned into PNG files and kept, so the Telegram messages can send them.
import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { cssCaratteri } from "../Rendering";
import type { Carta, Foglio } from "../tipi";
import { ALTEZZA, Immagine, LARGHEZZA, pngDi, type Modello } from "./immagine";
import { PannelloWhatsApp } from "./Pannello";
import { chiaveAd, giornoIt, intervallo, modelliReparti, quandoSett, type ConfRep, type Rep, type SettWA, type Vede } from "./reparti";
import { DIM_SALA, DiapositivaSala, pngSala } from "./sala";
import { DIM_GRUPPO, ImmagineGruppo, chiaveGruppo, didascaliaGruppo, pngGruppo, type TipoG } from "./gruppo";

/** What the saved PNG files of a week depend on (the group images only when there are some: old weeks keep their signature). */
export const firmaSett = (s: SettWA, m: Record<string, Modello>) => (s.pulG?.length ? JSON.stringify([m, s.pulG]) : JSON.stringify(m));
const TIPI_G: TipoG[] = ["A", "C"];

export type StatoWA = { vede: Vede; reparti: Record<string, SettWA>; conferme: Record<string, ConfRep>; cong: string };
type Props = {
  fogli: Foglio[];
  valori: Record<string, string>;
  podio: Record<string, string>;
  email: string;
  wa: StatoWA;
  puo: (c: Carta) => boolean;
  salva: (coppie: [string, string][]) => Promise<void>;
  carica: (base64: string, nome: string) => Promise<string>;
  confermaReparti: (lunedi: string, rec: Omit<ConfRep, "il" | "da">) => Promise<void>;
};

const lunediOggi = () => {
  const d = new Date();
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
  return x.toISOString().slice(0, 10);
};
const piu = (s: string, n: number) => {
  const [y, m, d] = s.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

async function png(el: HTMLElement) {
  const { toPng } = await import("../vendor/html-to-image/index.js");
  const css = await cssCaratteri(["fira"]);
  return pngDi(el, toPng as never, css || undefined);
}
async function pngG(el: HTMLElement, t: TipoG) {
  const { toPng } = await import("../vendor/html-to-image/index.js");
  const css = await cssCaratteri(["fira"]);
  return pngGruppo(el, t, toPng as never, css || undefined);
}
async function pngS(el: HTMLElement) {
  const { toPng } = await import("../vendor/html-to-image/index.js");
  const css = await cssCaratteri(["fira"]);
  return pngSala(el, toPng as never, css || undefined);
}
/** Copies a text, also inside the portal frame (where the clipboard may be blocked). */
async function copia(testo: string) {
  try {
    await navigator.clipboard.writeText(testo);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = testo;
    t.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    t.remove();
    return ok;
  }
}

const NOMI_REP: Record<string, string> = { av: "Audio/Video", usc: "Uscieri", let: "Letteratura e territori", pul: "Pulizie" };
const nomeFile = (k: string) => {
  if (k === "pul") return "pulizie";
  if (/^pul[AC]\|/.test(k)) return `pulizie gruppo ${k.slice(5).toLowerCase()} ${k.charAt(3)}`;
  const [d, t, r] = k.split("|");
  return `${(d ?? "").replace(/-/g, "")} ${t === "INFRA" ? "infrasettimanale" : "fine-settimana"} ${(NOMI_REP[r ?? ""] ?? r ?? "").toLowerCase().replace(/[^a-z]+/g, "-")}`;
};

export function ProntoWhatsApp(p: Props) {
  const cong = p.wa.cong;
  const lun0 = lunediOggi();
  const settimane = useMemo(() => {
    const s = new Set<string>();
    for (const f of p.fogli) for (const w of f.settimane) for (const c of w.carte) if (/^\d{4}-\d{2}-\d{2}-(inf|fs)$/.test(c.id)) s.add(c.id.slice(0, 10));
    for (const k of Object.keys(p.wa.reparti)) s.add(k);
    return [...s].filter((x) => x >= lun0).sort();
  }, [p.fogli, p.wa.reparti, lun0]);
  const [sett, setSett] = useState("");
  const scelta = sett && settimane.includes(sett) ? sett : settimane[0] ?? "";
  const rep = p.wa.reparti[scelta];
  const modelli = useMemo(() => (rep ? modelliReparti(rep, cong) : {}), [rep, cong]);
  const [grande, setGrande] = useState<Modello | null>(null);
  const [lavoro, setLavoro] = useState("");
  const nodi = useRef(new Map<string, HTMLDivElement>());
  const vedeAd = p.wa.vede.pres || p.wa.vede.prove.INFRA || p.wa.vede.prove.FINE || !!p.wa.vede.comp;
  const conf = p.wa.conferme[scelta];
  const firma = rep ? firmaSett(rep, modelli) : "";
  const nodiG = useRef(new Map<string, HTMLDivElement>());
  const [grandeG, setGrandeG] = useState<{ k: string; t: TipoG } | null>(null);
  const nodiS = useRef(new Map<string, HTMLDivElement>());
  const [grandeS, setGrandeS] = useState<"" | "INFRA" | "FINE">("");
  const [copiata, setCopiata] = useState("");

  async function scarica(chiavi: string[], id: string) {
    setLavoro(id);
    try {
      const files: File[] = [];
      for (const k of chiavi) {
        const g = /^pul([AC])\|/.exec(k);
        if (k.startsWith("sala|")) {
          const n = nodiS.current.get(k);
          const data = rep?.sala?.adunanze.find((a) => "sala|" + a.tipo === k)?.data ?? "";
          if (n) files.push(new File([await (await fetch(await pngS(n))).blob()], `${data.replace(/-/g, "")} Pulizia della Sala.png`, { type: "image/png" }));
          continue;
        }
        const el = g ? nodiG.current.get(k) : nodi.current.get(k);
        if ((!g && !modelli[k]) || !el) continue;
        const b = await (await fetch(g ? await pngG(el, g[1] as TipoG) : await png(el))).blob();
        files.push(new File([b], g ? `Pulizie gruppo ${k.slice(5)} ${g[1]}.png` : `Reparto ${nomeFile(k)}.png`, { type: "image/png" }));
      }
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare?.({ files })) {
        try {
          await navigator.share({ files });
          return;
        } catch {
          /* download below */
        }
      }
      for (const x of files) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(x);
        a.download = x.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    } catch (e) {
      alert("Immagini non pronte: " + (e as Error).message);
    } finally {
      setLavoro("");
    }
  }
  /** A box with the department images (already confirmed: they come from what is published). */
  const riquadro = (titolo: string, sotto: string, chiavi: string[], id: string) => {
    const ks = chiavi.filter((k) => modelli[k]);
    if (!ks.length) return null;
    return (
      <article className="wa-voce ok" key={id}>
        <header>
          <div>
            <b>{titolo}</b>
            <span>{sotto}</span>
          </div>
          {p.wa.vede.luca && (
            <span className={`wa-stato ${conf?.firma === firma ? "ok" : "cambiata"}`}>{conf?.firma === firma ? "Pronta per Telegram" : "Preparo le immagini per Telegram…"}</span>
          )}
        </header>
        <div className={`wa-mini ${ks.length > 2 ? "quattro" : ""}`}>
          {ks.map((k) => (
            <button key={k} type="button" className="wa-th" onClick={() => setGrande(modelli[k]!)} aria-label="Ingrandisci">
              <Scalata className="wa-th-in">
                <Immagine
                  m={modelli[k]!}
                  rif={(el) => {
                    if (el) nodi.current.set(k, el);
                  }}
                />
              </Scalata>
              <span>{NOMI_REP[k === "pul" ? "pul" : k.split("|")[2] ?? ""]}</span>
            </button>
          ))}
        </div>
        <div className="pa-azioni">
          <span />
          <button className="pa-btn sec" disabled={!!lavoro} onClick={() => void scarica(ks, id)}>
            {lavoro === id ? "Un momento…" : "Scarica"}
          </button>
        </div>
      </article>
    );
  };
  // The meetings of the week in order (from the program and from the published rotation).
  const tipi: ("INFRA" | "FINE")[] = ["INFRA", "FINE"];
  const adDi = (t: "INFRA" | "FINE") => rep?.adunanze.find((a) => a.tipo === t);
  return (
    <div className="wa-pan">
      <div className="wa-sett">
        <label>
          Settimana
          <select value={scelta} onChange={(e) => setSett(e.target.value)}>
            {settimane.map((s) => (
              <option key={s} value={s}>
                {intervallo(s, piu(s, 6))}
                {s === lun0 ? " · questa settimana" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {(rep?.pulG ?? []).map((g) => {
        const id = "g|" + g.gruppo;
        const testo = didascaliaGruppo(g);
        return (
          <section key={id} className="wa-ad">
            <h2 className="wa-h">Pulizie · gruppo {g.gruppo}</h2>
            <article className="wa-voce ok">
              <header>
                <div>
                  <b>Per il gruppo di servizio</b>
                  <span>Da mandare nel gruppo WhatsApp: immagine completa, immagine compatta e didascalia</span>
                </div>
                {p.wa.vede.luca && (
                  <span className={`wa-stato ${conf?.firma === firma ? "ok" : "cambiata"}`}>{conf?.firma === firma ? "Pronta per Telegram" : "Preparo le immagini per Telegram…"}</span>
                )}
              </header>
              <div className="wa-gmini">
                {TIPI_G.map((t) => (
                  <button key={t} type="button" className="wa-th" onClick={() => setGrandeG({ k: chiaveGruppo(t, g), t })} aria-label="Ingrandisci">
                    <ScalataG className={`wa-gth ${t}`} w={DIM_GRUPPO[t].w}>
                      <ImmagineGruppo
                        g={g}
                        s={rep!}
                        tipo={t}
                        rif={(el) => {
                          if (el) nodiG.current.set(chiaveGruppo(t, g), el);
                        }}
                      />
                    </ScalataG>
                    <span>{t === "A" ? "Completa" : "Compatta"}</span>
                  </button>
                ))}
              </div>
              <div className="wa-did">
                <b>Didascalia</b>
                <p>{testo}</p>
              </div>
              <div className="pa-azioni">
                <button
                  className="pa-btn sec"
                  type="button"
                  onClick={() =>
                    void copia(testo).then((ok) => {
                      setCopiata(ok ? id : "");
                      if (!ok) alert("Non riesco a copiare: tieni premuto sul testo della didascalia e copialo da lì.");
                      else setTimeout(() => setCopiata(""), 2500);
                    })
                  }
                >
                  {copiata === id ? "Copiata" : "Copia didascalia"}
                </button>
                <span />
                <button className="pa-btn sec" disabled={!!lavoro} onClick={() => void scarica(TIPI_G.map((t) => chiaveGruppo(t, g)), id)}>
                  {lavoro === id ? "Un momento…" : "Scarica le immagini"}
                </button>
              </div>
            </article>
          </section>
        );
      })}
      {grandeG && rep && (
        <div className="pa-fin wa-zoom" onClick={() => setGrandeG(null)}>
          <ScalataG className={`wa-gzoom ${grandeG.t}`} w={DIM_GRUPPO[grandeG.t].w}>
            <ImmagineGruppo g={rep.pulG!.find((g) => chiaveGruppo(grandeG.t, g) === grandeG.k)!} s={rep} tipo={grandeG.t} />
          </ScalataG>
        </div>
      )}
      {grandeS && rep?.sala && (
        <div className="pa-fin wa-zoom" onClick={() => setGrandeS("")}>
          <ScalataG className="wa-gzoom S" w={DIM_SALA.w}>
            <DiapositivaSala s={rep.sala} tipo={grandeS} cong={cong} />
          </ScalataG>
        </div>
      )}
      {modelli.pul && (
        <>
          <h2 className="wa-h">Pulizie della settimana</h2>
          {riquadro("Reparto Pulizie", "Dal programma pulizie pubblicato: confermata in automatico", ["pul"], "pul")}
        </>
      )}
      {tipi.map((t) => {
        const a = adDi(t);
        const chiavi = a ? (["av", "usc", "let"] as Rep[]).map((k) => chiaveAd(a, k)) : [];
        const sala = rep?.sala?.adunanze.some((x) => x.tipo === t) ? rep.sala : null;
        const dataT = a?.data ?? sala?.adunanze.find((x) => x.tipo === t)?.data;
        const qualcosa = vedeAd || !!sala || chiavi.some((k) => modelli[k]);
        if (!qualcosa) return null;
        return (
          <section key={t} className="wa-ad">
            <h2 className="wa-h">
              {t === "INFRA" ? "Adunanza infrasettimanale" : "Adunanza del fine settimana"}
              {dataT ? ` · ${giornoIt(dataT)}` : ""}
            </h2>
            {vedeAd && (
              <PannelloWhatsApp
                fogli={p.fogli}
                valori={p.valori}
                podio={p.podio}
                email={p.email}
                puo={p.puo}
                tipi={[t]}
                salva={p.salva}
                carica={p.carica}
                settimana={scelta}
                vede={p.wa.vede}
              />
            )}
            {a && riquadro("Turnazione reparti", "Pubblicata: confermata in automatico", chiavi, t)}
            {sala && (
              <article className="wa-voce ok">
                <header>
                  <div>
                    <b>Pulizie · da proiettare in Sala</b>
                    <span>Promemoria per la fine dell'adunanza, a schermo intero (1920 × 1080)</span>
                  </div>
                </header>
                <button type="button" className="wa-th" onClick={() => setGrandeS(t)} aria-label="Ingrandisci">
                  <ScalataG className="wa-gth S" w={DIM_SALA.w}>
                    <DiapositivaSala
                      s={sala}
                      tipo={t}
                      cong={cong}
                      rif={(el) => {
                        if (el) nodiS.current.set("sala|" + t, el);
                      }}
                    />
                  </ScalataG>
                </button>
                <div className="pa-azioni">
                  <span />
                  <button className="pa-btn sec" disabled={!!lavoro} onClick={() => void scarica(["sala|" + t], "sala|" + t)}>
                    {lavoro === "sala|" + t ? "Un momento…" : "Scarica"}
                  </button>
                </div>
              </article>
            )}
          </section>
        );
      })}
      {!vedeAd && !rep && <p className="pa-msg">La turnazione di questa settimana non è ancora pubblicata.</p>}
      {p.wa.vede.luca && <GeneraReparti wa={p.wa} carica={p.carica} conferma={p.confermaReparti} />}
      {grande && (
        <div className="pa-fin wa-zoom" onClick={() => setGrande(null)}>
          <Scalata className="wa-zoom-in">
            <Immagine m={grande} />
          </Scalata>
        </div>
      )}
    </div>
  );
}

/** Luca only, out of sight: every week whose department images changed since they were last saved is drawn,
 *  turned into PNG files and saved (one week at a time). `fine` = called when there is nothing left to do. */
export function GeneraReparti({
  wa,
  carica,
  conferma,
  fine,
}: {
  wa: StatoWA;
  carica: Props["carica"];
  conferma: Props["confermaReparti"];
  fine?: (n: number) => void;
}) {
  const [fatte, setFatte] = useState<Record<string, string>>({});
  const coda = useMemo(
    () =>
      Object.values(wa.reparti)
        .map((s) => ({ s, m: modelliReparti(s, wa.cong) }))
        .map((x) => ({ ...x, firma: firmaSett(x.s, x.m) }))
        .filter((x) => (fatte[x.s.lunedi] ?? wa.conferme[x.s.lunedi]?.firma) !== x.firma),
    [wa, fatte],
  );
  const ora = coda[0];
  const nodi = useRef(new Map<string, HTMLDivElement>());
  const nodiG = useRef(new Map<string, HTMLDivElement>());
  const conta = useRef(0);
  useEffect(() => {
    if (!ora) {
      fine?.(conta.current);
      return;
    }
    let vivo = true;
    const t = setTimeout(async () => {
      try {
        await document.fonts.ready;
        const ids: Record<string, string> = {};
        for (const k of Object.keys(ora.m)) {
          const el = nodi.current.get(k);
          if (!el) continue;
          const d = await png(el);
          ids[k] = await carica(d.split(",")[1]!, `${ora.s.lunedi.replace(/-/g, "")} reparto ${nomeFile(k)}.png`);
        }
        const testi: Record<string, string> = {};
        for (const g of ora.s.pulG ?? [])
          for (const t of TIPI_G) {
            const k = chiaveGruppo(t, g);
            const el = nodiG.current.get(k);
            if (!el) continue;
            const d = await pngG(el, t);
            ids[k] = await carica(d.split(",")[1]!, `${ora.s.lunedi.replace(/-/g, "")} ${nomeFile(k)}.png`);
            if (t === "C") testi[k] = didascaliaGruppo(g);
          }
        await conferma(ora.s.lunedi, { firma: ora.firma, quando: quandoSett(ora.s), png: ids, testi });
        conta.current++;
      } catch (e) {
        console.error(e);
      }
      if (vivo) setFatte((f) => ({ ...f, [ora.s.lunedi]: ora.firma }));
    }, 900);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [ora?.s.lunedi, ora?.firma]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ora) return null;
  return (
    <div className="wa-fuori" aria-hidden>
      {Object.keys(ora.m).map((k) => (
        <Immagine
          key={ora.s.lunedi + k}
          m={ora.m[k]!}
          rif={(el) => {
            if (el) nodi.current.set(k, el);
          }}
        />
      ))}
      {(ora.s.pulG ?? []).flatMap((g) =>
        TIPI_G.map((t) => (
          <ImmagineGruppo
            key={ora.s.lunedi + chiaveGruppo(t, g)}
            g={g}
            s={ora.s}
            tipo={t}
            rif={(el) => {
              if (el) nodiG.current.set(chiaveGruppo(t, g), el);
            }}
          />
        )),
      )}
    </div>
  );
}

/** Like Scalata, for the group images (their own sizes). */
function ScalataG({ className, w, children }: { className: string; w: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.2);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} className={className} style={{ "--wk": k } as React.CSSProperties}>
      {children}
    </div>
  );
}

function Scalata({ className, children }: { className: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.2);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / LARGHEZZA));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className={className} style={{ "--wk": k } as React.CSSProperties}>
      {children}
    </div>
  );
}

export const CSS_PRONTO = `
.wa-sett { display: flex; gap: 10px; align-items: end; }
.wa-sett label { display: grid; gap: 4px; font-size: 12px; color: var(--pa-muted); font-weight: 600; }
.wa-sett select { font: inherit; font-size: 16px; padding: 8px 10px; border: 1px solid var(--pa-line); border-radius: 10px; background: #fff; color: var(--pa-ink); }
.wa-ad { display: grid; gap: 14px; }
.wa-h { margin: 6px 4px -4px; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--pa-muted); }
.wa-gmini { display: grid; grid-template-columns: 1fr 1.6fr; gap: 10px; align-items: start; }
.wa-gth, .wa-gzoom { position: relative; overflow: hidden; border-radius: 8px; border: 1px solid var(--pa-line); background: #fff; }
.wa-gth.A, .wa-gzoom.A { aspect-ratio: ${DIM_GRUPPO.A.w} / ${DIM_GRUPPO.A.h}; }
.wa-gth.C, .wa-gzoom.C { aspect-ratio: ${DIM_GRUPPO.C.w} / ${DIM_GRUPPO.C.h}; }
.wa-gth.S, .wa-gzoom.S { aspect-ratio: ${DIM_SALA.w} / ${DIM_SALA.h}; }
.wa-gth { width: 100%; }
.wa-gzoom.S { width: min(96vw, calc(92vh * ${DIM_SALA.w} / ${DIM_SALA.h})); }
.wa-gzoom.A { width: min(94vw, calc(90vh * ${DIM_GRUPPO.A.w} / ${DIM_GRUPPO.A.h})); }
.wa-gzoom.C { width: min(94vw, 900px); }
.wa-gth > div, .wa-gzoom > div { position: absolute; top: 0; left: 0; transform-origin: 0 0; transform: scale(var(--wk)); }
.wa-did { background: #F6F5F2; border-radius: 10px; padding: 10px 12px; font-size: 14px; }
.wa-did b { display: block; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--pa-muted); margin-bottom: 4px; }
.wa-did p { margin: 0; white-space: pre-line; user-select: text; -webkit-user-select: text; }
.wa-mini.quattro { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
.wa-fuori { position: fixed; left: -20000px; top: 0; width: ${LARGHEZZA}px; height: ${ALTEZZA}px; overflow: hidden; pointer-events: none; }
.wa-fuori > .wa, .wa-fuori > div { position: absolute; top: 0; left: 0; }
`;
