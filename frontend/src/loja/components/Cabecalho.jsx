import { useEffect, useRef, useState } from "react";
import {
  LuFlame,
  LuLayoutGrid,
  LuPhone,
  LuShoppingBasket,
  LuShoppingCart,
  LuTruck,
  LuUser,
} from "react-icons/lu";
import { estaVoando, pular } from "../../shared/animacoes";
import { useConfig } from "../../shared/config";
import { CONTATO, NOME_LOJA, SLOGAN } from "../../shared/marca";
import { formatarPreco } from "../../shared/util";
import BotaoTema from "../../shared/components/BotaoTema";
import IconeCategoria from "../../shared/components/IconeCategoria";
import Busca from "./Busca";

function Cabecalho({
  usuario, // vazio quando é visitante
  token,
  pesquisa,
  categorias,
  categoriaAtual,
  ofertasAtivo,
  quantidadeCarrinho,
  totalCarrinho,
  aoPesquisar,
  aoEscolherCategoria,
  aoVerOfertas,
  aoAbrirProduto,
  aoIrPara,
  aoSair,
  aoAbrirCarrinho,
}) {
  const regras = useConfig();

  // Quando a página rola, o cabeçalho de vidro ganha sombra.
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    function aoRolar() {
      setRolou(window.scrollY > 8);
    }
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  // Guarda a altura do cabeçalho numa variável do CSS
  // (a seção dos corredores fica presa logo abaixo dele).
  const cabecalho = useRef(null);

  useEffect(() => {
    const el = cabecalho.current;
    if (!el || !("ResizeObserver" in window)) return;

    const raiz = document.documentElement.style;
    const medir = new ResizeObserver(() => {
      raiz.setProperty("--altura-cabecalho", `${el.offsetHeight}px`);
      // O cabeçalho é fixo (flutua por cima da página). Este espaço
      // empurra o conteúdo para baixo dele. Medimos no topo da página,
      // quando o cabeçalho está "aberto".
      if (window.scrollY < 8) raiz.setProperty("--espaco-cabecalho", `${el.offsetHeight}px`);
    });
    medir.observe(el);
    return () => medir.disconnect();
  }, []);

  // O número do carrinho dá um "pulo" de mola quando algo chega.
  const iconeCarrinho = useRef(null);
  const quantidadeAntes = useRef(quantidadeCarrinho);

  useEffect(() => {
    function chegou() {
      pular(iconeCarrinho.current?.querySelector(".carrinho-contador"));
    }
    window.addEventListener("carrinho:chegou", chegou);
    return () => window.removeEventListener("carrinho:chegou", chegou);
  }, []);

  useEffect(() => {
    // Se não veio voando (ex.: + dentro do carrinho), pula na hora.
    if (quantidadeCarrinho > quantidadeAntes.current && !estaVoando()) {
      pular(iconeCarrinho.current?.querySelector(".carrinho-contador"));
    }
    quantidadeAntes.current = quantidadeCarrinho;
  }, [quantidadeCarrinho]);

  return (
    <header className={`cabecalho ${rolou ? "rolou" : ""}`} ref={cabecalho}>
      {/* Faixa fina de avisos */}
      <div className="topo-avisos">
        <div className="topo-avisos-dentro">
        <div className="container topo-avisos-linha">
          <span>
            <LuTruck /> Frete grátis acima de {formatarPreco(regras.freteGratisAcima)}. Bora, Bill!
          </span>
          <span className="topo-direita">
            <span className="topo-telefone">
              <LuPhone /> Atendimento: {CONTATO.telefone}
            </span>
            <BotaoTema comTexto />
          </span>
        </div>
        </div>
      </div>

      {/* Logo, busca, conta e carrinho: barra de vidro que vira cápsula ao rolar */}
      <div className="cabecalho-principal vidro-liquido">
        <div className="container cabecalho-linha">
          <button
            className="logo"
            type="button"
            onClick={() => aoIrPara("inicio")}
            data-magnetico="0.15"
          >
            <span className="logo-icone">
              <LuShoppingBasket />
            </span>
            <span className="logo-texto">
              {NOME_LOJA}
              <small>{SLOGAN}</small>
            </span>
          </button>

          <Busca
            token={token}
            pesquisa={pesquisa}
            aoPesquisar={aoPesquisar}
            aoAbrirProduto={aoAbrirProduto}
          />

          <div className="conta">
            <LuUser className="conta-icone" />
            {usuario ? (
              <div>
                <strong>Olá, {usuario}</strong>
                <span>
                  <button type="button" onClick={() => aoIrPara("compras")}>
                    Minhas compras
                  </button>
                  {" · "}
                  <button type="button" onClick={aoSair}>
                    Sair
                  </button>
                </span>
              </div>
            ) : (
              <div>
                <strong>Olá! Bora comprar?</strong>
                <span>
                  <button type="button" onClick={() => aoIrPara("login")}>
                    Entrar
                  </button>
                  {" ou "}
                  <button type="button" onClick={() => aoIrPara("cadastro")}>
                    cadastrar
                  </button>
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="botao-carrinho"
            data-magnetico="0.25"
            onClick={aoAbrirCarrinho}
            aria-label={`Abrir carrinho com ${quantidadeCarrinho} itens`}
          >
            {/* data-alvo-carrinho: é para cá que os itens "voam" */}
            <span className="carrinho-icone" data-alvo-carrinho ref={iconeCarrinho}>
              <LuShoppingCart />
              {quantidadeCarrinho > 0 && (
                <span className="carrinho-contador">{quantidadeCarrinho}</span>
              )}
            </span>
            <span className="carrinho-total">
              <small>Meu carrinho</small>
              {formatarPreco(totalCarrinho)}
            </span>
          </button>
        </div>
      </div>

      {/* Menu de departamentos */}
      <nav className="departamentos vidro-liquido">
        <div className="container departamentos-linha">
          <button
            type="button"
            className={categoriaAtual === "" ? "ativo" : ""}
            onClick={() => aoEscolherCategoria("")}
          >
            <LuLayoutGrid /> Todos os produtos
          </button>

          <button
            type="button"
            className={`departamento-ofertas ${ofertasAtivo ? "ativo" : ""}`}
            onClick={aoVerOfertas}
          >
            <LuFlame /> Ofertas 6-7
          </button>

          {categorias.map((categoria) => (
            <button
              key={categoria}
              type="button"
              className={categoriaAtual === categoria ? "ativo" : ""}
              onClick={() => aoEscolherCategoria(categoria)}
            >
              <IconeCategoria categoria={categoria} /> {categoria}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}

export default Cabecalho;
