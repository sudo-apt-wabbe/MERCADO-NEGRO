// Efeitos de movimento da página inteira (sem bibliotecas):
//  1. Rolagem suave: a roda do mouse rola com inércia, "macio".
//  2. Parallax: elementos com data-parallax="0.2" andam em outra velocidade.
//  3. Cursor: um anel segue o mouse e cresce em cima de botões e produtos.
//  4. Magnetismo: elementos com data-magnetico="0.3" "puxam" o mouse.
//
// Tudo é desligado para quem pediu "reduzir movimento" no sistema,
// e o cursor/magnetismo só ligam em aparelhos com mouse.

import { menosMovimento } from "./animacoes";

let ligado = false;

export function iniciarMovimento() {
  if (ligado || menosMovimento()) return () => {};
  ligado = true;

  const desligar = [rolagemSuave(), parallax()];

  if (window.matchMedia("(pointer: fine)").matches) {
    desligar.push(cursor(), magnetismo());
  }

  return () => {
    desligar.forEach((funcao) => funcao());
    ligado = false;
  };
}

// ---------- 1. Rolagem suave ----------

// Verdadeiro se o mouse está sobre algo que rola sozinho (ex.: a lista
// do carrinho). Aí deixamos a rolagem normal do navegador.
function rolaPorDentro(elemento, direcao) {
  while (elemento && elemento !== document.body && elemento !== document.documentElement) {
    const estilo = getComputedStyle(elemento);
    const rolavel = /(auto|scroll)/.test(estilo.overflowY);

    if (rolavel && elemento.scrollHeight > elemento.clientHeight + 1) {
      const noTopo = elemento.scrollTop <= 0;
      const noFim = elemento.scrollTop + elemento.clientHeight >= elemento.scrollHeight - 1;
      if ((direcao < 0 && !noTopo) || (direcao > 0 && !noFim)) return true;
    }

    elemento = elemento.parentElement;
  }
  return false;
}

function rolagemSuave() {
  let alvo = window.scrollY;
  let atual = window.scrollY;
  let rodando = false;

  const limite = () => document.documentElement.scrollHeight - window.innerHeight;

  function quadro() {
    // Anda 12% do caminho que falta a cada quadro: começa rápido e freia.
    atual += (alvo - atual) * 0.12;
    if (Math.abs(alvo - atual) < 0.5) atual = alvo;

    window.scrollTo(0, atual);

    if (atual !== alvo) requestAnimationFrame(quadro);
    else rodando = false;
  }

  function aoGirarRoda(evento) {
    if (evento.ctrlKey) return; // zoom do navegador
    if (Math.abs(evento.deltaX) > Math.abs(evento.deltaY)) return; // rolagem de lado
    if (document.body.style.overflow === "hidden") return; // carrinho aberto
    if (rolaPorDentro(evento.target, evento.deltaY)) return;

    evento.preventDefault();

    let distancia = evento.deltaY;
    if (evento.deltaMode === 1) distancia *= 16; // em linhas
    if (evento.deltaMode === 2) distancia *= window.innerHeight; // em páginas

    if (!rodando) {
      atual = window.scrollY;
      alvo = window.scrollY;
    }

    alvo = Math.max(0, Math.min(limite(), alvo + distancia));

    if (!rodando) {
      rodando = true;
      requestAnimationFrame(quadro);
    }
  }

  // Teclado, barra de rolagem e links continuam normais: só sincronizamos.
  function aoRolar() {
    if (!rodando) {
      atual = window.scrollY;
      alvo = window.scrollY;
    }
  }

  window.addEventListener("wheel", aoGirarRoda, { passive: false });
  window.addEventListener("scroll", aoRolar, { passive: true });

  return () => {
    window.removeEventListener("wheel", aoGirarRoda);
    window.removeEventListener("scroll", aoRolar);
  };
}

// ---------- 2. Parallax ----------

function parallax() {
  let pedido = false;

  function atualizar() {
    pedido = false;
    const meioDaTela = window.innerHeight / 2;

    document.querySelectorAll("[data-parallax]").forEach((el) => {
      // Medimos o "pai" para o próprio movimento não atrapalhar a conta.
      const caixa = el.parentElement.getBoundingClientRect();
      const distanciaDoMeio = caixa.top + caixa.height / 2 - meioDaTela;
      const velocidade = parseFloat(el.dataset.parallax) || 0.1;

      // "translate" é separado de "transform": não briga com outras animações.
      el.style.translate = `0 ${(-distanciaDoMeio * velocidade).toFixed(1)}px`;
    });
  }

  function pedir() {
    if (!pedido) {
      pedido = true;
      requestAnimationFrame(atualizar);
    }
  }

  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  const intervalo = setInterval(pedir, 500); // pega elementos que aparecerem depois
  pedir();

  return () => {
    window.removeEventListener("scroll", pedir);
    window.removeEventListener("resize", pedir);
    clearInterval(intervalo);
  };
}

