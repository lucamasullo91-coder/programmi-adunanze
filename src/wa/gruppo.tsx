// The two cleaning images for the service group on duty (A = complete, C = compact) and the caption of C.
// They are seen by the overseer and the assistant of that group, by the Pulizie department and by Luca;
// Luca also gets them on Telegram on Monday when the group on duty is his own.
import type { CSSProperties } from "react";
import { giornoIt, intervallo, type PulG, type SettWA } from "./reparti";

export const COLORE_GRUPPO = "#2E75B5";
const TENUE = "#E8F1FA";
const LINEA = "#C9DDF0";
const INCHIOSTRO = "#1B3A5C";
export const DIM_GRUPPO = { A: { w: 1080, h: 1350 }, C: { w: 1080, h: 540 } } as const;
export type TipoG = keyof typeof DIM_GRUPPO;

export const chiaveGruppo = (t: TipoG, g: PulG) => `pul${t}|${g.gruppo}`;
const nomeDi = (x: PulG["coord"]) => (x?.v ?? "").trim();
const MAIU = (s: string) => s.toLocaleUpperCase("it-IT");
const GG = ["DOM", "LUN", "MAR", "MER", "GIO", "VEN", "SAB"];
const breve = (d: string) => {
  const [y, m, g] = d.split("-").map(Number) as [number, number, number];
  return `${GG[new Date(Date.UTC(y, m - 1, g)).getUTCDay()]} ${g}`;
};
const giornoMese = (d: string) => giornoIt(d).replace(/^\S+ /, ""); // "15 dicembre"
const giornoSett = (d: string) => (giornoIt(d).split(" ")[0] ?? "").toLowerCase(); // "martedì"
const orarioGen = (g: PulG) => (g.generale?.ora ? `ore ${g.generale.ora}` : "orario da comunicare");

/** Who coordinates the general cleaning, when it is not already said for the cleaning after the meetings. */
function personeGenerale(g: PulG) {
  const gen = g.generale;
  if (!gen) return null;
  const c = nomeDi(gen.coord), r = nomeDi(gen.ref);
  const stessi = g.adunanze.length > 0 && c === nomeDi(g.coord) && r === nomeDi(g.ref);
  return stessi || (!c && !r) ? null : { c, r };
}

/** Coordinator and referente of the week: one line each, or one for each meeting when they change ("Coord. mercoledì"). */
function personeSettimana(g: PulG): { et: string; breve: string; nome: string }[] {
  return ([["coord", "Coordinatore", "Coord."], ["ref", "Referente", "Ref."]] as const).flatMap(([k, et, b]) => {
    const n = g.adunanze.map((a) => nomeDi(a[k] ?? null) || nomeDi(g[k]));
    if (!n.length || n.every((x) => x === n[0])) return [{ et, breve: et, nome: n[0] ?? nomeDi(g[k]) }];
    return g.adunanze.map((a, i) => ({ et: `${b} ${giornoSett(a.data)}`, breve: `${b} ${giornoSett(a.data).slice(0, 3)}`, nome: n[i]! }));
  }).filter((x) => x.nome);
}

/** The caption under image C, ready to paste in the group. */
export function didascaliaGruppo(g: PulG) {
  const righe = [`🧹 Questa settimana tocca a noi, gruppo ${g.gruppo}${g.con ? `, insieme al gruppo ${g.con}` : ""}!`];
  const dopo = g.adunanze.map((a) => `${giornoSett(a.data)} ${giornoMese(a.data)}`);
  const parti: string[] = [];
  if (dopo.length) parti.push(`${dopo.join(" e ")} dopo l'adunanza`);
  if (g.generale) parti.push(`pulizia generale ${g.generale.data ? `${giornoSett(g.generale.data)} ${giornoMese(g.generale.data)}` : "(giorno da comunicare)"}, ${orarioGen(g)}`);
  if (parti.length) {
    const t = parti.join("; ");
    righe.push(t.charAt(0).toUpperCase() + t.slice(1) + ".");
  }
  const pers = personeSettimana(g).map((x) => `${x.et.toLowerCase().replace("coord.", "coordinatore").replace("ref.", "referente")} ${x.nome}`).join(", ");
  if (pers) righe.push(pers.charAt(0).toUpperCase() + pers.slice(1) + ".");
  const pg = personeGenerale(g);
  if (pg) righe.push(`Pulizia generale: ${[pg.c && `coordinatore ${pg.c}`, pg.r && `referente ${pg.r}`].filter(Boolean).join(", ")}.`);
  righe.push("Grazie a tutti! 🙏");
  return righe.join("\n");
}

