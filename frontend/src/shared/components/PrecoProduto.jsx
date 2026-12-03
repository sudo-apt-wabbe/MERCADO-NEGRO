import Preco from "./Preco";
import { porcentagemDesconto } from "../util";

// Preço completo de um produto: se estiver em oferta, mostra
// o preço antigo riscado, o preço novo e quantos % de desconto.
function PrecoProduto({ produto, tamanho = "medio" }) {
  if (!produto.em_oferta) {
    return <Preco valor={produto.preco} tamanho={tamanho} />;
  }

  return (
    <div className="preco-produto">
      <Preco valor={produto.preco} tamanho="pequeno" riscado />
      <div className="preco-linha">
        <Preco valor={produto.preco_final} tamanho={tamanho} />
        <span className="desconto">{porcentagemDesconto(produto)}% OFF</span>
      </div>
    </div>
  );
}

export default PrecoProduto;
