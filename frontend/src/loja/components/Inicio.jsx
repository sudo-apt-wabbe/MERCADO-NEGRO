import {
  LuArrowRight,
  LuClock3,
  LuFlame,
  LuQrCode,
  LuShieldCheck,
  LuSofa,
  LuTruck,
} from "react-icons/lu";
import { revelar } from "../../shared/animacoes";
import { useConfig } from "../../shared/config";
import { formatarPreco } from "../../shared/util";
import IconeCategoria from "../../shared/components/IconeCategoria";
import TextoRevelado from "../../shared/components/TextoRevelado";
import Corredores from "./Corredores";
import Prateleira from "./Prateleira";

const BENEFICIOS = [
  { Icone: LuTruck, titulo: "Frete grátis", texto: "" }, // texto montado com a config
  { Icone: LuClock3, titulo: "Chega de 6 a 7 horas", texto: "Às vezes antes, nunca 67" },
  { Icone: LuQrCode, titulo: "Paga no Pix", texto: "Ou no cartão, sem drama" },
  { Icone: LuShieldCheck, titulo: "Compra segura", texto: "Só o nome é suspeito" },
];

// Página inicial da loja.
function Inicio({
  token,
  categorias,
  erroConexao,
  aoEscolherCategoria,
  aoVerOfertas,
  propsCartao,
}) {
  const regras = useConfig();

  // Banner lateral do hortifruti só leva à categoria se ela existir.
  const hortifruti = categorias.find((nome) => nome.toLowerCase().includes("horti"));

  return (
    <main className="container inicio">
      {erroConexao && (
        <div className="alerta alerta-erro">
          Não consegui falar com o Django. Ligue o servidor (dá dois cliques no
          abrir_mercado_negro.bat ou rode "python manage.py runserver") e recarregue a página.
        </div>
      )}

      <section className="banners">
        <button
          type="button"
          className="banner banner-principal"
          onClick={aoVerOfertas}
          data-cursor="Ofertas"
        >
          <div className="banner-texto" data-parallax="-0.06">
            <span className="banner-etiqueta">Promoção 6-7</span>
            <TextoRevelado como="h1" texto="Leve 6, pague 7" />
            <p>
              Calma, é zoeira: aqui você paga só o que leva.
              <br />
              Mas as ofertas são de verdade.
            </p>
            <span className="banner-botao vidro-liquido vidro-tinta" data-magnetico="0.3">
              Bora, Bill! Ver ofertas <LuArrowRight />
            </span>
          </div>
          <span className="banner-numero" aria-hidden="true" data-parallax="0.22">
            67
          </span>
        </button>

        <div className="banners-lado">
          <button
            type="button"
            className="banner banner-secundario"
            onClick={() => aoEscolherCategoria(hortifruti || "")}
          >
            <div className="banner-texto">
              <span className="banner-etiqueta">Hortifruti</span>
              <h2>A mulher do Bill aprovou</h2>
              <p>Verdura fresca todo dia.</p>
            </div>
            <IconeCategoria categoria="horti" className="banner-icone" data-parallax="0.12" />
          </button>

          <button
            type="button"
            className="banner banner-secundario"
            onClick={() => aoEscolherCategoria("")}
          >
            <div className="banner-texto">
              <span className="banner-etiqueta">Rancho do mês</span>
              <h2>Sem sair do sofá</h2>
              <p>O filho do Bill busca pra você.</p>
            </div>
            <LuSofa className="banner-icone" aria-hidden="true" data-parallax="0.12" />
          </button>
        </div>
      </section>

      <section className="beneficios" ref={revelar}>
        {BENEFICIOS.map(({ Icone, titulo, texto }, i) => (
          <div className="beneficio" key={titulo}>
            <Icone className="beneficio-icone" aria-hidden="true" />
            <div>
              <strong>
                {i === 0 ? `${titulo} acima de ${formatarPreco(regras.freteGratisAcima)}` : titulo}
              </strong>
              <span>{i === 0 ? `Abaixo disso, só ${formatarPreco(regras.frete)}` : texto}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Corredores: a rolagem trava e as categorias passam de lado */}
      <Corredores categorias={categorias} aoEscolherCategoria={aoEscolherCategoria} />

      <Prateleira
        token={token}
        titulo="Ofertas 6-7"
        icone={<LuFlame className="icone-fogo" />}
        filtros={{ oferta: true }}
        aoVerTudo={aoVerOfertas}
        propsCartao={propsCartao}
      />

      {/* Uma prateleira para cada categoria */}
      {categorias.map((nome) => (
        <Prateleira
          key={nome}
          token={token}
          titulo={nome}
          icone={<IconeCategoria categoria={nome} />}
          filtros={{ categoria: nome }}
          aoVerTudo={() => aoEscolherCategoria(nome)}
          propsCartao={propsCartao}
        />
      ))}
    </main>
  );
}

export default Inicio;
