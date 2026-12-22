#!/usr/bin/env python3
"""Validar un plan TV1 o compilar el campo de datos para un Garmin seleccionado en local."""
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


def validate_work(display, i, end, distance):
    """Verificar K1 de TD1/TD2 y devolver el inicio de los avisos."""
    if i+23 > end or display[i:i+2] != 'K1':
        raise ValueError('Cabecera del trabajo K1 inválida.')
    mode = int(display[i+2], 36)
    first, every = (int(display[i+n:i+n+3], 36) for n in (3, 6))
    times = [int(display[i+n:i+n+2], 36) for n in (9, 11, 13)]
    count, budget = int(display[i+15:i+17], 36), int(display[i+17:i+21], 36)
    size = int(display[i+21:i+23], 36)
    i += 23
    if (mode > 2 or not 1 <= first <= 3000 or not 1 <= every <= 3000 or
            not all(1 <= t <= 180 for t in times) or count > 160 or (mode == 0 and count) or
            budget > 99999 or not 2 <= size <= 40 or i+size*8 > end):
        raise ValueError('Estrategia de trabajo o ingestas K1 inválida.')
    previous, last_kj = -1, 0
    for j in range(size):
        d, kj = int(display[i:i+4], 36), int(display[i+4:i+8], 36)
        if d <= previous or kj < last_kj or (j == 0 and (d or kj)):
            raise ValueError('Curva de trabajo K1 inválida.')
        previous, last_kj = d, kj
        i += 8
    if previous != distance:
        raise ValueError('La curva K1 no termina en la meta del plan.')
    return i


POSITION_STEPS = (1, 5, 10, 25, 50)


def position_step(char):
    if char not in '01234':
        raise ValueError('Resolución v55 inválida.')
    return POSITION_STEPS[int(char)]


def read_delta(display, i, end):
    number, factor = 0, 1
    for k in range(5):
        if i >= end:
            break
        digit = int(display[i], 36)
        i += 1
        number += (digit % 18) * factor
        if digit < 18:
            if k and digit == 0:
                break
            return number, i
        factor *= 18
    raise ValueError('Posición compacta v55 inválida.')


def expand_position(units, step, distance):
    if units > (distance + step - 1) // step:
        raise ValueError('Posición compacta fuera del recorrido.')
    return min(distance, units * step)


