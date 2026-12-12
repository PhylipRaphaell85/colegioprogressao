<?php
require __DIR__ . "/_lib.php";
progressao_cors();

$method = progressao_method();
$pdo = progressao_db();

try {
  if ($method === "GET") {
    $chave = trim($_GET["chave"] ?? "");
    if ($chave !== "") {
      $st = $pdo->prepare(
        "SELECT matricula, nome_aluno, nome_resp, ativo FROM matriculas WHERE matricula = ? LIMIT 1"
      );
      $st->execute([$chave]);
      $aluno = $st->fetch();
      if (!$aluno) {
        progressao_json(200, ["existe" => false]);
      }
      if (!(int)$aluno["ativo"]) {
        progressao_json(200, [
          "existe" => false,
          "bloqueado" => true,
          "mensagem" => "Matrícula bloqueada. Fale com a secretaria."
        ]);
      }
      progressao_json(200, [
        "existe" => true,
        "matricula" => $aluno["matricula"],
        "nomeAluno" => $aluno["nome_aluno"],
        "nomeResp" => $aluno["nome_resp"]
      ]);
    }

    progressao_exige_admin();
    $rows = $pdo->query(
      "SELECT id, matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo, criado_em
       FROM matriculas
       ORDER BY ativo DESC, nome_aluno ASC, matricula ASC"
    )->fetchAll();
    foreach ($rows as &$row) {
      $row["ativo"] = (int)$row["ativo"];
    }
    progressao_json(200, ["matriculas" => $rows]);
  }

  if ($method === "POST") {
    progressao_exige_admin();
    $body = progressao_body();

    if (($body["acao"] ?? "") === "importar") {
      progressao_json(400, [
        "erro" => "No hosting, importe pelo phpMyAdmin usando db/schema.sql e o dump SQL."
      ]);
    }

    $matricula = trim($body["matricula"] ?? "");
    $nome_aluno = trim($body["nome_aluno"] ?? ($body["nomeAluno"] ?? ""));
    $nome_resp = trim($body["nome_resp"] ?? ($body["nomeResp"] ?? ""));
    $cpf_resp = trim($body["cpf_resp"] ?? ($body["cpfResp"] ?? ""));
    $tel_resp = trim($body["tel_resp"] ?? ($body["telResp"] ?? ""));
    $ativo = (isset($body["ativo"]) && ($body["ativo"] === 0 || $body["ativo"] === false || $body["ativo"] === "0")) ? 0 : 1;

    if ($matricula === "" || $nome_aluno === "") {
      progressao_json(400, ["erro" => "Informe matrícula e nome do aluno."]);
    }

    try {
      $st = $pdo->prepare(
        "INSERT INTO matriculas (matricula, nome_aluno, nome_resp, cpf_resp, tel_resp, ativo)
         VALUES (?, ?, ?, ?, ?, ?)"
      );
      $st->execute([$matricula, $nome_aluno, $nome_resp, $cpf_resp, $tel_resp, $ativo]);
    } catch (PDOException $e) {
      if ($e->getCode() === "23000") {
        progressao_json(409, ["erro" => "Essa matrícula já está cadastrada."]);
      }
      throw $e;
    }
    progressao_json(201, ["ok" => true, "matricula" => $matricula]);
  }

  if ($method === "PATCH") {
    progressao_exige_admin();
    $body = progressao_body();
    $matricula = trim($body["matricula"] ?? ($_GET["matricula"] ?? ""));
    if ($matricula === "") {
      progressao_json(400, ["erro" => "Informe a matrícula."]);
    }

    $campos = [];
    $valores = [];
    $mapa = [
      "nome_aluno" => ["nome_aluno", "nomeAluno"],
      "nome_resp" => ["nome_resp", "nomeResp"],
      "cpf_resp" => ["cpf_resp", "cpfResp"],
      "tel_resp" => ["tel_resp", "telResp"],
      "ativo" => ["ativo"]
    ];
    foreach ($mapa as $coluna => $aliases) {
      foreach ($aliases as $alias) {
        if (array_key_exists($alias, $body)) {
          $valor = $body[$alias];
          if ($coluna === "ativo") {
            $valor = ($valor === 0 || $valor === false || $valor === "0") ? 0 : 1;
          } else {
            $valor = trim((string)$valor);
          }
          $campos[] = "$coluna = ?";
          $valores[] = $valor;
          break;
        }
      }
    }
    if (!$campos) {
      progressao_json(400, ["erro" => "Nada para atualizar."]);
    }
    $valores[] = $matricula;
    $st = $pdo->prepare("UPDATE matriculas SET " . implode(", ", $campos) . " WHERE matricula = ?");
    $st->execute($valores);
    progressao_json($st->rowCount() ? 200 : 404, ["ok" => $st->rowCount() > 0]);
  }

  if ($method === "DELETE") {
    progressao_exige_admin();
    $matricula = trim($_GET["matricula"] ?? "");
    if ($matricula === "") {
      progressao_json(400, ["erro" => "Informe a matrícula."]);
    }
    $st = $pdo->prepare("DELETE FROM matriculas WHERE matricula = ?");
    $st->execute([$matricula]);
    progressao_json($st->rowCount() ? 200 : 404, ["ok" => $st->rowCount() > 0]);
  }

  progressao_json(405, ["erro" => "Método não permitido."]);
} catch (Throwable $e) {
  progressao_json(500, ["erro" => "Falha no banco de dados."]);
}
