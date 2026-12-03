import { useLayoutEffect, useRef } from "react";
import { MOLA_SUAVE, menosMovimento } from "./animacoes";

// Técnica FLIP (First, Last, Invert, Play):
// guardamos onde cada item estava, deixamos o React mudar a lista e
// animamos cada item da posição antiga até a nova. Assim a lista se
// reorganiza deslizando, sem pulos.
//
// Uso: const ref = useListaAnimada();
//      <ul ref={ref}> {itens.map(i => <li data-chave={i.id}>...)} </ul>
export function useListaAnimada() {
  const ref = useRef(null);
  const posicoes = useRef(null);

  // Sem lista de dependências: roda depois de toda renderização.
  useLayoutEffect(() => {
    const lista = ref.current;
    if (!lista) return;

    const filhos = [...lista.children].filter((el) => el.dataset.chave);
    const antes = posicoes.current;
    const agora = new Map();

    // offsetTop não muda quando a gaveta desliza ou a lista rola.
    filhos.forEach((el) => agora.set(el.dataset.chave, el.offsetTop));

    if (antes && !menosMovimento()) {
      let novos = 0;

      filhos.forEach((el) => {
        const chave = el.dataset.chave;

        if (antes.has(chave)) {
          const diferenca = antes.get(chave) - agora.get(chave);

          if (Math.abs(diferenca) > 1) {
            el.animate(
              [{ transform: `translateY(${diferenca}px)` }, { transform: "none" }],
              { duration: 480, easing: MOLA_SUAVE }
            );
          }
        } else {
          // Item novo: entra deslizando da direita.
          el.animate(
            [
              { opacity: 0, transform: "translateX(28px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 460, delay: novos * 60, easing: MOLA_SUAVE, fill: "backwards" }
          );
          novos += 1;
        }
      });
    }

    posicoes.current = agora;
  });

  return ref;
}
