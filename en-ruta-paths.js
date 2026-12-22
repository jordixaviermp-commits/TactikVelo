// Contexto parcial de OpenStreetMap reutilizado de las consultas de firme.
// No pide teselas, no calcula itinerarios y no almacena posiciones del GPS.
import { surfaceClass } from './logic.js';

const DB = 'tv-en-ruta-caminos-v1', TABLE = 'tramos';
const MAX_CHUNKS = 64, MAX_LINES = 640, MAX_POINTS = 6000, MAX_CHARS = 162000;
const classes = new Set(['carretera', 'pista', 'sendero']);
const validKey = key => typeof key === 'string' && key.length > 0 && key.length <= 160;
const valid = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) &&
  Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const round = n => Math.round(n * 1e5) / 1e5;

/** Descarta puntos intermedios que distan menos de un metro de la recta.
 * Evita atajos en horquillas comprobando también que B esté entre A y C. */
function straight([a,b], [c,d], [e,f]) {
  const scale = Math.cos(c * Math.PI / 180);
  const x = (f-b) * scale, y = e-a, u = (d-b) * scale, v = c-a;
  const len2 = x*x + y*y, along = x*u + y*v;
  return along > 0 && along < len2 && (x*v-y*u)**2 <= len2 / 111195**2;
}

/** Conserva solo la clase y las coordenadas públicas de caminos de Overpass. */
export function pathSketch(elements) {
  const result = [];
  if (!Array.isArray(elements)) return result;
  let points = 0, scanned = 0;
  for (const way of elements) {
    if (result.length >= MAX_LINES || points >= MAX_POINTS || scanned >= 80000) break;
    const tags = way?.tags;
    if ((way?.type && way.type !== 'way') || typeof tags?.highway !== 'string' ||
        !tags.highway || !Array.isArray(way.geometry) ||
        ['construction','proposed','abandoned','razed'].includes(tags.highway)) continue;
    const cls = surfaceClass({highway:tags.highway, tracktype:tags.tracktype,
      surface:typeof tags.surface === 'string' ? tags.surface : ''});
    let coords = [];
    function flush() {
      if (coords.length >= 2 && result.length < MAX_LINES) {
        result.push({cls,coords});
        points += coords.length;
      }
      coords = [];
    }
    for (const node of way.geometry) {
      if (++scanned > 80000 || result.length >= MAX_LINES || points + coords.length >= MAX_POINTS) break;
      // Una interrupción en los datos no debe crear una conexión inventada.
      if (!valid(node?.lat,node?.lon)) { flush(); continue; }
      const p = [round(node.lat),round(node.lon)], last = coords.at(-1);
      if (last && last[0] === p[0] && last[1] === p[1]) continue;
      if (coords.length >= 2 && straight(coords.at(-2),last,p)) coords.pop();
      coords.push(p);
      if (coords.length === 256) { flush(); coords.push(p); }
    }
    flush();
  }
  return result;
}

// El almacén y sus límites son independientes de las rutas y de Analytics.
// Cada operación cierra su conexión. Un fallo de cuota o de permisos no
// interrumpe el Planner ni impide mostrar el GPX.
async function transaction(mode, run, fallback) {
  let db;
  try {
    db = await new Promise((resolve,reject) => {
      const open = indexedDB.open(DB, 1);
      let blocked = false;
      open.onupgradeneeded = () => {
        const s = open.result.createObjectStore(TABLE,{keyPath:['key','d0','d1']});
        s.createIndex('ruta','key');
        s.createIndex('fecha','at');
      };
      open.onblocked = () => { blocked = true; reject(); };
      open.onerror = () => reject();
      open.onsuccess = () => blocked ? open.result.close() : resolve(open.result);
    });
    return await new Promise((resolve,reject) => {
      const tx = db.transaction(TABLE,mode);
      tx.onerror = tx.onabort = () => reject();
      const value = run(tx.objectStore(TABLE));
      tx.oncomplete = () => resolve(value);
    });
  } catch { return fallback; }
  finally { db?.close(); }
}

// Se reconstruyen los campos permitidos antes de guardar. Ninguna etiqueta,
// nombre de vía o propiedad extra llega a la caché.
function checked(sketch) {
  if (!Array.isArray(sketch) || !sketch.length || sketch.length > MAX_LINES) return null;
  let count = 0;
  const result = [];
  for (const line of sketch) {
    if (!classes.has(line?.cls) || !Array.isArray(line.coords) ||
        line.coords.length < 2 || line.coords.length > 256) return null;
    count += line.coords.length;
    if (count > MAX_POINTS) return null;
    const coords = [];
    for (const p of line.coords) {
      if (!Array.isArray(p) || !valid(p[0],p[1])) return null;
      coords.push([round(p[0]),round(p[1])]);
    }
    result.push({cls:line.cls,coords});
  }
  return result;
}

export async function savePaths(key,d0,d1,sketch) {
  if (!validKey(key) || !Number.isFinite(d0) || !Number.isFinite(d1) || d0 < 0 || d0 >= d1) return false;
  const lines = checked(sketch);
  if (!lines) return false;
  const data = JSON.stringify(lines);
  if (data.length > MAX_CHARS) return false;
  return transaction('readwrite', s => {
    s.put({key,d0,d1,at:Date.now(),data});
    // Leer solo las claves. Las escrituras concurrentes se serializan en IDB.
    const all = s.index('fecha').getAllKeys();
    all.onsuccess = () => {
      const keys = all.result;
      for (let i=0; i < keys.length - MAX_CHUNKS; i++) s.delete(keys[i]);
    };
    return true;
  },false);
}

export async function readPaths(key) {
  if (!validKey(key)) return [];
  return transaction('readonly', s => {
    const lines = [], seen = new Set();
    const req = s.index('ruta').openCursor(key);
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      try {
        const {data} = cursor.value;
        const chunk = typeof data === 'string' && data.length <= MAX_CHARS && checked(JSON.parse(data));
        // Dos consultas adyacentes a menudo incluyen las mismas vías.
        if (chunk) for (const line of chunk) {
          const signature = JSON.stringify(line);
          if (!seen.has(signature)) { seen.add(signature); lines.push(line); }
        }
      } catch { /* Una entrada dañada no invalida el resto del recorrido. */ }
      cursor.continue();
    };
    return lines;
  },[]);
}

export async function clearPaths(key) {
  if (!validKey(key)) return false;
  return transaction('readwrite', s => {
    const req = s.index('ruta').getAllKeys(key);
    req.onsuccess = () => { for (const id of req.result) s.delete(id); };
    return true;
  },false);
}
