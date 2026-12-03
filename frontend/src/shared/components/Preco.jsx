// Mostra o preço com os centavos pequenos em cima.
// riscado = preço antigo de uma oferta (cinza e cortado).
function Preco({ valor, tamanho = "medio", riscado = false }) {
  const [inteiro, centavos] = Number(valor || 0).toFixed(2).split(".");

  return (
    <span className={`preco preco-${tamanho} ${riscado ? "preco-riscado" : ""}`}>
      <span className="preco-moeda">R$</span>
      {Number(inteiro).toLocaleString("pt-BR")}
      <sup>{centavos}</sup>
    </span>
  );
}

export default Preco;
