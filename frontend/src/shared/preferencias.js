// Preferências da pessoa guardadas no navegador.

const CHAVE_ANIMACOES = "animacoes";

// Animações pesadas (rolagem suave, parallax, cursor, vidro com refração).
// Dá para desligar no rodapé, para PCs mais fracos.
export function animacoesLigadas() {
  try {
    return localStorage.getItem(CHAVE_ANIMACOES) !== "desligadas";
  } catch {
    return true;
  }
}

export function definirAnimacoes(ligadas) {
  try {
    if (ligadas) localStorage.removeItem(CHAVE_ANIMACOES);
    else localStorage.setItem(CHAVE_ANIMACOES, "desligadas");
  } catch {
    // Navegação privada: só não fica salvo.
  }
}
