#!/usr/bin/env python3
"""Compilar un PRG para Edge 850 con un código TV1 incrustado, sin servicio externo."""
import argparse
import pathlib
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET


def validate(code):
    if not re.fullmatch(r"TV1[CS][0-9A-Z]+", code) or not 44 <= len(code) <= 967 or (len(code)-18)%13:
        raise ValueError("El código TV1 está incompleto")
    checksum = 0
    for ch in code[:-3]:
        checksum = (checksum*31+ord(ch))%46656
    if checksum != int(code[-3:],36):
        raise ValueError("El código TV1 no supera la comprobación de integridad")
    if code[14] != '0' or int(code[4:9],36)>1800000 or int(code[9:14],36)>3600000:
        raise ValueError("Cabecera TV1 inválida")
    prev=None
    for i in range(15,len(code)-3,13):
        row=[int(code[i:i+4],36),int(code[i+4:i+8],36),int(code[i+8:i+11],36),int(code[i+11:i+13],36)-1]
        if row[3]>1000 or (prev is None and row[:3]!=[0,0,0]) or (prev and (row[0]<=prev[0] or row[1]<prev[1]+prev[2])):
            raise ValueError("Controles TV1 inválidos")
        prev=row
    if prev[1]<=0 or prev[2]!=0 or prev[3]!=-1:
        raise ValueError("Meta TV1 inválida")
    return code


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--code",type=pathlib.Path,help="Código .txt generado por TactikVelo; sin él se compila el campo configurable")
    parser.add_argument("--monkeyc",required=True,help="Ruta al compilador oficial del SDK con Edge 850 instalado")
    parser.add_argument("--key",required=True,type=pathlib.Path,help="Clave privada DER local del desarrollador")
    parser.add_argument("--out",required=True,type=pathlib.Path,help="Archivo .prg de salida")
    args=parser.parse_args()
    root=pathlib.Path(__file__).resolve().parent
    compiler=shutil.which(args.monkeyc) or str(pathlib.Path(args.monkeyc).resolve())
    out=args.out.resolve()
    if out.suffix.lower()!='.prg' or not args.key.is_file():
        parser.error("Se necesita una salida .prg y una clave DER existente")
    code=validate(args.code.read_text(encoding='utf-8').strip()) if args.code else None
    if out.exists(): parser.error("La salida ya existe; utiliza otro nombre")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="tv-race-") as temp:
        work=pathlib.Path(temp)
        for name in ('manifest.xml','monkey.jungle'): shutil.copy2(root/name,work/name)
        for name in ('source','resources'): shutil.copytree(root/name,work/name)
        if code:
            # Incrustar una constante en el recurso y usarla si los ajustes están vacíos.
            # La aplicación recompilada sigue teniendo el mismo ID de Connect IQ.
            f=work/'resources/settings/settings.xml'
            tree=ET.parse(f); tree.find('.//property').text=code; tree.write(f,encoding='utf-8')
            # Un .SET anterior podría mantener un valor distinto del nuevo default.
            # En la variante fijada se usa exclusivamente esta constante y no el .SET.
            source=work/'source/RaceView.mc'
            source.write_text(source.read_text().replace('Application.Properties.getValue("planCode")','"'+code+'"'),encoding='utf-8')
        build=work/'RaceDisplay.prg'
        subprocess.run([compiler,'-f',str(work/'monkey.jungle'),'-d','edge850','-y',str(args.key.resolve()),'-o',str(build),'-r','-w'],cwd=work,check=True)
        if not build.is_file(): raise RuntimeError('El compilador no generó el archivo PRG')
        shutil.copy2(build,out)
    print(out)

if __name__=='__main__': main()
