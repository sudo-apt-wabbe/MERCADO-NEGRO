import { Fragment, useEffect, useState } from "react";
import { LuChevronDown, LuChevronUp, LuDownload } from "react-icons/lu";
import { alterarStatusPedido, baixarVendasCsv, listarPedidos } from "../../shared/api";
import { formatarData, formatarPreco } from "../../shared/util";
import Paginacao from "../../shared/components/Paginacao";

// Etapas do pedido (iguais às do Django).
const ETAPAS = [
  ["recebido", "Recebido"],
  ["separando", "Separando"],
  ["saiu", "Saiu pra entrega"],
  ["entregue", "Entregue"],
  ["cancelado", "Cancelado"],
];

// Todas as compras feitas na loja, de todos os clientes.
function Vendas({ token }) {
  const [mensagem, setMensagem] = useState("");
  const [exportando, setExportando] = useState(false);
  const [pedidos, setPedidos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [aberto, setAberto] = useState(null); // id do pedido expandido
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      setCarregando(true);

      try {
        const dados = await listarPedidos(token, { pagina });

        if (!cancelado) {
          setPedidos(dados.results);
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
  }, [token, pagina]);

  async function mudarStatus(pedido, status) {
    setErro("");
    setMensagem("");
    try {
      const atualizado = await alterarStatusPedido(token, pedido.id, status);
      setPedidos((lista) => lista.map((p) => (p.id === pedido.id ? atualizado : p)));
      setMensagem(`Pedido #${pedido.id}: ${atualizado.status_nome}.`);
    } catch (erroStatus) {
      setErro(erroStatus.message);
    }
  }

  async function exportar() {
    setErro("");
    setExportando(true);
    try {
      await baixarVendasCsv(token);
    } catch (erroCsv) {
      setErro(erroCsv.message);
    } finally {
      setExportando(false);
    }
  }

  return (
    <>
      <div className="admin-titulo">
        <div>
          <h1>Vendas</h1>
          <span className="admin-subtitulo">
            {total} {total === 1 ? "pedido" : "pedidos"} no total
          </span>
        </div>
        <button
          type="button"
          className="botao botao-contorno"
          onClick={exportar}
          disabled={exportando || total === 0}
        >
          <LuDownload /> {exportando ? "Gerando..." : "Exportar CSV (Excel)"}
        </button>
      </div>

      {mensagem && <div className="alerta alerta-sucesso">{mensagem}</div>}
      {erro && <div className="alerta alerta-erro">{erro}</div>}

      <section className="painel">
        <div className="tabela-container">
          <table className="tabela">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Data</th>
                <th>Itens</th>
                <th>Pagamento</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => {
                const quantidade = pedido.itens.reduce((s, i) => s + i.quantidade, 0);
                const expandido = aberto === pedido.id;

                return (
                  <Fragment key={pedido.id}>
                  <tr>
                    <td>
                      <strong>#{pedido.id}</strong>
                    </td>
                    <td>{pedido.usuario}</td>
                    <td>{formatarData(pedido.data)}</td>
                    <td>
                      {quantidade} {quantidade === 1 ? "unidade" : "unidades"}
                    </td>
                    <td>{pedido.pagamento_detalhe || "—"}</td>
                    <td>
                      <strong>{formatarPreco(pedido.total)}</strong>
                    </td>
                    <td>
                      <select
                        className={`seletor-status status-${pedido.status}`}
                        value={pedido.status}
                        onChange={(e) => mudarStatus(pedido, e.target.value)}
                        aria-label={`Status do pedido ${pedido.id}`}
                      >
                        {ETAPAS.map(([valor, nome]) => (
                          <option key={valor} value={valor}>
                            {nome}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="tabela-acoes">
                      <button
                        type="button"
                        className="link link-icone"
                        onClick={() => setAberto(expandido ? null : pedido.id)}
                      >
                        {expandido ? <LuChevronUp /> : <LuChevronDown />}
                        {expandido ? "Fechar" : "Ver itens"}
                      </button>
                    </td>
                  </tr>

                  {expandido && (
                    <tr className="linha-detalhe">
                      <td colSpan="8">
                        <ul className="itens-pedido">
                          {pedido.itens.map((item) => (
                            <li key={item.id}>
                              <span>
                                {item.quantidade}× {item.nome}
                                {!item.produto && (
                                  <small> (produto excluído)</small>
                                )}
                              </span>
                              <span>
                                {formatarPreco(item.preco_unitario)} cada ={" "}
                                <strong>
                                  {formatarPreco(
                                    Number(item.preco_unitario) * item.quantidade
                                  )}
                                </strong>
                              </span>
                            </li>
                          ))}
                          <li className="itens-pedido-frete">
                            <span>Entrega</span>
                            <span>
                              {Number(pedido.frete) > 0
                                ? formatarPreco(pedido.frete)
                                : "Grátis"}
                            </span>
                          </li>
                        </ul>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}

              {!carregando && pedidos.length === 0 && (
                <tr>
                  <td colSpan="8" className="tabela-vazia">
                    Nenhuma venda ainda.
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

export default Vendas;
