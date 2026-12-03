// ============ CONFIGURAÇÃO ============

const API = "/api/produtos/";

const META_FRETE = 100;

const VALOR_FRETE = 9.9;

const MOLA = getComputedStyle(document.documentElement).getPropertyValue("--mola").trim();

const MOLA_SUAVE = getComputedStyle(document.documentElement).getPropertyValue("--mola-suave").trim();

const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const $ = (id) => document.getElementById(id);

const grade = $("grade");
const botaoCarrinho = $("abrir-carrinho");
const badge = $("badge");
const carrinhoEl = $("carrinho");
const sombra = $("sombra");
const itensEl = $("itens");

// O model-viewer vem da internet. Se não carregar em 5 s, o site usa o fallback 2D.
const modelViewerPronto = Promise.race([
    customElements.whenDefined("model-viewer").then(() => true),
    new Promise((resolver) => setTimeout(() => resolver(false), 5000))
]);

let produtos = [];

let carrinho = lerCarrinho();   // [{ id, nome, preco, qtd }]


// ============ CARRINHO SALVO NO NAVEGADOR ============

function lerCarrinho() {
    try {
        return JSON.parse(localStorage.getItem("carrinho")) || [];
    } catch {
        return [];
    }
}

function salvarCarrinho() {
    try {
        localStorage.setItem("carrinho", JSON.stringify(carrinho));
    } catch {
        // sem armazenamento: o carrinho vale só nesta visita
    }
}


// ============ ARTE DO PRODUTO (enquanto não há foto) ============

// Cada produto ganha uma cor fixa, calculada pelo nome
function tom(nome) {
    let h = 0;
    for (const letra of nome) h = (h * 31 + letra.charCodeAt(0)) % 360;
    return h;
}

function iniciais(nome) {
    const partes = nome.trim().split(/\s+/);
    return (partes.length > 1 ? partes[0][0] + partes[1][0] : nome.trim().slice(0, 2)).toUpperCase();
}

function criarArte(produto) {
    const arte = document.createElement("div");
    arte.className = "arte";
    arte.style.setProperty("--tom", tom(produto.nome));
    arte.textContent = iniciais(produto.nome);
    return arte;
}


// ============ COMPONENTE: VISUALIZADOR 3D ============
//
// criarVisualizador3D({ produto, modelo })
//   - com modelo (.glb/.gltf) e model-viewer carregado: modelo girável 360°,
//     luz de estúdio e sombra de contato
//   - sem modelo (ou se o arquivo falhar): imagem 2D com inclinação 3D (tilt)

function criarVisualizador3D({ produto, modelo, girar = true, zoom = true }) {
    const caixa = document.createElement("div");
    caixa.className = "visualizador";

    if (!modelo || !customElements.get("model-viewer")) {
        caixa.appendChild(criarTilt(produto));
        return caixa;
    }

    const visor = document.createElement("model-viewer");
    visor.setAttribute("src", modelo);
    visor.setAttribute("alt", "Modelo 3D de " + produto.nome);
    visor.setAttribute("camera-controls", "");
    visor.setAttribute("touch-action", "pan-y");
    visor.setAttribute("interaction-prompt", "none");
    visor.setAttribute("environment-image", "neutral");
    visor.setAttribute("exposure", "1.05");
    visor.setAttribute("shadow-intensity", "1.1");
    visor.setAttribute("shadow-softness", "0.9");
    visor.setAttribute("camera-orbit", "20deg 72deg auto");

    if (girar && !semMovimento) {
        visor.setAttribute("auto-rotate", "");
        visor.setAttribute("auto-rotate-delay", "0");
        visor.setAttribute("rotation-per-second", "24deg");
    }

    if (!zoom) visor.setAttribute("disable-zoom", "");

    visor.addEventListener("error", () => caixa.replaceChildren(criarTilt(produto)));

    caixa.appendChild(visor);
    return caixa;
}

function criarTilt(produto) {
    const tilt = document.createElement("div");
    tilt.className = "tilt";

    const brilho = document.createElement("div");
    brilho.className = "tilt-brilho";

    tilt.append(criarArte(produto), brilho);
    aplicarTilt(tilt, 16);

    return tilt;
}

