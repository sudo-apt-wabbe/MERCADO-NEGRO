"""
Liga o backend do Mercado Negro com UM comando, sem pip e sem .bat:

    python rodar.py

1. Prepara as bibliotecas do libs.zip (Django etc.).
2. Atualiza o banco (migrate).
3. Liga o servidor em http://127.0.0.1:8000
   - a loja pronta (pasta site) abre em http://127.0.0.1:8000/
   - a API fica em http://127.0.0.1:8000/api/

O "npm run dev" (na pasta frontend) ja chama este arquivo sozinho.
Use --sem-navegador para nao abrir o navegador.
"""

import os
import socket
import sys
import threading
import webbrowser

import preparar_libs

ENDERECO = "127.0.0.1:8000"
PORTA = 8000


def ip_na_rede():
    """IP deste PC na rede Wi-Fi (para abrir no celular)."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))  # não envia nada, só escolhe a placa de rede
            return s.getsockname()[0]
    except OSError:
        return None


def main():
    preparar_libs.checar_python()
    preparar_libs.preparar()

    os.chdir(preparar_libs.PASTA_PROJETO)
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    from django.core.management import execute_from_command_line

    # O runserver reinicia o arquivo quando o codigo muda.
    # Isso so precisa acontecer uma vez (no processo principal).
    processo_principal = os.environ.get("RUN_MAIN") != "true"

    if processo_principal:
        execute_from_command_line(["manage.py", "migrate", "--noinput", "-v", "0"])
        print("Banco de dados em dia.")
        ip = ip_na_rede()
        print()
        print("=" * 60)
        print(f"  Loja neste PC:   http://127.0.0.1:{PORTA}/")
        if ip and not ip.startswith("127."):
            print(f"  NO CELULAR:      http://{ip}:{PORTA}/")
            print("  (o celular precisa estar no mesmo Wi-Fi deste PC)")
        print("=" * 60)
        print()

        if "--sem-navegador" not in sys.argv:
            threading.Timer(
                2.5, lambda: webbrowser.open(f"http://{ENDERECO}/")
            ).start()

    # 0.0.0.0 = aceita conexões do próprio PC e dos aparelhos da rede (celular)
    execute_from_command_line(["manage.py", "runserver", f"0.0.0.0:{PORTA}"])


if __name__ == "__main__":
    main()
