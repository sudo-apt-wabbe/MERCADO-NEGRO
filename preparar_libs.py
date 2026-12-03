"""
Deixa o Django funcionar SEM "pip install" (bom para o PC do SENAI).

As bibliotecas do projeto (Django, DRF, JWT, CORS, filtros) estao
dentro do arquivo libs.zip. Na primeira vez, este arquivo extrai o zip
para a pasta .libs/ e coloca essa pasta no caminho do Python.

Se a pasta .libs/ ja existe e o zip nao mudou, nao faz nada.
"""

import os
import sys
import zipfile

PASTA_PROJETO = os.path.dirname(os.path.abspath(__file__))
ZIP_LIBS = os.path.join(PASTA_PROJETO, "libs.zip")
PASTA_LIBS = os.path.join(PASTA_PROJETO, ".libs")
CARIMBO = os.path.join(PASTA_LIBS, "versao_do_zip.txt")


def _versao_do_zip():
    info = os.stat(ZIP_LIBS)
    return f"{info.st_size}-{int(info.st_mtime)}"


def preparar():
    if not os.path.exists(ZIP_LIBS):
        return  # sem zip: usa o que estiver instalado (venv / pip)

    versao = _versao_do_zip()
    ja_extraido = False
    if os.path.exists(CARIMBO):
        with open(CARIMBO, encoding="utf-8") as arquivo:
            ja_extraido = arquivo.read().strip() == versao

    if not ja_extraido:
        print("Preparando as bibliotecas do Django (so na primeira vez)...")
        with zipfile.ZipFile(ZIP_LIBS) as zip_libs:
            zip_libs.extractall(PASTA_LIBS)
        with open(CARIMBO, "w", encoding="utf-8") as arquivo:
            arquivo.write(versao)

    if PASTA_LIBS not in sys.path:
        sys.path.insert(0, PASTA_LIBS)


def checar_python():
    if sys.version_info < (3, 12):
        versao = ".".join(map(str, sys.version_info[:3]))
        print()
        print(f"[ERRO] Este Python e o {versao}. O Django 6 precisa do 3.12 ou mais novo.")
        print("No VS Code: Ctrl+Shift+P > 'Python: Select Interpreter' e escolha um 3.12+.")
        print("Ou rode com:  py -3.13 rodar.py   (se o 'py' existir no PC)")
        sys.exit(1)
