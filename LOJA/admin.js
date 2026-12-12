const SESSAO_ADMIN = "lojaAdmin";
const SESSAO_AUTH = "lojaAdminAuth";
const USUARIOS_KEY = "progressaoLojaUsuarios";
<<<<<<< HEAD
const API_USUARIOS = (window.PROGRESSAO_API && window.PROGRESSAO_API.usuarios) || "/api/usuarios";
const API_MATRICULAS = (window.PROGRESSAO_API && window.PROGRESSAO_API.matriculas) || "/api/matriculas";
=======
const API_BASE = (location.port === "8787" || location.hostname === "colegioprogressao.vercel.app")
  ? ""
  : "http://127.0.0.1:8787";
const API_USUARIOS = API_BASE + "/api/usuarios";
const API_MATRICULAS = API_BASE + "/api/matriculas";
>>>>>>> 8f157647a975ec66d15ab721b118cfb71547e252
let abaAtual = "livros";
let usuariosCache = null;
let matriculasCache = [];

const telaLogin = document.getElementById("telaLogin");
const telaPainel = document.getElementById("telaPainel");
const listaAdmin = document.getElementById("listaAdmin");
const avisoPainel = document.getElementById("avisoPainel");

function esc(texto){
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}

function adminLogado(){
  return sessionStorage.getItem(SESSAO_ADMIN) === "1";
}

function mostrarPainel(aberto){
  telaLogin.hidden = aberto;
  telaPainel.hidden = !aberto;
  if (aberto) renderAdmin();
}

function textoDePrecos(precos){
  return Object.entries(precos || {}).map(([t, v]) => t + ": " + v).join("\n");
}

function precosDeTexto(texto){
  const precos = {};
  String(texto || "").split(/[\n,;]+/).forEach(parte => {
    const pedacos = parte.split(/[:=]/).map(s => s.trim());
    if (pedacos.length < 2) return;
    const valor = Number(pedacos[1].replace(",", "."));
    if (pedacos[0] && !Number.isNaN(valor)) precos[pedacos[0]] = valor;
  });
  return precos;
}

function numeroPreco(texto){
  const limpo = String(texto).trim();
  if (!limpo) return 0;
  if (limpo.includes(",")) return Number(limpo.replace(/\./g, "").replace(",", ".")) || 0;
  return Number(limpo) || 0;
}

function lerImagem(file){
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 640;
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("imagem"));
    };
    img.src = url;
  });
}

function catalogoAtual(){
  return exportarCatalogo();
}

function mostrarAviso(el, texto, ok){
  el.textContent = texto;
  el.classList.toggle("ok", Boolean(texto) && ok);
  el.classList.toggle("erro", Boolean(texto) && !ok);
}

function gravar(dados){
  try {
    salvarCatalogoLoja(dados);
    aplicarCatalogo();
    mostrarAviso(avisoPainel, "Alterações salvas neste navegador.", true);
  } catch (erro) {
    mostrarAviso(avisoPainel, "Não foi possível salvar. A imagem pode estar grande demais.", false);
  }
}

function tipoNovo(){
  return document.getElementById("novoTipo").value;
}

function atualizarCamposNovo(){
  const tipo = tipoNovo();
  document.getElementById("campoPrecoLivro").hidden = tipo !== "livros";
  document.getElementById("campoPrecos").hidden = tipo === "livros";
  document.getElementById("campoDescricao").hidden = tipo !== "kits";
}

function authHeaders(){
  try {
    const auth = JSON.parse(sessionStorage.getItem(SESSAO_AUTH) || "null");
    if (!auth?.usuario) return {};
    return {
      "X-Admin-User": auth.usuario,
      "X-Admin-Pass": auth.senha || ""
    };
  } catch {
    return {};
  }
}

function cacheLocalUsuarios(lista){
  usuariosCache = Array.isArray(lista) ? lista : [];
  try {
    localStorage.setItem(USUARIOS_KEY, JSON.stringify(usuariosCache));
  } catch {}
}

