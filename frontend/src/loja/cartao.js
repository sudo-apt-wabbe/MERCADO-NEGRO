// Funções do formulário de cartão (tudo roda só no navegador).
// O número do cartão NUNCA é enviado ao Django: só a bandeira e o final.

// Descobre a bandeira pelos primeiros números.
// (Elo vem antes de Visa porque alguns cartões Elo também começam com 4.)
const BANDEIRAS = [
  { nome: "Elo", regra: /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/ },
  { nome: "Hipercard", regra: /^(606282|3841)/ },
  { nome: "Amex", regra: /^3[47]/ },
  { nome: "Mastercard", regra: /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/ },
  { nome: "Visa", regra: /^4/ },
];

export function descobrirBandeira(numero) {
  const digitos = numero.replace(/\D/g, "");
  return BANDEIRAS.find((b) => b.regra.test(digitos))?.nome || "";
}

// Amex tem 15 números (4-6-5); os outros têm 16 (4-4-4-4).
export function formatarNumero(numero) {
  const digitos = numero.replace(/\D/g, "");
  if (descobrirBandeira(digitos) === "Amex") {
    const d = digitos.slice(0, 15);
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ");
  }
  return digitos.slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatarValidade(texto) {
  const d = texto.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

// Algoritmo de Luhn: a "conta de verificação" que todo número de cartão
// passa. Pega erro de digitação (não diz se o cartão existe).
export function luhnValido(numero) {
  const digitos = numero.replace(/\D/g, "");
  if (digitos.length < 13) return false;

  let soma = 0;
  let dobrar = false;

  for (let i = digitos.length - 1; i >= 0; i -= 1) {
    let d = Number(digitos[i]);
    if (dobrar) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    soma += d;
    dobrar = !dobrar;
  }

  return soma % 10 === 0;
}

export function validadeOk(texto) {
  const [mes, ano] = texto.split("/").map(Number);
  if (!mes || mes > 12 || ano === undefined || texto.length !== 5) return false;

  const hoje = new Date();
  const anoCheio = 2000 + ano;
  // Vale até o último dia do mês da validade.
  return anoCheio > hoje.getFullYear() ||
    (anoCheio === hoje.getFullYear() && mes >= hoje.getMonth() + 1);
}

// Confere tudo e devolve um objeto { campo: "mensagem" } com os erros.
export function validarCartao({ numero, nome, validade, cvv }) {
  const erros = {};
  const bandeira = descobrirBandeira(numero);
  const digitos = numero.replace(/\D/g, "");
  const tamanho = bandeira === "Amex" ? 15 : 16;

  if (digitos.length !== tamanho || !luhnValido(digitos)) {
    erros.numero = "Número de cartão inválido.";
  }
  if (nome.trim().length < 3) erros.nome = "Digite o nome como está no cartão.";
  if (!validadeOk(validade)) erros.validade = "Validade inválida ou vencida.";
  if (cvv.length !== (bandeira === "Amex" ? 4 : 3)) erros.cvv = "Código inválido.";

  return erros;
}
