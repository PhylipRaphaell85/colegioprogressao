import "dotenv/config";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import usuariosHandler from "./api/usuarios.js";
import matriculasHandler from "./api/matriculas.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const ROOT = __dirname;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon"
};

function servirArquivo(req, res, caminhoUrl){
  let relativo = decodeURIComponent(caminhoUrl.split("?")[0]);
  if (relativo === "/") relativo = "/index.html";
  const arquivo = path.normalize(path.join(ROOT, relativo));
  if (!arquivo.startsWith(ROOT)) {
    res.statusCode = 403;
    return res.end("Forbidden");
  }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) {
      res.statusCode = 404;
      return res.end("Not found");
    }
    res.setHeader("Content-Type", TYPES[path.extname(arquivo).toLowerCase()] || "application/octet-stream");
    res.end(dados);
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url || "/";
  if (url === "/api/usuarios" || url.startsWith("/api/usuarios?")) {
    return usuariosHandler(req, res);
  }
  if (url === "/api/matriculas" || url.startsWith("/api/matriculas?")) {
    return matriculasHandler(req, res);
  }
  servirArquivo(req, res, url);
});

server.listen(PORT, () => {
  console.log(`Servidor em http://127.0.0.1:${PORT}`);
  console.log(`Admin: http://127.0.0.1:${PORT}/LOJA/admin.html`);
});
