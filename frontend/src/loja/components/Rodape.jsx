import {
  LuBanknote,
  LuCar,
  LuClock3,
  LuCreditCard,
  LuDumbbell,
  LuMail,
  LuMessageCircle,
  LuNotebookPen,
  LuPhone,
  LuQrCode,
  LuShield,
  LuShoppingBasket,
  LuTruck,
  LuWifi,
  LuZap,
  LuZapOff,
} from "react-icons/lu";
import { CONTATO, NOME_LOJA, SLOGAN } from "../../shared/marca";
import { animacoesLigadas, definirAnimacoes } from "../../shared/preferencias";

// Patrocinadores de mentira (todos inventados, só pela zoeira).
const PATROCINADORES = [
  { Icone: LuShield, nome: "Seis Sete Seguros", frase: "Cobre de 6 a 7 sinistros" },
  { Icone: LuTruck, nome: "Bora Bill Transportes", frase: "Saiu pra entrega? Bora, Bill!" },
  { Icone: LuNotebookPen, nome: "Banco do Fiado", frase: "Anota aí que sexta eu pago" },
  { Icone: LuDumbbell, nome: "Shape 67 Academia", frase: "Treino de 6 a 7 minutos" },
  { Icone: LuWifi, nome: "Wi-Fi do Vizinho Telecom", frase: "Senha: 67676767" },
  { Icone: LuCar, nome: "Carona do Primo", frase: "Chega. Só não promete a hora" },
];

const PAGAMENTOS = [
  { Icone: LuQrCode, nome: "Pix" },
  { Icone: LuCreditCard, nome: "Cartão" },
  { Icone: LuBanknote, nome: "Dinheiro" },
  { Icone: LuNotebookPen, nome: "Fiado*" },
];

function Rodape({
  logado,
  categorias,
  aoEscolherCategoria,
  aoVerOfertas,
  aoIrPara,
  aoAbrirCarrinho,
}) {
  return (
    <footer className="rodape">
      <section className="patrocinadores">
        <div className="container">
          <h2>Patrocinadores oficiais</h2>
          <div className="patrocinadores-grade">
            {PATROCINADORES.map(({ Icone, nome, frase }) => (
              <div className="patrocinador" key={nome}>
                <Icone className="patrocinador-icone" aria-hidden="true" />
                <strong>{nome}</strong>
                <span>{frase}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container rodape-colunas">
        <div className="rodape-marca">
          <div className="logo logo-rodape">
            <span className="logo-icone">
              <LuShoppingBasket />
            </span>
            <span className="logo-texto">
              {NOME_LOJA}
              <small>{SLOGAN}</small>
            </span>
          </div>
          <p>
            Supermercado de mentira feito como projeto de estudo com React e Django.
            Nada aqui é vendido de verdade. Nem o fiado.
          </p>
        </div>

        <div>
          <h3>Departamentos</h3>
          <ul>
            <li>
              <button type="button" onClick={aoVerOfertas}>
                Ofertas 6-7
              </button>
            </li>
            {categorias.slice(0, 6).map((nome) => (
              <li key={nome}>
                <button type="button" onClick={() => aoEscolherCategoria(nome)}>
                  {nome}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Sua conta</h3>
          <ul>
            {logado ? (
              <li>
                <button type="button" onClick={() => aoIrPara("compras")}>
                  Minhas compras
                </button>
              </li>
            ) : (
              <>
                <li>
                  <button type="button" onClick={() => aoIrPara("login")}>
                    Entrar
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => aoIrPara("cadastro")}>
                    Criar conta
                  </button>
                </li>
              </>
            )}
            <li>
              <button type="button" onClick={aoAbrirCarrinho}>
                Meu carrinho
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3>Atendimento</h3>
          <ul className="contatos">
            <li>
              <LuPhone /> {CONTATO.telefone}
            </li>
            <li>
              <LuMessageCircle /> WhatsApp {CONTATO.whatsapp}
            </li>
            <li>
              <LuMail /> {CONTATO.email}
            </li>
            <li>
              <LuClock3 /> {CONTATO.horario}
            </li>
          </ul>
        </div>

        <div>
          <h3>Formas de pagamento</h3>
          <ul className="pagamentos">
            {PAGAMENTOS.map(({ Icone, nome }) => (
              <li key={nome}>
                <Icone aria-hidden="true" /> {nome}
              </li>
            ))}
          </ul>
          <small className="rodape-nota">*Fiado só pra conhecido.</small>
        </div>
      </section>

      <div className="rodape-final">
        <div className="container rodape-final-linha">
          <span>© 2026 {NOME_LOJA}. Telefone, e-mail e patrocinadores são fictícios.</span>

          {/* Para PCs mais fracos: desliga rolagem suave, cursor, parallax e vidro. */}
          <button
            type="button"
            className="botao-animacoes"
            onClick={() => {
              definirAnimacoes(!animacoesLigadas());
              window.location.reload(); // recarrega já com a escolha nova
            }}
          >
            {animacoesLigadas() ? <LuZapOff /> : <LuZap />}
            {animacoesLigadas() ? "Desligar animações" : "Ligar animações"}
          </button>
        </div>
      </div>
    </footer>
  );
}

export default Rodape;
