import {
  atualizarMatricula,
  buscarMatricula,
  criarMatricula,
  credencialExiste,
  listarMatriculas,
  removerMatricula
} from "../lib/db.js";
import { importarMatriculasCsv } from "../lib/import-matriculas.js";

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

async function exigeAdmin(req, res){
  const auth = adminDoHeader(req);
  if (!(await credencialExiste(auth.usuario, auth.senha))) {
    json(res, 401, { erro: "Sem permissão." });
    return false;
  }
  return true;
}

export default async function handler(req, res){
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-User, X-Admin-Pass");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  try {
    const url = new URL(req.url, "http://localhost");

    if (req.method === "GET") {
      const chave = String(url.searchParams.get("chave") || "").trim();
      if (chave) {
        const aluno = await buscarMatricula(chave);
        if (!aluno) {
          return json(res, 200, { existe: false });
        }
        if (!aluno.ativo) {
          return json(res, 200, {
            existe: false,
            bloqueado: true,
            mensagem: "Matrícula bloqueada. Fale com a secretaria."
          });
        }
        return json(res, 200, {
          existe: true,
          matricula: aluno.matricula,
          nomeAluno: aluno.nome_aluno,
          nomeResp: aluno.nome_resp
        });
      }

      if (!(await exigeAdmin(req, res))) return;
      const lista = await listarMatriculas();
      return json(res, 200, { matriculas: lista });
    }

    if (req.method === "POST") {
      if (!(await exigeAdmin(req, res))) return;
      const body = await lerBody(req);

      if (body.acao === "importar") {
        const csv = String(body.csv || "");
        if (!csv.trim()) {
          return json(res, 400, { erro: "Envie o conteúdo CSV da planilha." });
        }
        try {
          const resultado = await importarMatriculasCsv(csv);
          return json(res, 200, { ok: true, ...resultado });
        } catch (erro) {
          return json(res, 400, { erro: erro.message || "Falha ao importar CSV." });
        }
      }

      const matricula = String(body.matricula || "").trim();
      const nome_aluno = String(body.nome_aluno || body.nomeAluno || "").trim();
      const nome_resp = String(body.nome_resp || body.nomeResp || "").trim();
      const cpf_resp = String(body.cpf_resp || body.cpfResp || "").trim();
      const tel_resp = String(body.tel_resp || body.telResp || "").trim();
      const ativo = body.ativo === 0 || body.ativo === false ? 0 : 1;

      if (!matricula || !nome_aluno) {
        return json(res, 400, { erro: "Informe matrícula e nome do aluno." });
      }

      try {
        await criarMatricula({ matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo });
      } catch (erro) {
        if (erro && erro.code === "ER_DUP_ENTRY") {
          return json(res, 409, { erro: "Essa matrícula já está cadastrada." });
        }
        throw erro;
      }
      return json(res, 201, { ok: true, matricula });
    }

    if (req.method === "PATCH") {
      if (!(await exigeAdmin(req, res))) return;
      const body = await lerBody(req);
      const matricula = String(body.matricula || url.searchParams.get("matricula") || "").trim();
      if (!matricula) {
        return json(res, 400, { erro: "Informe a matrícula." });
      }

      const dados = {};
      if (body.nome_aluno !== undefined || body.nomeAluno !== undefined) {
        dados.nome_aluno = String(body.nome_aluno || body.nomeAluno || "").trim();
      }
      if (body.nome_resp !== undefined || body.nomeResp !== undefined) {
        dados.nome_resp = String(body.nome_resp || body.nomeResp || "").trim();
      }
      if (body.cpf_resp !== undefined || body.cpfResp !== undefined) {
        dados.cpf_resp = String(body.cpf_resp || body.cpfResp || "").trim();
      }
      if (body.tel_resp !== undefined || body.telResp !== undefined) {
        dados.tel_resp = String(body.tel_resp || body.telResp || "").trim();
      }
      if (body.ativo !== undefined) {
        dados.ativo = body.ativo === 0 || body.ativo === false || body.ativo === "0" ? 0 : 1;
      }

      const ok = await atualizarMatricula(matricula, dados);
      return json(res, ok ? 200 : 404, { ok });
    }

    if (req.method === "DELETE") {
      if (!(await exigeAdmin(req, res))) return;
      const matricula = String(url.searchParams.get("matricula") || "").trim();
      if (!matricula) {
        return json(res, 400, { erro: "Informe a matrícula." });
      }
      const ok = await removerMatricula(matricula);
      return json(res, ok ? 200 : 404, { ok });
    }

    return json(res, 405, { erro: "Método não permitido." });
  } catch (erro) {
    console.error(erro);
    return json(res, 500, { erro: "Falha no banco de dados." });
  }
}
