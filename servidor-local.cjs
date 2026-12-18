// Servidor só pra testar no computador: node servidor-local.cjs  ->  http://localhost:4173
const http = require("http"), fs = require("fs"), path = require("path");
const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const arq = path.join(__dirname, path.normalize(p));
  if (!arq.startsWith(__dirname)) { res.writeHead(403); return res.end(); }
  fs.readFile(arq, (e, d) => { if (e) { res.writeHead(404); return res.end("404"); }
    res.writeHead(200, { "Content-Type": tipos[path.extname(arq)] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(d); });
}).listen(4173, () => console.log("http://localhost:4173"));
