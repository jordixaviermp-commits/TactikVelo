# TactikVelo

Planificador táctico de rutas en bici: subes un .gpx o .fit y te dice a qué hora pasas por cada punto, con qué viento, temperatura y lluvia, qué subidas hay y qué comer y beber.

Es una web estática y funciona sin cuenta. Todo el cálculo se realiza en el navegador. La sincronización privada entre dispositivos es opcional; está desactivada hasta configurar y validar el servicio. Véase [Sincronización](docs/SINCRONIZACION.md).

## Diseño de la interfaz

Consulta la [guía visual de TactikVelo](docs/SISTEMA-VISUAL.md) antes de modificar una pestaña. Abre `docs/estilo/index.html` para recorrer la demo o ejecuta `node tools/demo-estilo.mjs` para obtener un único HTML sin conexión. La demo utiliza datos de ejemplo y está separada de la web de uso diario.

## Probarla en local
```
python3 -m http.server 8000
```
Abre http://localhost:8000/ y pulsa «Probar con una ruta de ejemplo».

## Pruebas
```
node --test tests/*.test.mjs
```

## Servicios externos (gratuitos)
Open-Meteo (previsión y altitud del terreno), OpenStreetMap (mapa) y Overpass (fuentes, superficie y nombres de puertos).

Notas de funcionamiento y decisiones tomadas: `docs/NOTAS.md`.

## Licencia

Código bajo licencia MIT (ver `LICENSE`). Las fuentes Inter, Saira y JetBrains Mono conservan sus propias licencias en `fonts/`.
