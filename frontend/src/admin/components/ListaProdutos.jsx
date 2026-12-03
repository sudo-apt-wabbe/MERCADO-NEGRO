import { useEffect, useState } from "react";
import { LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { excluirProduto, listarProdutos } from "../../shared/api";
import { formatarPreco, porcentagemDesconto } from "../../shared/util";
import ImagemProduto from "../../shared/components/ImagemProduto";
import Paginacao from "../../shared/components/Paginacao";
import Resumo from "./Resumo";

// Opções do filtro "Mostrar" -> filtros enviados para a API.
const FILTROS = {
  todos: {},
  ofertas: { oferta: true },
  baixo: { estoque: "baixo" },
  zerado: { estoque: "zerado" },
  inativos: { ativo: false },
};

function ListaProdutos({ token, mensagemInicial, aoNovo, aoEditar }) {
  const [produtos, setProdutos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [texto, setTexto] = useState("");
  const [pesquisa, setPesquisa] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [mensagem, setMensagem] = useState(mensagemInicial);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  // Muda a cada exclusão para recarregar a lista e o resumo.
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      setCarregando(true);

      try {
        const dados = await listarProdutos(token, {
          pagina,
          pesquisa,
          ...FILTROS[filtro],
        });

        if (!cancelado) {
          setProdutos(dados.results);
          setTotal(dados.count);
          setErro("");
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
  }, [token, pagina, pesquisa, filtro, versao]);

  function buscar(evento) {
    evento.preventDefault();
    setPesquisa(texto.trim());
    setPagina(1);
  }

  async function excluir(produto) {
    const confirmar = window.confirm(
      `Tem certeza de que deseja excluir "${produto.nome}"?\n` +
        "As compras antigas desse produto continuam no histórico."
    );
    if (!confirmar) return;

    setErro("");
    setMensagem("");

    try {
      await excluirProduto(token, produto.id);
      setMensagem(`"${produto.nome}" foi excluído.`);

      // Se era o último produto da página, voltamos uma página.
      if (produtos.length === 1 && pagina > 1) setPagina(pagina - 1);
      setVersao((v) => v + 1);
    } catch (erroExclusao) {
      setErro(erroExclusao.message);
    }
  }

  return (
    <>
      <div className="admin-titulo">
        <h1>Produtos</h1>
        <button type="button" className="botao botao-destaque" onClick={aoNovo}>
          <LuPlus /> Novo produto
        </button>
      </div>

      <Resumo token={token} atualizar={versao} />

      {mensagem && <div className="alerta alerta-sucesso">{mensagem}</div>}
      {erro && <div className="alerta alerta-erro">{erro}</div>}

      <section className="painel">
        <div className="barra-filtros">
          <form className="campo campo-busca" onSubmit={buscar}>
            <label htmlFor="busca-admin">Buscar</label>
            <input
              id="busca-admin"
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Nome ou código de barras (Enter para buscar)"
            />
          </form>

          <div className="campo">
            <label htmlFor="filtro-admin">Mostrar</label>
            <select
              id="filtro-admin"
              value={filtro}
              onChange={(e) => {
                setFiltro(e.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">Todos os produtos</option>
              <option value="ofertas">Em oferta</option>
              <option value="baixo">Estoque baixo (1 a 5)</option>
              <option value="zerado">Sem estoque</option>
              <option value="inativos">Inativos</option>
            </select>
          </div>
        </div>

        <div className="tabela-container">
          <table className="tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Preço</th>
                <th>Estoque</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((produto) => {
                const estoque = Number(produto.estoque);

                return (
                  <tr key={produto.id}>
                    <td>
                      <div className="tabela-produto">
                        <ImagemProduto produto={produto} className="miniatura" tamanhoIcone={24} />
                        <div>
                          <strong>{produto.nome}</strong>
                          <small>{produto.codigo_barras || "sem código de barras"}</small>
                        </div>
                      </div>
                    </td>
                    <td>{produto.categoria || "—"}</td>
                    <td>
                      {produto.em_oferta ? (
                        <>
                          <small className="tabela-riscado">
                            {formatarPreco(produto.preco)}
                          </small>
                          <strong>{formatarPreco(produto.preco_final)}</strong>{" "}
                          <span className="desconto">
                            -{porcentagemDesconto(produto)}%
                          </span>
                        </>
                      ) : (
                        formatarPreco(produto.preco)
                      )}
                    </td>
                    <td>
                      <span
                        className={`pilula ${
                          estoque === 0
                            ? "pilula-vermelha"
                            : estoque <= 5
                              ? "pilula-laranja"
                              : "pilula-verde"
                        }`}
                      >
                        {estoque}
                      </span>
                    </td>
                    <td>
                      <span className={`pilula ${produto.ativo ? "pilula-verde" : "pilula-cinza"}`}>
                        {produto.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="tabela-acoes">
                      <button
                        type="button"
                        className="link link-icone"
                        onClick={() => aoEditar(produto)}
                      >
                        <LuPencil /> Editar
                      </button>
                      <button
                        type="button"
                        className="link link-icone link-vermelho"
                        onClick={() => excluir(produto)}
                      >
                        <LuTrash2 /> Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}

              {!carregando && produtos.length === 0 && (
                <tr>
                  <td colSpan="6" className="tabela-vazia">
                    Nenhum produto encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Paginacao pagina={pagina} total={total} aoMudar={setPagina} />
      </section>
    </>
  );
}

export default ListaProdutos;
