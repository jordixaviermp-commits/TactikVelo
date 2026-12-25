# TactikVelo

Planificador táctico de rutas en bici: subes un .gpx o .fit y te dice a qué hora pasas por cada punto, con qué viento, temperatura y lluvia, qué subidas hay y qué comer y beber.

Es una web estática y funciona sin cuenta. Todo el cálculo se realiza en el navegador. La sincronización privada entre dispositivos es opcional; está desactivada hasta configurar y validar el servicio. Véase [Sincronización](docs/SINCRONIZACION.md).

## Identidad visual

Antes de cambiar una pantalla consulta [la guía visual](docs/SISTEMA-VISUAL.md). Las vistas conservan la navegación y utilizan la identidad del Planner. La demo se puede abrir en `docs/estilo/index.html`.

## Probarla en local
```
python3 -m http.server 8000
```
Abre http://localhost:8000/ y pulsa «Nueva ruta» y elige `ejemplo.gpx`.

## Pruebas
```
node --test tests/*.test.mjs
```

## Servicios externos (gratuitos)
Open-Meteo (previsión y altitud del terreno), OpenStreetMap (mapa) y Overpass (fuentes, superficie y nombres de puertos).

Notas de funcionamiento y decisiones tomadas: `docs/NOTAS.md`.

## Licencia

Código bajo licencia MIT (ver `LICENSE`). Las fuentes Inter, Saira y JetBrains Mono conservan sus propias licencias en `fonts/`.
