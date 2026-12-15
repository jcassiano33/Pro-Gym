// Pro Gym - recursos de interface e AJAX (o Bootstrap é carregado antes, no base.html).
//
// O AJAX usa fetch + async/await (JavaScript Vanilla, sem jQuery):
//  - as URLs chegam do HTML pelos atributos data-* (data-url, data-ajax-modal);
//  - a lista (busca e paginação) e os formulários são trechos de HTML renderizados pelo Django (parciais);
//  - ações que dão certo respondem JSON; formulário inválido volta com status 400 e o HTML com os erros;
//  - falhas de permissão voltam como JSON 401/403 e viram mensagem na tela.

// ---------------------------------------------------------------------------
// Máscaras de CPF e telefone (campos com data-mask)
// ---------------------------------------------------------------------------
const mascaras = {
  cpf(v) {
    v = v.replace(/\D/g, "").slice(0, 11);
    return v
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  },
  telefone(v) {
    v = v.replace(/\D/g, "").slice(0, 11);
    if (v.length > 10) return v.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
    if (v.length > 6) return v.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
    if (v.length > 2) return v.replace(/(\d{2})(\d{0,5})/, "($1) $2");
    return v;
  },
};

// `raiz` permite aplicar também em conteúdo carregado depois (o formulário do modal).
function aplicarMascaras(raiz = document) {
  raiz.querySelectorAll("input[data-mask]").forEach((campo) => {
    const aplicar = mascaras[campo.dataset.mask];
    if (!aplicar) return;
    campo.value = aplicar(campo.value);
    campo.addEventListener("input", () => {
      campo.value = aplicar(campo.value);
    });
  });
}

// ---------------------------------------------------------------------------
// Mensagens de sucesso somem sozinhas
// ---------------------------------------------------------------------------
function fecharAlertasDeSucesso(raiz = document) {
  raiz.querySelectorAll(".alert-success.alert-dismissible").forEach((alerta) => {
    setTimeout(() => {
      if (window.bootstrap && alerta.isConnected) bootstrap.Alert.getOrCreateInstance(alerta).close();
    }, 6000);
  });
}

// ---------------------------------------------------------------------------
// AJAX: requisição base
// ---------------------------------------------------------------------------
// Lê o token CSRF dos cookies (os formulários já enviam o token no próprio FormData).
function getCSRFToken() {
  return document.cookie
    .split("; ")
    .find((linha) => linha.startsWith("csrftoken="))
    ?.split("=")[1];
}

// O cabeçalho X-Requested-With avisa o Django de que é uma requisição AJAX
// (assim ele devolve só o trecho de HTML ou JSON, em vez da página inteira).
async function requisitar(url, opcoes = {}) {
  const headers = { "X-Requested-With": "XMLHttpRequest", ...(opcoes.headers || {}) };
  const token = getCSRFToken();
  if (token) headers["X-CSRFToken"] = token;
  return fetch(url, { credentials: "same-origin", ...opcoes, headers });
}

// ---------------------------------------------------------------------------
// AJAX: mensagens
// ---------------------------------------------------------------------------
// Mensagens do Django: pede ao servidor o HTML das mensagens pendentes e troca na tela.
async function buscarMensagens() {
  const area = document.getElementById("div-mensagens");
  if (!area) return;
  const resposta = await requisitar(area.dataset.url);
  if (!resposta.ok) return;
  area.innerHTML = await resposta.text();
  fecharAlertasDeSucesso(area);
}

// Mensagem criada no próprio navegador (erros de rede, 401, 403, 404...).
function mostrarMensagem(texto, tipo = "danger") {
  const area = document.getElementById("div-mensagens");
  if (!area) {
    alert(texto);
    return;
  }
  const alerta = document.createElement("div");
  alerta.className = `alert alert-${tipo} alert-dismissible fade show`;
  alerta.setAttribute("role", "alert");
  alerta.textContent = texto; // textContent: nada vindo do servidor é interpretado como HTML
  const fechar = document.createElement("button");
  fechar.type = "button";
  fechar.className = "btn-close";
  fechar.setAttribute("data-bs-dismiss", "alert");
  fechar.setAttribute("aria-label", "Fechar");
  alerta.append(fechar);
  area.append(alerta);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Trata respostas de erro: 401/403 chegam como JSON com { mensagem }.
async function tratarFalha(resposta) {
  let mensagem = "Não foi possível concluir a ação. Tente novamente.";
  if ((resposta.headers.get("content-type") || "").includes("application/json")) {
    const dados = await resposta.json();
    mensagem = dados.mensagem || mensagem;
  } else if (resposta.status === 404) {
    mensagem = "Registro não encontrado. Ele pode ter sido removido.";
  }
  mostrarMensagem(mensagem);
}

// ---------------------------------------------------------------------------
// AJAX: lista (busca e paginação sem recarregar a página)
// ---------------------------------------------------------------------------
async function atualizarLista(url = null) {
  const alvo = document.getElementById("lista-conteudo");
  if (!alvo) return;
  const destino = url || window.location.pathname + window.location.search;
  try {
    const resposta = await requisitar(destino);
    if (resposta.status === 404 && destino.includes("page=")) {
      // a página não existe mais (ex.: o último item dela foi excluído): volta para a primeira
      const endereco = new URL(destino, window.location.origin);
      endereco.searchParams.delete("page");
      return atualizarLista(endereco.pathname + endereco.search);
    }
    if (!resposta.ok) {
      await tratarFalha(resposta);
      return;
    }
    alvo.innerHTML = await resposta.text();
    window.history.replaceState(null, "", destino); // a URL continua válida se a página for recarregada
  } catch (erro) {
    mostrarMensagem("Falha de conexão com o servidor.");
  }
}

function urlDaBusca(formulario) {
  const parametros = new URLSearchParams(new FormData(formulario));
  for (const [chave, valor] of [...parametros]) {
    if (!valor) parametros.delete(chave);
  }
  const consulta = parametros.toString();
  return window.location.pathname + (consulta ? `?${consulta}` : "");
}

function configurarBusca() {
  const formulario = document.getElementById("form-busca");
  if (!formulario) return;

  let espera;
  formulario.addEventListener("input", () => {
    clearTimeout(espera); // só busca quando a pessoa para de digitar
    espera = setTimeout(() => atualizarLista(urlDaBusca(formulario)), 300);
  });
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    clearTimeout(espera);
    atualizarLista(urlDaBusca(formulario));
  });
  document.getElementById("limpar-busca")?.addEventListener("click", (evento) => {
    evento.preventDefault();
    formulario.querySelectorAll("input, select").forEach((campo) => (campo.value = ""));
    atualizarLista(window.location.pathname);
  });
}