function lerUsuariosLocal(){
  if (Array.isArray(usuariosCache)) return usuariosCache;
  try {
    const lista = JSON.parse(localStorage.getItem(USUARIOS_KEY) || "[]");
    usuariosCache = Array.isArray(lista) ? lista : [];
  } catch {
    usuariosCache = [];
  }
  return usuariosCache;
}

async function carregarUsuarios(){
  try {
    const resp = await fetch(API_USUARIOS, { cache: "no-store" });
    if (!resp.ok) throw new Error("api");
    const dados = await resp.json();
    cacheLocalUsuarios(dados.usuarios || []);
    return usuariosCache;
  } catch {
    return lerUsuariosLocal();
  }
}

async function credencialValida(usuario, senha){
  try {
    const resp = await fetch(API_USUARIOS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "login", usuario, senha })
    });
    const dados = await resp.json().catch(() => ({ ok: false }));
    if (resp.ok && dados.ok) return true;
    if (resp.status === 401) return false;
  } catch {
    /* fallback local */
  }
  if (usuario === "admin" && senha === "master") return true;
  return lerUsuariosLocal().some(item => item.usuario === usuario && item.senha === senha);
}

function renderUsuarios(lista){
  const extras = (lista || lerUsuariosLocal()).map(item => `
    <li>
      <strong>${esc(item.usuario)}</strong>
      <button type="button" class="btn-claro" data-remover-usuario="${esc(item.usuario)}">Remover</button>
    </li>`).join("");
  document.getElementById("listaUsuarios").innerHTML = `
    <li><strong>admin</strong><span>acesso principal</span></li>
    ${extras}`;
}

async function atualizarListaUsuarios(){
  const lista = await carregarUsuarios();
  renderUsuarios(lista);
}

const titulos = {
  livros: ["Catálogo", "Livros", "Altere nome, preço, imagem ou marque o produto como esgotado."],
  fardamentos: ["Catálogo", "Fardamentos", "Os preços seguem o tamanho, um por linha."],
  kits: ["Catálogo", "Kits", "Ajuste a descrição, os tamanhos e a imagem de cada kit."],
  listas: ["Catálogo", "Lista Livraria", "Troque o PDF que o responsável baixa em cada série."],
  novo: ["Gestão", "Incluir produto", "O produto entra na loja deste navegador assim que for salvo."],
  matriculas: ["Gestão", "Matrículas", "Cadastre alunos e libere ou bloqueie o login na loja."],
  usuarios: ["Gestão", "Usuários", ""]
};

