import { animacoesLigadas } from "./preferencias";

// Animações da loja feitas só com o que o navegador já tem
// (Web Animations API = element.animate). Nenhuma biblioteca extra.

// Curvas de "mola" (spring). A função linear() do CSS desenha a curva
// ponto por ponto: o valor passa um pouco do fim e volta, como uma mola.
const MOLA_CURVA =
  "linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1)";
const MOLA_SUAVE_CURVA =
  "linear(0, 0.06 3.1%, 0.226 6.8%, 0.692 14.5%, 0.894 19.2%, 1.009 23.9%, 1.044 27.6%, 1.054 31.5%, 1.045 36.8%, 1.009 47.8%, 0.998 58.4%, 1)";

// Navegadores antigos não entendem linear(): usamos uma curva parecida.
function curva(desejada, reserva) {
  try {
    return CSS.supports("transition-timing-function", desejada) ? desejada : reserva;
  } catch {
    return reserva;
  }
}

export const MOLA = curva(MOLA_CURVA, "cubic-bezier(0.34, 1.56, 0.64, 1)");
export const MOLA_SUAVE = curva(MOLA_SUAVE_CURVA, "cubic-bezier(0.22, 1.2, 0.36, 1)");
export const SAIDA = "cubic-bezier(0.4, 0, 1, 1)";

// Respeita quem pediu "reduzir movimento" no sistema (acessibilidade)
// e quem desligou as animações no rodapé da loja.
export function menosMovimento() {
  const sistemaPediu = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  return sistemaPediu || !animacoesLigadas();
}

// ---------- Item voando até o carrinho ----------

let voando = 0;

export function estaVoando() {
  return voando > 0;
}

// Avisa o cabeçalho que algo chegou no carrinho (o número dá um pulo).
function avisarChegada() {
  window.dispatchEvent(new CustomEvent("carrinho:chegou"));
}

// origem = elemento de onde o item sai (a imagem do produto).
// imagem = foto do produto (opcional; sem foto voa uma bolinha).
export function voarParaCarrinho(origem, imagem) {
  const alvo = document.querySelector("[data-alvo-carrinho]");

  if (!origem || !alvo || menosMovimento()) {
    avisarChegada();
    return;
  }

  const de = origem.getBoundingClientRect();
  const para = alvo.getBoundingClientRect();
  const tamanho = 56;

  const x0 = de.left + de.width / 2 - tamanho / 2;
  const y0 = de.top + de.height / 2 - tamanho / 2;
  const x1 = para.left + para.width / 2 - tamanho / 2;
  const y1 = para.top + para.height / 2 - tamanho / 2;

  // Truque da curva: o elemento de fora anda na horizontal e o de dentro
  // na vertical, com acelerações diferentes. Juntos fazem um arco.
  const fora = document.createElement("div");
  fora.className = "voador";
  fora.style.left = `${x0}px`;
  fora.style.top = `${y0}px`;

  const dentro = document.createElement("div");
  dentro.className = "voador-bolinha";

  if (imagem) {
    const foto = document.createElement("img");
    foto.src = imagem;
    foto.alt = "";
    dentro.appendChild(foto);
  }

  fora.appendChild(dentro);
  document.body.appendChild(fora);
  voando += 1;

  const duracao = 720;

  fora.animate(
    [{ transform: "translateX(0)" }, { transform: `translateX(${x1 - x0}px)` }],
    { duration: duracao, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" }
  );

  const voo = dentro.animate(
    [
      { transform: "translateY(0) scale(1)", opacity: 1 },
      { transform: `translateY(${y1 - y0}px) scale(0.3)`, opacity: 0.85 },
    ],
    // O "-0.7" faz o item subir antes de descer até o carrinho.
    { duration: duracao, easing: "cubic-bezier(0.5, -0.7, 0.85, 0.6)", fill: "forwards" }
  );

  voo.finished
    .catch(() => {})
    .finally(() => {
      fora.remove();
      voando -= 1;
      avisarChegada();
    });
}

// Faz um elemento dar um "pulo" de mola (usado no número do carrinho).
export function pular(elemento) {
  if (!elemento || menosMovimento()) return;

  elemento.animate(
    [{ transform: "scale(1.6)" }, { transform: "scale(1)" }],
    { duration: 650, easing: MOLA }
  );
}

// ---------- Aparecer ao rolar a página ----------

let observador = null;

function pegarObservador() {
  if (observador || !("IntersectionObserver" in window)) return observador;

  observador = new IntersectionObserver(
    (entradas) => {
      // Os que entram na tela juntos aparecem um depois do outro (escalonado).
      let ordem = 0;

      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;

        const el = entrada.target;
        observador.unobserve(el);
        el.classList.remove("revelar");

        if (!menosMovimento()) {
          el.animate(
            [
              { opacity: 0, transform: "translateY(18px)" },
              { opacity: 1, transform: "none" },
            ],
            {
              duration: 560,
              delay: Math.min(ordem, 8) * 55,
              easing: MOLA_SUAVE,
              fill: "backwards",
            }
          );
          ordem += 1;
        }
      }
    },
    { rootMargin: "0px 0px -40px 0px", threshold: 0.08 }
  );

  return observador;
}

// Use como ref: <div ref={revelar}>. O elemento fica escondido até
// aparecer na tela e então surge com uma animação.
export function revelar(elemento) {
  if (!elemento || elemento.dataset.revelado) return;

  const obs = pegarObservador();
  if (!obs) return;

  elemento.dataset.revelado = "1";
  elemento.classList.add("revelar");
  obs.observe(elemento);
}
