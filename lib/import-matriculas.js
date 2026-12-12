import { atualizarMatricula, buscarMatricula, criarMatricula } from "./db.js";

function normalizarCabecalho(texto){
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function parseCsv(texto){
  const linhas = [];
  let atual = "";
  let campo = [];
  let emAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const prox = texto[i + 1];
    if (emAspas) {
      if (c === '"' && prox === '"') {
        atual += '"';
        i++;
      } else if (c === '"') {
        emAspas = false;
      } else {
        atual += c;
      }
      continue;
    }
    if (c === '"') {
      emAspas = true;
      continue;
    }
    if (c === ",") {
      campo.push(atual);
      atual = "";
      continue;
    }
    if (c === "\n" || (c === "\r" && prox === "\n")) {
      campo.push(atual);
      linhas.push(campo);
      campo = [];
      atual = "";
      if (c === "\r") i++;
      continue;
    }
    if (c === "\r") {
      campo.push(atual);
      linhas.push(campo);
      campo = [];
      atual = "";
      continue;
    }
    atual += c;
  }
  if (atual.length || campo.length) {
    campo.push(atual);
    linhas.push(campo);
  }
  return linhas.filter(l => l.some(v => String(v || "").trim()));
}

const MAPA = {
  matricula: ["matricula", "chave", "matriculaaluno", "ra", "codigo"],
  nome_aluno: ["nomealuno", "aluno", "nome", "nomedoaluno"],
  nome_resp: ["nomeresp", "responsavel", "nomedoresponsavel", "nomeresponsavel", "pai", "mae"],
  cpf_resp: ["cpfresp", "cpf", "cpfdoreresponsavel"],
  tel_resp: ["telresp", "telefone", "celular", "fone", "whatsapp"]
};

function mapearColunas(cabecalhos){
  const idxs = {};
  const norms = cabecalhos.map(normalizarCabecalho);
  for (const [campo, aliases] of Object.entries(MAPA)) {
    const i = norms.findIndex(h => aliases.includes(h));
    if (i >= 0) idxs[campo] = i;
  }
  return idxs;
}

function linhaParaDados(valores, idxs){
  const pegar = (campo) => {
    const i = idxs[campo];
    return i === undefined ? "" : String(valores[i] || "").trim();
  };
  const matricula = pegar("matricula");
  return {
    matricula,
    nome_aluno: pegar("nome_aluno") || matricula,
    nome_resp: pegar("nome_resp"),
    cpf_resp: pegar("cpf_resp"),
    tel_resp: pegar("tel_resp"),
    ativo: 1
  };
}

export async function importarMatriculasCsv(texto){
  const linhas = parseCsv(String(texto || "").replace(/^\uFEFF/, ""));
  if (linhas.length < 2) {
    throw new Error("CSV sem dados. Exporte a planilha com cabeçalho.");
  }
  const idxs = mapearColunas(linhas[0]);
  if (idxs.matricula === undefined) {
    throw new Error("Não achei a coluna de matrícula. Cabeçalhos: " + linhas[0].join(" | "));
  }

  let criados = 0;
  let atualizados = 0;
  let ignorados = 0;

  for (const valores of linhas.slice(1)) {
    const dados = linhaParaDados(valores, idxs);
    if (!dados.matricula) {
      ignorados++;
      continue;
    }
    const existente = await buscarMatricula(dados.matricula);
    if (existente) {
      await atualizarMatricula(dados.matricula, {
        nome_aluno: dados.nome_aluno,
        nome_resp: dados.nome_resp,
        cpf_resp: dados.cpf_resp,
        tel_resp: dados.tel_resp
      });
      atualizados++;
    } else {
      await criarMatricula(dados);
      criados++;
    }
  }

  return { criados, atualizados, ignorados, total: linhas.length - 1 };
}
