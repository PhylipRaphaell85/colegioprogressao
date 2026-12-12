/**
 * Endpoints da loja.
 * Na Vercel / Node local: /api/...
 * No hosting Apache: .htaccess redireciona para php/...
 * Se o rewrite estiver desligado, force:
 *   window.PROGRESSAO_API = { usuarios: "/php/usuarios.php", matriculas: "/php/matriculas.php" };
 */
(function () {
  if (window.PROGRESSAO_API) return;

  var forcarPhp = location.port === "" && /hostinger|hostgator|kinghost|locaweb|000webhost/i.test(location.hostname);
  if (forcarPhp) {
    window.PROGRESSAO_API = {
      usuarios: "/php/usuarios.php",
      matriculas: "/php/matriculas.php"
    };
    return;
  }

  if (location.port === "5500") {
    window.PROGRESSAO_API = {
      usuarios: "http://127.0.0.1:8787/api/usuarios",
      matriculas: "http://127.0.0.1:8787/api/matriculas"
    };
    return;
  }

  window.PROGRESSAO_API = {
    usuarios: "/api/usuarios",
    matriculas: "/api/matriculas"
  };
})();
