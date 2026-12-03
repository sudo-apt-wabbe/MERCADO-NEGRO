import { useState } from "react";
import { LuArrowLeft, LuShoppingBasket } from "react-icons/lu";
import { buscarEu, entrar } from "../../shared/api";
import { URL_LOJA } from "../../shared/links";
import { NOME_LOJA } from "../../shared/marca";

function AdminLogin({ aviso, aoEntrar }) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      const nome = usuario.trim();
      const dados = await entrar(nome, senha);

      // Só quem é da equipe (is_staff) entra no painel.
      const eu = await buscarEu(dados.access);

      if (!eu.is_staff) {
        throw new Error(
          "Esta conta é de cliente e não tem acesso ao painel. Use a loja para comprar."
        );
      }

      aoEntrar(dados.access, dados.refresh, nome);
    } catch (erroLogin) {
      setErro(erroLogin.message);
      setCarregando(false);
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login-cartao">
        <div className="admin-marca admin-marca-escura">
          <span className="admin-marca-icone">
            <LuShoppingBasket />
          </span>
          <div>
            {NOME_LOJA}
            <small>Painel do administrador</small>
          </div>
        </div>

        {aviso && <div className="alerta alerta-info">{aviso}</div>}
        {erro && <div className="alerta alerta-erro">{erro}</div>}

        <form onSubmit={enviar}>
          <div className="campo">
            <label htmlFor="usuario">Usuário</label>
            <input
              id="usuario"
              type="text"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button className="botao botao-destaque" type="submit" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar no painel"}
          </button>
        </form>

        <a className="admin-login-voltar" href={URL_LOJA}>
          <LuArrowLeft /> Voltar para a loja
        </a>
      </div>
    </div>
  );
}

export default AdminLogin;
