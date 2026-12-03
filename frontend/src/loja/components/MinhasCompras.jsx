import { useEffect, useState } from "react";
import {
  LuCircleCheck,
  LuCircleX,
  LuClipboardList,
  LuCreditCard,
  LuHouse,
  LuPackage,
  LuPackageOpen,
  LuRotateCcw,
  LuTruck,
} from "react-icons/lu";
import { buscarProduto, listarPedidos } from "../../shared/api";
import { formatarData, formatarPreco } from "../../shared/util";
import ImagemProduto from "../../shared/components/ImagemProduto";
import Paginacao from "../../shared/components/Paginacao";
import TextoRevelado from "../../shared/components/TextoRevelado";

// Etapas do pedido, na ordem (iguais às do Django em models.py).
const ETAPAS = [
  { status: "recebido", nome: "Recebido", Icone: LuClipboardList },
  { status: "separando", nome: "Separando", Icone: LuPackage },
  { status: "saiu", nome: "Saiu pra entrega", Icone: LuTruck },
  { status: "entregue", nome: "Entregue", Icone: LuHouse },
];

// Linha do tempo: as etapas já feitas ficam marcadas.
function LinhaDoTempo({ status }) {
  if (status === "cancelado") {
    return (
      <p className="pedido-cancelado">
        <LuCircleX /> Pedido cancelado
      </p>
    );
  }

  const atual = Math.max(0, ETAPAS.findIndex((etapa) => etapa.status === status));

  return (
    <ol className="linha-tempo" aria-label="Andamento do pedido">
      {ETAPAS.map(({ status: chave, nome, Icone }, i) => (
        <li
          key={chave}
          className={i < atual ? "feita" : i === atual ? "atual" : ""}
          aria-current={i === atual ? "step" : undefined}
        >
          <span className="linha-tempo-bola">
            <Icone />
          </span>
          <span className="linha-tempo-nome">
            {nome}
            {chave === "saiu" && i === atual && <small>Bora, Bill!</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}

// Histórico de compras do cliente logado.
function MinhasCompras({ token, aoContinuar, aoRepetirPedido }) {
  const [pedidos, setPedidos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [repetindo, setRepetindo] = useState(null); // id do pedido sendo repetido

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      setCarregando(true);
      setErro("");

      try {
        // meus: true -> mesmo um administrador vê só as próprias compras aqui.
        const dados = await listarPedidos(token, { pagina, meus: true });

        if (!cancelado) {
          setPedidos(dados.results);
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
  }, [token, pagina]);

  // "Comprar de novo": busca cada produto de novo (o preço e o estoque
  // de hoje podem ser diferentes do dia da compra).
  async function comprarDeNovo(pedido) {
    setRepetindo(pedido.id);
    setErro("");

    const resultados = await Promise.allSettled(
      pedido.itens
        .filter((item) => item.produto) // produtos excluídos ficam de fora
        .map(async (item) => ({
          produto: await buscarProduto(token, item.produto),
          quantidade: item.quantidade,
        }))
    );

    const disponiveis = resultados
      .filter((r) => r.status === "fulfilled" && Number(r.value.produto.estoque) > 0)
      .map((r) => r.value);

    setRepetindo(null);

    if (disponiveis.length === 0) {
      setErro("Nenhum produto desse pedido está disponível agora.");
      return;
    }

    aoRepetirPedido(disponiveis);
  }

  return (
    <main className="container compras">
      <TextoRevelado como="h1" texto="Minhas compras" />

      {erro && <div className="alerta alerta-erro">{erro}</div>}

      {carregando && <p className="aviso-central">Carregando suas compras...</p>}

      {!carregando && !erro && pedidos.length === 0 && (
        <div className="carrinho-vazio">
          <LuPackageOpen className="carrinho-vazio-icone" />
          <h2>Nenhuma compra ainda</h2>
          <p>Nem uma de R$ 6,70? Quando você comprar, aparece aqui.</p>
          <button type="button" className="botao botao-destaque" onClick={aoContinuar}>
            Ver produtos
          </button>
        </div>
      )}

      {!carregando &&
        pedidos.map((pedido) => (
          <article className="pedido" key={pedido.id}>
            <header className="pedido-topo">
              <div>
                <strong>{formatarData(pedido.data)}</strong>
                <span>Pedido nº {pedido.id}</span>
              </div>
              <span className={`pedido-status status-${pedido.status}`}>
                {pedido.status === "entregue" ? <LuCircleCheck /> : null}
                {pedido.status_nome}
              </span>
            </header>

            <LinhaDoTempo status={pedido.status} />

            {pedido.itens.map((item) => (
              <div className="pedido-item" key={item.id}>
                <ImagemProduto
                  produto={{
                    nome: item.nome,
                    categoria: item.categoria,
                    imagem: item.imagem,
                    modelo_3d_url: item.modelo_3d_url,
                  }}
                  className="miniatura"
                  tamanhoIcone={30}
                />
                <div className="pedido-item-info">
                  <strong>{item.nome}</strong>
                  <span>
                    {item.quantidade} {item.quantidade === 1 ? "unidade" : "unidades"} ×{" "}
                    {formatarPreco(item.preco_unitario)}
                  </span>
                </div>
                <span className="pedido-item-subtotal">
                  {formatarPreco(Number(item.preco_unitario) * item.quantidade)}
                </span>
              </div>
            ))}

            <footer className="pedido-total">
              <span className="pedido-pagamento">
                {pedido.pagamento_detalhe && (
                  <>
                    <LuCreditCard /> {pedido.pagamento_detalhe}
                  </>
                )}
              </span>
              <span>
                Entrega: {Number(pedido.frete) > 0 ? formatarPreco(pedido.frete) : "Grátis"}
              </span>
              <span>
                Total: <strong>{formatarPreco(pedido.total)}</strong>
              </span>
              <button
                type="button"
                className="botao botao-contorno botao-pequeno"
                disabled={repetindo === pedido.id}
                onClick={() => comprarDeNovo(pedido)}
              >
                <LuRotateCcw /> {repetindo === pedido.id ? "Buscando..." : "Comprar de novo"}
              </button>
            </footer>
          </article>
        ))}

      <Paginacao pagina={pagina} total={total} aoMudar={setPagina} />
    </main>
  );
}

export default MinhasCompras;
