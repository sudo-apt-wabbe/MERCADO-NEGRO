import { useEffect, useRef } from "react";
import { LuArrowRight } from "react-icons/lu";
import { menosMovimento } from "../../shared/animacoes";
import IconeCategoria from "../../shared/components/IconeCategoria";
import TextoRevelado from "../../shared/components/TextoRevelado";

// Seção "presa" na rolagem: enquanto a pessoa rola para baixo,
// a tela fica parada e os corredores (categorias) passam de lado.
function Corredores({ categorias, aoEscolherCategoria }) {
  const secao = useRef(null);
  const palco = useRef(null);
  const trilho = useRef(null);
  const barra = useRef(null);

  useEffect(() => {
    if (categorias.length === 0) return;

    let pedido = false;

    function calcular() {
      pedido = false;
      const s = secao.current;
      const p = palco.current;
      const t = trilho.current;
      if (!s || !p || !t) return;

      // No celular (ou com "reduzir movimento") vira uma rolagem lateral normal.
      const fixar = window.matchMedia("(min-width: 900px)").matches && !menosMovimento();
      s.classList.toggle("corredores-fixos", fixar);

      if (!fixar) {
        s.style.height = "";
        t.style.transform = "";
        return;
      }

      // Quanto o trilho precisa andar para mostrar o último corredor.
      const distancia = Math.max(0, t.scrollWidth - p.clientWidth);

      // A seção fica alta: cada pixel rolado vira um pixel andado de lado.
      s.style.height = `${p.offsetHeight + distancia}px`;

      const topoFixo = parseFloat(getComputedStyle(p).top) || 0;
      const andou = topoFixo - s.getBoundingClientRect().top;
      const progresso = distancia ? Math.min(Math.max(andou / distancia, 0), 1) : 0;

      t.style.transform = `translate3d(${-progresso * distancia}px, 0, 0)`;
      if (barra.current) barra.current.style.transform = `scaleX(${progresso})`;
    }

    function pedir() {
      if (!pedido) {
        pedido = true;
        requestAnimationFrame(calcular);
      }
    }

    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    calcular();

    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    };
  }, [categorias]);

  if (categorias.length === 0) return null;

  return (
    <section className="corredores" ref={secao}>
      <div className="corredores-palco" ref={palco}>
        <div className="corredores-cabeca">
          <div>
            <span className="corredores-etiqueta">Corredores</span>
            <TextoRevelado como="h2" texto="Dá um rolê pelos corredores" />
          </div>
          <div className="corredores-progresso" aria-hidden="true">
            <span ref={barra} />
          </div>
        </div>

        <div className="corredores-janela">
          <div className="corredores-trilho" ref={trilho}>
            {categorias.map((nome, i) => (
              <button
                key={nome}
                type="button"
                className="corredor"
                data-cursor="Entrar"
                onClick={() => aoEscolherCategoria(nome)}
              >
                <span className="corredor-numero">{String(i + 1).padStart(2, "0")}</span>
                <IconeCategoria categoria={nome} className="corredor-icone" />
                <strong>{nome}</strong>
                <span className="corredor-ir">
                  Entrar no corredor <LuArrowRight />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Corredores;