def validate_display(display, code):
    """Verificar los mismos códigos de pantalla que el lector del dispositivo."""
    if not code or not 13 <= len(display) <= 837 or not re.fullmatch(r"TD[123][A-Z0-9]{3}[0-8]{2}[DL][012][A-Z0-9]*", display):
        raise ValueError("Configuración de pantalla inválida; hace falta su plan TV1.")
    if display[3:6] != code[-3:] or (display[6] != '0' and display[6] == display[7]):
        raise ValueError("Configuración de otro plan o campos repetidos.")
    checksum = 0
    for char in display[:-3]:
        checksum = (checksum * 31 + ord(char)) % 46656
    if checksum != int(display[-3:], 36):
        raise ValueError("Configuración de pantalla dañada.")
    i, end = (34 if display[9] == '1' else 10), len(display) - 3
    distance = int(code[-ROW-CHECKSUM:-ROW-CHECKSUM+4], 36)
    last, seen = -1, set()
    version = display[:3]
    if display[9] == '2':
        length = int(display[10:12], 36)
        if version == 'TD3' or not 25 <= length <= 192:
            raise ValueError("Resolución de perfil inválida.")
        i = 12 + length
    if i > end:
        raise ValueError("Perfil incompleto.")
    if i < end and display[i] == 'M':
        band = display[i+1:i+4]
        if version == 'TD3' or i+4 > end or len(set(band)) != 3 or any(c not in '01234567' for c in band):
            raise ValueError('Banda de mapa inválida.')
        i += 4
    compact_view, tops = False, []
    if i < end and display[i] == 'V':
        if version == 'TD3' or i+4 > end or display[i+1] not in '123456':
            raise ValueError('Vista inválida.')
        compact_view = display[i+1] in '456'
        last_top = 0
        if compact_view:
            if i+5 > end:
                raise ValueError('Subidas compactas incompletas.')
            step = position_step(display[i+2])
            size = int(display[i+3:i+5], 36)
            i += 5
            if size < 1 or i+size*2 > end:
                raise ValueError('Subidas compactas v55 inválidas.')
            previous = 0
            for _ in range(size):
                gap, i = read_delta(display, i, end)
                length, i = read_delta(display, i, end)
                a, b = previous+gap, previous+gap+length
                start = expand_position(a, step, distance)
                top = expand_position(b, step, distance)
                if start < last_top or top <= start:
                    raise ValueError('Subida compacta inválida.')
                tops.append(top)
                last_top, previous = top, b
        else:
            size = int(display[i+2:i+4], 36)
            i += 4
            if size > 40 or i+size*8 > end:
                raise ValueError('Longitud de subidas v54 inválida.')
            for _ in range(size):
                start, top = int(display[i:i+4], 36), int(display[i+4:i+8], 36)
                if start < last_top or top <= start or top > distance:
                    raise ValueError('Subida v54 inválida.')
                tops.append(top)
                last_top = top
                i += 8
    dynamic, portions = None, None
    if version != 'TD3' and i < end and display[i] == 'K':
        first = i
        i = validate_work(display, i, end, distance)
        if display[first+2] != '0':
            dynamic = int(display[first+15:first+17], 36)
    if version != 'TD3' and i < end and display[i] == 'N':
        if i+4 > end:
            raise ValueError('Falta la cabecera de tomas.')
        portions, size = int(display[i+1:i+3], 36), int(display[i+3], 36)
        i += 4
        index = i + 3*(size or portions)
        finish = index + (portions if size else 0)
        if not 1 <= portions <= 160 or size > portions or finish > end:
            raise ValueError('Longitud de tomas v62 inválida.')
        if any(display[j] not in '12345' for j in range(i, index, 3)):
            raise ValueError('Tipo de toma inválido.')
        if any(int(c, 36) >= size for c in display[index:finish]):
            raise ValueError('Referencia de toma inválida.')
        i = finish
    kinds = ('F', 'D', 'R') if version == 'TD3' else ('F', 'W', 'Q', 'H', 'S', 'R', 'P', 'X')
    while i < end and display[i] in kinds:
        if i+5 > end or len(seen) >= 160:
            raise ValueError("Longitud incorrecta de los avisos.")
        kind, d = display[i], int(display[i+1:i+5], 36)
        # R, P y X son estados mutuamente excluyentes en el mismo metro.
        key = ('R' if kind in ('R', 'P', 'X') else kind, d)
        if not last <= d < distance or key in seen:
            raise ValueError("Punto de pantalla inválido.")
        seen.add(key)
        last = d
        i += 5
    if portions is not None:
        fixed = sum(1 for kind, _ in seen if kind == 'F')
        if (dynamic is not None and (fixed or portions != dynamic)) or (dynamic is None and portions != fixed):
            raise ValueError('Las tomas no coinciden con los avisos.')
    if version == 'TD2' or (version == 'TD3' and i < end):
        tags = ('B',) if version == 'TD3' else ('A', 'B')
        if i+3 > end or display[i] not in tags:
            raise ValueError(f"Sección de terreno {version} inválida.")
        adaptive = display[i] == 'B'
        n = int(display[i+1:i+3], 36) if adaptive else 24
        i += 3 if adaptive else 1
        if not 2 <= n <= 56 or i + n*(8 if adaptive else 4) + 1 > end:
            raise ValueError(f"Longitud incorrecta de terreno {version}.")
        last_d = last_gain = -1
        for j in range(n):
            if adaptive:
                d = int(display[i:i+4], 36)
                if d <= last_d or (j == 0 and d != 0) or (j == n-1 and d != distance):
                    raise ValueError(f"Distancia {version} inválida.")
                i += 4
                last_d = d
            gain = int(display[i:i+4], 36)
            if gain < last_gain or (j == 0 and gain != 0):
                raise ValueError(f"Desnivel {version} inválido.")
            last_gain = gain
            i += 4
        if display[i] == 'G':
            if version == 'TD3' or not compact_view or not tops or i+1 != end:
                raise ValueError('Cimas compartidas v55 inválidas.')
            i += 1
        elif display[i] == 'E':
            if version == 'TD3' or i+4 > end:
                raise ValueError('Cimas compactas incompletas.')
            step = position_step(display[i+1])
            count = int(display[i+2:i+4], 36)
            i += 4
            if count < 1 or i+count > end:
                raise ValueError('Cimas compactas v55 inválidas.')
            units, last = 0, 0
            for _ in range(count):
                delta, i = read_delta(display, i, end)
                units += delta
                d = expand_position(units, step, distance)
                if not last < d <= distance:
                    raise ValueError('Cima compacta inválida.')
                last = d
        else:
            if i+3 > end:
                raise ValueError('Longitud de cimas inválida.')
            count = int(display[i+1:i+3], 36)
            if display[i] != 'C' or count > 160 or i+3+count*4 != end:
                raise ValueError(f"Número de cimas {version} inválido.")
            i += 3
            last = 0
            for _ in range(count):
                d = int(display[i:i+4], 36)
                if not last < d <= distance:
                    raise ValueError(f"Cima {version} inválida.")
                last = d
                i += 4

    if i != end:
        raise ValueError("Longitud de configuración inválida.")
    return display


def embed_display(work, display):
    settings_file = work / 'resources/settings/settings.xml'
    tree = ET.parse(settings_file)
    prop = tree.find("./properties/property[@id='displayCode']")
    source = work / 'source/RaceView.mc'
    view = source.read_text(encoding='utf-8')
    reader = 'Application.Properties.getValue("displayCode")'
    if prop is None or view.count(reader) != 1:
        raise ValueError("No se pudo fijar la configuración de pantalla.")
    prop.text = display
    settings = tree.find('./settings')
    if settings is not None:
        for setting in settings.findall("./setting[@propertyKey='@Properties.displayCode']"):
            settings.remove(setting)
        if not len(settings):
            tree.getroot().remove(settings)
    tree.write(settings_file, encoding='utf-8')
    source.write_text(view.replace(reader, '"' + display + '"'), encoding='utf-8')


