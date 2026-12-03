// Funções pequenas usadas na loja e no painel.

export function formatarPreco(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatarData(texto) {
  return new Date(texto).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Quanto % de desconto a oferta dá (ex.: 25).
export function porcentagemDesconto(produto) {
  if (!produto.em_oferta) return 0;

  const normal = Number(produto.preco);
  const oferta = Number(produto.preco_promocional);
  return Math.round((1 - oferta / normal) * 100);
}
