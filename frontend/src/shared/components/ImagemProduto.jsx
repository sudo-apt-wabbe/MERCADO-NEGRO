import { useEffect, useRef, useState } from "react";
import { menosMovimento } from "../animacoes";
import { QUADROS_GIRO, miniatura, spriteGiro, temWebGL } from "../visor3d";
import IconeCategoria from "./IconeCategoria";

const WEBGL = typeof document !== "undefined" && temWebGL();

// Tamanhos padronizados: assim a mesma miniatura serve em vários lugares.
function tamanhoPadrao(px) {
  return [64, 128, 200, 320].find((t) => t >= px) || 320;
}

// Imagem do produto, nesta ordem:
//   1. modelo 3D (vira uma "foto 3D"; com girarNoHover, gira ao passar o mouse)
//   2. foto enviada pelo administrador
//   3. ícone da categoria
function ImagemProduto({ produto, className = "", tamanhoIcone = 64, girarNoHover = false }) {
  const url3d = WEBGL ? produto.modelo_3d_url : null;
  const [foto3d, setFoto3d] = useState(null);
  const [falhou3d, setFalhou3d] = useState(false);
  const [falhouFoto, setFalhouFoto] = useState(false);
  const [sprite, setSprite] = useState(null);
  const [girando, setGirando] = useState(false);
  const caixa = useRef(null);
  const tamanho = useRef(128);

  // Só gera a foto 3D quando o produto aparece na tela.
  useEffect(() => {
    setFoto3d(null);
    setFalhou3d(false);
    setSprite(null);
    const el = caixa.current;
    if (!url3d || !el) return;

    let ativo = true;
    const gerar = () => {
      tamanho.current = tamanhoPadrao(Math.max(el.clientHeight, 48));
      miniatura(url3d, tamanho.current)
        .then((u) => ativo && setFoto3d(u))
        .catch(() => ativo && setFalhou3d(true));
    };

    if (!("IntersectionObserver" in window)) {
      gerar();
      return () => (ativo = false);
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          observador.disconnect();
          gerar();
        }
      },
      { rootMargin: "300px" },
    );
    observador.observe(el);
    return () => {
      ativo = false;
      observador.disconnect();
    };
  }, [url3d]);

  function comecarGiro() {
    if (!girarNoHover || !foto3d || menosMovimento()) return;
    setGirando(true);
    if (!sprite) spriteGiro(url3d, tamanho.current).then(setSprite).catch(() => {});
  }

  if (url3d && !falhou3d) {
    return (
      <div
        ref={caixa}
        className={`imagem-produto imagem-3d ${className}`}
        onMouseEnter={comecarGiro}
        onMouseLeave={() => setGirando(false)}
        onFocus={comecarGiro}
        onBlur={() => setGirando(false)}
      >
        {foto3d ? (
          <img
            src={foto3d}
            alt={produto.nome}
            className={girando && sprite ? "escondida" : ""}
          />
        ) : (
          <span className="carregando-3d" aria-hidden="true">
            <IconeCategoria categoria={produto.categoria} size={Math.min(tamanhoIcone, 48)} />
          </span>
        )}
        {girando && sprite && (
          <span
            className="giro-3d"
            aria-hidden="true"
            style={{ backgroundImage: `url(${sprite})`, "--quadros": QUADROS_GIRO }}
          />
        )}
      </div>
    );
  }

  if (produto.imagem && !falhouFoto) {
    return (
      <div className={`imagem-produto ${className}`}>
        <img
          src={produto.imagem}
          alt={produto.nome}
          loading="lazy"
          onError={() => setFalhouFoto(true)}
        />
      </div>
    );
  }

  return (
    <div className={`imagem-produto imagem-icone ${className}`}>
      <IconeCategoria categoria={produto.categoria} size={tamanhoIcone} />
    </div>
  );
}

export default ImagemProduto;
