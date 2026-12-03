import { useRef } from "react";
import { LuMinus, LuPlus, LuShoppingCart, LuTrash2 } from "react-icons/lu";
import { revelar } from "../../shared/animacoes";
import ImagemProduto from "../../shared/components/ImagemProduto";
import Preco from "../../shared/components/Preco";
import { porcentagemDesconto } from "../../shared/util";

// Cartão de produto: sobe um pouco ao passar o mouse, a imagem dá zoom,
// e ao adicionar o item "voa" até o carrinho (a partir da imagem).
function CartaoProduto({ produto, quantidade, aoAbrir, aoMudarQuantidade }) {
  const estoque = Number(produto.estoque) || 0;
  const areaImagem = useRef(null);

  // O 3º parâmetro diz de onde o item sai voando.
  const mudar = (nova) => aoMudarQuantidade(produto, nova, areaImagem.current);

  return (
    <article className="cartao-produto" ref={revelar}>
      <button
        type="button"
        className="cartao-clicavel"
        data-cursor="Ver"
        onClick={() => aoAbrir(produto)}
      >
        <div className="cartao-imagem-area" ref={areaImagem}>
          <ImagemProduto produto={produto} className="cartao-imagem" tamanhoIcone={72} girarNoHover />
          {produto.em_oferta && (
            <span className="selo-desconto">-{porcentagemDesconto(produto)}%</span>
          )}
        </div>

        <h3>{produto.nome}</h3>

        <div className="cartao-preco">
          {produto.em_oferta ? (
            <>
              <span className="cartao-de">
                de <Preco valor={produto.preco} tamanho="pequeno" riscado />
              </span>
              <Preco valor={produto.preco_final} />
            </>
          ) : (
            <Preco valor={produto.preco} />
          )}
        </div>

        {estoque > 0 && estoque <= 5 && (
          <p className="cartao-aviso">
            {estoque === 1 ? "Última unidade!" : `Só restam ${estoque}`}
          </p>
        )}
      </button>

      <div className="cartao-acoes">
        {estoque === 0 ? (
          <button type="button" className="botao-adicionar" disabled>
            Esgotado
          </button>
        ) : quantidade > 0 ? (
          <div className="contador contador-cartao">
            <button
              type="button"
              onClick={() => mudar(quantidade - 1)}
              aria-label={quantidade === 1 ? "Tirar do carrinho" : "Diminuir quantidade"}
            >
              {quantidade === 1 ? <LuTrash2 /> : <LuMinus />}
            </button>
            {/* A "key" recria o número, e o CSS faz ele dar um pulinho */}
            <span key={quantidade} className="contador-numero">
              {quantidade}
            </span>
            <button
              type="button"
              disabled={quantidade >= estoque}
              onClick={() => mudar(quantidade + 1)}
              aria-label="Aumentar quantidade"
            >
              <LuPlus />
            </button>
          </div>
        ) : (
          <button type="button" className="botao-adicionar" onClick={() => mudar(1)}>
            <LuShoppingCart /> Adicionar
          </button>
        )}
      </div>
    </article>
  );
}

export default CartaoProduto;
