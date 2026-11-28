import { mkdir, readFile, writeFile } from "node:fs/promises";
const assets = {};
const paths = {
  "index.html":"text/html","style.css":"text/css","app.js":"text/javascript","data.js":"text/javascript",
  "cross-checks.js":"text/javascript","telemetria.html":"text/html",
  "osint.html":"text/html","osint.js":"text/javascript","osint-data.js":"text/javascript","pizza-data.js":"text/javascript",
  "world.json":"application/json","historico.json":"application/json","recentes.json":"application/json",
  "tendencias.html":"text/html","tendencias.js":"text/javascript","tendencias.json":"application/json",
  "vendor/d3-array.js":"text/javascript","vendor/d3-geo.js":"text/javascript",
  "vendor/topojson.js":"text/javascript"
};
for (const [name,mime] of Object.entries(paths)) {
  assets["/"+name]=[await readFile(new URL("./dist/"+name,import.meta.url),"utf8"),mime];
}
const core=await readFile(new URL("./worker.mjs",import.meta.url),"utf8");
await mkdir(new URL("./dist/server/",import.meta.url),{recursive:true});
await writeFile(new URL("./dist/server/index.js",import.meta.url),"const ASSETS = "+JSON.stringify(assets)+";\n"+core);
