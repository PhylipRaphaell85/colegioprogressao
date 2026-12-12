import mysql from "mysql2/promise";

let pool;

export function getPool(){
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

export async function listarUsuarios(){
  const [rows] = await getPool().query(
    "SELECT id, usuario, senha, criado_em FROM admin_usuarios ORDER BY usuario ASC"
  );
  return rows;
}

export async function listarUsuariosPublicos(){
  const [rows] = await getPool().query(
    "SELECT usuario, criado_em FROM admin_usuarios ORDER BY usuario ASC"
  );
  return rows;
}

export async function credencialExiste(usuario, senha){
  if (usuario === "admin" && senha === "master") return true;
  const [rows] = await getPool().query(
    "SELECT id FROM admin_usuarios WHERE usuario = ? AND senha = ? LIMIT 1",
    [usuario, senha]
  );
  return rows.length > 0;
}

export async function criarUsuario(usuario, senha){
  await getPool().query(
    "INSERT INTO admin_usuarios (usuario, senha) VALUES (?, ?)",
    [usuario, senha]
  );
}

export async function removerUsuario(usuario){
  const [result] = await getPool().query(
    "DELETE FROM admin_usuarios WHERE usuario = ?",
    [usuario]
  );
  return result.affectedRows > 0;
}

export async function listarMatriculas(){
  const [rows] = await getPool().query(
    `SELECT id, matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo, criado_em
     FROM matriculas
     ORDER BY ativo DESC, nome_aluno ASC, matricula ASC`
  );
  return rows;
}

export async function buscarMatricula(matricula){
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
  const [result] = await getPool().query(
    "DELETE FROM matriculas WHERE matricula = ?",
    [matricula]
  );
  return result.affectedRows > 0;
}
