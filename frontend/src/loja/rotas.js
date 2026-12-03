// Rotas da loja usando o "#" do endereço (ex.: mercado_negro.html#/produto/5).
// Com isso o botão Voltar funciona, o F5 não perde a página e dá para
// mandar o link de um produto para alguém. Não precisa de biblioteca,
// e funciona até no HTML aberto com dois cliques.
//
//   #/                         início
//   #/produtos?busca=arroz     busca
//   #/produtos?categoria=X     departamento
//   #/produtos                 todos os produtos
//   #/ofertas                  ofertas
//   #/produto/5                página do produto 5
//   #/compras                  minhas compras
//   #/pagamento                tela de pagamento
//   #/entrar?voltar=...        login (e para onde voltar depois)
//   #/cadastro?voltar=...      criar conta

export function lerRota(hash = window.location.hash) {
  const [caminho, busca = ""] = hash.replace(/^#/, "").split("?");
  const partes = caminho.split("/").filter(Boolean);
  const parametros = new URLSearchParams(busca);
  const voltar = parametros.get("voltar") || "";

  switch (partes[0]) {
    case "produtos":
      return {
        tela: "lista",
        pesquisa: parametros.get("busca") || "",
        categoria: parametros.get("categoria") || "",
        soOfertas: false,
      };
    case "ofertas":
      return { tela: "lista", pesquisa: "", categoria: "", soOfertas: true };
    case "produto":
      return { tela: "produto", id: Number(partes[1]) || 0 };
    case "compras":
      return { tela: "compras" };
    case "pagamento":
      return { tela: "pagamento" };
    case "entrar":
      return { tela: "login", voltar };
    case "cadastro":
      return { tela: "cadastro", voltar };
    default:
      return { tela: "inicio" };
  }
}

// Monta os endereços.
export const rotas = {
  inicio: () => "#/",
  busca: (texto) => `#/produtos?busca=${encodeURIComponent(texto)}`,
  categoria: (nome) => (nome ? `#/produtos?categoria=${encodeURIComponent(nome)}` : "#/produtos"),
  ofertas: () => "#/ofertas",
  produto: (id) => `#/produto/${id}`,
  compras: () => "#/compras",
  pagamento: () => "#/pagamento",
  entrar: (voltar) => (voltar ? `#/entrar?voltar=${encodeURIComponent(voltar)}` : "#/entrar"),
  cadastro: (voltar) => (voltar ? `#/cadastro?voltar=${encodeURIComponent(voltar)}` : "#/cadastro"),
};

// Vai para outra página da loja (cria um passo no histórico do navegador).
export function navegar(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = hash;
  }
}

// Troca o endereço SEM criar um passo no histórico
// (usado nos redirecionamentos, para o Voltar não ficar preso).
export function substituir(hash) {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
