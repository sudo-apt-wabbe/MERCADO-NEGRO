import {
  LuApple,
  LuBath,
  LuBeef,
  LuCandy,
  LuCarrot,
  LuCoffee,
  LuCookie,
  LuCroissant,
  LuCupSoda,
  LuDrumstick,
  LuEgg,
  LuFish,
  LuIceCreamCone,
  LuMilk,
  LuPawPrint,
  LuSandwich,
  LuShoppingBag,
  LuShoppingBasket,
  LuSnowflake,
  LuSprayCan,
  LuWheat,
  LuWine,
} from "react-icons/lu";

// Ícones gratuitos do pacote Lucide (via react-icons).
// Para uma categoria nova, adicione uma linha:
// [trecho do nome sem acento, Ícone].
const ICONES = [
  ["latic", LuMilk],
  ["leite", LuMilk],
  ["padaria", LuCroissant],
  ["biscoit", LuCookie],
  ["cerea", LuWheat],
  ["mercearia", LuShoppingBasket],
  ["bebida", LuCupSoda],
  ["adega", LuWine],
  ["horti", LuCarrot],
  ["fruta", LuApple],
  ["acougue", LuBeef],
  ["carne", LuBeef],
  ["frango", LuDrumstick],
  ["peixe", LuFish],
  ["frios", LuSandwich],
  ["ovo", LuEgg],
  ["cafe", LuCoffee],
  ["doce", LuCandy],
  ["sorvete", LuIceCreamCone],
  ["congelado", LuSnowflake],
  ["limpeza", LuSprayCan],
  ["higiene", LuBath],
  ["pet", LuPawPrint],
];

const PADRAO = [null, LuShoppingBag];

function procurar(categoria) {
  const texto = (categoria || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, ""); // remove os acentos

  return ICONES.find(([trecho]) => texto.includes(trecho)) || PADRAO;
}

// Uso: <IconeCategoria categoria="Padaria" size={40} />
// A cor vem do CSS (herda a cor do texto), assim combina com o tema.
function IconeCategoria({ categoria, ...props }) {
  const [, Icone] = procurar(categoria);
  return <Icone aria-hidden="true" {...props} />;
}

export default IconeCategoria;
