// Todas as conversas com a API do Django ficam neste arquivo.
// A loja e o painel do administrador usam as mesmas funções.

// Endereço da API, descoberto pela própria página:
//  - aberta pelo Django (porta 8000, no PC ou no celular): a API está no mesmo endereço;
//  - no "npm run dev" (porta 5173): a API está no mesmo computador, porta 8000;
//  - aberta com dois cliques (arquivo .html): usa o Django deste PC.
function descobrirApi() {
  const { protocol, hostname, port, origin } = window.location;
  if (!protocol.startsWith("http")) return "http://127.0.0.1:8000/api";
  if (port === "8000") return `${origin}/api`;
  return `${protocol}//${hostname}:8000/api`;
}

export const API_URL = descobrirApi();

// Mesmo valor do PAGE_SIZE no settings.py do Django.
export const ITENS_POR_PAGINA = 10;

// ---------- Sessão (login) ----------
// O token de acesso vale 30 minutos. Quando a API responde 401
// (token vencido), usamos o "refresh token" (vale 7 dias) para pegar
// um token novo sem a pessoa perceber. Se nem isso der, a sessão acaba.
//
// Cada app (loja e admin) diz onde guarda o refresh e o que fazer:
let sessao = {
  obterRefresh: () => "",
  aoRenovar: () => {},
  aoExpirar: () => {},
};

export function configurarSessao(opcoes) {
  sessao = { ...sessao, ...opcoes };
}

// Se várias chamadas derem 401 ao mesmo tempo, todas esperam
// a MESMA renovação (em vez de pedir 5 tokens novos).
let renovando = null;

