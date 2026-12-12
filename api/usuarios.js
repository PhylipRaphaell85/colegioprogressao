import {
  credencialExiste,
  criarUsuario,
  listarUsuariosPublicos,
  removerUsuario
} from "../lib/db.js";

function json(res, status, body){
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function lerBody(req){
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      const bruto = Buffer.concat(chunks).toString("utf8");
      if (!bruto) return resolve({});
      try {
        resolve(JSON.parse(bruto));
      } catch {
        reject(new Error("json"));
      }
    });
    req.on("error", reject);
  });
}

function adminDoHeader(req){
  return {
    usuario: String(req.headers["x-admin-user"] || "").trim(),
    senha: String(req.headers["x-admin-pass"] || "")
  };
}

export default async function handler(req, res){
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-User, X-Admin-Pass");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  try {
    if (req.method === "GET") {
      const lista = await listarUsuariosPublicos();
      return json(res, 200, { usuarios: lista });
    }

    if (req.method === "POST") {
      const body = await lerBody(req);
      const acao = String(body.acao || "criar");

      if (acao === "login") {
        const usuario = String(body.usuario || "").trim();
        const senha = String(body.senha || "");
        const ok = await credencialExiste(usuario, senha);
        return json(res, ok ? 200 : 401, { ok });
      }

      const auth = adminDoHeader(req);
      if (!(await credencialExiste(auth.usuario, auth.senha))) {
        return json(res, 401, { erro: "Sem permissão." });
      }

      const usuario = String(body.usuario || "").trim();
      const senha = String(body.senha || "");
      if (!usuario || !senha) {
        return json(res, 400, { erro: "Informe usuário e senha." });
      }
      if (usuario.toLowerCase() === "admin") {
        return json(res, 400, { erro: "Esse usuário já existe." });
      }

      try {
        await criarUsuario(usuario, senha);
      } catch (erro) {
        if (erro && erro.code === "ER_DUP_ENTRY") {
          return json(res, 409, { erro: "Esse usuário já existe." });
        }
        throw erro;
      }
      return json(res, 201, { ok: true, usuario });
    }

    if (req.method === "DELETE") {
      const auth = adminDoHeader(req);
      if (!(await credencialExiste(auth.usuario, auth.senha))) {
        return json(res, 401, { erro: "Sem permissão." });
      }
      const url = new URL(req.url, "http://localhost");
      const usuario = String(url.searchParams.get("usuario") || "").trim();
      if (!usuario) {
        return json(res, 400, { erro: "Informe o usuário." });
      }
      const removido = await removerUsuario(usuario);
      return json(res, removido ? 200 : 404, { ok: removido });
    }

    return json(res, 405, { erro: "Método não permitido." });
  } catch (erro) {
    console.error(erro);
    return json(res, 500, { erro: "Falha no banco de dados." });
  }
}
