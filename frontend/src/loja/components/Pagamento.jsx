import { useEffect, useMemo, useState } from "react";
import {
  LuArrowLeft,
  LuCircleCheck,
  LuCopy,
  LuCreditCard,
  LuInfo,
  LuLock,
  LuQrCode,
  LuShoppingCart,
  LuSiren,
  LuSkull,
  LuTimer,
  LuWallet,
} from "react-icons/lu";
import { comprar } from "../../shared/api";
import { freteDe, useConfig } from "../../shared/config";
import { formatarPreco } from "../../shared/util";
import ImagemProduto from "../../shared/components/ImagemProduto";
import NumeroAnimado from "../../shared/components/NumeroAnimado";
import {
  descobrirBandeira,
  formatarNumero,
  formatarValidade,
  validarCartao,
} from "../cartao";

const FORMAS = [
  { valor: "cartao", nome: "Cartão", Icone: LuCreditCard },
  { valor: "pix", nome: "Pix", Icone: LuQrCode },
  { valor: "paypal", nome: "PayPal", Icone: LuWallet },
  { valor: "clonado", nome: "Cartão clonado", Icone: LuSkull },
];

// Tela de pagamento. TUDO é simulado: nada é cobrado de verdade.
function Pagamento({ token, itens, aoLimpar, aoAbrirCarrinho, aoVerCompras, aoContinuar }) {
  const regras = useConfig();
  const [forma, setForma] = useState("cartao");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [tremer, setTremer] = useState(0); // faz a mensagem de erro "tremer"
  const [pedido, setPedido] = useState(null);

  const subtotal = itens.reduce((s, i) => s + Number(i.preco) * i.quantidade, 0);
  const semDesconto = itens.reduce((s, i) => s + Number(i.preco_original) * i.quantidade, 0);
  const frete = freteDe(subtotal, regras);
  const total = subtotal + frete;

  async function pagar(pagamento) {
    setErro("");
    setEnviando(true);

    try {
      const novo = await comprar(
        token,
        itens.map((i) => ({ id: i.id, quantidade: i.quantidade })),
        pagamento
      );
      aoLimpar();
      setPedido(novo);
      window.scrollTo({ top: 0 });
    } catch (erroCompra) {
      // Tira o "Pagamento: " do começo da mensagem do Django.
      setErro(erroCompra.message.replace(/^Pagamento: /, ""));
      setTremer((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  }

  // ---------- Compra feita ----------
  if (pedido) {
    return (
      <main className="container">
        <div className="carrinho-vazio pagamento-sucesso">
          <LuCircleCheck className="carrinho-vazio-icone" />
          <h1>Pedido nº {pedido.id} confirmado! Bora, Bill!</h1>
          <p>
            {pedido.pagamento_detalhe} — total de {formatarPreco(pedido.total)}
            {Number(pedido.frete) > 0 ? ` (com ${formatarPreco(pedido.frete)} de frete)` : " com frete grátis"}.
            <br />
            Dá para acompanhar a entrega em Minhas compras.
          </p>
          <div className="botoes-lado">
            <button type="button" className="botao botao-destaque" onClick={aoVerCompras}>
              Acompanhar pedido
            </button>
            <button type="button" className="botao botao-contorno" onClick={aoContinuar}>
              Continuar comprando
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---------- Carrinho vazio ----------
  if (itens.length === 0) {
    return (
      <main className="container">
        <div className="carrinho-vazio">
          <LuShoppingCart className="carrinho-vazio-icone" />
          <h1>Seu carrinho está vazio</h1>
          <p>Escolha uns produtos antes de pagar.</p>
          <button type="button" className="botao botao-destaque" onClick={aoContinuar}>
            Ver produtos
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container pagamento">
      <div className="pagamento-principal">
        <button type="button" className="link link-icone pagamento-voltar" onClick={aoAbrirCarrinho}>
          <LuArrowLeft /> Voltar ao carrinho
        </button>
        <h1>Pagamento</h1>

        <div className="alerta alerta-info pagamento-aviso">
          <LuInfo />
          <span>
            <strong>Pagamento de mentira:</strong> é um projeto de estudo e nada é cobrado. Não
            digite os dados de um cartão de verdade; use o de teste{" "}
            <code>4242 4242 4242 4242</code>.
          </span>
        </div>

        {/* Abas das formas de pagamento */}
        <div className="formas" role="tablist" aria-label="Forma de pagamento">
          {FORMAS.map(({ valor, nome, Icone }) => (
            <button
              key={valor}
              type="button"
              role="tab"
              aria-selected={forma === valor}
              className={`forma ${forma === valor ? "ativa" : ""} ${valor === "clonado" ? "forma-proibida" : ""}`}
              onClick={() => {
                setForma(valor);
                setErro("");
              }}
            >
              <Icone /> {nome}
            </button>
          ))}
        </div>

        <section className="forma-conteudo" role="tabpanel" key={forma}>
          {erro && (
            <div className="alerta alerta-erro pagamento-erro" key={tremer}>
              {erro}
            </div>
          )}

          {forma === "cartao" && (
            <FormularioCartao
              total={total}
              parcelasMaximas={regras.parcelasMaximas}
              enviando={enviando}
              aoPagar={pagar}
            />
          )}
          {forma === "pix" && <PagamentoPix total={total} enviando={enviando} aoPagar={pagar} />}
          {forma === "paypal" && (
            <PagamentoPaypal total={total} enviando={enviando} aoPagar={pagar} />
          )}
          {forma === "clonado" && <CartaoClonado enviando={enviando} aoPagar={pagar} />}
        </section>
      </div>

      {/* Resumo do pedido */}
      <aside className="pagamento-resumo">
        <h2>Resumo do pedido</h2>
        <ul className="resumo-itens">
          {itens.map((item) => (
            <li key={item.id}>
              <ImagemProduto produto={item} className="miniatura" tamanhoIcone={22} />
              <span>
                {item.nome}
                <small>{item.quantidade}×</small>
              </span>
              <strong>{formatarPreco(Number(item.preco) * item.quantidade)}</strong>
            </li>
          ))}
        </ul>

        <div className="resumo-linha">
          <span>Produtos</span>
          <span>{formatarPreco(semDesconto)}</span>
        </div>
        {semDesconto - subtotal > 0.004 && (
          <div className="resumo-linha resumo-desconto">
            <span>Descontos</span>
            <span>− {formatarPreco(semDesconto - subtotal)}</span>
          </div>
        )}
        <div className={`resumo-linha ${frete === 0 ? "resumo-entrega" : ""}`}>
          <span>Entrega</span>
          <span>{frete === 0 ? "Grátis" : formatarPreco(frete)}</span>
        </div>
        <div className="resumo-linha resumo-total">
          <span>Total</span>
          <NumeroAnimado valor={total} />
        </div>
        <p className="resumo-aviso">
          <LuLock /> Simulação: o número do cartão não sai do seu navegador.
        </p>
      </aside>
    </main>
  );
}

// ---------- Cartão de crédito ----------
function FormularioCartao({ total, parcelasMaximas, enviando, aoPagar }) {
  const [dados, setDados] = useState({ numero: "", nome: "", validade: "", cvv: "", parcelas: 1 });
  const [erros, setErros] = useState({});
  const [virado, setVirado] = useState(false); // mostra o verso ao digitar o CVV

  const bandeira = descobrirBandeira(dados.numero);
  const ehAmex = bandeira === "Amex";

  function mudar(campo, valor) {
    setDados((anterior) => ({ ...anterior, [campo]: valor }));
    setErros((anterior) => ({ ...anterior, [campo]: undefined }));
  }

  function enviar(evento) {
    evento.preventDefault();
    const encontrados = validarCartao(dados);
    setErros(encontrados);
    if (Object.keys(encontrados).length) return;

    // Só a bandeira, os 4 últimos números e as parcelas vão para o Django.
    aoPagar({
      forma: "cartao",
      bandeira: bandeira || "Cartão",
      final: dados.numero.replace(/\D/g, "").slice(-4),
      parcelas: Number(dados.parcelas),
    });
  }

  // Número mostrado no desenho do cartão (completa com •).
  const modelo = ehAmex ? "•••• •••••• •••••" : "•••• •••• •••• ••••";
  const digitado = formatarNumero(dados.numero);
  const noCartao = digitado + modelo.slice(digitado.length);

  return (
    <form className="form-cartao" onSubmit={enviar} noValidate>
      {/* Desenho do cartão (gira para mostrar o verso no CVV) */}
      <div className={`cartao-desenho ${virado ? "virado" : ""}`} aria-hidden="true">
        <div className="cartao-frente">
          <div className="cartao-topo">
            <span className="cartao-chip" />
            <span className="cartao-bandeira">{bandeira || "Cartão"}</span>
          </div>
          <span className="cartao-numero">{noCartao}</span>
          <div className="cartao-rodape">
            <span>
              <small>Nome</small>
              {dados.nome.toUpperCase() || "SEU NOME AQUI"}
            </span>
            <span>
              <small>Validade</small>
              {dados.validade || "MM/AA"}
            </span>
          </div>
        </div>
        <div className="cartao-verso">
          <span className="cartao-tarja" />
          <span className="cartao-cvv">{dados.cvv.replace(/./g, "•") || "•••"}</span>
        </div>
      </div>

      <div className="campo">
        <label htmlFor="numero-cartao">Número do cartão</label>
        <input
          id="numero-cartao"
          inputMode="numeric"
          autoComplete="off" /* simulação: não deixamos o navegador sugerir cartões salvos */
          placeholder="4242 4242 4242 4242"
          value={formatarNumero(dados.numero)}
          onChange={(e) => mudar("numero", e.target.value.replace(/\D/g, ""))}
          aria-invalid={Boolean(erros.numero)}
        />
        {erros.numero && <span className="campo-erro">{erros.numero}</span>}
      </div>

      <div className="campo">
        <label htmlFor="nome-cartao">Nome impresso no cartão</label>
        <input
          id="nome-cartao"
          autoComplete="off"
          value={dados.nome}
          onChange={(e) => mudar("nome", e.target.value)}
          aria-invalid={Boolean(erros.nome)}
        />
        {erros.nome && <span className="campo-erro">{erros.nome}</span>}
      </div>

      <div className="campos-lado">
        <div className="campo">
          <label htmlFor="validade-cartao">Validade</label>
          <input
            id="validade-cartao"
            inputMode="numeric"
            autoComplete="off"
            placeholder="MM/AA"
            value={dados.validade}
            onChange={(e) => mudar("validade", formatarValidade(e.target.value))}
            aria-invalid={Boolean(erros.validade)}
          />
          {erros.validade && <span className="campo-erro">{erros.validade}</span>}
        </div>

        <div className="campo">
          <label htmlFor="cvv-cartao">CVV</label>
          <input
            id="cvv-cartao"
            inputMode="numeric"
            autoComplete="off"
            placeholder={ehAmex ? "4 números" : "3 números"}
            value={dados.cvv}
            onFocus={() => setVirado(true)}
            onBlur={() => setVirado(false)}
            onChange={(e) => mudar("cvv", e.target.value.replace(/\D/g, "").slice(0, ehAmex ? 4 : 3))}
            aria-invalid={Boolean(erros.cvv)}
          />
          {erros.cvv && <span className="campo-erro">{erros.cvv}</span>}
        </div>
      </div>

      <div className="campo">
        <label htmlFor="parcelas">Parcelas</label>
        <select
          id="parcelas"
          value={dados.parcelas}
          onChange={(e) => mudar("parcelas", e.target.value)}
        >
          {Array.from({ length: parcelasMaximas }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}x de {formatarPreco(total / n)} sem juros
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="botao botao-destaque botao-pagar" disabled={enviando}>
        <LuLock /> {enviando ? "Processando..." : `Pagar ${formatarPreco(total)}`}
      </button>
    </form>
  );
}

// ---------- Pix ----------
// QR code DE MENTIRA: os quadradinhos são sorteados (não abre em app de banco).
function QrFalso({ semente }) {
  const tamanho = 25;
  const quadrados = useMemo(() => {
    let n = semente;
    const sorteio = () => {
      n = (n * 9301 + 49297) % 233280; // sorteio que sempre dá o mesmo resultado
      return n / 233280;
    };
    const lista = [];
    const ehCanto = (x, y) =>
      (x < 8 && y < 8) || (x >= tamanho - 8 && y < 8) || (x < 8 && y >= tamanho - 8);

    for (let y = 0; y < tamanho; y += 1)
      for (let x = 0; x < tamanho; x += 1)
        if (!ehCanto(x, y) && sorteio() > 0.52) lista.push([x, y]);
    return lista;
  }, [semente]);

  const canto = (x, y) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );

  return (
    <svg viewBox={`-1 -1 ${tamanho + 2} ${tamanho + 2}`} className="qr-falso" role="img" aria-label="QR code simulado">
      <rect x="-1" y="-1" width={tamanho + 2} height={tamanho + 2} fill="#fff" />
      {quadrados.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" />
      ))}
      {canto(0, 0)}
      {canto(tamanho - 7, 0)}
      {canto(0, tamanho - 7)}
    </svg>
  );
}

function PagamentoPix({ total, enviando, aoPagar }) {
  const [segundos, setSegundos] = useState(10 * 60);
  const [copiado, setCopiado] = useState(false);
  const codigo = `PIX-SIMULADO-MERCADO-NEGRO-${total.toFixed(2).replace(".", "")}-NAO-PAGUE`;

  // Contagem regressiva de 10 minutos.
  useEffect(() => {
    if (segundos <= 0) return;
    const relogio = setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => clearTimeout(relogio);
  }, [segundos]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Alguns navegadores bloqueiam a cópia em arquivos abertos do disco.
    }
  }

  const minutos = String(Math.floor(segundos / 60)).padStart(2, "0");
  const resto = String(segundos % 60).padStart(2, "0");

  return (
    <div className="pix">
      <div className="pix-qr">
        <QrFalso semente={Math.round(total * 100)} />
        <span className="pix-carimbo">SIMULADO</span>
      </div>

      <div className="pix-info">
        <p className="pix-valor">{formatarPreco(total)}</p>
        <p className={`pix-tempo ${segundos <= 0 ? "acabou" : ""}`}>
          <LuTimer /> {segundos > 0 ? `Expira em ${minutos}:${resto}` : "Código expirado. Troque de aba e volte para gerar outro."}
        </p>

        <div className="campo">
          <label htmlFor="pix-codigo">Pix copia e cola (de mentira)</label>
          <div className="pix-copiar">
            <input id="pix-codigo" readOnly value={codigo} />
            <button type="button" className="botao botao-contorno botao-pequeno" onClick={copiar}>
              <LuCopy /> {copiado ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="botao botao-destaque botao-pagar"
          disabled={enviando || segundos <= 0}
          onClick={() => aoPagar({ forma: "pix" })}
        >
          {enviando ? "Confirmando..." : "Já paguei (simulado)"}
        </button>
      </div>
    </div>
  );
}

// ---------- PayPal ----------
// Não imitamos a tela de login do PayPal: só um botão que simula a volta.
function PagamentoPaypal({ total, enviando, aoPagar }) {
  const [conectando, setConectando] = useState(false);

  function continuar() {
    setConectando(true);
    // Finge a ida e a volta do site do PayPal.
    setTimeout(() => {
      setConectando(false);
      aoPagar({ forma: "paypal" });
    }, 1400);
  }

  return (
    <div className="paypal">
      <LuWallet className="paypal-icone" />
      <p>
        Numa loja de verdade, você iria para o site do PayPal, entraria na sua conta e voltaria
        para cá. Aqui é simulação: nenhum login nem senha são pedidos.
      </p>
      <button
        type="button"
        className="botao botao-destaque botao-pagar"
        disabled={enviando || conectando}
        onClick={continuar}
      >
        {conectando ? "Conectando ao PayPal..." : `Pagar ${formatarPreco(total)} com PayPal (simulado)`}
      </button>
    </div>
  );
}

// ---------- Cartão clonado (a piada do Mercado Negro) ----------
function CartaoClonado({ enviando, aoPagar }) {
  return (
    <div className="clonado">
      <LuSiren className="clonado-icone" />
      <h2>Opa, opa, opa!</h2>
      <p>
        O mercado é negro <strong>só no nome</strong>. Aqui tem nota fiscal, tem CNPJ de mentira e
        não tem cartão clonado: isso é crime e quem paga é a vítima.
      </p>
      <button
        type="button"
        className="botao botao-contorno"
        disabled={enviando}
        onClick={() => aoPagar({ forma: "clonado" })}
      >
        <LuSkull /> Tentar mesmo assim
      </button>
      <small>(Spoiler: o Django recusa.)</small>
    </div>
  );
}

export default Pagamento;
