<?php

function progressao_cors() {
  header("Access-Control-Allow-Origin: *");
  header("Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS");
  header("Access-Control-Allow-Headers: Content-Type, X-Admin-User, X-Admin-Pass");
  header("Content-Type: application/json; charset=utf-8");
  if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
  }
}

function progressao_json($status, $body) {
  http_response_code($status);
  echo json_encode($body, JSON_UNESCAPED_UNICODE);
  exit;
}

function progressao_config() {
  $arquivo = __DIR__ . "/config.php";
  if (!is_file($arquivo)) {
    progressao_json(500, [
      "erro" => "Configure o MySQL: copie php/config.example.php para php/config.php"
    ]);
  }
  return require $arquivo;
}

function progressao_db() {
  static $pdo = null;
  if ($pdo) return $pdo;
  $cfg = progressao_config();
  $dsn = sprintf(
    "mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4",
    $cfg["host"],
    (int)($cfg["port"] ?? 3306),
    $cfg["database"]
  );
  try {
    $pdo = new PDO($dsn, $cfg["user"], $cfg["password"], [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
  } catch (Throwable $e) {
    progressao_json(500, ["erro" => "Falha na conexão com o MySQL."]);
  }
  return $pdo;
}

function progressao_body() {
  $bruto = file_get_contents("php://input");
  if ($bruto === false || $bruto === "") return [];
  $dados = json_decode($bruto, true);
  return is_array($dados) ? $dados : [];
}

function progressao_credencial_ok($usuario, $senha) {
  $cfg = progressao_config();
  if ($usuario === ($cfg["admin_user"] ?? "admin") && $senha === ($cfg["admin_pass"] ?? "master")) {
    return true;
  }
  $st = progressao_db()->prepare(
    "SELECT id FROM admin_usuarios WHERE usuario = ? AND senha = ? LIMIT 1"
  );
  $st->execute([$usuario, $senha]);
  return (bool)$st->fetch();
}

function progressao_exige_admin() {
  $usuario = trim($_SERVER["HTTP_X_ADMIN_USER"] ?? "");
  $senha = $_SERVER["HTTP_X_ADMIN_PASS"] ?? "";
  if (!progressao_credencial_ok($usuario, $senha)) {
    progressao_json(401, ["erro" => "Sem permissão."]);
  }
}

function progressao_method() {
  $method = $_SERVER["REQUEST_METHOD"] ?? "GET";
  if ($method === "POST") {
    $override = $_SERVER["HTTP_X_HTTP_METHOD_OVERRIDE"] ?? "";
    if ($override) return strtoupper($override);
    $body = progressao_body();
    if (!empty($body["_method"])) return strtoupper($body["_method"]);
  }
  return $method;
}
