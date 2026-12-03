import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay, LuRotate3D, LuZoomIn, LuZoomOut } from "react-icons/lu";
import { menosMovimento } from "../animacoes";
import { Cena, carregarModelo, inclinacaoIdeal, miniatura } from "../visor3d";

const DURACAO_ENTRADA = 1500; // ms do giro de apresentação
const VELOCIDADE_GIRO = 0.45; // radianos por segundo
const ZOOM_MIN = 0.6;
const ZOOM_INICIAL = 0.86; // um respiro em volta do produto
const ZOOM_MAX = 2.2;

// Curvas de animação
const saidaCubica = (t) => 1 - (1 - t) ** 3;
const saidaComMola = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// Produto em 3D que dá para girar com o mouse/dedo.
// Ao abrir, ele entra girando uma volta inteira e depois fica girando devagar.
function Visor3D({ url, nome, aoFalhar, compacto = false }) {
  const canvasRef = useRef(null);
  const estado = useRef(null);
  const [carregando, setCarregando] = useState(true);
  const [autoGiro, setAutoGiro] = useState(!menosMovimento());
  const [foto, setFoto] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    let cena;
    try {
      cena = new Cena(canvas);
    } catch {
      aoFalhar?.();
      return;
    }

    const calmo = menosMovimento();
    const s = {
      modelo: null,
      yaw: -0.3,
      pitch: 0.3,
      pitchBase: 0.3,
      zoom: ZOOM_INICIAL,
      velocidade: 0,
      arrastando: false,
      ultimoToque: 0,
      inicio: 0,
      autoGiro: !calmo,
      quadro: 0,
      vivo: true,
    };
    estado.current = s;

    function ajustarTamanho() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    const observador = new ResizeObserver(ajustarTamanho);
    observador.observe(canvas);
    ajustarTamanho();

    let anterior = performance.now();
    function desenhar(agora) {
      if (!s.vivo) return;
      const dt = Math.min((agora - anterior) / 1000, 0.05);
      anterior = agora;

      let escala = 1;
      let yaw = s.yaw;
      const t = s.inicio ? (agora - s.inicio) / DURACAO_ENTRADA : 1;

      if (t < 1 && !calmo) {
        // Entrada: o produto cresce e dá uma volta inteira.
        escala = 0.5 + 0.5 * saidaComMola(t);
        yaw = s.yaw - Math.PI * 2 * (1 - saidaCubica(t));
      } else if (!s.arrastando) {
        // Solto: inércia do arraste e depois o giro automático.
        s.yaw += s.velocidade * dt;
        s.velocidade *= Math.pow(0.04, dt);
        const parado = agora - s.ultimoToque > 2200;
        if (s.autoGiro && parado) s.yaw += VELOCIDADE_GIRO * dt;
        // a inclinação volta devagar para a posição bonita
        if (parado) s.pitch += (s.pitchBase - s.pitch) * Math.min(dt * 2, 1);
        yaw = s.yaw;
      }

      ajustarTamanho();
      cena.desenhar(s.modelo, { yaw, pitch: s.pitch, zoom: s.zoom, escala, fisica: true });
      s.quadro = requestAnimationFrame(desenhar);
    }

    carregarModelo(url)
      .then((modelo) => {
        if (!s.vivo) return;
        s.modelo = modelo;
        s.pitchBase = s.pitch = inclinacaoIdeal(modelo);
        s.inicio = performance.now();
        setCarregando(false);
        s.quadro = requestAnimationFrame(desenhar);
        // foto parada (usada no "voar para o carrinho")
        miniatura(url, 128).then((u) => s.vivo && setFoto(u)).catch(() => {});
      })
      .catch(() => s.vivo && aoFalhar?.());

    return () => {
      s.vivo = false;
      cancelAnimationFrame(s.quadro);
      observador.disconnect();
    };
  }, [url, aoFalhar]);

  // ---------- Arrastar para girar ----------
  const ponteiro = useRef(null);

  function apertar(evento) {
    const s = estado.current;
    if (!s?.modelo) return;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    ponteiro.current = { x: evento.clientX, y: evento.clientY, t: performance.now() };
    s.arrastando = true;
    s.velocidade = 0;
    s.inicio = 0; // pula a animação de entrada
  }

  function mover(evento) {
    const s = estado.current;
    const p = ponteiro.current;
    if (!s?.arrastando || !p) return;
    const agora = performance.now();
    const dx = evento.clientX - p.x;
    const dy = evento.clientY - p.y;
    s.yaw += dx * 0.011;
    s.pitch = Math.min(1.3, Math.max(-0.35, s.pitch + dy * 0.007));
    s.velocidade = (dx * 0.011) / Math.max((agora - p.t) / 1000, 0.008);
    ponteiro.current = { x: evento.clientX, y: evento.clientY, t: agora };
  }

  function soltar() {
    const s = estado.current;
    if (!s) return;
    s.arrastando = false;
    s.ultimoToque = performance.now();
    if (performance.now() - (ponteiro.current?.t || 0) > 80) s.velocidade = 0;
    ponteiro.current = null;
  }

  function zoom(fator) {
    const s = estado.current;
    if (s) s.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s.zoom * fator));
  }

  function alternarGiro() {
    const s = estado.current;
    if (!s) return;
    s.autoGiro = !s.autoGiro;
    s.ultimoToque = 0;
    setAutoGiro(s.autoGiro);
  }

  function recomecar() {
    const s = estado.current;
    if (!s?.modelo) return;
    s.yaw = -0.3;
    s.pitch = s.pitchBase;
    s.zoom = ZOOM_INICIAL;
    s.velocidade = 0;
    s.inicio = performance.now(); // repete o giro de entrada
  }

  function teclado(evento) {
    const passos = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] };
    const s = estado.current;
    if (passos[evento.key] && s) {
      evento.preventDefault();
      s.yaw += passos[evento.key][0];
      s.pitch = Math.min(1.3, Math.max(-0.35, s.pitch + passos[evento.key][1]));
      s.ultimoToque = performance.now();
    } else if (evento.key === "+") zoom(1.15);
    else if (evento.key === "-") zoom(1 / 1.15);
  }

  return (
    <div className={`visor-3d ${compacto ? "visor-3d-compacto" : ""} ${carregando ? "carregando" : ""}`}>
      <span className="visor-3d-chao" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        data-foto={foto}
        role="img"
        aria-label={`${nome} em 3D. Arraste ou use as setas para girar.`}
        tabIndex={0}
        onPointerDown={apertar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDoubleClick={recomecar}
        onKeyDown={teclado}
      />
      {carregando && <span className="visor-3d-aviso">Carregando 3D...</span>}

      {!carregando && (
        <div className="visor-3d-controles">
          <button type="button" onClick={alternarGiro} title={autoGiro ? "Parar de girar" : "Girar sozinho"}>
            {autoGiro ? <LuPause /> : <LuPlay />}
          </button>
          <button type="button" onClick={() => zoom(1.2)} title="Aproximar">
            <LuZoomIn />
          </button>
          <button type="button" onClick={() => zoom(1 / 1.2)} title="Afastar">
            <LuZoomOut />
          </button>
          <button type="button" onClick={recomecar} title="Ver de novo do começo">
            <LuRotate3D />
          </button>
        </div>
      )}
      {!carregando && !compacto && <span className="visor-3d-dica">Arraste para girar · 360°</span>}
    </div>
  );
}

export default Visor3D;