function renderAdmin(){
  const [kicker, titulo, nota] = titulos[abaAtual];
  document.getElementById("abaKicker").textContent = kicker;
  document.getElementById("abaTitulo").textContent = titulo;
  document.getElementById("abaNota").textContent = nota;

  const catalogo = abaAtual === "livros" || abaAtual === "fardamentos" || abaAtual === "kits" || abaAtual === "listas";
  listaAdmin.hidden = !catalogo;
  document.getElementById("formNovo").hidden = abaAtual !== "novo";
  document.getElementById("formLista").hidden = abaAtual !== "listas";
  document.getElementById("painelMatriculas").hidden = abaAtual !== "matriculas";
  document.getElementById("painelUsuarios").hidden = abaAtual !== "usuarios";
  if (abaAtual === "novo") atualizarCamposNovo();
  if (abaAtual === "matriculas") atualizarListaMatriculas();
  if (abaAtual === "usuarios") atualizarListaUsuarios();
  if (!catalogo) return;

  const dados = catalogoAtual();
  const lista = dados[abaAtual] || [];
  if (abaAtual === "listas") {
    listaAdmin.innerHTML = lista.map(item => {
      const atual = String(item.arquivo || "").startsWith("data:")
        ? "PDF novo salvo neste navegador."
        : "PDF original da loja.";
      return `
        <article class="produto-admin" data-id="${esc(item.id)}">
          <div class="produto-foto lista-admin-marca">PDF</div>
          <div class="campos">
            <label>Nome<input data-campo="nome" value="${esc(item.nome)}"></label>
            <label>Nível
              <select data-campo="categoria">
                <option value="infantil" ${item.categoria === "infantil" ? "selected" : ""}>Infantil</option>
                <option value="fund1" ${item.categoria === "fund1" ? "selected" : ""}>Fundamental I</option>
                <option value="fund2" ${item.categoria === "fund2" ? "selected" : ""}>Fundamental II</option>
              </select>
            </label>
            <p class="nota">${atual}</p>
            <a class="link-pdf" href="${item.arquivo}" target="_blank" rel="noopener">Abrir PDF atual</a>
            <label>Novo PDF<input data-campo="pdf" type="file" accept="application/pdf,.pdf"></label>
            <div class="acoes"><button type="button" class="btn-azul" data-acao="salvar">Salvar</button></div>
          </div>
        </article>`;
    }).join("");
    return;
  }
  listaAdmin.innerHTML = lista.map(item => {
    const preco = abaAtual === "livros"
      ? `<label>Preço<input data-campo="preco" value="${esc(item.preco)}"></label>`
      : `<label>Preços por tamanho<textarea data-campo="precos">${esc(textoDePrecos(item.precos))}</textarea></label>`;
    const descricao = abaAtual === "kits"
      ? `<label>Descrição<input data-campo="descricao" value="${esc(item.descricao)}"></label>`
      : "";
    const esgotados = Array.isArray(item.esgotadoTamanhos) ? item.esgotadoTamanhos : [];
    const tamanhos = abaAtual === "livros" ? [] : Object.keys(item.precos || {});
    const porTamanho = tamanhos.length
      ? `<fieldset class="tamanhos-esgotados">
          <legend>Tamanhos esgotados</legend>
          ${tamanhos.map(t => `<label class="check-tamanho"><input data-tamanho-esgotado type="checkbox" value="${esc(t)}" ${esgotados.includes(t) ? "checked" : ""}> ${esc(t)}</label>`).join("")}
        </fieldset>`
      : "";
    return `
      <article class="produto-admin ${item.esgotado ? "esgotado" : ""}" data-id="${esc(item.id)}">
        <div class="produto-foto">
          <img src="${esc(item.img)}" alt="">
        </div>
        <div class="campos">
          <label>Nome<input data-campo="nome" value="${esc(item.nome)}"></label>
          ${preco}
          ${descricao}
          <label>Nova imagem<input data-campo="imagem" type="file" accept="image/*"></label>
          ${porTamanho}
          <label class="check"><input data-campo="esgotado" type="checkbox" ${item.esgotado ? "checked" : ""}> ${tamanhos.length ? "Bloquear todos os tamanhos" : "Bloquear, produto esgotado"}</label>
          <div class="acoes"><button type="button" class="btn-azul" data-acao="salvar">Salvar</button></div>
        </div>
      </article>`;
  }).join("");
}

document.getElementById("formLogin").addEventListener("submit", async event => {
  event.preventDefault();
  const usuario = document.getElementById("usuario").value.trim();
  const senha = document.getElementById("senha").value;
  const aviso = document.getElementById("avisoLogin");
  mostrarAviso(aviso, "Verificando...", true);
  if (await credencialValida(usuario, senha)) {
    sessionStorage.setItem(SESSAO_ADMIN, "1");
    sessionStorage.setItem(SESSAO_AUTH, JSON.stringify({ usuario, senha }));
    mostrarAviso(aviso, "", true);
    mostrarPainel(true);
    return;
  }
  mostrarAviso(aviso, "Usuário ou senha incorretos.", false);
});

document.querySelectorAll("[data-aba]").forEach(botao => {
  botao.addEventListener("click", () => {
    abaAtual = botao.dataset.aba;
    document.querySelectorAll("[data-aba]").forEach(item => {
      item.setAttribute("aria-selected", item === botao ? "true" : "false");
    });
    renderAdmin();
  });
});

document.getElementById("btnSair").addEventListener("click", () => {
  sessionStorage.removeItem(SESSAO_ADMIN);
  sessionStorage.removeItem(SESSAO_AUTH);
  mostrarPainel(false);
});

