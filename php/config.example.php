<?php
/**
 * Copie este arquivo para config.php e preencha com o MySQL do hosting.
 * No painel (Hostinger/cPanel): MySQL → criar banco → usuário → colar abaixo.
 */
return [
  "host" => "127.0.0.1",
  "port" => 3306,
  "user" => "usuario_mysql",
  "password" => "senha_mysql",
  "database" => "progressao_loja",
  // Usuário mestre do painel admin (igual ao Node)
  "admin_user" => "admin",
  "admin_pass" => "master",
];
