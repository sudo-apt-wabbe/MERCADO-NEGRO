import { useEffect, useState } from "react";
import { LuChevronRight, LuFlame, LuLayoutGrid, LuSearchX } from "react-icons/lu";
import { listarProdutos } from "../../shared/api";
import IconeCategoria from "../../shared/components/IconeCategoria";
import Paginacao from "../../shared/components/Paginacao";
import TextoRevelado from "../../shared/components/TextoRevelado";
import CartaoProduto from "./CartaoProduto";

// Lista com filtros: busca, categoria, ofertas ou todos os produtos.
function Lista({
  token,
  pesquisa,
  categoria,
  soOfertas,
  categorias,
  aoEscolherCategoria,
  aoVerOfertas,
  aoInicio,
  propsCartao,
}) {
  const [produtos, setProdutos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [somenteEstoque, setSomenteEstoque] = useState(false);

  // Ordenação e faixa de preço (o Django faz a conta, com o preço da oferta).
  const [ordem, setOrdem] = useState("");
  const [faixa, setFaixa] = useState({ min: "", max: "" }); // aplicada
  const [faixaDigitada, setFaixaDigitada] = useState({ min: "", max: "" });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Busca os produtos sempre que um filtro ou a página mudar.
  useEffect(() => {
    // "cancelado" evita mostrar uma resposta antiga
    // se a pessoa trocar o filtro antes de a API responder.
    let cancelado = false;

    async function carregar() {
      setCarregando(true);
      setErro("");

      try {
        const dados = await listarProdutos(token, {
          pagina,
          pesquisa,
          categoria,
          oferta: soOfertas,
          estoque: somenteEstoque ? "disponivel" : "",
          ativo: true, // a loja só mostra produtos ativos
          ordem,
          precoMin: faixa.min,
          precoMax: faixa.max,
        });

        if (!cancelado) {
          setProdutos(dados.results);
          setTotal(dados.count);
        }
      } catch (erroBusca) {
        if (!cancelado) setErro(erroBusca.message);
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregar();

    return () => {
      cancelado = true;
    };
  }, [token, pagina, pesquisa, categoria, soOfertas, somenteEstoque, ordem, faixa]);

  function aplicarFaixa(evento) {
    evento.preventDefault();
    let { min, max } = faixaDigitada;

    // Se a pessoa inverteu (mínimo maior que o máximo), a gente destroca.
    if (min && max && Number(min) > Number(max)) [min, max] = [max, min];

    setFaixaDigitada({ min, max });
    setFaixa({ min, max });
    setPagina(1);
  }

  function limparFaixa() {
    setFaixaDigitada({ min: "", max: "" });
    setFaixa({ min: "", max: "" });
    setPagina(1);
  }

  let titulo = "Todos os produtos";
  if (soOfertas) titulo = "Ofertas 6-7";
  else if (pesquisa) titulo = `Resultados para "${pesquisa}"`;
  else if (categoria) titulo = categoria;

  return (
    <main className="container">
      <nav className="migalhas">
        <button type="button" onClick={aoInicio}>
          Início
        </button>
        <LuChevronRight />
        <span>{titulo}</span>
      </nav>

      {soOfertas && (
        <section className="faixa-ofertas">
          <LuFlame />
          <div>
            <strong>Ofertas 6-7</strong>
            <span>Desconto de verdade. Só o nome da promoção que é meme.</span>
          </div>
        </section>
      )}

      <div className="lista">
        <aside className="filtros">
          <h3>Departamentos</h3>
          <ul>
            <li>
              <button
                type="button"
                className={categoria === "" && !soOfertas && !pesquisa ? "ativo" : ""}
                onClick={() => aoEscolherCategoria("")}
              >
                <LuLayoutGrid /> Todos os produtos
              </button>
            </li>
            <li>
              <button
                type="button"
                className={soOfertas ? "ativo" : ""}
                onClick={aoVerOfertas}
              >
                <LuFlame /> Ofertas 6-7
              </button>
            </li>
            {categorias.map((nome) => (
              <li key={nome}>
                <button
                  type="button"
                  className={categoria === nome ? "ativo" : ""}
                  onClick={() => aoEscolherCategoria(nome)}
                >
                  <IconeCategoria categoria={nome} /> {nome}
                </button>
              </li>
            ))}
          </ul>

          <h3>Faixa de preço</h3>
          <form className="faixa-preco" onSubmit={aplicarFaixa}>
            <div className="faixa-campos">
              <label>
                <span>De R$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0"
                  value={faixaDigitada.min}
                  onChange={(e) => setFaixaDigitada({ ...faixaDigitada, min: e.target.value })}
                />
              </label>
              <label>
                <span>até R$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="∞"
                  value={faixaDigitada.max}
                  onChange={(e) => setFaixaDigitada({ ...faixaDigitada, max: e.target.value })}
                />
              </label>
            </div>
            <div className="faixa-botoes">
              <button type="submit" className="botao botao-contorno botao-pequeno">
                Aplicar
              </button>
              {(faixa.min || faixa.max) && (
                <button type="button" className="link" onClick={limparFaixa}>
                  Limpar
                </button>
              )}
            </div>
          </form>

          <h3>Disponibilidade</h3>
          <label className="filtro-check">
            <input
              type="checkbox"
              checked={somenteEstoque}
              onChange={(e) => {
                setSomenteEstoque(e.target.checked);
                setPagina(1);
              }}
            />
            Somente com estoque
          </label>
        </aside>

        <section className="resultados">
          <div className="resultados-topo">
            <TextoRevelado como="h1" texto={titulo} key={titulo} />
            <span>
              {total} {total === 1 ? "produto" : "produtos"}
            </span>

            <label className="ordenar">
              <span>Ordenar por</span>
              <select
                value={ordem}
                onChange={(e) => {
                  setOrdem(e.target.value);
                  setPagina(1);
                }}
              >
                <option value="">Mais relevantes</option>
                <option value="preco_efetivo">Menor preço</option>
                <option value="-preco_efetivo">Maior preço</option>
                <option value="-desconto">Maior desconto</option>
                <option value="nome">Nome (A-Z)</option>
              </select>
            </label>
          </div>

          {erro && <div className="alerta alerta-erro">{erro}</div>}

          {carregando && <p className="aviso-central">Carregando produtos...</p>}

          {!carregando && !erro && produtos.length === 0 && (
            <div className="aviso-central aviso-vazio">
              <LuSearchX />
              <strong>
                {soOfertas
                  ? "Nenhuma oferta agora. Nem uma de R$ 6,70."
                  : "Procuramos até no mercado paralelo e não achamos nada."}
              </strong>
              <p>
                {soOfertas
                  ? "Volta mais tarde que a gente repõe."
                  : "Confere a ortografia ou tenta outro departamento."}
              </p>
            </div>
          )}

          {!carregando && produtos.length > 0 && (
            <div className="grade-produtos">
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
          )}

          <Paginacao pagina={pagina} total={total} aoMudar={setPagina} />
        </section>
      </div>
    </main>
  );
}

export default Lista;
