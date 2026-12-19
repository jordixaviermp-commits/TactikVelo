#!/usr/bin/env python3
"""Validar un plan TV1 o compilar el campo de datos para Edge 850 en local."""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET


HEADER, ROW, CHECKSUM, MAX_ROWS = 15, 13, 3, 73


def validate(code):
    """Mantener la misma estructura y límites que decodeRacePlan y RacePlan.load."""
    size = len(code) - HEADER - CHECKSUM
    if not 2 * ROW <= size <= MAX_ROWS * ROW or size % ROW:
        raise ValueError("Longitud incorrecta. Vuelve a descargar el código TV1 completo.")
    if not re.fullmatch(r"TV1[CS][0-9A-Z]+", code):
        raise ValueError("Formato TV1 inválido. Usa el archivo .txt del plan.")
    checksum = 0
    for ch in code[:-CHECKSUM]:
        checksum = (checksum * 31 + ord(ch)) % 46656
    if checksum != int(code[-CHECKSUM:], 36):
        raise ValueError("El código TV1 no supera la comprobación de integridad.")
    if code[14] != '0' or int(code[4:9], 36) > 1800000 or int(code[9:14], 36) > 3600000:
        raise ValueError("Cabecera TV1 inválida.")
    prev = None
    for i in range(HEADER, len(code) - CHECKSUM, ROW):
        row = (int(code[i:i+4], 36), int(code[i+4:i+8], 36),
               int(code[i+8:i+11], 36), int(code[i+11:i+13], 36) - 1)
        if (row[3] > 1000 or (prev is None and row[:3] != (0, 0, 0)) or
                (prev and (row[0] <= prev[0] or row[1] < prev[1] + prev[2]))):
            raise ValueError(f"Control TV1 inválido en la posición {1 + (i - HEADER) // ROW}.")
        prev = row
    if prev[1] <= 0 or prev[2] != 0 or prev[3] != -1:
        raise ValueError("Meta TV1 inválida.")
    return code


def embed_plan(work, code):
    """Fijar un plan en la copia temporal, aunque el dispositivo conserve ajustes anteriores."""
    settings_file = work / 'resources/settings/settings.xml'
    tree = ET.parse(settings_file)
    props = tree.findall("./properties/property[@id='planCode']")
    source = work / 'source/RaceView.mc'
    view = source.read_text(encoding='utf-8')
    reader = 'Application.Properties.getValue("planCode")'
    if len(props) != 1 or view.count(reader) != 1:
        raise ValueError("No se pudo fijar el plan. Revisa planCode en los recursos y en RaceView.mc.")
    props[0].text = code
    # El campo con plan fijo ignora los ajustes editables. Evitar ofrecer ese control.
    settings = tree.find('./settings')
    if settings is not None:
        for setting in settings.findall("./setting[@propertyKey='@Properties.planCode']"):
            settings.remove(setting)
        if not len(settings):
            tree.getroot().remove(settings)
    tree.write(settings_file, encoding='utf-8')
    source.write_text(view.replace(reader, '"' + code + '"'), encoding='utf-8')


def build(args, code):
    root = Path(__file__).resolve().parent
    compiler = shutil.which(args.monkeyc) or shutil.which(str(Path(args.monkeyc).resolve()))
    if not compiler:
        raise ValueError("No se encuentra el compilador ejecutable. Revisa --monkeyc.")
    out = args.out.absolute()
    if out.suffix.lower() != '.prg' or not args.key.is_file():
        raise ValueError("Se necesita una salida .prg y una clave DER existente.")
    if out.exists() or out.is_symlink():
        raise ValueError("La salida ya existe. Utiliza otro nombre.")
    with tempfile.TemporaryDirectory(prefix="tv-race-") as temp:
        work = Path(temp)
        for name in ('manifest.xml', 'monkey.jungle'):
            shutil.copy2(root / name, work / name)
        for name in ('source', 'resources'):
            shutil.copytree(root / name, work / name)
        if code:
            embed_plan(work, code)
        prg = work / 'RaceDisplay.prg'
        subprocess.run([str(Path(compiler).absolute()), '-f', str(work / 'monkey.jungle'),
                        '-d', 'edge850', '-y', str(args.key.resolve()), '-o', str(prg),
                        '-r', '-w'], cwd=work, check=True)
        if not prg.is_file() or not prg.stat().st_size:
            raise ValueError("El compilador no generó un PRG válido.")
        out.parent.mkdir(parents=True, exist_ok=True)
        with prg.open('rb') as src, out.open('xb') as dest:
            shutil.copyfileobj(src, dest)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--code", type=Path, help="Archivo del plan TV1 (.txt). Sin él se compila el campo configurable.")
    parser.add_argument("--check-only", action="store_true", help="Comprobar el plan sin SDK ni clave de firma.")
    parser.add_argument("--monkeyc", help="Compilador oficial del SDK con Edge 850 instalado")
    parser.add_argument("--key", type=Path, help="Clave privada DER local del desarrollador")
    parser.add_argument("--out", type=Path, help="Archivo .prg de salida")
    args = parser.parse_args()
    if args.check_only and not args.code:
        parser.error("Indica el archivo .txt con --code para comprobar el plan.")
    if not args.check_only and not all((args.monkeyc, args.key, args.out)):
        parser.error("Para compilar se necesitan --monkeyc, --key y --out.")
    try:
        code = validate(args.code.read_text(encoding='utf-8-sig').strip()) if args.code else None
        if args.check_only:
            mode = "central" if code[3] == 'C' else "conservador"
            count = (len(code) - HEADER - CHECKSUM) // ROW
            end = code[-ROW-CHECKSUM:-CHECKSUM]
            print(f"TV{code[-CHECKSUM:]} · {mode} · {count} controles · {int(end[4:8], 36)} s")
            return
        build(args, code)
    except UnicodeError:
        parser.error("No se pudo leer el texto. Descarga el archivo .txt del plan.")
    except (OSError, ValueError, ET.ParseError) as error:
        parser.error(str(error))
    except subprocess.CalledProcessError as error:
        parser.error(f"Compilación fallida (código {error.returncode}). Revisa los mensajes del SDK "
                     "y comprueba que Edge 850 está instalado en SDK Manager.")


if __name__ == '__main__':
    main()
