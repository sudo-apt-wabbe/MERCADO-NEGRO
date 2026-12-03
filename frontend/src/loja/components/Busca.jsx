import { useEffect, useId, useRef, useState } from "react";
import { LuArrowRight, LuSearch } from "react-icons/lu";
import { listarProdutos } from "../../shared/api";
import ImagemProduto from "../../shared/components/ImagemProduto";
import { formatarPreco } from "../../shared/util";

// Deixa em negrito a parte do nome que bate com o que foi digitado.
function Destaque({ texto, termo }) {
  const i = texto.toLowerCase().indexOf(termo.toLowerCase());
  if (!termo || i < 0) return texto;

  return (
    <>
      {texto.slice(0, i)}
      <mark>{texto.slice(i, i + termo.length)}</mark>
      {texto.slice(i + termo.length)}
    </>
  );
}

// Campo de busca com sugestões enquanto a pessoa digita.
function Busca({ token, pesquisa, aoPesquisar, aoAbrirProduto }) {
  const [texto, setTexto] = useState(pesquisa);
  const [sugestoes, setSugestoes] = useState([]);
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(-1); // sugestão marcada pelo teclado
  const caixa = useRef(null);
  const idLista = useId();

  // Se a pesquisa mudar em outro lugar (ex.: botão Voltar), atualiza o campo.
  useEffect(() => {
    setTexto(pesquisa);
  }, [pesquisa]);

  // Espera a pessoa parar de digitar por 250 ms antes de chamar a API
  // ("debounce"): assim não vai um pedido a cada letra.
  useEffect(() => {
    const termo = texto.trim();
    if (termo.length < 2) {
      setSugestoes([]);
      return;
    }

    let cancelado = false;
    const espera = setTimeout(() => {
      listarProdutos(token, { pesquisa: termo, ativo: true })
        .then((dados) => {
          if (cancelado) return;
          setSugestoes(dados.results.slice(0, 6));
          setAtiva(-1);
        })
        .catch(() => {});
    }, 250);

    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [texto, token]);

  // Clicar fora fecha a lista.
  useEffect(() => {
    function cliqueFora(evento) {
      if (!caixa.current?.contains(evento.target)) setAberta(false);
    }
    document.addEventListener("mousedown", cliqueFora);
    return () => document.removeEventListener("mousedown", cliqueFora);
  }, []);

  function abrir(produto) {
    setAberta(false);
    aoAbrirProduto(produto);
  }

  function enviar(evento) {
    evento.preventDefault();
    setAberta(false);
    if (ativa >= 0 && sugestoes[ativa]) abrir(sugestoes[ativa]);
    else if (texto.trim()) aoPesquisar(texto.trim());
  }

  function teclado(evento) {
    if (!sugestoes.length) return;

    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setAberta(true);
      setAtiva((i) => (i + 1) % sugestoes.length);
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setAtiva((i) => (i <= 0 ? sugestoes.length - 1 : i - 1));
    } else if (evento.key === "Escape") {
      setAberta(false);
      setAtiva(-1);
    }
  }

  const mostrar = aberta && texto.trim().length >= 2 && sugestoes.length > 0;
  const termo = texto.trim();

  return (
    <form className="busca-caixa" onSubmit={enviar} role="search" ref={caixa}>
      <div className="busca">
        <input
          type="search"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberta(true);
          }}
          onFocus={() => setAberta(true)}
          onKeyDown={teclado}
          placeholder="Procura aí que a gente tem (quase) tudo..."
          aria-label="Buscar produtos"
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={ativa >= 0 ? `${idLista}-${ativa}` : undefined}
          autoComplete="off"
        />
        <button type="submit" aria-label="Buscar">
          <LuSearch />
        </button>
      </div>

      {mostrar && (
        <div className="sugestoes">
          <ul id={idLista} role="listbox" aria-label="Sugestões">
            {sugestoes.map((produto, i) => (
              <li
                key={produto.id}
                id={`${idLista}-${i}`}
                role="option"
                aria-selected={i === ativa}
                className={i === ativa ? "ativa" : ""}
                onMouseEnter={() => setAtiva(i)}
                onMouseDown={(e) => e.preventDefault()} /* não tira o foco do campo */
                onClick={() => abrir(produto)}
              >
                <ImagemProduto produto={produto} className="sugestao-imagem" tamanhoIcone={20} />
                <span className="sugestao-nome">
                  {/* um span só: a parte em negrito fica na mesma linha */}
                  <span>
                    <Destaque texto={produto.nome} termo={termo} />
                  </span>
                  <small>{produto.categoria}</small>
                </span>
                <span className="sugestao-preco">
                  {produto.em_oferta && <s>{formatarPreco(produto.preco)}</s>}
                  {formatarPreco(produto.preco_final)}
                </span>
              </li>
            ))}
          </ul>
          <button type="submit" className="sugestoes-todos">
            Ver todos os resultados para "{termo}" <LuArrowRight />
          </button>
        </div>
      )}
    </form>
  );
}

export default Busca;
