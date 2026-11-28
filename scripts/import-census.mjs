import { readFile, writeFile } from "node:fs/promises";
import { readCensus } from "../worker.mjs";

const input = process.argv[2];
const endpoint = "https://breachcensus.com/feed.xml";
const xml = input
  ? await readFile(input, "utf8")
  : await fetch(endpoint, {signal: AbortSignal.timeout(15000)}).then(response => {
      if (!response.ok) throw new Error("Breach Census returned " + response.status);
      return response.text();
    });
const entries = readCensus(xml);
if (!entries.length) throw new Error("No formatted records in Breach Census feed");
const newest = entries.reduce((latest, row) => row[1] > latest ? row[1] : latest, "");
const destination = new URL("../dist/recentes.json", import.meta.url);
await writeFile(destination, JSON.stringify({entries, newest, mode:"snapshot", checkedAt:null}) + "\n");
console.log(entries.length + " records, latest " + newest);
