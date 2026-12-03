import { useState } from "react";
import { entrar, registrar } from "../../shared/api";

// Uma tela só para as duas coisas:
// modo "login" (entrar) e modo "cadastro" (criar conta).
function Conta({ modo, aviso, aoEntrar, aoTrocarModo }) {
  const [usuario, setUsuario] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const cadastrando = modo === "cadastro";

  async function enviar(evento) {
    evento.preventDefault();
    setErro("");

    if (cadastrando && senha !== confirmarSenha) {
      setErro("As senhas não são iguais.");
      return;
    }

    setCarregando(true);

    try {
      const nome = usuario.trim();

      if (cadastrando) {
        await registrar(nome, email.trim(), senha);
      }

      // Depois de cadastrar, já entra automaticamente.
      const dados = await entrar(nome, senha);
      aoEntrar(dados.access, dados.refresh, nome);
    } catch (erroConta) {
      setErro(erroConta.message);
      setCarregando(false);
    }
  }

  return (
    <main className="container">
      <div className="conta-cartao">
        <h1>
          {cadastrando
            ? "Crie sua conta no Mercado Negro"
            : "Entre na sua conta"}
        </h1>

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
              maxLength={150}
              required
            />
          </div>

          {cadastrando && (
            <div className="campo">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          )}

          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete={cadastrando ? "new-password" : "current-password"}
              required
            />
          </div>

          {cadastrando && (
            <div className="campo">
              <label htmlFor="confirmar-senha">Confirme a senha</label>
              <input
                id="confirmar-senha"
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                autoComplete="new-password"
                required
              />
              <span className="campo-dica">
                Use pelo menos 8 caracteres, misturando letras e números.
              </span>
            </div>
          )}

          <button className="botao botao-destaque" type="submit" disabled={carregando}>
            {carregando ? "Aguarde..." : cadastrando ? "Criar conta" : "Entrar"}
          </button>
        </form>

        <button
          type="button"
          className="botao botao-contorno conta-trocar"
          onClick={() => aoTrocarModo(cadastrando ? "login" : "cadastro")}
        >
          {cadastrando ? "Já tenho conta" : "Criar conta"}
        </button>
      </div>
    </main>
  );
}

export default Conta;