// Inclina o elemento na direção do mouse e volta com mola quando o mouse sai
function aplicarTilt(elemento, graus) {
    if (semMovimento) return;

    elemento.addEventListener("pointermove", (evento) => {
        const area = elemento.getBoundingClientRect();
        const x = (evento.clientX - area.left) / area.width - 0.5;
        const y = (evento.clientY - area.top) / area.height - 0.5;

        elemento.style.transition = "transform 0.12s ease-out";
        elemento.style.transform = `perspective(700px) rotateX(${-y * graus}deg) rotateY(${x * graus}deg) scale(1.03)`;
        elemento.style.setProperty("--brilho-x", (x + 0.5) * 100 + "%");
        elemento.style.setProperty("--brilho-y", (y + 0.5) * 100 + "%");
    });

    elemento.addEventListener("pointerleave", () => {
        elemento.style.transition = `transform 0.9s ${MOLA_SUAVE}`;
        elemento.style.transform = "";
    });
}


// ============ BANNER 3D ============

async function montarBanner() {
    const visual = $("hero-visual");
    const maca = { nome: "Maçã" };

    await modelViewerPronto;
    $("hero-palco").appendChild(criarVisualizador3D({ produto: maca, modelo: visual.dataset.modelo, zoom: false }));

    // Parallax: o palco e as peças do fundo seguem o mouse em profundidades diferentes
    if (semMovimento) return;

    const hero = document.querySelector(".hero");

    hero.addEventListener("pointermove", (evento) => {
        const area = hero.getBoundingClientRect();
        visual.style.setProperty("--px", ((evento.clientX - area.left) / area.width - 0.5).toFixed(3));
        visual.style.setProperty("--py", ((evento.clientY - area.top) / area.height - 0.5).toFixed(3));
    });

    hero.addEventListener("pointerleave", () => {
        visual.style.setProperty("--px", 0);
        visual.style.setProperty("--py", 0);
    });
}


// ============ VITRINE ============

async function carregarProdutos() {
    const resposta = await fetch(API);
    produtos = await resposta.json();

    grade.innerHTML = "";
    produtos.forEach((produto, i) => grade.appendChild(criarCard(produto, i)));

    atualizarContador();
}

function atualizarContador() {
    $("contador-produtos").textContent = produtos.length + (produtos.length === 1 ? " item" : " itens");
    $("vazio-produtos").hidden = produtos.length > 0;
}

function criarCard(produto, posicao) {
    const card = document.createElement("article");
    card.className = "card revelar";
    card.style.setProperty("--tom", tom(produto.nome));
    card.style.setProperty("--i", posicao % 6);

    const visual = document.createElement("button");
    visual.className = "card-visual";
    visual.setAttribute("aria-label", "Ver detalhes de " + produto.nome);
    visual.appendChild(criarArte(produto));

    if (produto.modelo_3d) {
        const chip = document.createElement("span");
        chip.className = "chip-3d";
        chip.textContent = "3D";
        visual.appendChild(chip);
    }

    visual.addEventListener("click", () => abrirModal(produto, card));

    const info = document.createElement("div");
    info.className = "card-info";

    const nome = document.createElement("h3");
    nome.textContent = produto.nome;
    nome.addEventListener("click", () => abrirModal(produto, card));

    const preco = document.createElement("span");
    preco.className = "preco";
    preco.textContent = moeda.format(produto.preco);

    info.append(nome, preco);

    const botao = document.createElement("button");
    botao.className = "botao-adicionar";
    botao.innerHTML = '<span aria-hidden="true">+</span> Adicionar';
    botao.setAttribute("aria-label", "Adicionar " + produto.nome + " ao carrinho");
    botao.addEventListener("click", () => adicionar(produto, visual, botao));

    card.append(visual, info, botao);

    observador.observe(card);

    return card;
}

// Cards aparecem em sequência quando entram na tela
const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
            entrada.target.classList.add("visivel");
            observador.unobserve(entrada.target);
        }
    });
}, { threshold: 0.15 });


// ============ ADICIONAR + VOO ATÉ O CARRINHO ============

