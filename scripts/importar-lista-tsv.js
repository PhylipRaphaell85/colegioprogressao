import "dotenv/config";
import fs from "node:fs";
import { criarMatricula, buscarMatricula, atualizarMatricula } from "../lib/db.js";

const arquivo = process.argv[2];
if (!arquivo) {
  console.error("Uso: node scripts/importar-lista-tsv.js arquivo.tsv");
  process.exit(1);
}

const linhas = fs.readFileSync(arquivo, "utf8")
  .replace(/^\uFEFF/, "")
  .split(/\r?\n/)
  .map(l => l.trim())
  .filter(Boolean);

let criados = 0, atualizados = 0, ignorados = 0;

for (const linha of linhas) {
  const partes = linha.includes("\t") ? linha.split("\t") : linha.split(/\s{2,}/);
  if (partes.length < 5) {
    // tentar: resp, cpf, tel, aluno..., matricula no fim
    const bits = linha.split("\t");
    if (bits.length < 5) { ignorados++; continue; }
  }
  const cols = linha.split("\t").map(s => s.trim());
  if (cols.length < 5) { ignorados++; continue; }
  const nome_resp = cols[0] || "";
  const cpf_resp = cols[1] || "";
  const tel_resp = cols[2] || "";
  const matricula = cols[cols.length - 1] || "";
  const nome_aluno = cols.slice(3, -1).join(" ").trim() || matricula;
  if (!matricula || !/^\d+$/.test(matricula)) { ignorados++; continue; }

  const dados = { matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo: 1 };
  const existente = await buscarMatricula(matricula);
  if (existente) {
    await atualizarMatricula(matricula, {
      nome_aluno, nome_resp, cpf_resp, tel_resp
    });
    atualizados++;
  } else {
    await criarMatricula(dados);
    criados++;
  }
}

console.log(JSON.stringify({ criados, atualizados, ignorados, total: linhas.length }, null, 2));
