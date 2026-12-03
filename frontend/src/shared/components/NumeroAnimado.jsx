import { useEffect, useRef, useState } from "react";
import { menosMovimento } from "../animacoes";
import { formatarPreco } from "../util";

// Mostra um número que "conta" até o valor novo quando ele muda.
function NumeroAnimado({ valor, formatar = formatarPreco, duracao = 550 }) {
  const [mostrado, setMostrado] = useState(valor);
  const atual = useRef(valor);

  useEffect(() => {
    const inicio = atual.current;
    const fim = valor;

    if (inicio === fim) return;

    if (menosMovimento()) {
      atual.current = fim;
      setMostrado(fim);
      return;
    }

    const comeco = performance.now();
    let quadro;

    function passo(agora) {
      const progresso = Math.min((agora - comeco) / duracao, 1);
      const suavizado = 1 - Math.pow(1 - progresso, 3); // desacelera no fim
      const numero = inicio + (fim - inicio) * suavizado;

      atual.current = numero;
      setMostrado(numero);

      if (progresso < 1) quadro = requestAnimationFrame(passo);
    }

    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor, duracao]);

  return <span className="numero-animado">{formatar(mostrado)}</span>;
}

export default NumeroAnimado;
