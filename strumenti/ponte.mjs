// Prepara il rilascio del server del portale:
//  - portale/versione.txt  = impronta SHA-256 di Codice.gs (il ponte la confronta prima di usare il codice)
//  - portale/Ponte.gs      = l'unico codice che sta in Apps Script (cambia solo se nascono funzioni nuove con un attivatore o un permesso)
// Uso: node strumenti/ponte.mjs   (lo fa anche «npm run build»)
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const cod = readFileSync("portale/Codice.gs", "utf8");
new Function(cod); // il codice si legge senza errori
writeFileSync("portale/versione.txt", createHash("sha256").update(cod, "utf8").digest("hex") + "\n");
const pubbliche = [...cod.matchAll(/^function (\w+)/gm)].map((m) => m[1]).filter((n) => !n.endsWith("_"));
const doppie = pubbliche.filter((n, i) => pubbliche.indexOf(n) !== i);
if (doppie.length) throw new Error("Funzioni doppie: " + doppie.join(", "));
const base = readFileSync("strumenti/ponte.base.gs", "utf8");
writeFileSync("portale/Ponte.gs", base.trimEnd() + "\n" + pubbliche.map((n) => `function ${n}(...a) { return F_('${n}', a); }`).join("\n") + "\n");
console.log("versione e ponte aggiornati:", pubbliche.length, "funzioni");
