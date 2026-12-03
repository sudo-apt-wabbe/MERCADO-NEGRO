import { useCallback, useEffect, useRef, useState } from "react";
import { LuBox, LuImagePlus, LuTrash2 } from "react-icons/lu";
import { API_URL, salvarProduto } from "../../shared/api";
import IconeCategoria from "../../shared/components/IconeCategoria";
import Visor3D from "../../shared/components/Visor3D";

// Mesmo limite do serializers.py do Django.
const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB
const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const TAMANHO_MAXIMO_3D = 25 * 1024 * 1024; // 25 MB
const ORIGEM_API = API_URL.replace(/\/api\/?$/, "");

// Transforma "modelos3d/arroz.glb" em endereço completo do Django.
function enderecoDoCaminho(caminho) {
  if (!caminho) return null;
  if (/^https?:\/\//.test(caminho)) return caminho;
  return `${ORIGEM_API}/${caminho.replace(/^\/+/, "")}`;
}

// Formulário de cadastro e edição.
// produto = null -> novo produto; produto = {...} -> editar.
function FormularioProduto({ token, produto, categorias, aoSalvar, aoCancelar }) {
  const editando = Boolean(produto);

  const [campos, setCampos] = useState({
    nome: produto?.nome || "",
    categoria: produto?.categoria || "",
    codigo_barras: produto?.codigo_barras || "",
    preco: produto?.preco ?? "",
    preco_promocional: produto?.preco_promocional ?? "",
    estoque: produto?.estoque ?? "",
    descricao: produto?.descricao || "",
    ativo: produto?.ativo ?? true,
  });

  // Imagem: arquivo novo escolhido e/ou pedido para remover a atual.
  const [arquivo, setArquivo] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [removerImagem, setRemoverImagem] = useState(false);

  // Modelo 3D: arquivo .glb enviado e/ou caminho de um modelo do projeto.
  const [arquivo3d, setArquivo3d] = useState(null);
  const [previa3d, setPrevia3d] = useState(null);
  const [remover3d, setRemover3d] = useState(false);
  const [caminho3d, setCaminho3d] = useState(produto?.modelo_3d || "");
  const [erro3d, setErro3d] = useState(false);
  const inputModelo = useRef(null);
  const falhou3d = useCallback(() => setErro3d(true), []);

  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const inputArquivo = useRef(null);

  useEffect(() => {
    if (!arquivo3d) {
      setPrevia3d(null);
      return;
    }
    const url = URL.createObjectURL(arquivo3d);
    setPrevia3d(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo3d]);

  function escolherModelo(evento) {
    const escolhido = evento.target.files[0];
    evento.target.value = "";
    if (!escolhido) return;
    if (!/\.(glb|gltf)$/i.test(escolhido.name)) {
      setErro("Escolha um modelo 3D .glb (exportado do Blender, Meshy, Tripo...).");
      return;
    }
    if (escolhido.size > TAMANHO_MAXIMO_3D) {
      setErro("O modelo 3D deve ter no máximo 25 MB.");
      return;
    }
    setErro("");
    setErro3d(false);
    setArquivo3d(escolhido);
    setRemover3d(false);
  }

  function tirarModelo() {
    setArquivo3d(null);
    setRemover3d(Boolean(produto?.arquivo_3d));
    setCaminho3d("");
    setErro3d(false);
  }

  const enviado3d = !remover3d && produto?.arquivo_3d ? produto.modelo_3d_url : null;
  const url3dAtual = previa3d || enviado3d || enderecoDoCaminho(caminho3d.trim());

  // Cria um endereço temporário para mostrar a imagem escolhida
  // antes de enviar, e libera a memória quando ela muda.
  useEffect(() => {
    if (!arquivo) {
      setPrevia(null);
      return;
    }

    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  function alterarCampo(evento) {
    const { name, value, type, checked } = evento.target;

    setCampos((anterior) => ({
      ...anterior,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function escolherArquivo(evento) {
    const escolhido = evento.target.files[0];
    evento.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!escolhido) return;

    if (!TIPOS_ACEITOS.includes(escolhido.type)) {
      setErro("Escolha uma imagem JPG, PNG, WEBP ou GIF.");
      return;
    }

    if (escolhido.size > TAMANHO_MAXIMO) {
      setErro("A imagem deve ter no máximo 2 MB.");
      return;
    }

    setErro("");
    setArquivo(escolhido);
    setRemoverImagem(false);
  }

  function tirarImagem() {
    setArquivo(null);
    // Só precisa avisar o Django se o produto já tinha imagem salva.
    setRemoverImagem(Boolean(produto?.imagem));
  }

  // Qual imagem mostrar na prévia.
  const imagemAtual = previa || (!removerImagem && produto?.imagem) || null;

  // Porcentagem da oferta, calculada enquanto a pessoa digita.
  const preco = Number(campos.preco);
  const promocional = Number(campos.preco_promocional);
  const temOferta = campos.preco_promocional !== "" && promocional > 0;
  const desconto =
    temOferta && preco > promocional ? Math.round((1 - promocional / preco) * 100) : 0;

  async function salvar(evento) {
    evento.preventDefault();
    setErro("");

    if (temOferta && promocional >= preco) {
      setErro("O preço da oferta deve ser menor que o preço normal.");
      return;
    }

    // FormData é como um formulário HTML: aceita texto E arquivos.
    const dados = new FormData();
    dados.append("nome", campos.nome.trim());
    dados.append("categoria", campos.categoria.trim());
    dados.append("codigo_barras", campos.codigo_barras.trim());
    dados.append("preco", campos.preco);
    // Vazio = sem oferta (o Django transforma em null).
    dados.append("preco_promocional", campos.preco_promocional);
    dados.append("estoque", campos.estoque);
    dados.append("descricao", campos.descricao);
    dados.append("ativo", campos.ativo ? "true" : "false");

    dados.append("modelo_3d", caminho3d.trim());
    if (arquivo3d) {
      dados.append("arquivo_3d", arquivo3d);
    } else if (remover3d) {
      dados.append("arquivo_3d", "");
    }

    if (arquivo) {
      dados.append("imagem", arquivo);
    } else if (removerImagem) {
      dados.append("imagem", ""); // vazio = apagar a imagem
    }

    setSalvando(true);

    try {
      const salvo = await salvarProduto(token, produto?.id, dados);
      aoSalvar(
        editando
          ? `"${salvo.nome}" foi atualizado.`
          : `"${salvo.nome}" foi cadastrado.`
      );
    } catch (erroSalvar) {
      setErro(erroSalvar.message);
      setSalvando(false);
    }
  }

  return (
    <>
      <div className="admin-titulo">
        <h1>{editando ? `Editar: ${produto.nome}` : "Novo produto"}</h1>
      </div>

      {erro && <div className="alerta alerta-erro">{erro}</div>}

      <form className="formulario-produto" onSubmit={salvar}>
        <section className="painel">
          <h2>Informações</h2>

          <div className="grade-campos">
            <div className="campo campo-largo">
              <label htmlFor="nome">Nome do produto</label>
              <input
                id="nome"
                name="nome"
                value={campos.nome}
                onChange={alterarCampo}
                maxLength={100}
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="categoria">Categoria</label>
              <input
                id="categoria"
                name="categoria"
                list="lista-categorias"
                value={campos.categoria}
                onChange={alterarCampo}
                maxLength={50}
                required
              />
              {/* Sugestões com as categorias que já existem */}
              <datalist id="lista-categorias">
                {categorias.map((nome) => (
                  <option key={nome} value={nome} />
                ))}
              </datalist>
            </div>

            <div className="campo">
              <label htmlFor="codigo_barras">Código de barras</label>
              <input
                id="codigo_barras"
                name="codigo_barras"
                value={campos.codigo_barras}
                onChange={alterarCampo}
                maxLength={13}
                placeholder="Opcional"
              />
            </div>

            <div className="campo campo-largo">
              <label htmlFor="descricao">Descrição</label>
              <textarea
                id="descricao"
                name="descricao"
                rows="4"
                value={campos.descricao}
                onChange={alterarCampo}
              />
            </div>
          </div>

          <h2>Preço e estoque</h2>

          <div className="grade-campos grade-tres">
            <div className="campo">
              <label htmlFor="preco">Preço normal (R$)</label>
              <input
                id="preco"
                name="preco"
                type="number"
                min="0"
                step="0.01"
                value={campos.preco}
                onChange={alterarCampo}
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="preco_promocional">Preço da oferta (R$)</label>
              <input
                id="preco_promocional"
                name="preco_promocional"
                type="number"
                min="0.01"
                step="0.01"
                value={campos.preco_promocional}
                onChange={alterarCampo}
                placeholder="Sem oferta"
              />
              <span className="campo-dica">
                {desconto > 0
                  ? `Desconto de ${desconto}% — aparece em "Ofertas" na loja.`
                  : "Deixe vazio para o produto não ficar em oferta."}
              </span>
            </div>

            <div className="campo">
              <label htmlFor="estoque">Estoque</label>
              <input
                id="estoque"
                name="estoque"
                type="number"
                min="0"
                step="1"
                value={campos.estoque}
                onChange={alterarCampo}
                required
              />
            </div>
          </div>

          <label className="filtro-check">
            <input
              type="checkbox"
              name="ativo"
              checked={campos.ativo}
              onChange={alterarCampo}
            />
            Produto ativo (aparece na loja)
          </label>
        </section>

        <section className="painel painel-imagem">
          <h2>Imagem</h2>

          <div className="previa-imagem">
            {imagemAtual ? (
              <img src={imagemAtual} alt="Prévia da imagem do produto" />
            ) : (
              <div className="previa-vazia">
                <IconeCategoria categoria={campos.categoria} size={72} />
                <p>Sem imagem. A loja mostra este ícone no lugar.</p>
              </div>
            )}
          </div>

          <input
            ref={inputArquivo}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={escolherArquivo}
            hidden
          />

          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => inputArquivo.current.click()}
          >
            <LuImagePlus /> {imagemAtual ? "Trocar imagem" : "Escolher imagem"}
          </button>

          {imagemAtual && (
            <button
              type="button"
              className="link link-icone link-vermelho"
              onClick={tirarImagem}
            >
              <LuTrash2 /> Remover imagem
            </button>
          )}

          <span className="campo-dica">JPG, PNG, WEBP ou GIF, até 2 MB.</span>

          <h2 className="titulo-3d">Modelo 3D</h2>

          <div className="previa-3d">
            {url3dAtual && !erro3d ? (
              <Visor3D key={url3dAtual} url={url3dAtual} nome={campos.nome || "Produto"} aoFalhar={falhou3d} compacto />
            ) : (
              <div className="previa-vazia">
                <LuBox size={56} />
                <p>
                  {erro3d
                    ? "Não consegui abrir este modelo. Confira o arquivo ou o caminho."
                    : "Sem modelo 3D. Na loja aparece a foto ou o ícone."}
                </p>
              </div>
            )}
          </div>

          <input
            ref={inputModelo}
            type="file"
            accept=".glb,.gltf,model/gltf-binary"
            onChange={escolherModelo}
            hidden
          />

          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => inputModelo.current.click()}
          >
            <LuBox /> {arquivo3d || enviado3d ? "Trocar arquivo .glb" : "Enviar arquivo .glb"}
          </button>

          <div className="campo">
            <label htmlFor="modelo_3d">ou caminho de um modelo do projeto</label>
            <input
              id="modelo_3d"
              value={caminho3d}
              onChange={(e) => {
                setCaminho3d(e.target.value);
                setErro3d(false);
              }}
              placeholder="modelos3d/arroz.glb"
              maxLength={300}
            />
          </div>

          {url3dAtual && (
            <button type="button" className="link link-icone link-vermelho" onClick={tirarModelo}>
              <LuTrash2 /> Remover modelo 3D
            </button>
          )}

          <span className="campo-dica">
            .glb até 25 MB (sem compressão Draco). Dá para gerar em sites de IA 3D, como
            Meshy ou Tripo, e exportar em .glb. O arquivo enviado tem prioridade sobre o caminho.
          </span>
        </section>

        <div className="formulario-acoes">
          <button className="botao botao-destaque" type="submit" disabled={salvando}>
            {salvando ? "Salvando..." : editando ? "Salvar alterações" : "Cadastrar produto"}
          </button>
          <button type="button" className="botao botao-contorno" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </>
  );
}

export default FormularioProduto;