// ---------- 3. Cursor ----------

function cursor() {
  const ponto = document.createElement("div");
  ponto.className = "cursor-ponto";
  const anel = document.createElement("div");
  anel.className = "cursor-anel";
  const rotulo = document.createElement("span");
  anel.appendChild(rotulo);
  document.body.append(ponto, anel);
  document.body.classList.add("tem-cursor");

  let mouseX = -100;
  let mouseY = -100;
  let anelX = -100;
  let anelY = -100;
  let rodando = false;

  function quadro() {
    // O anel vai atrás do mouse com atraso (efeito "elástico").
    anelX += (mouseX - anelX) * 0.18;
    anelY += (mouseY - anelY) * 0.18;
    anel.style.transform = `translate(${anelX}px, ${anelY}px)`;

    if (Math.abs(mouseX - anelX) > 0.2 || Math.abs(mouseY - anelY) > 0.2) {
      requestAnimationFrame(quadro);
    } else {
      rodando = false;
    }
  }

  function mover(evento) {
    mouseX = evento.clientX;
    mouseY = evento.clientY;
    ponto.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    document.body.classList.add("cursor-visivel");

    if (!rodando) {
      rodando = true;
      requestAnimationFrame(quadro);
    }
  }

  function aoPassar(evento) {
    const especial = evento.target.closest?.("[data-cursor]");
    const clicavel = evento.target.closest?.(
      "a, button, [role='button'], select, label, input[type='checkbox']"
    );
    const texto = evento.target.closest?.("input, textarea");

    anel.dataset.modo = especial ? "rotulo" : clicavel ? "link" : texto ? "texto" : "";
    rotulo.textContent = especial ? especial.dataset.cursor : "";
  }

  function sair(evento) {
    if (!evento.relatedTarget) document.body.classList.remove("cursor-visivel");
  }

  const apertar = () => anel.classList.add("apertado");
  const soltar = () => anel.classList.remove("apertado");

  window.addEventListener("mousemove", mover, { passive: true });
  document.addEventListener("mouseover", aoPassar);
  document.addEventListener("mouseout", sair);
  window.addEventListener("mousedown", apertar);
  window.addEventListener("mouseup", soltar);

  return () => {
    window.removeEventListener("mousemove", mover);
    document.removeEventListener("mouseover", aoPassar);
    document.removeEventListener("mouseout", sair);
    window.removeEventListener("mousedown", apertar);
    window.removeEventListener("mouseup", soltar);
    ponto.remove();
    anel.remove();
    document.body.classList.remove("tem-cursor", "cursor-visivel");
  };
}

// ---------- 4. Botões magnéticos ----------

function magnetismo() {
  let pedido = false;
  let mouseX = 0;
  let mouseY = 0;

  function aplicar() {
    pedido = false;

    document.querySelectorAll("[data-magnetico]").forEach((el) => {
      const caixa = el.getBoundingClientRect();
      const jaMovido = el._magnetico || { x: 0, y: 0 };

      // Centro "original" (descontando o quanto já foi puxado).
      const centroX = caixa.left + caixa.width / 2 - jaMovido.x;
      const centroY = caixa.top + caixa.height / 2 - jaMovido.y;
      const dx = mouseX - centroX;
      const dy = mouseY - centroY;
      const alcance = Math.max(caixa.width, caixa.height) / 2 + 36;
      const forca = parseFloat(el.dataset.magnetico) || 0.3;

      if (Math.hypot(dx, dy) < alcance) {
        el._magnetico = { x: dx * forca, y: dy * forca };
        el.style.translate = `${el._magnetico.x}px ${el._magnetico.y}px`;
        el.classList.add("magnetizado");
      } else if (el._magnetico) {
        // Saiu de perto: volta com efeito de mola (transição no CSS).
        el._magnetico = null;
        el.style.translate = "";
        el.classList.remove("magnetizado");
      }
    });
  }

  function mover(evento) {
    mouseX = evento.clientX;
    mouseY = evento.clientY;

    if (!pedido) {
      pedido = true;
      requestAnimationFrame(aplicar);
    }
  }

  window.addEventListener("mousemove", mover, { passive: true });

  return () => {
    window.removeEventListener("mousemove", mover);
    document.querySelectorAll("[data-magnetico]").forEach((el) => {
      el.style.translate = "";
      el._magnetico = null;
    });
  };
}
