import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import worker, { publicDatasets } from "./dist/server/index.js";
import { readSnapshot } from "./scripts/local-data.mjs";

const host = "127.0.0.1", port = Number(process.argv[2] || 8765);
const snapshotFile = new URL("./.local-data/snapshot.json", import.meta.url);
const archiveFiles = {
  umd: new URL("./.local-data/archive-umd.json", import.meta.url),
  ransomwatch: new URL("./.local-data/archive-ransomwatch.json", import.meta.url),
  eurepoc: new URL("./.local-data/archive-eurepoc.json", import.meta.url)
};
const snapshotPaths = new Set(["/api/update-status","/api/incidents","/api/breaches","/api/news",...publicDatasets.map(source=>source.path)]);

let cachedSnapshot = null;
let cachedMtime = 0;

async function getCachedSnapshot() {
  try {
    const info = await stat(snapshotFile);
    if (cachedSnapshot && info.mtimeMs === cachedMtime) return cachedSnapshot;
    cachedSnapshot = await readSnapshot();
    cachedMtime = info.mtimeMs;
    return cachedSnapshot;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

const server = createServer(async (request, response) => {
  try {
    const forwarded = {};
    // O /api/impact exige Sec-Fetch-Site; a prévia local repassa o que o navegador enviou.
    if (request.headers["sec-fetch-site"]) forwarded["Sec-Fetch-Site"] = request.headers["sec-fetch-site"];
    const input = new Request("http://" + host + ":" + port + request.url, { method: request.method, headers: forwarded });
    const reqUrl = new URL(input.url);
    const { pathname } = reqUrl;
    let result;
    if (pathname === "/api/archive" && /^(GET|HEAD)$/.test(input.method)) {
      const part = (reqUrl.searchParams.get("part") || "").toLowerCase();
      if (Object.hasOwn(archiveFiles, part)) {
        try {
          const raw = await readFile(archiveFiles[part], "utf8");
          result = new Response(raw, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
        } catch {
          result = Response.json({ part, rows: [], mode: "unavailable" }, { headers: { "Cache-Control": "no-store" } });
        }
      } else {
        result = Response.json({ part, rows: [], mode: "invalid" }, { status: 400 });
      }
    } else {
      const isLocalApi = snapshotPaths.has(pathname);
      const snapshot = isLocalApi && /^(GET|HEAD)$/.test(input.method) ? await getCachedSnapshot() : null;
      let data = snapshot?.responses[pathname];
      if (pathname === "/api/update-status" && /^(GET|HEAD)$/.test(input.method)) {
        data = { mode: "local", checkedAt: snapshot?.checkedAt, sources: snapshot?.sources ?? [] };
      }
      result = data ? Response.json(data, { headers: { "Cache-Control": "no-store" } }) : await worker.fetch(input);
    }
    const headers = Object.fromEntries(result.headers);
    if (input.method === "HEAD") {
      response.writeHead(result.status, headers);
      response.end();
      return;
    }
    let body = Buffer.from(await result.arrayBuffer());
    const contentType = headers["content-type"] || "";
    const acceptsGzip = /\bgzip\b/i.test(request.headers["accept-encoding"] || "");
    if (acceptsGzip && body.length > 1024 && /(?:text\/|javascript|json)/i.test(contentType)) {
      body = gzipSync(body);
      headers["content-encoding"] = "gzip";
      headers["vary"] = "Accept-Encoding";
      delete headers["content-length"];
    }
    response.writeHead(result.status, headers);
    response.end(body);
  } catch (error) {
    console.error(error);
    response.writeHead(500);
    response.end();
  }
});
server.listen(port, host, () => process.stdout.write("http://" + host + ":" + port + "/\n"));
