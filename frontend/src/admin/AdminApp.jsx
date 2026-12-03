import { useEffect, useState } from "react";
import {
  LuExternalLink,
  LuLogOut,
  LuPackage,
  LuPlus,
  LuReceipt,
  LuShoppingBasket,
} from "react-icons/lu";
import { URL_LOJA } from "../shared/links";
import { NOME_LOJA } from "../shared/marca";
import BotaoTema from "../shared/components/BotaoTema";
import { buscarCategorias, buscarEu, configurarSessao } from "../shared/api";
import AdminLogin from "./components/AdminLogin";
import FormularioProduto from "./components/FormularioProduto";
import ListaProdutos from "./components/ListaProdutos";
import Vendas from "./components/Vendas";

// O painel guarda o login separado da loja.
const CHAVE_TOKEN = "admin_accessToken";
const CHAVE_REFRESH = "admin_refreshToken";
const CHAVE_USUARIO = "admin_usuario";

function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(CHAVE_TOKEN) || "");
  const [usuario, setUsuario] = useState(() => sessionStorage.getItem(CHAVE_USUARIO) || "");
  const [avisoLogin, setAvisoLogin] = useState("");

  // Tela aberta: "produtos", "formulario" ou "vendas".
  const [tela, setTela] = useState("produtos");
  const [produtoEditando, setProdutoEditando] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const [categorias, setCategorias] = useState([]);

  function aoEntrar(novoToken, refreshToken, nomeUsuario) {
    sessionStorage.setItem(CHAVE_TOKEN, novoToken);
    sessionStorage.setItem(CHAVE_REFRESH, refreshToken);
    sessionStorage.setItem(CHAVE_USUARIO, nomeUsuario);
    setToken(novoToken);
    setUsuario(nomeUsuario);
    setAvisoLogin("");
    setTela("produtos");
  }

  function sair(aviso = "") {
    sessionStorage.removeItem(CHAVE_TOKEN);
    sessionStorage.removeItem(CHAVE_REFRESH);
    sessionStorage.removeItem(CHAVE_USUARIO);
    setToken("");
    setUsuario("");
    setAvisoLogin(aviso);
  }

  useEffect(() => {
    // O token vence em 30 min; a API renova sozinha com o refresh token.
    configurarSessao({
      obterRefresh: () => sessionStorage.getItem(CHAVE_REFRESH) || "",
      aoRenovar: (novo) => {
        sessionStorage.setItem(CHAVE_TOKEN, novo);
        setToken(novo);
      },
      aoExpirar: () => sair("Sua sessão expirou. Entre novamente."),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ao abrir o painel com um login salvo, confere se ainda é da equipe.
  useEffect(() => {
    if (!token) return;

    buscarEu(token)
      .then((dados) => {
        if (!dados.is_staff) sair("Esta conta não tem acesso ao painel.");
      })
      .catch(() => sair());

    buscarCategorias().then(setCategorias).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function irPara(novaTela) {
    setMensagem("");
    setProdutoEditando(null);
    setTela(novaTela);
    window.scrollTo({ top: 0 });
  }

  function editar(produto) {
    setMensagem("");
    setProdutoEditando(produto);
    setTela("formulario");
    window.scrollTo({ top: 0 });
  }

  function aoSalvar(texto) {
    setProdutoEditando(null);
    setTela("produtos");
    setMensagem(texto);
    buscarCategorias().then(setCategorias).catch(() => {});
    window.scrollTo({ top: 0 });
  }

  if (!token) {
    return <AdminLogin aviso={avisoLogin} aoEntrar={aoEntrar} />;
  }

  return (
    <div className="admin">
      <aside className="admin-menu">
        <div className="admin-marca">
          <span className="admin-marca-icone">
            <LuShoppingBasket />
          </span>
          <div>
            {NOME_LOJA}
            <small>Painel do administrador</small>
          </div>
        </div>

        <nav>
          <button
            type="button"
            className={tela === "produtos" ? "ativo" : ""}
            onClick={() => irPara("produtos")}
          >
            <LuPackage /> Produtos
          </button>
          <button
            type="button"
            className={tela === "formulario" && !produtoEditando ? "ativo" : ""}
            onClick={() => irPara("formulario")}
          >
            <LuPlus /> Novo produto
          </button>
          <button
            type="button"
            className={tela === "vendas" ? "ativo" : ""}
            onClick={() => irPara("vendas")}
          >
            <LuReceipt /> Vendas
          </button>
        </nav>

        <div className="admin-menu-rodape">
          <a href={URL_LOJA} target="_blank" rel="noreferrer">
            <LuExternalLink /> Ver a loja
          </a>
          <BotaoTema comTexto />
          <span>Logado como {usuario}</span>
          <button type="button" onClick={() => sair()}>
            <LuLogOut /> Sair
          </button>
        </div>
      </aside>

      <main className="admin-conteudo">
        {tela === "produtos" && (
          <ListaProdutos
            token={token}
            mensagemInicial={mensagem}
            aoNovo={() => irPara("formulario")}
            aoEditar={editar}
          />
        )}

        {tela === "formulario" && (
          <FormularioProduto
            // A "key" zera o formulário ao trocar de produto.
            key={produtoEditando ? produtoEditando.id : "novo"}
            token={token}
            produto={produtoEditando}
            categorias={categorias}
            aoSalvar={aoSalvar}
            aoCancelar={() => irPara("produtos")}
          />
        )}

        {tela === "vendas" && <Vendas token={token} />}
      </main>
    </div>
  );
}

export default AdminApp;