function adicionar(produto, visual, botao) {
    const item = carrinho.find((i) => i.id === produto.id);

    if (item) {
        item.qtd++;
    } else {
        carrinho.push({ id: produto.id, nome: produto.nome, preco: Number(produto.preco), qtd: 1 });
    }

    salvarCarrinho();
    desenharCarrinho();

    botao.dataset.original ??= botao.innerHTML;
    botao.classList.add("adicionado");
    botao.innerHTML = '<span aria-hidden="true">✓</span> Adicionado';
    clearTimeout(botao.espera);
    botao.espera = setTimeout(() => {
        botao.classList.remove("adicionado");
        botao.innerHTML = botao.dataset.original;
    }, 1100);

    voarAteCarrinho(visual, produto).then(() => atualizarBadge(true));
}

function voarAteCarrinho(origem, produto) {
    if (semMovimento) return Promise.resolve();

    const de = origem.getBoundingClientRect();
    const para = botaoCarrinho.getBoundingClientRect();
    const tamanho = 56;

    // O elemento de fora anda na horizontal e o de dentro faz o arco na vertical.
    // Juntos desenham uma curva, como algo sendo jogado.
    const voador = document.createElement("div");
    voador.className = "voador";
    voador.style.left = de.left + de.width / 2 - tamanho / 2 + "px";
    voador.style.top = de.top + de.height / 2 - tamanho / 2 + "px";

    const arte = criarArte(produto);
    voador.appendChild(arte);

    // Com o modal aberto, o voo precisa ficar na mesma camada que ele
    const modal = $("modal");
    (modal.open ? modal : document.body).appendChild(voador);

    const dx = para.left + para.width / 2 - (de.left + de.width / 2);
    const dy = para.top + para.height / 2 - (de.top + de.height / 2);
    const duracao = 720;

    voador.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }],
        { duration: duracao, easing: "cubic-bezier(.45, 0, .55, 1)" }
    );

    const voo = arte.animate(
        [
            { transform: "translateY(0) scale(1) rotate(0)", opacity: 1, easing: "cubic-bezier(.2, .7, .4, 1)" },
            { transform: `translateY(${Math.min(dy, 0) - 110}px) scale(.75) rotate(-12deg)`, opacity: 1, offset: 0.4, easing: "cubic-bezier(.6, 0, .9, .5)" },
            { transform: `translateY(${dy}px) scale(.25) rotate(8deg)`, opacity: 0.5 }
        ],
        { duration: duracao }
    );

    return voo.finished.then(() => voador.remove());
}

function atualizarBadge(pular) {
    const quantidade = carrinho.reduce((soma, item) => soma + item.qtd, 0);

    badge.textContent = quantidade;
    badge.classList.toggle("vazio", quantidade === 0);
    botaoCarrinho.setAttribute("aria-label", "Abrir carrinho, " + quantidade + " item(ns)");

    if (pular && !semMovimento) {
        badge.animate([{ transform: "scale(.3)" }, { transform: "scale(1)" }], { duration: 700, easing: MOLA });
        botaoCarrinho.animate(
            [{ transform: "rotate(0)" }, { transform: "rotate(-10deg)" }, { transform: "rotate(7deg)" }, { transform: "rotate(0)" }],
            { duration: 450, easing: "ease-out" }
        );
    }
}


// ============ ABRIR / FECHAR CARRINHO ============

function abrirCarrinho() {
    carrinhoEl.classList.add("aberto");
    carrinhoEl.inert = false;
    sombra.classList.add("aberta");
    botaoCarrinho.setAttribute("aria-expanded", "true");
    document.body.classList.add("travado");
    $("fechar-carrinho").focus();
}

function fecharCarrinho() {
    carrinhoEl.classList.remove("aberto");
    carrinhoEl.inert = true;
    sombra.classList.remove("aberta");
    botaoCarrinho.setAttribute("aria-expanded", "false");
    document.body.classList.remove("travado");
    botaoCarrinho.focus();
}

botaoCarrinho.addEventListener("click", abrirCarrinho);
$("fechar-carrinho").addEventListener("click", fecharCarrinho);
sombra.addEventListener("click", fecharCarrinho);

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && carrinhoEl.classList.contains("aberto")) fecharCarrinho();
});


// ============ ITENS DO CARRINHO (com animação de layout) ============

