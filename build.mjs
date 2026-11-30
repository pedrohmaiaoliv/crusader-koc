import { mkdir, readFile, writeFile } from "node:fs/promises";
const assets = {};
const paths = {
  "index.html":"text/html","style.css":"text/css","app.js":"text/javascript","data.js":"text/javascript","historical-milestones.js":"text/javascript","incidentes.js":"text/javascript",
  "cross-checks.js":"text/javascript","geo-ref.js":"text/javascript",
  "projeto.html":"text/html","projeto.js":"text/javascript",
  "osint.html":"text/html","osint.js":"text/javascript","osint-data.js":"text/javascript",
  "world.json":"application/json","historico.json":"application/json","historico-tendencias.json":"application/json","recentes.json":"application/json",
  "tendencias.html":"text/html","tendencias.js":"text/javascript","tendencias.json":"application/json",
  "vendor/d3-array.js":"text/javascript","vendor/d3-geo.js":"text/javascript",
  "vendor/topojson.js":"text/javascript",
  "fonts/orbitron.ttf":"font/ttf","fonts/rajdhani-medium.ttf":"font/ttf",
  "fonts/rajdhani-bold.ttf":"font/ttf","fonts/share-tech-mono.ttf":"font/ttf",
  "fonts/orbitron-OFL.txt":"text/plain","fonts/rajdhani-OFL.txt":"text/plain",
  "fonts/share-tech-mono-OFL.txt":"text/plain"
};
for (const [name,mime] of Object.entries(paths)) {
  const file=new URL("./dist/"+name,import.meta.url);
  const binary=mime.startsWith("font/");
  assets["/"+name]=[await readFile(file,binary ? "base64" : "utf8"),mime,binary];
}
const core=await readFile(new URL("./worker.mjs",import.meta.url),"utf8");
const bundle="const ASSETS = "+JSON.stringify(assets)+";\n"+core;
await mkdir(new URL("./dist/server/",import.meta.url),{recursive:true});
await writeFile(new URL("./dist/server/index.js",import.meta.url),bundle);

// Emit Cloudflare Build Output Specification v0 for `cf deploy --prebuilt`
const cfRoot=new URL("./.cloudflare/output/v0/",import.meta.url);
const cfWorkerDir=new URL("./workers/default/",cfRoot);
const cfBundleDir=new URL("./bundle/",cfWorkerDir);
await mkdir(cfBundleDir,{recursive:true});
await writeFile(new URL("./config.json",cfRoot),JSON.stringify({buildContext:{isPreview:false}},null,2)+"\n");
await writeFile(new URL("./worker.config.json",cfWorkerDir),JSON.stringify({
  name:"crusader-kingdom-of-ciber",
  compatibilityDate:"2026-11-29",
  observability:{
    enabled:true,
    traces:{enabled:true}
  },
  env:{
    AI:{type:"ai"},
    HISTORY_KV:{type:"kv",id:"5be0b34166064a338cbd8d09806955e5"}
  },
  triggers:[
    {type:"scheduled",schedule:"*/15 * * * *"},
    {type:"scheduled",schedule:"2,17,32,47 * * * *"}
  ],
  manifest:{
    type:"complete",
    mainModule:"index.js",
    modules:{"index.js":{type:"esm"}}
  }
},null,2)+"\n");
await writeFile(new URL("./index.js",cfBundleDir),bundle);
