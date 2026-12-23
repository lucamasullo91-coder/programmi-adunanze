// The slide to project in the Hall at the end of the meeting: which groups stay for the cleaning (1920×1080, dark).
// From the cleaning program (published, otherwise the one in preparation). Never the coordinator's name (Luca, 24 Dec 2026).
import { giornoIt } from "./reparti";

export type SalaWA = { gruppi: string[]; tutti: boolean; adunanze: { tipo: "INFRA" | "FINE"; data: string }[]; generale: { data: string; gruppi: string[] } | null };
export const DIM_SALA = { w: 1920, h: 1080 } as const;
const minuscolo = (d: string) => {
  const t = giornoIt(d);
  return t.charAt(0).toLowerCase() + t.slice(1).toLowerCase();
};
const CHIARO = "#C9D9E8";

/** Letters fit the 1696 px of the line: two short surnames are huge, long ones get smaller. */
const corpo = (t: string) => Math.min(146, Math.floor(1696 / (t.length * 0.66)));

export function DiapositivaSala({ s, tipo, cong, rif }: { s: SalaWA; tipo: "INFRA" | "FINE"; cong: string; rif?: (el: HTMLDivElement | null) => void }) {
  const a = s.adunanze.find((x) => x.tipo === tipo);
  if (!a) return null;
  const gen = s.generale?.data && s.generale.data >= a.data ? s.generale : null; // already done = not shown
  const altri = gen ? gen.gruppi.filter((g) => !s.gruppi.some((x) => x.toLowerCase() === g.toLowerCase())) : [];
  const testo = s.gruppi.join(" + ");
  return (
    <div
      ref={rif}
      style={{ width: DIM_SALA.w, height: DIM_SALA.h, boxSizing: "border-box", padding: "88px 112px 80px", background: "#16324A", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: '"Fira Sans", system-ui, sans-serif', textAlign: "left", lineHeight: 1.2, WebkitFontSmoothing: "antialiased" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 27, lineHeight: 1, fontWeight: 600, letterSpacing: ".3em", textTransform: "uppercase", color: CHIARO }}>{cong}</div>
          <div style={{ width: 220, height: 7, background: "#F2C66D", margin: "20px 0 30px" }} />
          <div style={{ fontSize: 84, lineHeight: 1, fontWeight: 800, textTransform: "uppercase" }}>Pulizia della Sala</div>
          <div style={{ fontSize: 44, fontWeight: 500, color: CHIARO, marginTop: 16 }}>Al termine dell’adunanza di {minuscolo(a.data)}</div>
        </div>
        <svg width="190" height="190" viewBox="3 2 18 19" stroke="#F2C66D" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18.5 3.5 13 11M10.2 9.2 15.4 12.8 13.6 15.3 8.4 11.7ZM8.4 11.7 5 18.2c-.3.6.1 1.3.8 1.3h6.1c.4 0 .8-.2 1-.6l.7-3.6M8.6 19.4l1.6-4M11.2 19.4l1-3.2" />
        </svg>
      </div>
      <div style={{ borderTop: "3px solid #35556F", borderBottom: "3px solid #35556F", padding: "46px 0 50px" }}>
        <div style={{ fontSize: 40, lineHeight: 1, fontWeight: 500, color: CHIARO, marginBottom: 26 }}>{s.tutti ? "Questa settimana" : s.gruppi.length > 1 ? "Gruppi di turno" : "Gruppo di turno"}</div>
        <div data-gruppi style={{ fontSize: corpo(testo), lineHeight: 1, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap", letterSpacing: "-.01em" }}>
          {s.gruppi.map((g, i) => (
            <span key={g}>
              {i > 0 && <span style={{ fontWeight: 400, color: "#F2C66D" }}> + </span>}
              {g}
            </span>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 114 }}>
        <div style={{ fontSize: 46, fontWeight: 500, color: CHIARO }}>Grazie per il vostro aiuto!</div>
        {gen && (
          <div style={{ display: "flex", alignItems: "center", gap: 36, background: "#F2C66D", color: "#1F2630", borderRadius: 12, padding: altri.length ? "20px 44px" : "30px 44px" }}>
            <div style={{ fontSize: 40, lineHeight: 1.1, fontWeight: 500 }}>Pulizia generale</div>
            <div style={{ fontSize: 54, lineHeight: 1.05, fontWeight: 800 }}>
              {minuscolo(gen.data)}
              {altri.length > 0 && <div style={{ fontSize: 32, fontWeight: 600, marginTop: 4 }}>{(gen.gruppi.length > 1 ? "gruppi " : "gruppo ") + gen.gruppi.join(" + ")}</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export async function pngSala(el: HTMLElement, toPng: (n: HTMLElement, o: Record<string, unknown>) => Promise<string>, fontEmbedCSS?: string) {
  await document.fonts.ready;
  const opz = { width: DIM_SALA.w, height: DIM_SALA.h, pixelRatio: 1, cacheBust: false, backgroundColor: "#16324A", style: { transform: "none", margin: "0" }, ...(fontEmbedCSS ? { fontEmbedCSS } : {}) };
  await toPng(el, opz); // Safari draws the fonts only from the second time
  return toPng(el, opz);
}