function alterarQuantidade(id, mudanca) {
    const item = carrinho.find((i) => i.id === id);
    item.qtd += mudanca;

    if (item.qtd <= 0) carrinho = carrinho.filter((i) => i.id !== id);

    salvarCarrinho();
    desenharCarrinho();
    atualizarBadge(mudanca > 0);
}

function remover(id) {
    carrinho = carrinho.filter((i) => i.id !== id);
    salvarCarrinho();
    desenharCarrinho();
    atualizarBadge(false);
}

function criarItem(item) {
    const li = document.createElement("li");
    li.className = "item";
    li.dataset.id = item.id;

    const info = document.createElement("div");
    info.className = "item-info";
    const nome = document.createElement("strong");
    nome.textContent = item.nome;
    const unidade = document.createElement("span");
    unidade.textContent = moeda.format(item.preco) + " cada";
    info.append(nome, unidade);

    const qtd = document.createElement("div");
    qtd.className = "qtd";
    qtd.innerHTML = '<button aria-label="Diminuir">−</button><span class="qtd-valor"></span><button aria-label="Aumentar">+</button>';
    qtd.children[0].addEventListener("click", () => alterarQuantidade(item.id, -1));
    qtd.children[2].addEventListener("click", () => alterarQuantidade(item.id, 1));

    const total = document.createElement("span");
    total.className = "item-total";

    const botaoRemover = document.createElement("button");
    botaoRemover.className = "remover";
    botaoRemover.innerHTML = "&times;";
    botaoRemover.setAttribute("aria-label", "Remover " + item.nome);
    botaoRemover.addEventListener("click", () => remover(item.id));

    li.append(criarArte(item), info, botaoRemover, qtd, total);

    return li;
}