async function renovarToken() {
  const refresh = sessao.obterRefresh();
  if (!refresh) return null;

  renovando ||= fetch(`${API_URL}/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  })
    .then((resposta) => (resposta.ok ? resposta.json() : null))
    .then((dados) => {
      if (dados?.access) sessao.aoRenovar(dados.access);
      return dados?.access || null;
    })
    .catch(() => null)
    .finally(() => {
      renovando = null;
    });

  return renovando;
}

// Nomes bonitos para mostrar nos erros de validação do Django.
const NOMES_CAMPOS = {
  nome: "Nome do produto",
  preco: "Preço",
  preco_promocional: "Preço da oferta",
  imagem: "Imagem",
  modelo_3d: "Caminho do modelo 3D",
  arquivo_3d: "Modelo 3D",
  estoque: "Estoque",
  codigo_barras: "Código de barras",
  categoria: "Categoria",
  descricao: "Descrição",
  ativo: "Situação",
  username: "Usuário",
  password: "Senha",
  email: "E-mail",
  itens: "Carrinho",
  pagamento: "Pagamento",
  status: "Status",
  detail: "Erro",
};

function montarMensagemErro(dados) {
  if (!dados || typeof dados !== "object") {
    return "Não foi possível concluir a operação.";
  }

  return Object.entries(dados)
    .map(([campo, valor]) => {
      const nome = NOMES_CAMPOS[campo] || campo;
      const texto = Array.isArray(valor) ? valor.join(" ") : String(valor);
      return `${nome}: ${texto}`;
    })
    .join(" | ");
}

// Função base: faz o fetch, envia o token (se houver) e trata os erros.
async function requisicao(caminho, token, opcoes = {}) {
  // Quando enviamos arquivo (FormData), o navegador monta o
  // Content-Type sozinho. Nos outros casos, mandamos JSON.
  const enviandoArquivo = opcoes.body instanceof FormData;

  let resposta;

  try {
    // eslint-disable-next-line no-unused-vars
    const { jaRenovou, ...opcoesFetch } = opcoes;
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoesFetch,
      headers: {
        ...(enviandoArquivo ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error(
      "Não foi possível conectar à API. O servidor Django está rodando?"
    );
  }

  // 401 com token = o token venceu. Tentamos renovar uma vez.
  if (resposta.status === 401 && token && !opcoes.jaRenovou) {
    const novo = await renovarToken();
    if (novo) return requisicao(caminho, novo, { ...opcoes, jaRenovou: true });
  }

  // Não deu para renovar: encerramos a sessão.
  if (resposta.status === 401 && token) {
    sessao.aoExpirar();

    // Leituras (GET) também funcionam para visitantes,
    // então tentamos de novo sem o token.
    if (!opcoes.method || opcoes.method === "GET") {
      return requisicao(caminho, "", opcoes);
    }

    throw new Error("Sua sessão expirou. Entre novamente.");
  }

  // DELETE responde 204, sem corpo.
  if (resposta.status === 204) return null;

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new Error(montarMensagemErro(dados));
  }

  return dados;
}

// ---------- Conta ----------

export async function entrar(usuario, senha) {
  try {
    return await requisicao("/token/", null, {
      method: "POST",
      body: JSON.stringify({ username: usuario, password: senha }),
    });
  } catch (erro) {
    // O Django responde em inglês quando a senha está errada.
    if (erro.message.startsWith("Erro:")) {
      throw new Error("Usuário ou senha incorretos.");
    }
    throw erro;
  }
}

// Cria uma conta de cliente.
export function registrar(usuario, email, senha) {
  return requisicao("/registro/", null, {
    method: "POST",
    body: JSON.stringify({ username: usuario, email, password: senha }),
  });
}

// Devolve { username, is_staff } de quem está logado.
export function buscarEu(token) {
  return requisicao("/eu/", token);
}

// ---------- Produtos ----------

// filtros: { pagina, pesquisa, categoria, estoque, oferta, ativo,
//            ordem, precoMin, precoMax }
// ordem: "preco_efetivo" (menor preço), "-preco_efetivo" (maior preço),
//        "nome" (A-Z) ou "-desconto" (maior desconto).
export function listarProdutos(token, filtros = {}) {
  const parametros = new URLSearchParams();
  parametros.set("page", filtros.pagina || 1);

  if (filtros.ordem) parametros.set("ordering", filtros.ordem);
  if (filtros.precoMin) parametros.set("preco_min", filtros.precoMin);
  if (filtros.precoMax) parametros.set("preco_max", filtros.precoMax);

  if (filtros.pesquisa) parametros.set("search", filtros.pesquisa);
  if (filtros.categoria) parametros.set("categoria", filtros.categoria);
  if (filtros.estoque) parametros.set("estoque", filtros.estoque);
  if (filtros.oferta) parametros.set("oferta", "true");
  if (filtros.ativo !== undefined) parametros.set("ativo", String(filtros.ativo));

  return requisicao(`/produtos/?${parametros}`, token);
}

export function buscarProduto(token, id) {
  return requisicao(`/produtos/${id}/`, token);
}

// dados é um FormData (assim dá para mandar a imagem junto).
// Sem id = cadastrar; com id = editar só os campos enviados (PATCH).
export function salvarProduto(token, id, dados) {
  return requisicao(id ? `/produtos/${id}/` : "/produtos/", token, {
    method: id ? "PATCH" : "POST",
    body: dados,
  });
}

export function excluirProduto(token, id) {
  return requisicao(`/produtos/${id}/`, token, { method: "DELETE" });
}

// Lista das categorias (só de produtos ativos).
export function buscarCategorias() {
  return requisicao("/categorias/", null);
}

// Regras da loja: frete, frete grátis, parcelas.
export function buscarConfig() {
  return requisicao("/config/", null);
}

// ---------- Compras ----------

// Finaliza a compra. itens: [{ id, quantidade }, ...]
// pagamento: { forma: "pix" } | { forma: "paypal" }
//          | { forma: "cartao", bandeira, final, parcelas }
// O Django confere o estoque, usa o preço do banco e cria o pedido.
// (O número do cartão NUNCA é enviado: só a bandeira e o final.)
export function comprar(token, itens, pagamento) {
  return requisicao("/comprar/", token, {
    method: "POST",
    body: JSON.stringify({ itens, pagamento }),
  });
}

// Admin: muda a etapa do pedido (recebido, separando, saiu, entregue, cancelado).
export function alterarStatusPedido(token, id, status) {
  return requisicao(`/pedidos/${id}/status/`, token, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// Admin: baixa as vendas em CSV (abre no Excel).
export async function baixarVendasCsv(token) {
  let resposta = await fetch(`${API_URL}/pedidos/exportar/`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (resposta.status === 401) {
    const novo = await renovarToken();
    if (!novo) {
      sessao.aoExpirar();
      throw new Error("Sua sessão expirou. Entre novamente.");
    }
    resposta = await fetch(`${API_URL}/pedidos/exportar/`, {
      headers: { Authorization: `Bearer ${novo}` },
    });
  }

  if (!resposta.ok) throw new Error("Não foi possível exportar as vendas.");

  // Cria um link invisível para o navegador baixar o arquivo.
  const arquivo = await resposta.blob();
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = endereco;
  link.download = `vendas_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(endereco);
}

// Histórico de pedidos.
// meus: true -> só os pedidos de quem está logado (usado na loja).
// Sem "meus", o administrador recebe os pedidos de todos os clientes.
export function listarPedidos(token, { pagina = 1, meus = false } = {}) {
  const parametros = new URLSearchParams();
  parametros.set("page", pagina);
  if (meus) parametros.set("meus", "true");

  return requisicao(`/pedidos/?${parametros}`, token);
}
