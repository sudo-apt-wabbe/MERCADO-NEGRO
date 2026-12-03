// Tudo o que identifica a loja fica aqui.
// Quer mudar o nome, o slogan ou o telefone? Mude só este arquivo.

export const NOME_LOJA = "Mercado Negro";
export const SLOGAN = "O único mercado negro com nota fiscal";

// Números FICTÍCIOS (o 0 depois do DDD não existe no Brasil,
// então ninguém de verdade recebe ligação por causa do projeto).
export const CONTATO = {
  telefone: "(21) 0067-6767",
  whatsapp: "(21) 0067-6767",
  email: "atendimento@mercadonegro.example",
  horario: "Todo dia, das 6h às 7h (da noite, calma)",
};

// Regras do frete: o valor de verdade vem do Django (GET /api/config/,
// definido em produtos/views.py). Estes números só são usados enquanto
// a resposta não chega.
export const FRETE = 6.7;
export const FRETE_GRATIS_ACIMA = 67;