function atualizarItem(li, item) {
    const valor = li.querySelector(".qtd-valor");

    if (valor.textContent !== String(item.qtd)) {
        if (valor.textContent && !semMovimento) {
            valor.animate([{ transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 500, easing: MOLA });
        }
        valor.textContent = item.qtd;
    }

    li.querySelector(".item-total").textContent = moeda.format(item.preco * item.qtd);
}

function desenharCarrinho() {
    // 1. Guarda onde cada item estava (técnica FLIP)
    const antes = new Map();
    itensEl.querySelectorAll(".item:not(.saindo)").forEach((li) => {
        antes.set(li.dataset.id, li.getBoundingClientRect().top);
    });

    // 2. Atualiza a lista sem recriar quem já existe
    const atuais = new Map();
    itensEl.querySelectorAll(".item:not(.saindo)").forEach((li) => atuais.set(li.dataset.id, li));

    carrinho.forEach((item) => {
        let li = atuais.get(String(item.id));

        if (li) {
            atuais.delete(String(item.id));
        } else {
            li = criarItem(item);
            itensEl.appendChild(li);
            if (!semMovimento) {
                li.animate(
                    [{ opacity: 0, transform: "translateX(24px) scale(.96)" }, { opacity: 1, transform: "none" }],
                    { duration: 550, easing: MOLA_SUAVE }
                );
            }
        }

        atualizarItem(li, item);
    });

    // 3. Quem saiu do carrinho encolhe antes de sumir
    atuais.forEach((li) => {
        li.classList.add("saindo");

        if (semMovimento) {
            li.remove();
            return;
        }

        const altura = li.offsetHeight;
        li.animate(
            [
                { height: altura + "px", opacity: 1, transform: "none" },
                { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, transform: "translateX(30px)" }
            ],
            { duration: 380, easing: "cubic-bezier(.4, 0, .2, 1)" }
        ).finished.then(() => li.remove());
    });

    // 4. Quem mudou de lugar desliza da posição antiga para a nova
    if (!semMovimento) {
        itensEl.querySelectorAll(".item:not(.saindo)").forEach((li) => {
            const topoAntigo = antes.get(li.dataset.id);
            if (topoAntigo === undefined) return;

            const distancia = topoAntigo - li.getBoundingClientRect().top;
            if (distancia) {
                li.animate(
                    [{ transform: `translateY(${distancia}px)` }, { transform: "none" }],
                    { duration: 500, easing: MOLA_SUAVE }
                );
            }
        });
    }

    $("carrinho-vazio").hidden = carrinho.length > 0;
    $("finalizar").disabled = carrinho.length === 0;

    atualizarTotais();
}


// ============ TOTAIS ANIMADOS E FRETE GRÁTIS ============

// Conta do valor antigo até o novo, desacelerando no fim
function animarValor(elemento, destino) {
    const inicio = elemento.valor ?? 0;

    cancelAnimationFrame(elemento.quadro);

    if (semMovimento || inicio === destino) {
        elemento.valor = destino;
        elemento.textContent = moeda.format(destino);
        return;
    }

    const comeco = performance.now();
    const duracao = 550;

    function passo(agora) {
        const progresso = Math.min((agora - comeco) / duracao, 1);
        const suave = 1 - Math.pow(1 - progresso, 3);

        elemento.valor = inicio + (destino - inicio) * suave;
        elemento.textContent = moeda.format(elemento.valor);

        if (progresso < 1) elemento.quadro = requestAnimationFrame(passo);
    }

    elemento.quadro = requestAnimationFrame(passo);
}

let freteJaBatido = null;

function atualizarTotais() {
    const subtotal = carrinho.reduce((soma, item) => soma + item.preco * item.qtd, 0);
    const batida = subtotal >= META_FRETE;
    const frete = subtotal === 0 || batida ? 0 : VALOR_FRETE;

    animarValor($("subtotal"), subtotal);
    animarValor($("total"), subtotal + frete);

    $("valor-frete").textContent = subtotal === 0 ? "—" : batida ? "Grátis" : moeda.format(VALOR_FRETE);

    // Barra de progresso
    $("frete-barra").style.transform = `scaleX(${Math.min(subtotal / META_FRETE, 1)})`;

    const texto = $("frete-texto");
    if (subtotal === 0) {
        texto.innerHTML = "Compre <strong>" + moeda.format(META_FRETE) + "</strong> e ganhe frete grátis";
    } else if (batida) {
        texto.textContent = "Frete grátis liberado!";
    } else {
        texto.innerHTML = "Faltam <strong>" + moeda.format(META_FRETE - subtotal) + "</strong> para o frete grátis";
    }

    const freteEl = $("frete");
    freteEl.classList.toggle("batida", batida);

    // Comemora só quando passa da meta agora (não ao abrir a página)
    if (batida && freteJaBatido === false) comemorar(freteEl);
    freteJaBatido = batida;
}

function comemorar(freteEl) {
    if (semMovimento) return;

    freteEl.classList.remove("comemorar");
    void freteEl.offsetWidth;
    freteEl.classList.add("comemorar");

    const cores = ["#3bb174", "#ee8a2a", "#f6c453", "#5cc28a", "#e8675a"];

    for (let i = 0; i < 16; i++) {
        const confete = document.createElement("span");
        confete.className = "confete";
        confete.style.background = cores[i % cores.length];
        freteEl.appendChild(confete);

        const angulo = (Math.PI * 2 * i) / 16;
        const distancia = 60 + Math.random() * 50;

        confete.animate(
            [
                { transform: "translate(-50%, -50%) rotate(0)", opacity: 1 },
                { transform: `translate(${Math.cos(angulo) * distancia}px, ${Math.sin(angulo) * distancia * 0.6}px) rotate(${180 + Math.random() * 180}deg)`, opacity: 0 }
            ],
            { duration: 800 + Math.random() * 300, easing: "cubic-bezier(.2, .8, .3, 1)" }
        ).finished.then(() => confete.remove());
    }
}


// ============ FINALIZAR (demonstração) ============

function mostrarAviso(texto) {
    const aviso = $("aviso");
    aviso.textContent = texto;
    aviso.classList.add("mostrar");
    clearTimeout(aviso.espera);
    aviso.espera = setTimeout(() => aviso.classList.remove("mostrar"), 2600);
}

$("finalizar").addEventListener("click", () => {
    carrinho = [];
    salvarCarrinho();
    desenharCarrinho();
    atualizarBadge(false);
    fecharCarrinho();
    mostrarAviso("Pedido recebido! (demonstração)");
});


// ============ MODAL DE DETALHES ============

const modal = $("modal");
const caixaModal = modal.querySelector(".modal-caixa");
const palco = $("modal-palco");
const alternador = $("alternador");

let produtoAberto = null;
let cardAberto = null;

async function abrirModal(produto, card) {
    produtoAberto = produto;
    cardAberto = card;

    const temModelo = Boolean(produto.modelo_3d) && await modelViewerPronto;

    $("modal-nome").textContent = produto.nome;
    $("modal-preco").textContent = moeda.format(produto.preco);
    $("modal-chip").hidden = !temModelo;
    $("modal-texto").textContent = temModelo
        ? "Arraste o modelo para girar 360° e use a rolagem para aproximar."
        : "Passe o mouse sobre a imagem para inclinar. Este produto ainda não tem modelo 3D.";
    alternador.classList.toggle("so-foto", !temModelo);

    mostrarModo(temModelo ? "3d" : "foto", false);

    modal.classList.remove("fechando");
    modal.showModal();
    posicionarFundoAlternador();

    // Abre "saindo" do card que foi clicado
    if (!semMovimento) {
        caixaModal.animate(
            [{ transform: deslocamentoAte(card), opacity: 0 }, { transform: "none", opacity: 1 }],
            { duration: 620, easing: MOLA_SUAVE }
        );
    }
}

function deslocamentoAte(card) {
    const de = card.getBoundingClientRect();
    const para = caixaModal.getBoundingClientRect();
    const dx = de.left + de.width / 2 - (para.left + para.width / 2);
    const dy = de.top + de.height / 2 - (para.top + para.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${de.width / para.width})`;
}

async function fecharModal() {
    if (!modal.open || modal.classList.contains("fechando")) return;

    modal.classList.add("fechando");

    if (!semMovimento) {
        await caixaModal.animate(
            [{ transform: "none", opacity: 1 }, { transform: deslocamentoAte(cardAberto), opacity: 0 }],
            { duration: 280, easing: "cubic-bezier(.4, 0, 1, 1)" }
        ).finished;
    }

    modal.close();
    modal.classList.remove("fechando");
    palco.replaceChildren();
}

function mostrarModo(modo, animar = true) {
    palco.replaceChildren(
        modo === "3d"
            ? criarVisualizador3D({ produto: produtoAberto, modelo: produtoAberto.modelo_3d })
            : criarTilt(produtoAberto)
    );

    alternador.querySelectorAll("button").forEach((botao) => {
        botao.setAttribute("aria-selected", String(botao.dataset.modo === modo));
    });
    posicionarFundoAlternador();

    if (animar && !semMovimento) {
        palco.firstElementChild.animate(
            [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }],
            { duration: 450, easing: MOLA_SUAVE }
        );
    }
}

// O fundo verde do alternador desliza até o botão escolhido
function posicionarFundoAlternador() {
    const ativo = alternador.querySelector('[aria-selected="true"]');
    const fundo = alternador.querySelector(".alternador-fundo");
    fundo.style.width = ativo.offsetWidth + "px";
    fundo.style.transform = `translateX(${ativo.offsetLeft}px)`;
}

alternador.querySelectorAll("button").forEach((botao) => {
    botao.addEventListener("click", () => mostrarModo(botao.dataset.modo));
});

$("modal-fechar").addEventListener("click", fecharModal);

// Esc e clique fora fecham com a animação
modal.addEventListener("cancel", (evento) => {
    evento.preventDefault();
    fecharModal();
});

modal.addEventListener("click", (evento) => {
    if (evento.target === modal) fecharModal();
});

$("modal-adicionar").addEventListener("click", (evento) => {
    adicionar(produtoAberto, palco, evento.currentTarget);
});


// ============ CADASTRAR PRODUTO ============

$("formulario").addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const dados = {
        nome: $("nome").value,
        preco: $("preco").value,
        modelo_3d: $("modelo").value.trim()
    };

    const resposta = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados)
    });

    if (resposta.ok) {
        const novo = await resposta.json();
        produtos.push(novo);

        const card = criarCard(novo, 0);
        card.classList.add("visivel", "novo");
        grade.appendChild(card);
        atualizarContador();

        $("mensagem").textContent = "Produto cadastrado!";
        evento.target.reset();
    } else {
        $("mensagem").textContent = "Erro ao cadastrar.";
    }
});


// ============ INÍCIO ============

desenharCarrinho();
atualizarBadge(false);
carregarProdutos();
montarBanner();
