import { useCallback, useRef, useState } from "react";
import {
  LuChevronRight,
  LuShieldCheck,
  LuShoppingCart,
  LuTruck,
  LuZap,
} from "react-icons/lu";
import ImagemProduto from "../../shared/components/ImagemProduto";
import Visor3D from "../../shared/components/Visor3D";
import { temWebGL } from "../../shared/visor3d";
import PrecoProduto from "../../shared/components/PrecoProduto";
import { useConfig } from "../../shared/config";
import { formatarPreco, porcentagemDesconto } from "../../shared/util";

function DetalheProduto({
  produto,
  aoVoltar,
  aoEscolherCategoria,
  aoAdicionar,
  aoComprarAgora,
}) {
  const [quantidade, setQuantidade] = useState(1);
  const areaImagem = useRef(null); // de onde o item sai voando
  const regras = useConfig();

  // 3D: se o modelo não carregar, cai para a foto/ícone.
  const [falhou3d, setFalhou3d] = useState(false);
  const [verFoto, setVerFoto] = useState(false);
  const aoFalhar3d = useCallback(() => setFalhou3d(true), []);
  const tem3d = Boolean(produto.modelo_3d_url) && !falhou3d && temWebGL();
  const mostrar3d = tem3d && !(verFoto && produto.imagem);

  const estoque = Number(produto.estoque) || 0;

  // Opções do seletor de quantidade: de 1 até o estoque (máximo 10).
  const opcoes = Array.from({ length: Math.min(estoque, 10) }, (_, i) => i + 1);

  const economia = (Number(produto.preco) - Number(produto.preco_final)) * quantidade;

  return (
    <main className="container">
      <nav className="migalhas">
        <button type="button" onClick={aoVoltar}>
          Início
        </button>
        <LuChevronRight />
        <button type="button" onClick={() => aoEscolherCategoria(produto.categoria)}>
          {produto.categoria}
        </button>
        <LuChevronRight />
        <span>{produto.nome}</span>
      </nav>

      <div className="detalhe">
        <div className="detalhe-imagem-area" ref={areaImagem}>
          {mostrar3d ? (
            <Visor3D
              key={produto.modelo_3d_url}
              url={produto.modelo_3d_url}
              nome={produto.nome}
              aoFalhar={aoFalhar3d}
            />
          ) : (
            <ImagemProduto
              produto={{ ...produto, modelo_3d_url: null }}
              className="detalhe-imagem"
              tamanhoIcone={160}
            />
          )}
          {tem3d && produto.imagem && (
            <div className="detalhe-alternar" role="group" aria-label="Como ver o produto">
              <button type="button" aria-pressed={!verFoto} onClick={() => setVerFoto(false)}>
                3D
              </button>
              <button type="button" aria-pressed={verFoto} onClick={() => setVerFoto(true)}>
                Foto
              </button>
            </div>
          )}
          {produto.em_oferta && (
            <span className="selo-desconto selo-grande">
              -{porcentagemDesconto(produto)}%
            </span>
          )}
        </div>

        <div className="detalhe-info">
          <p className="detalhe-situacao">{produto.categoria}</p>
          <h1>{produto.nome}</h1>
          <PrecoProduto produto={produto} tamanho="grande" />

          <h2>Descrição</h2>
          <p className="detalhe-descricao">
            {produto.descricao || "Este produto ainda não tem descrição."}
          </p>

          <h2>Características</h2>
          <table className="caracteristicas">
            <tbody>
              <tr>
                <th>Categoria</th>
                <td>{produto.categoria || "—"}</td>
              </tr>
              <tr>
                <th>Código de barras</th>
                <td>{produto.codigo_barras || "—"}</td>
              </tr>
              <tr>
                <th>Procedência</th>
                <td>100% legal (o nome é só zoeira)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <aside className="caixa-compra">
          {estoque > 0 ? (
            <>
              <p className="estoque-titulo">Estoque disponível</p>

              <label htmlFor="quantidade">
                Quantidade:{" "}
                <select
                  id="quantidade"
                  value={quantidade}
                  onChange={(e) => setQuantidade(Number(e.target.value))}
                >
                  {opcoes.map((numero) => (
                    <option key={numero} value={numero}>
                      {numero} {numero === 1 ? "unidade" : "unidades"}
                    </option>
                  ))}
                </select>
              </label>
              <p className="estoque-total">({estoque} disponíveis)</p>

              {produto.em_oferta && (
                <p className="economia">Você economiza {formatarPreco(economia)}</p>
              )}

              <button
                type="button"
                className="botao botao-destaque"
                onClick={() => aoComprarAgora(produto, quantidade, areaImagem.current)}
              >
                <LuZap /> Comprar agora
              </button>
              <button
                type="button"
                className="botao botao-contorno"
                onClick={() => aoAdicionar(produto, quantidade, areaImagem.current)}
              >
                <LuShoppingCart /> Adicionar ao carrinho
              </button>

              <ul className="garantias">
                <li>
                  <LuTruck /> Frete grátis acima de {formatarPreco(regras.freteGratisAcima)},
                  chega de 6 a 7 horas
                </li>
                <li>
                  <LuShieldCheck /> Compra segura (juramos)
                </li>
              </ul>
            </>
          ) : (
            <p className="estoque-titulo">Produto esgotado</p>
          )}
        </aside>
      </div>
    </main>
  );
}

export default DetalheProduto;
