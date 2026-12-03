import { useEffect, useRef } from "react";
import {
  LuMinus,
  LuPlus,
  LuShoppingCart,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import { MOLA_SUAVE, SAIDA, menosMovimento } from "../../shared/animacoes";
import { freteDe, useConfig } from "../../shared/config";
import { formatarPreco } from "../../shared/util";
import { useListaAnimada } from "../../shared/useListaAnimada";
import ImagemProduto from "../../shared/components/ImagemProduto";
import NumeroAnimado from "../../shared/components/NumeroAnimado";
import BarraFrete from "./BarraFrete";

// Carrinho que desliza da direita (gaveta / drawer).
// Ele fica sempre na página; a classe "aberta" faz ele aparecer.
function GavetaCarrinho({
  aberto,
  aoFechar,
  logado,
  itens,
  aoAlterarQuantidade,
  aoRemover,
  aoFinalizar,
}) {
  const regras = useConfig();

  const botaoFechar = useRef(null);
  const listaRef = useListaAnimada();

  const totalItens = itens.reduce((soma, item) => soma + item.quantidade, 0);
  const totalSemDesconto = itens.reduce(
    (soma, item) => soma + Number(item.preco_original) * item.quantidade,
    0
  );
  const subtotal = itens.reduce((soma, item) => soma + Number(item.preco) * item.quantidade, 0);
  const descontos = totalSemDesconto - subtotal;
  const frete = freteDe(subtotal, regras);
  const total = subtotal + frete;

  // Ao abrir: trava a rolagem da página, foca o botão de fechar
  // e faz os itens entrarem um depois do outro.
  useEffect(() => {
    if (!aberto) return;

    const focoAnterior = document.activeElement;
    document.body.style.overflow = "hidden";
    botaoFechar.current?.focus({ preventScroll: true });

    if (listaRef.current && !menosMovimento()) {
      [...listaRef.current.children].forEach((el, i) => {
        el.animate(
          [
            { opacity: 0, transform: "translateX(36px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 480, delay: 120 + i * 55, easing: MOLA_SUAVE, fill: "backwards" }
        );
      });
    }

    function teclado(evento) {
      if (evento.key === "Escape") aoFechar();
    }
    window.addEventListener("keydown", teclado);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", teclado);
      focoAnterior?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  let conteudo;

  if (itens.length === 0) {
    conteudo = (
      <div className="gaveta-vazia">
        <LuShoppingCart className="gaveta-vazia-icone" />
        <h3>Carrinho vazio? Bora, Bill!</h3>
        <p>
          Enche isso aí. Acima de {formatarPreco(regras.freteGratisAcima)} o frete é por nossa
          conta.
        </p>
        <button type="button" className="botao botao-destaque" onClick={aoFechar}>
          Ver produtos
        </button>
      </div>
    );
  } else {
    conteudo = (
      <>
        <BarraFrete subtotal={subtotal} />

        <ul className="gaveta-lista" ref={listaRef}>
          {itens.map((item) => (
            <ItemCarrinho
              key={item.id}
              item={item}
              aoAlterarQuantidade={aoAlterarQuantidade}
              aoRemover={aoRemover}
            />
          ))}
        </ul>

        <footer className="gaveta-rodape">
          <div className="resumo-linha">
            <span>Produtos ({totalItens})</span>
            <NumeroAnimado valor={totalSemDesconto} />
          </div>
          {descontos > 0.004 && (
            <div className="resumo-linha resumo-desconto">
              <span>Descontos</span>
              <span>
                − <NumeroAnimado valor={descontos} />
              </span>
            </div>
          )}
          <div className={`resumo-linha ${frete === 0 ? "resumo-entrega" : ""}`}>
            <span>Entrega</span>
            <span>{frete === 0 ? "Grátis" : formatarPreco(frete)}</span>
          </div>
          <div className="resumo-linha resumo-total">
            <span>Total</span>
            <NumeroAnimado valor={total} />
          </div>

          <button type="button" className="botao botao-destaque" onClick={aoFinalizar}>
            Finalizar compra
          </button>
          {!logado && (
            <p className="resumo-aviso">Você vai precisar entrar ou criar uma conta.</p>
          )}
        </footer>
      </>
    );
  }

  return (
    <>
      <div
        className={`gaveta-fundo ${aberto ? "aberto" : ""}`}
        onClick={aoFechar}
        aria-hidden="true"
      />

      <aside
        className={`gaveta vidro-liquido ${aberto ? "aberta" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Carrinho de compras"
        inert={!aberto}
      >
        <header className="gaveta-topo">
          <h2>
            <LuShoppingCart /> Seu carrinho
            {totalItens > 0 && <span className="gaveta-contagem">{totalItens}</span>}
          </h2>
          <button
            type="button"
            className="gaveta-fechar"
            data-magnetico="0.4"
            onClick={aoFechar}
            ref={botaoFechar}
            aria-label="Fechar carrinho"
          >
            <LuX />
          </button>
        </header>

        {conteudo}
      </aside>
    </>
  );
}

// Uma linha do carrinho. Ao excluir, ela sai deslizando antes de sumir.
function ItemCarrinho({ item, aoAlterarQuantidade, aoRemover }) {
  const linha = useRef(null);

  function remover() {
    if (!linha.current || menosMovimento()) {
      aoRemover(item.id);
      return;
    }

    linha.current
      .animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translateX(60px)" },
        ],
        { duration: 240, easing: SAIDA, fill: "forwards" }
      )
      .finished.catch(() => {})
      .finally(() => aoRemover(item.id));
  }

  const comDesconto = Number(item.preco) < Number(item.preco_original);

  return (
    <li className="gaveta-item" data-chave={item.id} ref={linha}>
      <ImagemProduto produto={item} className="miniatura" tamanhoIcone={26} />

      <div className="gaveta-item-info">
        <strong>{item.nome}</strong>
        <span className="gaveta-item-preco">
          {comDesconto && (
            <s>{formatarPreco(Number(item.preco_original) * item.quantidade)}</s>
          )}
          <NumeroAnimado valor={Number(item.preco) * item.quantidade} />
        </span>

        <div className="gaveta-item-acoes">
          <div className="contador contador-pequeno">
            <button
              type="button"
              disabled={item.quantidade <= 1}
              onClick={() => aoAlterarQuantidade(item.id, item.quantidade - 1)}
              aria-label="Diminuir quantidade"
            >
              <LuMinus />
            </button>
            <span>{item.quantidade}</span>
            <button
              type="button"
              disabled={item.quantidade >= item.estoque}
              onClick={() => aoAlterarQuantidade(item.id, item.quantidade + 1)}
              aria-label="Aumentar quantidade"
            >
              <LuPlus />
            </button>
          </div>

          <button
            type="button"
            className="link link-icone gaveta-remover"
            onClick={remover}
          >
            <LuTrash2 /> Remover
          </button>
        </div>
      </div>
    </li>
  );
}

export default GavetaCarrinho;