// ---------------------------------------------------------------------------
// AJAX: modal com formulários (criar/editar) e confirmação de exclusão
// ---------------------------------------------------------------------------
let modalAjax = null;

function conteudoDoModal() {
  return document.getElementById("modalAjaxConteudo");
}

// GET: carrega o parcial (formulário ou confirmação) e abre o modal.
async function abrirModal(url) {
  const conteudo = conteudoDoModal();
  if (!conteudo || !modalAjax) {
    window.location.href = url; // sem modal na página: navega normalmente
    return;
  }
  try {
    const resposta = await requisitar(url);
    if (!resposta.ok) {
      await tratarFalha(resposta);
      return;
    }
    conteudo.innerHTML = await resposta.text();
    aplicarMascaras(conteudo);
    modalAjax.show();
  } catch (erro) {
    mostrarMensagem("Falha de conexão com o servidor.");
  }
}

// Depois de salvar/excluir: na lista atualiza só a tabela; nas demais telas recarrega a página
// (a mensagem de sucesso fica na sessão e aparece depois do reload).
async function aposSucesso() {
  if (document.getElementById("lista-conteudo")) {
    await atualizarLista();
    await buscarMensagens();
  } else {
    window.location.reload();
  }
}

// POST: envia o formulário do modal com FormData (já inclui o token CSRF e arquivos).
async function enviarFormularioDoModal(evento) {
  const formulario = evento.target.closest("form[data-ajax]");
  if (!formulario) return;
  evento.preventDefault(); // impede o envio "normal", que recarregaria a página

  const botao = formulario.querySelector("[type=submit]");
  if (botao) botao.disabled = true;
  try {
    const resposta = await requisitar(formulario.action, { method: "POST", body: new FormData(formulario) });
    if (resposta.ok) {
      modalAjax.hide();
      await aposSucesso();
    } else if (resposta.status === 400) {
      // formulário inválido: o servidor devolve o HTML com os erros e o modal continua aberto
      const conteudo = conteudoDoModal();
      conteudo.innerHTML = await resposta.text();
      aplicarMascaras(conteudo);
    } else {
      modalAjax.hide();
      await tratarFalha(resposta);
    }
  } catch (erro) {
    mostrarMensagem("Falha de conexão com o servidor.");
  } finally {
    if (botao && botao.isConnected) botao.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  aplicarMascaras();
  fecharAlertasDeSucesso();
  configurarBusca();

  const elementoModal = document.getElementById("modalAjax");
  if (elementoModal && window.bootstrap) {
    modalAjax = new bootstrap.Modal(elementoModal);
    elementoModal.addEventListener("submit", enviarFormularioDoModal);
    elementoModal.addEventListener("hidden.bs.modal", () => {
      conteudoDoModal().innerHTML = "";
    });
  }

  // Cliques em elementos criados depois (linhas da lista, paginação) usam delegação de eventos.
  document.addEventListener("click", (evento) => {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey) return; // deixa abrir em nova aba

    const gatilho = evento.target.closest("[data-ajax-modal]");
    if (gatilho) {
      evento.preventDefault();
      abrirModal(gatilho.dataset.url || gatilho.getAttribute("href"));
      return;
    }

    const pagina = evento.target.closest("#lista-conteudo a.page-link[href]");
    if (pagina) {
      evento.preventDefault();
      const endereco = new URL(pagina.getAttribute("href"), window.location.href);
      atualizarLista(endereco.pathname + endereco.search);
    }
  });
});