const k: CSSProperties = { fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: COLORE_GRUPPO };
const base: CSSProperties = {
  background: "#fff",
  color: INCHIOSTRO,
  fontFamily: '"Fira Sans", system-ui, sans-serif',
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  lineHeight: 1.15,
  WebkitFontSmoothing: "antialiased",
  textAlign: "left",
  boxSizing: "border-box",
};

function Persona({ et, nome, grande }: { et: string; nome: string; grande?: boolean }) {
  if (!nome) return null;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 24, padding: grande ? "10px 0" : "4px 0" }}>
      <span style={{ ...k, fontSize: grande ? 28 : 24 }}>{et}</span>
      <b style={{ fontSize: grande ? 44 : 36, fontWeight: 700 }}>{MAIU(nome)}</b>
    </div>
  );
}

/** Image A: the whole week of the group, 1080×1350. */
function ImmagineA({ g, s }: { g: PulG; s: SettWA }) {
  const pg = personeGenerale(g);
  return (
    <div className="wa-g" style={{ ...base, width: DIM_GRUPPO.A.w, height: DIM_GRUPPO.A.h }}>
      <div style={{ background: COLORE_GRUPPO, color: "#fff", padding: "64px 72px 58px", flex: "none" }}>
        <div style={{ ...k, color: "#fff", fontSize: 34, opacity: 0.92 }}>Pulizie · settimana</div>
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.04, marginTop: 10, whiteSpace: "nowrap" }}>{MAIU(intervallo(s.lunedi, s.al)).replace(/ – /, "–")}</div>
        <div style={{ fontSize: 46, fontWeight: 700, marginTop: 18, letterSpacing: ".05em" }}>{g.con ? `GRUPPI ${MAIU(g.gruppo)} + ${MAIU(g.con)}` : `GRUPPO ${MAIU(g.gruppo)}`}</div>
      </div>
      <div style={{ flex: 1, padding: "52px 72px 60px", display: "flex", flexDirection: "column", gap: 34 }}>
        {g.adunanze.length > 0 && (
          <div>
            <div style={{ ...k, fontSize: 30 }}>Dopo l'adunanza</div>
            {g.adunanze.map((a, i) => (
              <div
                key={a.data}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 54, fontWeight: 700, padding: "26px 0", borderBottom: i < g.adunanze.length - 1 ? `4px solid ${LINEA}` : 0 }}
              >
                <span>{MAIU(giornoIt(a.data))}</span>
                <span style={{ fontWeight: 400 }}>{a.ora}</span>
              </div>
            ))}
          </div>
        )}
        {g.generale && (
          <div style={{ background: TENUE, borderLeft: `14px solid ${COLORE_GRUPPO}`, padding: "34px 40px" }}>
            <div style={{ ...k, fontSize: 30 }}>Pulizia generale</div>
            <div style={{ fontSize: 60, fontWeight: 800, marginTop: 10 }}>{g.generale.data ? MAIU(giornoIt(g.generale.data)) : "GIORNO DA COMUNICARE"}</div>
            <div style={{ fontSize: 40, marginTop: 8, color: COLORE_GRUPPO }}>{g.generale.ora ? `Ore ${g.generale.ora}` : "Orario da comunicare"}</div>
            {pg && (
              <div style={{ marginTop: 18 }}>
                <Persona et="Coordinatore" nome={pg.c} />
                <Persona et="Referente" nome={pg.r} />
              </div>
            )}
          </div>
        )}
        <div style={{ marginTop: "auto" }}>
          {personeSettimana(g).map((x) => (
            <Persona key={x.et} et={x.et} nome={x.nome} grande />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Image C: the same week in one strip, 1080×540. */
function ImmagineC({ g, s }: { g: PulG; s: SettWA }) {
  const pers = personeSettimana(g);
  const celle = [
    ...g.adunanze.map((a) => ({ t: breve(a.data), sotto: "Dopo l'adunanza", piccolo: "", gen: false })),
    ...(g.generale ? [{ t: g.generale.data ? breve(g.generale.data) : "DA DEFINIRE", sotto: "Pulizia generale", piccolo: orarioGen(g), gen: true }] : []),
  ];
  const al = MAIU(intervallo(s.lunedi, s.al)).replace(/ – /, "–").replace(/([A-Z]{3})[A-Z]+/g, "$1");
  return (
    <div className="wa-g" style={{ ...base, width: DIM_GRUPPO.C.w, height: DIM_GRUPPO.C.h }}>
      <div style={{ background: COLORE_GRUPPO, color: "#fff", padding: "36px 52px", display: "flex", justifyContent: "space-between", alignItems: "baseline", flex: "none" }}>
        <span style={{ ...k, color: "#fff", fontSize: g.con ? 27 : 36, letterSpacing: g.con ? ".07em" : ".14em" }}>{g.con ? `Pulizie · ${g.gruppo} + ${g.con}` : `Pulizie · gruppo ${g.gruppo}`}</span>
        <span style={{ fontSize: 54, fontWeight: 800, whiteSpace: "nowrap" }}>{al}</span>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: `repeat(${Math.max(celle.length, 1)}, 1fr)`, textAlign: "center" }}>
        {celle.map((c, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "10px 12px",
              background: c.gen ? TENUE : "#fff",
              borderRight: i < celle.length - 1 ? `4px solid ${LINEA}` : 0,
            }}
          >
            <div style={{ fontSize: 58, fontWeight: 800 }}>{c.t}</div>
            <div style={{ ...k, fontSize: 24, marginTop: 12 }}>{c.sotto}</div>
            {c.piccolo && <div style={{ fontSize: 24, marginTop: 6, color: COLORE_GRUPPO }}>{c.piccolo}</div>}
          </div>
        ))}
      </div>
      {pers.length > 0 && (
        <div style={{ borderTop: `4px solid ${LINEA}`, padding: pers.length > 2 ? "18px 40px" : "26px 52px", display: "flex", justifyContent: "space-between", gap: 20, fontSize: pers.length > 2 ? 27 : 32, flex: "none" }}>
          {pers.map((x) => (
            <span key={x.et}>
              <span style={{ ...k, fontSize: pers.length > 2 ? 20 : 22, ...(pers.length > 2 ? { display: "block", marginBottom: 4 } : {}) }}>{x.breve} </span>
              <b style={{ fontWeight: 700 }}>{MAIU(x.nome)}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ImmagineGruppo({ g, s, tipo, rif }: { g: PulG; s: SettWA; tipo: TipoG; rif?: (el: HTMLDivElement | null) => void }) {
  return <div ref={rif}>{tipo === "A" ? <ImmagineA g={g} s={s} /> : <ImmagineC g={g} s={s} />}</div>;
}

/** PNG of a group image (data URL) at its real size. */
export async function pngGruppo(el: HTMLElement, tipo: TipoG, toPng: (n: HTMLElement, o: Record<string, unknown>) => Promise<string>, fontEmbedCSS?: string) {
  await document.fonts.ready;
  const nodo = (el.firstElementChild as HTMLElement | null) ?? el;
  const opz = {
    width: DIM_GRUPPO[tipo].w,
    height: DIM_GRUPPO[tipo].h,
    pixelRatio: 1,
    cacheBust: false,
    backgroundColor: "#ffffff",
    style: { transform: "none", margin: "0" },
    ...(fontEmbedCSS ? { fontEmbedCSS } : {}),
  };
  await toPng(nodo, opz); // Safari draws the fonts only from the second time
  return toPng(nodo, opz);
}
