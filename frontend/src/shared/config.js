import { useEffect, useState } from "react";
import { buscarConfig } from "./api";
import { FRETE, FRETE_GRATIS_ACIMA } from "./marca";

// Regras da loja que vêm do Django (GET /api/config/).
// Enquanto não chegam, usamos os valores padrão do marca.js.
let config = { frete: FRETE, freteGratisAcima: FRETE_GRATIS_ACIMA, parcelasMaximas: 6 };
let pedido = null;
const ouvintes = new Set();

function carregar() {
  pedido ||= buscarConfig()
    .then((dados) => {
      config = {
        frete: Number(dados.frete),
        freteGratisAcima: Number(dados.frete_gratis_acima),
        parcelasMaximas: dados.parcelas_maximas,
      };
      ouvintes.forEach((avisar) => avisar(config));
    })
    .catch(() => {
      pedido = null; // tenta de novo da próxima vez
    });
}

// Uso: const { frete, freteGratisAcima } = useConfig();
export function useConfig() {
  const [valor, setValor] = useState(config);

  useEffect(() => {
    ouvintes.add(setValor);
    carregar();
    return () => ouvintes.delete(setValor);
  }, []);

  return valor;
}

export function freteDe(subtotal, regras) {
  return subtotal >= regras.freteGratisAcima ? 0 : regras.frete;
}
