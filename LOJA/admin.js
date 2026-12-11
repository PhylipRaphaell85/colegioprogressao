const SESSAO_ADMIN = "lojaAdmin";
const USUARIOS_KEY = "progressaoLojaUsuarios";
let abaAtual = "livros";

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

function lerUsuarios(){
  try {
    const lista = JSON.parse(localStorage.getItem(USUARIOS_KEY) || "[]");
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function salvarUsuarios(lista){
  localStorage.setItem(USUARIOS_KEY, JSON.stringify(lista));
}

function credencialValida(usuario, senha){
  if (usuario === "admin" && senha === "master") return true;
  return lerUsuarios().some(item => item.usuario === usuario && item.senha === senha);
}

function renderUsuarios(){
  const lista = lerUsuarios();
  const extras = lista.map(item => `
    <li>
      <strong>${esc(item.usuario)}</strong>
      <button type="button" class="btn-claro" data-remover-usuario="${esc(item.usuario)}">Remover</button>
    </li>`).join("");
  document.getElementById("listaUsuarios").innerHTML = `
    <li><strong>admin</strong><span>acesso principal</span></li>
    ${extras}`;
}

const titulos = {
  livros: ["Catálogo", "Livros", "Altere nome, preço, imagem ou marque o produto como esgotado."],
  fardamentos: ["Catálogo", "Fardamentos", "Os preços seguem o tamanho, um por linha."],
  kits: ["Catálogo", "Kits", "Ajuste a descrição, os tamanhos e a imagem de cada kit."],
  listas: ["Catálogo", "Lista Livraria", "Troque o PDF que o responsável baixa em cada série."],
  novo: ["Gestão", "Incluir produto", "O produto entra na loja deste navegador assim que for salvo."],
  usuarios: ["Gestão", "Usuários", "O acesso principal continua com o usuário admin."]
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
  document.getElementById("painelUsuarios").hidden = abaAtual !== "usuarios";
  if (abaAtual === "novo") atualizarCamposNovo();
  if (abaAtual === "usuarios") renderUsuarios();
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

document.getElementById("formLogin").addEventListener("submit", event => {
  event.preventDefault();
  const usuario = document.getElementById("usuario").value.trim();
  const senha = document.getElementById("senha").value;
  if (credencialValida(usuario, senha)) {
    sessionStorage.setItem(SESSAO_ADMIN, "1");
    mostrarAviso(document.getElementById("avisoLogin"), "", true);
    mostrarPainel(true);
    return;
  }
  mostrarAviso(document.getElementById("avisoLogin"), "Usuário ou senha incorretos.", false);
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
  mostrarPainel(false);
});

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

document.getElementById("formUsuario").addEventListener("submit", event => {
  event.preventDefault();
  const aviso = document.getElementById("avisoUsuario");
  const usuario = document.getElementById("novoUsuario").value.trim();
  const senha = document.getElementById("novaSenha").value;
  const confirma = document.getElementById("confirmaSenha").value;
  const lista = lerUsuarios();

  if (senha !== confirma) {
    mostrarAviso(aviso, "As senhas não conferem.", false);
    return;
  }
  if (usuario.toLowerCase() === "admin" || lista.some(item => item.usuario.toLowerCase() === usuario.toLowerCase())) {
    mostrarAviso(aviso, "Esse usuário já existe.", false);
    return;
  }

  lista.push({ usuario, senha });
  salvarUsuarios(lista);
  event.target.reset();
  mostrarAviso(aviso, "Usuário adicionado. Ele já pode entrar neste navegador.", true);
  renderUsuarios();
});

document.getElementById("painelUsuarios").addEventListener("click", event => {
  const botao = event.target.closest("[data-remover-usuario]");
  if (!botao) return;
  const usuario = botao.dataset.removerUsuario;
  salvarUsuarios(lerUsuarios().filter(item => item.usuario !== usuario));
  mostrarAviso(document.getElementById("avisoUsuario"), "Usuário removido.", true);
  renderUsuarios();
});

aplicarCatalogo();
mostrarPainel(adminLogado());
