<?php
require __DIR__ . "/_lib.php";
progressao_cors();

$method = progressao_method();
$pdo = progressao_db();

try {
  if ($method === "GET") {
    $rows = $pdo->query(
      "SELECT usuario, criado_em FROM admin_usuarios ORDER BY usuario ASC"
    )->fetchAll();
    progressao_json(200, ["usuarios" => $rows]);
  }

  if ($method === "POST") {
    $body = progressao_body();
    $acao = $body["acao"] ?? "criar";

    if ($acao === "login") {
      $usuario = trim($body["usuario"] ?? "");
      $senha = $body["senha"] ?? "";
      $ok = progressao_credencial_ok($usuario, $senha);
      progressao_json($ok ? 200 : 401, ["ok" => $ok]);
    }

    progressao_exige_admin();
    $usuario = trim($body["usuario"] ?? "");
    $senha = $body["senha"] ?? "";
    if ($usuario === "" || $senha === "") {
      progressao_json(400, ["erro" => "Informe usuário e senha."]);
    }
    if (strtolower($usuario) === "admin") {
      progressao_json(400, ["erro" => "Esse usuário já existe."]);
    }
    try {
      $st = $pdo->prepare("INSERT INTO admin_usuarios (usuario, senha) VALUES (?, ?)");
      $st->execute([$usuario, $senha]);
    } catch (PDOException $e) {
      if ($e->getCode() === "23000") {
        progressao_json(409, ["erro" => "Esse usuário já existe."]);
      }
      throw $e;
    }
    progressao_json(201, ["ok" => true, "usuario" => $usuario]);
  }

  if ($method === "DELETE") {
    progressao_exige_admin();
    $usuario = trim($_GET["usuario"] ?? "");
    if ($usuario === "") {
      progressao_json(400, ["erro" => "Informe o usuário."]);
    }
    $st = $pdo->prepare("DELETE FROM admin_usuarios WHERE usuario = ?");
    $st->execute([$usuario]);
    progressao_json($st->rowCount() ? 200 : 404, ["ok" => $st->rowCount() > 0]);
  }

  progressao_json(405, ["erro" => "Método não permitido."]);
} catch (Throwable $e) {
  progressao_json(500, ["erro" => "Falha no banco de dados."]);
}