function renderMatriculas(lista){
  const itens = lista || matriculasCache;
  document.getElementById("listaMatriculas").innerHTML = itens.length
    ? itens.map(item => `
      <li class="${item.ativo ? "" : "bloqueada"}">
        <div class="mat-info">
          <strong>${esc(item.nome_aluno || "Sem nome")}</strong>
          <small>Matrícula ${esc(item.matricula)}${item.nome_resp ? " · " + esc(item.nome_resp) : ""}</small>
          <span class="${item.ativo ? "status-ok" : "status-bloq"}">${item.ativo ? "Liberada" : "Bloqueada"}</span>
        </div>
        <div class="mat-acoes">
          <button type="button" class="btn-claro" data-toggle-matricula="${esc(item.matricula)}" data-ativo="${item.ativo ? "0" : "1"}">${item.ativo ? "Bloquear" : "Liberar"}</button>
          <button type="button" class="btn-claro" data-remover-matricula="${esc(item.matricula)}">Remover</button>
        </div>
      </li>`).join("")
    : `<li><strong>Nenhuma matrícula</strong><span>Cadastre a primeira acima.</span></li>`;
}

async function atualizarListaMatriculas(){
  const aviso = document.getElementById("avisoMatricula");
  if (!Object.keys(authHeaders()).length) {
    matriculasCache = [];
    renderMatriculas([]);
    mostrarAviso(aviso, "Faça login de novo para carregar as matrículas.", false);
    return;
  }
  try {
    const resp = await fetch(API_MATRICULAS, {
      cache: "no-store",
      headers: authHeaders()
    });
    if (resp.status === 401) {
      matriculasCache = [];
      renderMatriculas([]);
      mostrarAviso(aviso, "Faça login de novo para carregar as matrículas.", false);
      return;
    }
    if (!resp.ok) throw new Error("api");
    const dados = await resp.json();
    matriculasCache = dados.matriculas || [];
    mostrarAviso(aviso, matriculasCache.length ? "" : "Nenhuma matrícula cadastrada.", true);
  } catch {
    matriculasCache = [];
    mostrarAviso(aviso, "Não foi possível carregar. Confirme se o servidor está em http://127.0.0.1:8787 (npm run server).", false);
  }
  renderMatriculas(matriculasCache);
}

document.getElementById("btnRestaurar").addEventListener("click", () => {
  localStorage.removeItem("progressaoLojaCatalogo");
  location.reload();
});

function lerPdf(file){
  return new Promise((resolve, reject) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      reject(new Error("tipo"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("leitura"));
    reader.readAsDataURL(file);
  });
}

listaAdmin.addEventListener("click", async event => {
  const botao = event.target.closest("[data-acao='salvar']");
  if (!botao) return;
  const card = botao.closest(".produto-admin");
  const dados = catalogoAtual();
  const lista = dados[abaAtual];
  const item = lista.find(produto => produto.id === card.dataset.id);
  if (!item) return;

  if (abaAtual === "listas") {
    item.nome = card.querySelector("[data-campo='nome']").value.trim();
    item.categoria = card.querySelector("[data-campo='categoria']").value;
    const pdf = card.querySelector("[data-campo='pdf']").files[0];
    if (pdf) {
      try {
        item.arquivo = await lerPdf(pdf);
      } catch (erro) {
        mostrarAviso(avisoPainel, "Envie um arquivo PDF.", false);
        return;
      }
    }
    gravar(dados);
    renderAdmin();
    return;
  }

  item.nome = card.querySelector("[data-campo='nome']").value.trim();
  item.esgotado = card.querySelector("[data-campo='esgotado']").checked;
  if (abaAtual === "livros") {
    item.preco = numeroPreco(card.querySelector("[data-campo='preco']").value);
  } else {
    item.precos = precosDeTexto(card.querySelector("[data-campo='precos']").value);
    item.esgotadoTamanhos = [...card.querySelectorAll("[data-tamanho-esgotado]:checked")]
      .map(input => input.value)
      .filter(t => t in item.precos);
  }
  if (abaAtual === "kits") {
    item.descricao = card.querySelector("[data-campo='descricao']").value.trim();
  }

  const arquivo = card.querySelector("[data-campo='imagem']").files[0];
  if (arquivo) item.img = await lerImagem(arquivo);
  gravar(dados);
  renderAdmin();
});

