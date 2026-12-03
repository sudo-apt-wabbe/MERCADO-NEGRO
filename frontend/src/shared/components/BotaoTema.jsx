import { useState } from "react";
import { LuMonitor, LuMoon, LuSun } from "react-icons/lu";
import { TEMAS, aplicarTema, lerTema } from "../tema";

const INFO = {
  sistema: { Icone: LuMonitor, nome: "Tema do sistema" },
  claro: { Icone: LuSun, nome: "Tema claro" },
  escuro: { Icone: LuMoon, nome: "Tema escuro" },
};

// Cada clique troca: sistema -> claro -> escuro -> sistema...
function BotaoTema({ comTexto = false, className = "" }) {
  const [tema, setTema] = useState(lerTema);
  const { Icone, nome } = INFO[tema];

  function trocar() {
    const proximo = TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length];
    aplicarTema(proximo);
    setTema(proximo);
  }

  return (
    <button
      type="button"
      className={`botao-tema ${className}`}
      onClick={trocar}
      title={`${nome} (clique para trocar)`}
      aria-label={`${nome}. Clique para trocar o tema.`}
    >
      <Icone />
      {comTexto && <span>{nome}</span>}
    </button>
  );
}

export default BotaoTema;
