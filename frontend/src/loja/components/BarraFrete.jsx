import { useEffect, useRef } from "react";
import { LuPartyPopper, LuTruck } from "react-icons/lu";
import { MOLA, menosMovimento } from "../../shared/animacoes";
import { useConfig } from "../../shared/config";
import { formatarPreco } from "../../shared/util";

// Barra que enche conforme a compra chega perto do frete grátis.
function BarraFrete({ subtotal }) {
  const { freteGratisAcima } = useConfig();
  const progresso = Math.min(subtotal / freteGratisAcima, 1);
  const atingiu = progresso >= 1;
  const falta = freteGratisAcima - subtotal;

  const caixa = useRef(null);
  const antes = useRef(atingiu);

  // Quando passa da meta, solta uns confetes (só na hora que atinge).
  useEffect(() => {
    if (atingiu && !antes.current) comemorar(caixa.current);
    antes.current = atingiu;
  }, [atingiu]);

  return (
    <div className={`barra-frete ${atingiu ? "atingiu" : ""}`} ref={caixa}>
      <p className="barra-frete-texto" key={atingiu ? "sim" : "nao"}>
        {atingiu ? (
          <>
            <LuPartyPopper /> Frete grátis liberado! Bora, Bill!
          </>
        ) : (
          <>
            <LuTruck /> Faltam <strong>{formatarPreco(falta)}</strong> para o frete grátis
          </>
        )}
      </p>

      <div
        className="barra-frete-trilho"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progresso * 100)}
        aria-label="Progresso até o frete grátis"
      >
        {/* scaleX é mais leve para o navegador animar do que width */}
        <div className="barra-frete-cheia" style={{ transform: `scaleX(${progresso})` }} />
      </div>
    </div>
  );
}

function comemorar(caixa) {
  if (!caixa || menosMovimento()) return;

  for (let i = 0; i < 16; i += 1) {
    const confete = document.createElement("span");
    confete.className = "confete";
    caixa.appendChild(confete);

    const angulo = Math.PI + Math.random() * Math.PI; // para cima
    const distancia = 40 + Math.random() * 50;
    const x = Math.cos(angulo) * distancia;
    const y = Math.sin(angulo) * distancia;
    const giro = Math.random() * 540 - 270;

    confete
      .animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${x}px, ${y}px) rotate(${giro}deg)`, opacity: 1, offset: 0.7 },
          { transform: `translate(${x}px, ${y + 30}px) rotate(${giro}deg)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 300, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" }
      )
      .finished.catch(() => {})
      .finally(() => confete.remove());
  }

  caixa.animate([{ transform: "scale(1.03)" }, { transform: "scale(1)" }], {
    duration: 600,
    easing: MOLA,
  });
}

export default BarraFrete;