document.getElementById("formLista").addEventListener("submit", async event => {
  event.preventDefault();
  const pdf = document.getElementById("listaPdf").files[0];
  let arquivo = "";
  try {
    arquivo = await lerPdf(pdf);
  } catch (erro) {
    mostrarAviso(avisoPainel, "Envie um arquivo PDF.", false);
    return;
  }
  const dados = catalogoAtual();
  dados.listas.push({
    id: "lista" + Date.now(),
    nome: document.getElementById("listaNome").value.trim(),
    categoria: document.getElementById("listaCategoria").value,
    sigla: "",
    rotulo: "",
    arquivo
  });
  gravar(dados);
  event.target.reset();
  mostrarAviso(avisoPainel, "Lista incluída na loja deste navegador.", true);
  renderAdmin();
});

document.getElementById("novoTipo").addEventListener("change", atualizarCamposNovo);

document.getElementById("formNovo").addEventListener("submit", async event => {
  event.preventDefault();
  const tipo = tipoNovo();
  const dados = catalogoAtual();
  const arquivo = document.getElementById("novaImagem").files[0];
  const item = {
    id: tipo.slice(0, 1) + Date.now(),
    nome: document.getElementById("novoNome").value.trim(),
    categoria: document.getElementById("novoCategoria").value,
    img: arquivo ? await lerImagem(arquivo) : "",
    esgotado: false
  };

  if (tipo === "livros") {
    item.preco = numeroPreco(document.getElementById("novoPreco").value);
  } else {
    item.precos = precosDeTexto(document.getElementById("novoPrecos").value);
    if (!Object.keys(item.precos).length) {
      mostrarAviso(avisoPainel, "Informe ao menos um tamanho e o preço.", false);
      return;
    }
  }
  if (tipo === "kits") {
    item.descricao = document.getElementById("novoDescricao").value.trim();
  }

  dados[tipo].push(item);
  gravar(dados);
  event.target.reset();
  atualizarCamposNovo();
  mostrarAviso(avisoPainel, "Produto incluído na loja deste navegador.", true);
});

document.getElementById("formMatricula").addEventListener("submit", async event => {
  event.preventDefault();
  const aviso = document.getElementById("avisoMatricula");
  const payload = {
    matricula: document.getElementById("matMatricula").value.trim(),
    nome_aluno: document.getElementById("matNomeAluno").value.trim(),
    nome_resp: document.getElementById("matNomeResp").value.trim(),
    cpf_resp: document.getElementById("matCpf").value.trim(),
    tel_resp: document.getElementById("matTel").value.trim(),
    ativo: document.getElementById("matAtivo").checked ? 1 : 0
  };

  mostrarAviso(aviso, "Salvando no MySQL...", true);
  try {
    const resp = await fetch(API_MATRICULAS, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders()
      },
      body: JSON.stringify(payload)
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      mostrarAviso(aviso, dados.erro || "Não foi possível salvar a matrícula.", false);
      return;
    }
    event.target.reset();
    document.getElementById("matAtivo").checked = true;
    mostrarAviso(aviso, "Matrícula salva. O aluno já pode usar o login da loja se estiver liberado.", true);
    await atualizarListaMatriculas();
  } catch {
    mostrarAviso(aviso, "Não foi possível conectar ao MySQL. Rode npm run server.", false);
  }
});

document.getElementById("btnImportarMatriculas").addEventListener("click", async () => {
  const aviso = document.getElementById("avisoMatricula");
  const arquivo = document.getElementById("arquivoMatriculas").files?.[0];
  if (!arquivo) {
    mostrarAviso(aviso, "Escolha o arquivo CSV da planilha.", false);
    return;
  }
  mostrarAviso(aviso, "Importando...", true);
  try {
    const csv = await arquivo.text();
    const resp = await fetch(API_MATRICULAS, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders()
      },
      body: JSON.stringify({ acao: "importar", csv })
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      mostrarAviso(aviso, dados.erro || "Não foi possível importar.", false);
      return;
    }
    document.getElementById("arquivoMatriculas").value = "";
    mostrarAviso(
      aviso,
      `Importado: ${dados.criados || 0} novos, ${dados.atualizados || 0} atualizados` +
        (dados.ignorados ? `, ${dados.ignorados} ignorados` : "") + ".",
      true
    );
    await atualizarListaMatriculas();
  } catch {
    mostrarAviso(aviso, "Não foi possível conectar ao servidor. Rode npm run server.", false);
  }
});

