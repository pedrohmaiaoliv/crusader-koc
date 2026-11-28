import { createServer } from "node:http";
import worker from "./dist/server/index.js";
const host="127.0.0.1", port=Number(process.argv[2] || 8765);
const server=createServer(async (request,response)=>{
  try {
    const result=await worker.fetch(new Request("http://"+host+":"+port+request.url,{method:request.method}));
    response.writeHead(result.status,Object.fromEntries(result.headers));
    response.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    response.writeHead(500);
    response.end();
  }
});
server.listen(port,host,()=>process.stdout.write("http://"+host+":"+port+"/\n"));
