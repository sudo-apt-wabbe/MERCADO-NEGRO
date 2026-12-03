import { useEffect, useState } from "react";
import {
  LuBadgePercent,
  LuBan,
  LuPackage,
  LuReceipt,
  LuTriangleAlert,
} from "react-icons/lu";
import { listarPedidos, listarProdutos } from "../../shared/api";

// Cartões com os números principais da loja.
// Cada número é o "count" de uma busca filtrada na API.
function Resumo({ token, atualizar }) {
  const [numeros, setNumeros] = useState(null);

  useEffect(() => {
    let cancelado = false;

    Promise.all([
      listarProdutos(token),
      listarProdutos(token, { oferta: true }),
      listarProdutos(token, { estoque: "baixo" }),
      listarProdutos(token, { estoque: "zerado" }),
      listarPedidos(token),
    ])
      .then(([todos, ofertas, baixo, zerado, pedidos]) => {
        if (cancelado) return;

        setNumeros({
          produtos: todos.count,
          ofertas: ofertas.count,
          baixo: baixo.count,
          zerado: zerado.count,
          pedidos: pedidos.count,
        });
      })
      .catch(() => {
        // Sem números: os cartões ficam com "—".
      });

    return () => {
      cancelado = true;
    };
  }, [token, atualizar]);

  const valor = (campo) => (numeros ? numeros[campo] : "—");

  const CARTOES = [
    { campo: "produtos", nome: "Produtos", Icone: LuPackage, cor: "" },
    { campo: "ofertas", nome: "Em oferta", Icone: LuBadgePercent, cor: "resumo-verde" },
    { campo: "baixo", nome: "Estoque baixo", Icone: LuTriangleAlert, cor: "resumo-laranja" },
    { campo: "zerado", nome: "Sem estoque", Icone: LuBan, cor: "resumo-vermelho" },
    { campo: "pedidos", nome: "Pedidos", Icone: LuReceipt, cor: "resumo-azul" },
  ];

  return (
    <section className="resumo">
      {CARTOES.map(({ campo, nome, Icone, cor }) => (
        <div className={`resumo-cartao ${cor}`} key={campo}>
          <div>
            <span>{nome}</span>
            <strong>{valor(campo)}</strong>
          </div>
          <Icone className="resumo-icone" aria-hidden="true" />
        </div>
      ))}
    </section>
  );
}

export default Resumo;