document.getElementById("painelMatriculas").addEventListener("click", async event => {
  const aviso = document.getElementById("avisoMatricula");
  const toggle = event.target.closest("[data-toggle-matricula]");
  const remover = event.target.closest("[data-remover-matricula]");

  if (toggle) {
    const matricula = toggle.dataset.toggleMatricula;
    const ativo = Number(toggle.dataset.ativo);
    try {
      const resp = await fetch(API_MATRICULAS, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders()
        },
        body: JSON.stringify({ matricula, ativo })
      });
      const dados = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        mostrarAviso(aviso, dados.erro || "Não foi possível atualizar.", false);
        return;
      }
      mostrarAviso(aviso, ativo ? "Matrícula liberada." : "Matrícula bloqueada.", true);
      await atualizarListaMatriculas();
    } catch {
      mostrarAviso(aviso, "Não foi possível conectar ao MySQL. Rode npm run server.", false);
    }
    return;
  }

  if (!remover) return;
  const matricula = remover.dataset.removerMatricula;
  try {
    const resp = await fetch(API_MATRICULAS + "?matricula=" + encodeURIComponent(matricula), {
      method: "DELETE",
      headers: authHeaders()
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      mostrarAviso(aviso, dados.erro || "Não foi possível remover.", false);
      return;
    }
    mostrarAviso(aviso, "Matrícula removida.", true);
    await atualizarListaMatriculas();
  } catch {
    mostrarAviso(aviso, "Não foi possível conectar ao MySQL. Rode npm run server.", false);
  }
});

document.getElementById("formUsuario").addEventListener("submit", async event => {
  event.preventDefault();
  const aviso = document.getElementById("avisoUsuario");
  const usuario = document.getElementById("novoUsuario").value.trim();
  const senha = document.getElementById("novaSenha").value;
  const confirma = document.getElementById("confirmaSenha").value;

  if (senha !== confirma) {
    mostrarAviso(aviso, "As senhas não conferem.", false);
    return;
  }
  if (usuario.toLowerCase() === "admin") {
    mostrarAviso(aviso, "Esse usuário já existe.", false);
    return;
  }

  mostrarAviso(aviso, "Salvando no MySQL...", true);
  try {
    const resp = await fetch(API_USUARIOS, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders()
      },
      body: JSON.stringify({ usuario, senha })
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      mostrarAviso(aviso, dados.erro || "Não foi possível salvar no banco.", false);
      return;
    }
    event.target.reset();
    mostrarAviso(aviso, "Usuário salvo no MySQL. Ele permanece depois de fechar o navegador.", true);
    await atualizarListaUsuarios();
  } catch {
    mostrarAviso(aviso, "Não foi possível conectar ao MySQL. Rode npm run server.", false);
  }
});

document.getElementById("painelUsuarios").addEventListener("click", async event => {
  const botao = event.target.closest("[data-remover-usuario]");
  if (!botao) return;
  const usuario = botao.dataset.removerUsuario;
  const aviso = document.getElementById("avisoUsuario");
  try {
    const resp = await fetch(API_USUARIOS + "?usuario=" + encodeURIComponent(usuario), {
      method: "DELETE",
      headers: authHeaders()
    });
    const dados = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      mostrarAviso(aviso, dados.erro || "Não foi possível remover.", false);
      return;
    }
    mostrarAviso(aviso, "Usuário removido do MySQL.", true);
    await atualizarListaUsuarios();
  } catch {
    mostrarAviso(aviso, "Não foi possível conectar ao MySQL. Rode npm run server.", false);
  }
});

aplicarCatalogo();
mostrarPainel(adminLogado());
if (adminLogado()) carregarUsuarios();
