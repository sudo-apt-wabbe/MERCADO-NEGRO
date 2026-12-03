import { menosMovimento } from "../animacoes";

// Observa quando o texto entra na tela e liga a animação (classe "visivel").
let observador = null;

function observar(elemento) {
  if (!elemento || elemento.dataset.observado || menosMovimento()) return;
  if (!("IntersectionObserver" in window)) return;

  observador ||= new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          observador.unobserve(entrada.target);
        }
      }
    },
    { threshold: 0.2 }
  );

  elemento.dataset.observado = "1";
  elemento.classList.add("tr-preparado"); // só esconde as letras se o JS rodar
  observador.observe(elemento);
}

// Texto que surge letra por letra, de baixo para cima, quando aparece na tela.
// Uso: <TextoRevelado como="h1" texto="Leve 6, pague 7" />
function TextoRevelado({ texto, como: Tag = "span", className = "", ...resto }) {
  const palavras = String(texto).split(" ");
  let indice = 0;

  return (
    <Tag className={`texto-revelado ${className}`} ref={observar} {...resto}>
      {/* Leitores de tela leem a frase inteira, não letra por letra */}
      <span className="sr-only">{texto}</span>

      {palavras.map((palavra, p) => (
        <span key={p} aria-hidden="true">
          <span className="tr-palavra">
            {[...palavra].map((letra, l) => (
              <span className="tr-letra" key={l}>
                <span style={{ "--i": indice++ }}>{letra}</span>
              </span>
            ))}
          </span>
          {p < palavras.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}

export default TextoRevelado;
