import { readFile, writeFile } from "node:fs/promises";

const source = JSON.parse(await readFile(new URL("../.local-data/countries.json", import.meta.url), "utf8"));
const places = {};
const numeric = {};
const ptRegion = new Intl.DisplayNames("pt-BR", { type: "region" });

for (const item of source) {
  const code = item.cca2;
  if (!code || !Array.isArray(item.latlng) || item.latlng.length !== 2) continue;
  let name = item.translations?.por?.common || item.name?.common || code;
  try {
    const localized = ptRegion.of(code);
    if (localized && localized !== code) name = localized;
  } catch {}
  places[code] = [Number(item.latlng[1].toFixed(2)), Number(item.latlng[0].toFixed(2)), name];
  if (item.ccn3) {
    numeric[String(item.ccn3).padStart(3, "0")] = code;
    numeric[String(Number(item.ccn3))] = code;
  }
}

if (!places.XK) places.XK = [20.9, 42.6, "Kosovo"];

const content = `window.MERIDIANO_GEO = ${JSON.stringify({ places, numeric })};\n`;
await writeFile(new URL("../dist/geo-ref.js", import.meta.url), content, "utf8");
console.log(`Generated dist/geo-ref.js (${Object.keys(places).length} places, ${Object.keys(numeric).length} numeric mappings)`);
