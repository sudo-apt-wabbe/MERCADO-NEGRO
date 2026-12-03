// Tema do site: "sistema" (segue o Windows/celular), "claro" ou "escuro".
// A escolha fica salva no navegador.

const CHAVE = "tema";

export const TEMAS = ["sistema", "claro", "escuro"];

export function lerTema() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    return TEMAS.includes(salvo) ? salvo : "sistema";
  } catch {
    return "sistema";
  }
}

// O CSS olha o atributo data-tema da tag <html>.
// Sem o atributo, vale o tema do sistema (prefers-color-scheme).
export function aplicarTema(tema) {
  if (tema === "sistema") {
    document.documentElement.removeAttribute("data-tema");
  } else {
    document.documentElement.setAttribute("data-tema", tema);
  }

  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // Navegação privada: o tema só não fica salvo.
  }
}
