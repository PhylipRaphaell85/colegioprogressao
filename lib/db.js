import mysql from "mysql2/promise";
<<<<<<< HEAD
import { get, put } from "@vercel/blob";

const USUARIOS_PATH = "loja/admin-usuarios.json";
const MATRICULAS_PATH = "loja/matriculas.json";

let pool;

function usaBlob(){
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getPool(){
=======

let pool;

export function getPool(){
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "progressao_loja",
      waitForConnections: true,
      connectionLimit: 5
    });
  }
  return pool;
}

<<<<<<< HEAD
async function lerJsonBlob(pathname, fallback){
  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode === 404) return fallback;
    const texto = await new Response(result.stream).text();
    if (!texto) return fallback;
    const dados = JSON.parse(texto);
    return dados ?? fallback;
  } catch (erro) {
    if (String(erro?.message || "").includes("404") || erro?.status === 404) {
      return fallback;
    }
    throw erro;
  }
}

async function gravarJsonBlob(pathname, dados){
  await put(pathname, JSON.stringify(dados), {
    access: "private",
    contentType: "application/json",
    allowOverwrite: true
  });
}

export async function listarUsuarios(){
  if (usaBlob()) {
    const lista = await lerJsonBlob(USUARIOS_PATH, []);
    return Array.isArray(lista) ? lista : [];
  }
=======
export async function listarUsuarios(){
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const [rows] = await getPool().query(
    "SELECT id, usuario, senha, criado_em FROM admin_usuarios ORDER BY usuario ASC"
  );
  return rows;
}

export async function listarUsuariosPublicos(){
<<<<<<< HEAD
  const lista = await listarUsuarios();
  return lista.map(item => ({
    usuario: item.usuario,
    criado_em: item.criado_em || null
  }));
=======
  const [rows] = await getPool().query(
    "SELECT usuario, criado_em FROM admin_usuarios ORDER BY usuario ASC"
  );
  return rows;
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
}

export async function credencialExiste(usuario, senha){
  if (usuario === "admin" && senha === "master") return true;
<<<<<<< HEAD
  const lista = await listarUsuarios();
  return lista.some(item => item.usuario === usuario && item.senha === senha);
}

export async function criarUsuario(usuario, senha){
  if (usaBlob()) {
    const lista = await listarUsuarios();
    if (lista.some(item => item.usuario.toLowerCase() === usuario.toLowerCase())) {
      const erro = new Error("duplicate");
      erro.code = "ER_DUP_ENTRY";
      throw erro;
    }
    lista.push({ usuario, senha, criado_em: new Date().toISOString() });
    await gravarJsonBlob(USUARIOS_PATH, lista);
    return;
  }
=======
  const [rows] = await getPool().query(
    "SELECT id FROM admin_usuarios WHERE usuario = ? AND senha = ? LIMIT 1",
    [usuario, senha]
  );
  return rows.length > 0;
}

export async function criarUsuario(usuario, senha){
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  await getPool().query(
    "INSERT INTO admin_usuarios (usuario, senha) VALUES (?, ?)",
    [usuario, senha]
  );
}

export async function removerUsuario(usuario){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await listarUsuarios();
    const nova = lista.filter(item => item.usuario !== usuario);
    if (nova.length === lista.length) return false;
    await gravarJsonBlob(USUARIOS_PATH, nova);
    return true;
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const [result] = await getPool().query(
    "DELETE FROM admin_usuarios WHERE usuario = ?",
    [usuario]
  );
  return result.affectedRows > 0;
}

export async function listarMatriculas(){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await lerJsonBlob(MATRICULAS_PATH, []);
    const arr = Array.isArray(lista) ? lista : [];
    return arr.slice().sort((a, b) => {
      if (Boolean(b.ativo) - Boolean(a.ativo)) return Boolean(b.ativo) - Boolean(a.ativo);
      return String(a.nome_aluno || "").localeCompare(String(b.nome_aluno || ""), "pt-BR");
    });
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const [rows] = await getPool().query(
    `SELECT id, matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo, criado_em
     FROM matriculas
     ORDER BY ativo DESC, nome_aluno ASC, matricula ASC`
  );
  return rows;
}

export async function buscarMatricula(matricula){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await listarMatriculas();
    return lista.find(item => String(item.matricula) === String(matricula)) || null;
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const [rows] = await getPool().query(
    `SELECT id, matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo
     FROM matriculas
     WHERE matricula = ?
     LIMIT 1`,
    [matricula]
  );
  return rows[0] || null;
}

export async function criarMatricula(dados){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await lerJsonBlob(MATRICULAS_PATH, []);
    if (lista.some(item => String(item.matricula) === String(dados.matricula))) {
      const erro = new Error("duplicate");
      erro.code = "ER_DUP_ENTRY";
      throw erro;
    }
    lista.push({
      id: Date.now(),
      matricula: dados.matricula,
      nome_aluno: dados.nome_aluno || "",
      nome_resp: dados.nome_resp || "",
      cpf_resp: dados.cpf_resp || "",
      tel_resp: dados.tel_resp || "",
      ativo: dados.ativo === 0 ? 0 : 1,
      criado_em: new Date().toISOString()
    });
    await gravarJsonBlob(MATRICULAS_PATH, lista);
    return;
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  await getPool().query(
    `INSERT INTO matriculas (matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      dados.matricula,
      dados.nome_aluno || "",
      dados.nome_resp || "",
      dados.cpf_resp || "",
      dados.tel_resp || "",
      dados.ativo === 0 ? 0 : 1
    ]
  );
}

export async function atualizarMatricula(matricula, dados){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await lerJsonBlob(MATRICULAS_PATH, []);
    const idx = lista.findIndex(item => String(item.matricula) === String(matricula));
    if (idx < 0) return false;
    for (const chave of ["nome_aluno", "nome_resp", "cpf_resp", "tel_resp", "ativo"]) {
      if (dados[chave] !== undefined) lista[idx][chave] = dados[chave];
    }
    await gravarJsonBlob(MATRICULAS_PATH, lista);
    return true;
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const campos = [];
  const valores = [];
  for (const chave of ["nome_aluno", "nome_resp", "cpf_resp", "tel_resp", "ativo"]) {
    if (dados[chave] !== undefined) {
      campos.push(`${chave} = ?`);
      valores.push(dados[chave]);
    }
  }
  if (!campos.length) return false;
  valores.push(matricula);
  const [result] = await getPool().query(
    `UPDATE matriculas SET ${campos.join(", ")} WHERE matricula = ?`,
    valores
  );
  return result.affectedRows > 0;
}

export async function removerMatricula(matricula){
<<<<<<< HEAD
  if (usaBlob()) {
    const lista = await lerJsonBlob(MATRICULAS_PATH, []);
    const nova = lista.filter(item => String(item.matricula) !== String(matricula));
    if (nova.length === lista.length) return false;
    await gravarJsonBlob(MATRICULAS_PATH, nova);
    return true;
  }
=======
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
  const [result] = await getPool().query(
    "DELETE FROM matriculas WHERE matricula = ?",
    [matricula]
  );
  return result.affectedRows > 0;
}