def embed_replay(work, mode, scenario, speed):
    """Fijar la prueba solo en la copia USB si el cliente no muestra los ajustes."""
    xml = work / 'resources/settings/settings.xml'
    tree = ET.parse(xml)
    source = work / 'source/RaceView.mc'
    text = source.read_text(encoding='utf-8')
    overrides = {'raceMode': {'simulation': 1, 'demo': 2}[mode],
                 'raceScenario': {'on-time': 0, 'ahead': 1, 'behind': 2}[scenario],
                 'replaySpeed': speed}
    settings = tree.find('./settings')
    for key, value in overrides.items():
        reader = f'Application.Properties.getValue("{key}")'
        prop = tree.find(f"./properties/property[@id='{key}']")
        setting = settings.find(f"./setting[@propertyKey='@Properties.{key}']")
        if text.count(reader) != 1 or prop is None or setting is None:
            raise ValueError(f"No se pudo fijar el ajuste de prueba {key}.")
        text = text.replace(reader, str(value))
        prop.text = str(value)
        settings.remove(setting)
    if not len(settings):
        tree.getroot().remove(settings)
    tree.write(xml, encoding='utf-8')
    source.write_text(text, encoding='utf-8')


def build(args, code, display=None):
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
        for name in ('source', 'resources', 'classic', 'source850', 'assets850'):
            shutil.copytree(root / name, work / name)
        if code:
            embed_plan(work, code)
        if display:
            embed_display(work, display)
        if args.mode:
            embed_replay(work, args.mode, args.scenario or 'on-time', args.speed or 60)
        prg = work / 'RaceDisplay.prg'
        subprocess.run([str(Path(compiler).absolute()), '-f', str(work / 'monkey.jungle'),
                        '-d', args.device, '-y', str(args.key.resolve()), '-o', str(prg),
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
    parser.add_argument("--display", type=Path, help="Archivo de configuración TD1, TD2 o TD3 del mismo plan (opcional).")
    parser.add_argument("--mode", choices=['simulation', 'demo'], help="Fija el modo de prueba en una copia USB. Omitir para usar los ajustes de Connect IQ.")
    parser.add_argument("--scenario", choices=['on-time', 'ahead', 'behind'], help="Escenario fijo para --mode.")
    parser.add_argument("--speed", type=int, choices=[10, 30, 60, 120], help="Velocidad fija para --mode.")
    parser.add_argument("--check-only", action="store_true", help="Comprobar el plan sin SDK ni clave de firma.")
    manifest = ET.parse(Path(__file__).resolve().with_name("manifest.xml"))
    devices = [p.attrib["id"] for p in manifest.findall(".//{http://www.garmin.com/xml/connectiq}product")]
    parser.add_argument("--device", choices=devices, help="Modelo Garmin de destino (obligatorio para compilar).")
    parser.add_argument("--monkeyc", help="Compilador oficial del SDK con el modelo seleccionado instalado")
    parser.add_argument("--key", type=Path, help="Clave privada DER local del desarrollador")
    parser.add_argument("--out", type=Path, help="Archivo .prg de salida")
    args = parser.parse_args()
    if not args.mode and (args.scenario or args.speed):
        parser.error("--scenario y --speed requieren --mode.")
    if args.mode == 'simulation' and not args.code:
        parser.error("Para fijar la simulación por USB indica un plan TV1 con --code.")
    if args.mode == 'demo' and (args.code or args.display):
        parser.error("La demostración USB usa su plan integrado. Omite --code y --display.")
    if args.mode and args.check_only:
        parser.error("--mode solo se utiliza al compilar para USB.")
    if args.check_only and not args.code:
        parser.error("Indica el archivo .txt con --code para comprobar el plan.")
    if not args.check_only and not all((args.device, args.monkeyc, args.key, args.out)):
        parser.error("Para compilar se necesitan --device, --monkeyc, --key y --out.")
    try:
        code = validate(args.code.read_text(encoding='utf-8-sig').strip()) if args.code else None
        display = validate_display(args.display.read_text(encoding="utf-8-sig").strip(), code) if args.display else None
        if args.check_only:
            mode = "central" if code[3] == 'C' else "conservador"
            count = (len(code) - HEADER - CHECKSUM) // ROW
            end = code[-ROW-CHECKSUM:-CHECKSUM]
            print(f"TV{code[-CHECKSUM:]} · {mode} · {count} controles · {int(end[4:8], 36)} s")
            return
        build(args, code, display)
    except UnicodeError:
        parser.error("No se pudo leer el texto. Descarga el archivo .txt del plan.")
    except (OSError, ValueError, ET.ParseError) as error:
        parser.error(str(error))
    except subprocess.CalledProcessError as error:
        parser.error(f"Compilación fallida (código {error.returncode}). Revisa los mensajes del SDK "
                     f"y comprueba que {args.device} está instalado en SDK Manager.")


if __name__ == '__main__':
    main()
