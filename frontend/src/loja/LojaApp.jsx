import { useEffect, useState } from "react";
import { voarParaCarrinho } from "../shared/animacoes";
import { buscarCategorias, buscarProduto, configurarSessao } from "../shared/api";
import { animacoesLigadas } from "../shared/preferencias";
import { iniciarMovimento } from "../shared/movimento";
import { iniciarVidro } from "../shared/vidro";
import Cabecalho from "./components/Cabecalho";
import GavetaCarrinho from "./components/GavetaCarrinho";
import Conta from "./components/Conta";
import DetalheProduto from "./components/DetalheProduto";
import Inicio from "./components/Inicio";
import Lista from "./components/Lista";
import MinhasCompras from "./components/MinhasCompras";
import Pagamento from "./components/Pagamento";
import Rodape from "./components/Rodape";
import { lerRota, navegar, rotas, substituir } from "./rotas";

// A loja guarda o login com nomes próprios, separados do painel
// do administrador (assim um não interfere no outro).
const CHAVE_TOKEN = "loja_accessToken";
const CHAVE_REFRESH = "loja_refreshToken";
const CHAVE_USUARIO = "loja_usuario";

// Telas que só funcionam com login.
const PRECISA_LOGIN = ["compras", "pagamento"];

// Lê o carrinho guardado no navegador (se existir).
function lerCarrinhoSalvo() {
  try {
    const itens = JSON.parse(localStorage.getItem("carrinho")) || [];
    // Carrinhos salvos pela versão antiga não tinham preco_original.
    return itens.map((item) => ({
      ...item,
      preco_original: item.preco_original ?? item.preco,
    }));
  } catch {
    return [];
  }
}

function LojaApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(CHAVE_TOKEN) || "");
  const [usuario, setUsuario] = useState(() => sessionStorage.getItem(CHAVE_USUARIO) || "");

  // A página aberta vem do endereço (#/produto/5, #/ofertas...).
  const [rota, setRota] = useState(() => lerRota());
  const { tela } = rota;
  const pesquisa = rota.pesquisa || "";
  const categoria = rota.categoria || "";
  const soOfertas = Boolean(rota.soOfertas);

  // O carrinho é uma gaveta lateral que abre por cima de qualquer tela.
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [produtoAberto, setProdutoAberto] = useState(null);
  const [erroProduto, setErroProduto] = useState("");

  const [categorias, setCategorias] = useState([]);
  const [erroConexao, setErroConexao] = useState(false);

  const [carrinho, setCarrinho] = useState(lerCarrinhoSalvo);
  const [aviso, setAviso] = useState("");

  const logado = Boolean(token);

  // ---------- Sessão ----------

  function aoEntrar(novoToken, refreshToken, nomeUsuario) {
    sessionStorage.setItem(CHAVE_TOKEN, novoToken);
    sessionStorage.setItem(CHAVE_REFRESH, refreshToken);
    sessionStorage.setItem(CHAVE_USUARIO, nomeUsuario);
    setToken(novoToken);
    setUsuario(nomeUsuario);

    // Volta para onde a pessoa estava (ex.: a tela de pagamento).
    substituir(rota.voltar || rotas.inicio());
  }

  function sair() {
    sessionStorage.removeItem(CHAVE_TOKEN);
    sessionStorage.removeItem(CHAVE_REFRESH);
    sessionStorage.removeItem(CHAVE_USUARIO);
    setToken("");
    setUsuario("");

    // Continua navegando como visitante; só sai das telas de quem tem conta.
    if (PRECISA_LOGIN.includes(lerRota().tela)) navegar(rotas.inicio());
  }

  useEffect(() => {
    // Quando o token de 30 min vence, a API pega outro sozinha.
    configurarSessao({
      obterRefresh: () => sessionStorage.getItem(CHAVE_REFRESH) || "",
      aoRenovar: (novo) => {
        sessionStorage.setItem(CHAVE_TOKEN, novo);
        setToken(novo);
      },
      aoExpirar: sair,
    });

    // As categorias são públicas: carregamos ao abrir o site.
    buscarCategorias()
      .then((lista) => {
        setCategorias(lista);
        setErroConexao(false);
      })
      .catch(() => setErroConexao(true)); // Django desligado?

    // Rolagem suave, parallax, cursor, botões magnéticos e Liquid Glass
    // (a não ser que a pessoa tenha desligado as animações no rodapé).
    if (!animacoesLigadas()) return undefined;

    const pararMovimento = iniciarMovimento();
    const pararVidro = iniciarVidro();
    return () => {
      pararMovimento();
      pararVidro();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Rotas ----------

  // Quando o endereço muda (link, Voltar, F5), troca a página.
  useEffect(() => {
    function mudou() {
      setRota(lerRota());
      setCarrinhoAberto(false);
      window.scrollTo({ top: 0 });
    }
    window.addEventListener("hashchange", mudou);
    return () => window.removeEventListener("hashchange", mudou);
  }, []);

  // Telas que precisam de login mandam para "Entrar" (e voltam depois).
  useEffect(() => {
    if (PRECISA_LOGIN.includes(tela) && !logado) {
      substituir(rotas.entrar(window.location.hash));
    }
  }, [tela, logado]);

  // Página do produto: se chegou pelo link (ou F5), busca o produto.
  useEffect(() => {
    if (tela !== "produto") return;

    // Já temos esse produto (veio de um cartão): só limpa erro antigo.
    setErroProduto("");
    if (produtoAberto?.id === rota.id) return;

    let cancelado = false;

    buscarProduto(token, rota.id)
      .then((produto) => {
        if (!cancelado) setProdutoAberto(produto);
      })
      .catch(() => {
        if (!cancelado) setErroProduto("Esse produto não existe ou saiu da loja.");
      });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tela, rota.id]);

  // ---------- Carrinho ----------

  // Guarda o carrinho no navegador sempre que ele mudar.
  useEffect(() => {
    try {
      localStorage.setItem("carrinho", JSON.stringify(carrinho));
    } catch {
      // Sem espaço ou navegação privada: o carrinho só não fica salvo.
    }
  }, [carrinho]);

  // O aviso ("adicionado ao carrinho") some sozinho depois de 2,5 s.
  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(""), 2500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  // Quantas unidades de um produto já estão no carrinho.
  function quantidadeDe(id) {
    const item = carrinho.find((item) => item.id === id);
    return item ? item.quantidade : 0;
  }

  function itemDoCarrinho(produto, quantidade) {
    return {
      id: produto.id,
      nome: produto.nome,
      categoria: produto.categoria,
      imagem: produto.imagem,
      modelo_3d_url: produto.modelo_3d_url || null,
      preco: produto.preco_final, // preço com oferta, se houver
      preco_original: produto.preco,
      estoque: Number(produto.estoque) || 0,
      quantidade,
    };
  }

  // Coloca exatamente "quantidade" unidades no carrinho.
  // Quantidade 0 tira o produto do carrinho.
  // origem (opcional) = elemento de onde o item sai voando até o carrinho.
  function definirQuantidade(produto, quantidade, origem) {
    const estoque = Number(produto.estoque) || 0;
    const nova = Math.max(0, Math.min(quantidade, estoque));
    const jaTinha = quantidadeDe(produto.id);

    if (nova === 0) {
      setCarrinho((atual) => atual.filter((item) => item.id !== produto.id));
      return;
    }

    if (nova > jaTinha && origem) voarParaCarrinho(
        origem,
        origem.querySelector("img")?.src || origem.querySelector("canvas")?.dataset.foto || produto.imagem,
      );

    const novoItem = itemDoCarrinho(produto, nova);
    setCarrinho((atual) =>
      atual.some((item) => item.id === produto.id)
        ? atual.map((item) => (item.id === produto.id ? novoItem : item))
        : [...atual, novoItem]
    );

    // Só avisa quando o produto entra no carrinho pela primeira vez.
    if (jaTinha === 0) setAviso(`"${produto.nome}" foi pro carrinho. Bora, Bill!`);
  }

  // Usado na página do produto: soma à quantidade que já existe.
  function adicionarAoCarrinho(produto, quantidade, origem) {
    const jaTinha = quantidadeDe(produto.id);
    const estoque = Number(produto.estoque) || 0;

    if (jaTinha >= estoque) {
      setAviso("Calma, Bill! Você já pegou todo o estoque.");
      return;
    }

    definirQuantidade(produto, jaTinha + quantidade, origem);
    if (jaTinha > 0) setAviso(`Mais "${produto.nome}" no carrinho. Bora, Bill!`);
  }

  // "Comprar de novo" (Minhas compras): recebe os produtos atuais
  // (com preço e estoque de hoje) e as quantidades do pedido antigo.
  function repetirPedido(lista) {
    let colocados = 0;
    let faltaram = 0;

    setCarrinho((atual) => {
      let novo = [...atual];

      for (const { produto, quantidade } of lista) {
        const estoque = Number(produto.estoque) || 0;
        const jaTinha = novo.find((item) => item.id === produto.id)?.quantidade || 0;
        const total = Math.min(jaTinha + quantidade, estoque);

        if (total <= jaTinha) {
          faltaram += 1;
          continue;
        }
        if (total < jaTinha + quantidade) faltaram += 1;

        colocados += 1;
        const item = itemDoCarrinho(produto, total);
        novo = novo.some((i) => i.id === produto.id)
          ? novo.map((i) => (i.id === produto.id ? item : i))
          : [...novo, item];
      }
      return novo;
    });

    // setCarrinho com função roda na hora: os contadores já estão prontos.
    setTimeout(() => {
      if (colocados > 0) setCarrinhoAberto(true);
      setAviso(
        faltaram > 0
          ? "Pedido repetido! Alguns itens estão sem estoque suficiente."
          : "Pedido repetido! Tá tudo no carrinho. Bora, Bill!"
      );
    }, 0);
  }

  function alterarQuantidade(id, quantidade) {
    setCarrinho(carrinho.map((item) => (item.id === id ? { ...item, quantidade } : item)));
  }

  function removerDoCarrinho(id) {
    setCarrinho(carrinho.filter((item) => item.id !== id));
  }

  const quantidadeCarrinho = carrinho.reduce((soma, item) => soma + item.quantidade, 0);
  const subtotalCarrinho = carrinho.reduce(
    (soma, item) => soma + Number(item.preco) * item.quantidade,
    0
  );

  // ---------- Navegação ----------

  function irPara(destino) {
    // "carrinho" não é uma página: abre a gaveta por cima da página atual.
    if (destino === "carrinho") {
      setCarrinhoAberto(true);
      return;
    }

    const enderecos = {
      inicio: rotas.inicio(),
      login: rotas.entrar(),
      cadastro: rotas.cadastro(),
      compras: rotas.compras(),
    };
    navegar(enderecos[destino] || rotas.inicio());
  }

  // "Finalizar compra" no carrinho: vai para o pagamento
  // (quem não tem conta passa antes pelo cadastro).
  function irParaPagamento() {
    setCarrinhoAberto(false);
    navegar(logado ? rotas.pagamento() : rotas.cadastro(rotas.pagamento()));
  }

  function abrirProduto(produto) {
    setErroProduto("");
    setProdutoAberto(produto);
    navegar(rotas.produto(produto.id));
  }

  const pesquisar = (texto) => navegar(rotas.busca(texto));
  const escolherCategoria = (nome) => navegar(rotas.categoria(nome));
  const verOfertas = () => navegar(rotas.ofertas());

  // ---------- Telas ----------

  const naLista = tela === "lista";

  // O que todo cartão de produto precisa receber.
  const propsCartao = {
    quantidadeDe,
    aoAbrir: abrirProduto,
    aoMudarQuantidade: definirQuantidade,
  };

  const navegacao = {
    categorias,
    aoEscolherCategoria: escolherCategoria,
    aoVerOfertas: verOfertas,
  };

  // Aviso na tela de login quando a pessoa veio do carrinho.
  const avisoLogin =
    rota.voltar === rotas.pagamento()
      ? "Calma, Bill! Pra finalizar a compra você precisa de uma conta."
      : "";

  return (
    <div className="pagina">
      <Cabecalho
        usuario={logado ? usuario : ""}
        token={token}
        pesquisa={pesquisa}
        categorias={categorias}
        categoriaAtual={naLista && !pesquisa && !soOfertas ? categoria : null}
        ofertasAtivo={naLista && soOfertas}
        quantidadeCarrinho={quantidadeCarrinho}
        totalCarrinho={subtotalCarrinho}
        aoPesquisar={pesquisar}
        aoEscolherCategoria={escolherCategoria}
        aoVerOfertas={verOfertas}
        aoAbrirProduto={abrirProduto}
        aoIrPara={irPara}
        aoSair={sair}
        aoAbrirCarrinho={() => setCarrinhoAberto(true)}
      />

      {tela === "inicio" && (
        <Inicio
          token={token}
          {...navegacao}
          erroConexao={erroConexao}
          propsCartao={propsCartao}
        />
      )}

      {tela === "lista" && (
        <Lista
          // A "key" faz a lista recomeçar na página 1 quando o filtro muda.
          key={`${pesquisa}|${categoria}|${soOfertas}`}
          token={token}
          pesquisa={pesquisa}
          categoria={categoria}
          soOfertas={soOfertas}
          {...navegacao}
          aoInicio={() => navegar(rotas.inicio())}
          propsCartao={propsCartao}
        />
      )}

      {tela === "produto" && erroProduto && (
        <main className="container">
          <div className="aviso-central">
            <strong>{erroProduto}</strong>
            <p>
              <button type="button" className="link" onClick={() => navegar(rotas.inicio())}>
                Voltar para o início
              </button>
            </p>
          </div>
        </main>
      )}

      {tela === "produto" && !erroProduto && produtoAberto?.id === rota.id && (
        <DetalheProduto
          key={produtoAberto.id}
          produto={produtoAberto}
          aoVoltar={() => navegar(rotas.inicio())}
          aoEscolherCategoria={escolherCategoria}
          aoAdicionar={adicionarAoCarrinho}
          aoComprarAgora={(produto, quantidade, origem) => {
            adicionarAoCarrinho(produto, quantidade, origem);
            setCarrinhoAberto(true);
          }}
        />
      )}

      {tela === "compras" && logado && (
        <MinhasCompras
          token={token}
          aoContinuar={() => navegar(rotas.inicio())}
          aoRepetirPedido={repetirPedido}
        />
      )}

      {tela === "pagamento" && logado && (
        <Pagamento
          token={token}
          itens={carrinho}
          aoLimpar={() => setCarrinho([])}
          aoAbrirCarrinho={() => setCarrinhoAberto(true)}
          aoVerCompras={() => navegar(rotas.compras())}
          aoContinuar={() => navegar(rotas.inicio())}
        />
      )}

      {(tela === "login" || tela === "cadastro") && (
        <Conta
          // A "key" limpa o formulário ao trocar entre entrar e cadastrar.
          key={tela}
          modo={tela}
          aviso={avisoLogin}
          aoEntrar={aoEntrar}
          aoTrocarModo={(modo) =>
            substituir(modo === "login" ? rotas.entrar(rota.voltar) : rotas.cadastro(rota.voltar))
          }
        />
      )}

      <Rodape
        logado={logado}
        {...navegacao}
        aoIrPara={irPara}
        aoAbrirCarrinho={() => setCarrinhoAberto(true)}
      />

      <GavetaCarrinho
        aberto={carrinhoAberto}
        aoFechar={() => setCarrinhoAberto(false)}
        logado={logado}
        itens={carrinho}
        aoAlterarQuantidade={alterarQuantidade}
        aoRemover={removerDoCarrinho}
        aoFinalizar={irParaPagamento}
      />

      {aviso && <div className="aviso-flutuante vidro-liquido">{aviso}</div>}
    </div>
  );
}

export default LojaApp;
