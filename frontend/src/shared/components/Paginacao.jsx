import { ITENS_POR_PAGINA } from "../api";

function Paginacao({ pagina, total, aoMudar }) {
  const totalPaginas = Math.ceil(total / ITENS_POR_PAGINA);

  if (totalPaginas <= 1) return null;

  // Cria a lista [1, 2, 3, ...] até a última página.
  const paginas = Array.from({ length: totalPaginas }, (_, i) => i + 1);

  return (
    <nav className="paginacao" aria-label="Paginação">
      <button
        type="button"
        disabled={pagina === 1}
        onClick={() => aoMudar(pagina - 1)}
      >
        ‹ Anterior
      </button>

      {paginas.map((numero) => (
        <button
          key={numero}
          type="button"
          className={numero === pagina ? "pagina-atual" : ""}
          onClick={() => aoMudar(numero)}
        >
          {numero}
        </button>
      ))}

      <button
        type="button"
        disabled={pagina === totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Seguinte ›
      </button>
    </nav>
  );
}

export default Paginacao;
