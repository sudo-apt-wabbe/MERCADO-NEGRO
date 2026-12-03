// "npm run dev" do Mercado Negro.
//
// Liga as DUAS partes com um comando so:
//   1. o Django (backend) em http://127.0.0.1:8000  -> usando ../rodar.py
//   2. o Vite   (React)   em http://localhost:5173
//
// Nao precisa de pip nem de .bat: o Django vem do libs.zip.
// Para ligar so o Vite (sem Django), use:  npm run dev:vite

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pastaFrontend = join(dirname(fileURLToPath(import.meta.url)), "..");
const pastaProjeto = join(pastaFrontend, "..");
const noWindows = process.platform === "win32";

// Procura um Python 3.12+ (no PC do SENAI pode ser "python" ou "py").
function acharPython() {
  const candidatos = [
    // o venv do projeto, se existir
    [join(pastaProjeto, "venv", "Scripts", "python.exe"), []],
    [join(pastaProjeto, "venv", "bin", "python.exe"), []],
    [join(pastaProjeto, "venv", "bin", "python"), []],
    ["python", []],
    ["py", ["-3"]],
    ["python3", []],
  ];
  const teste = "import sys; print(sys.version_info >= (3, 12))";
  for (const [comando, extras] of candidatos) {
    if (comando.includes("venv") && !existsSync(comando)) continue;
    const r = spawnSync(comando, [...extras, "-c", teste], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim() === "True") return [comando, extras];
  }
  return null;
}

const filhos = [];

function encerrarTudo(codigo = 0) {
  for (const filho of filhos) {
    if (filho.exitCode === null) {
      if (noWindows) spawnSync("taskkill", ["/pid", String(filho.pid), "/T", "/F"]);
      else filho.kill("SIGINT");
    }
  }
  process.exit(codigo);
}
process.on("SIGINT", () => encerrarTudo(0));
process.on("SIGTERM", () => encerrarTudo(0));

// ---------- 1. Django ----------
const python = acharPython();
if (!python) {
  console.log("\n[AVISO] Nao achei Python 3.12 ou mais novo. Vou ligar SO o Vite.");
  console.log("O site abre, mas sem produtos (a API precisa do Django).\n");
} else {
  const [comando, extras] = python;
  console.log(`> Django: ${comando} rodar.py  (http://127.0.0.1:8000)`);
  const django = spawn(comando, [...extras, "rodar.py", "--sem-navegador"], {
    cwd: pastaProjeto,
    stdio: "inherit",
  });
  django.on("exit", (codigo) => {
    if (codigo) console.log(`\n[ERRO] O Django parou (codigo ${codigo}). Veja a mensagem acima.`);
  });
  filhos.push(django);
}

// ---------- 2. Vite ----------
const viteJs = join(pastaFrontend, "node_modules", "vite", "bin", "vite.js");
if (!existsSync(viteJs)) {
  console.log("\n[ERRO] Falta a pasta node_modules. Rode antes:  npm install");
  console.log("Se o npm estiver bloqueado na rede, copie a pasta frontend/node_modules");
  console.log("de outro PC (pendrive). Enquanto isso, a loja pronta abre em http://127.0.0.1:8000/\n");
  if (!python) process.exit(1);
} else {
  console.log("> Vite:   http://localhost:5173   (painel: http://localhost:5173/admin/)\n");
  const vite = spawn(process.execPath, [viteJs, "--open", "--host", ...process.argv.slice(2)], {
    cwd: pastaFrontend,
    stdio: "inherit",
  });
  vite.on("exit", (codigo) => encerrarTudo(codigo ?? 0));
  filhos.push(vite);
}
