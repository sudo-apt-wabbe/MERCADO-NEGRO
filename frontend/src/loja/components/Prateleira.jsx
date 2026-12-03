import { useEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { revelar } from "../../shared/animacoes";
import { listarProdutos } from "../../shared/api";
import TextoRevelado from "../../shared/components/TextoRevelado";
import CartaoProduto from "./CartaoProduto";

// Uma "prateleira": linha de produtos que rola para o lado.
// filtros = o que buscar na API (ex.: { oferta: true }).
function Prateleira({ token, titulo, icone, filtros, aoVerTudo, propsCartao }) {
  const [produtos, setProdutos] = useState([]);
  const [cabeTudo, setCabeTudo] = useState(true); // se não cabe, mostra as setas
  const linha = useRef(null);

  // Transformamos os filtros em texto para o useEffect
  // só rodar de novo quando eles mudarem de verdade.
  const filtrosTexto = JSON.stringify(filtros);

  useEffect(() => {
    let cancelado = false;

    listarProdutos(token, { ...JSON.parse(filtrosTexto), ativo: true })
      .then((dados) => {
        if (!cancelado) setProdutos(dados.results);
      })
      .catch(() => {
        // Se falhar, a prateleira simplesmente não aparece.
      });

    return () => {
      cancelado = true;
    };
  }, [token, filtrosTexto]);

  // Confere se os cartões passam da largura da tela
  // (ao carregar e sempre que a janela mudar de tamanho).
  useEffect(() => {
    function conferir() {
      if (linha.current) {
        setCabeTudo(linha.current.scrollWidth <= linha.current.clientWidth + 2);
      }
    }

    conferir();
    window.addEventListener("resize", conferir);
    return () => window.removeEventListener("resize", conferir);
  }, [produtos]);

  function rolar(direcao) {
    linha.current.scrollBy({ left: direcao * linha.current.clientWidth * 0.8, behavior: "smooth" });
  }

  if (produtos.length === 0) return null;

  return (
    <section className="prateleira">
      <div className="prateleira-topo" ref={revelar}>
        <h2>
          {icone} <TextoRevelado texto={titulo} />
        </h2>
        <button type="button" className="link" onClick={aoVerTudo} data-magnetico="0.35">
          Ver tudo <LuChevronRight />
        </button>
      </div>

      <div className="prateleira-corpo">
        {!cabeTudo && (
        <button
          type="button"
          className="seta seta-esquerda vidro-liquido"
          onClick={() => rolar(-1)}
          aria-label="Ver anteriores"
        >
          <LuChevronLeft />
        </button>
        )}

        <div className="prateleira-linha" ref={linha}>
          {produtos.map((produto) => (
            <CartaoProduto
              key={produto.id}
              produto={produto}
              quantidade={propsCartao.quantidadeDe(produto.id)}
              aoAbrir={propsCartao.aoAbrir}
              aoMudarQuantidade={propsCartao.aoMudarQuantidade}
            />
          ))}
        </div>

        {!cabeTudo && (
        <button
          type="button"
          className="seta seta-direita vidro-liquido"
          onClick={() => rolar(1)}
          aria-label="Ver próximos"
        >
          <LuChevronRight />
        </button>
        )}
      </div>
    </section>
  );
}

export default Prateleira;
