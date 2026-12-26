/* Guardado local: IndexedDB → localStorage → memoria. Nada sale del dispositivo. */
const Datos = (() => {
  const BD = 'al-dia', CLAVE = 'al-dia-estado'; let bd = null, modo = 'memoria', cola = Promise.resolve();
  const canal = 'BroadcastChannel' in self ? new BroadcastChannel(BD) : null;
  const abrir = () => new Promise((ok, no) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
  });
  const op = (tipo, fn) => new Promise((ok, no) => {
    const t = bd.transaction('kv', tipo), r = fn(t.objectStore('kv'));
    t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error);
  });
  async function leer() {
    try { bd ||= await abrir(); const v = await op('readonly', s => s.get('estado')); modo = 'idb'; return v; } catch { bd = null; }
    try { const v = localStorage.getItem(CLAVE); localStorage.setItem(CLAVE + '-p', '1'); modo = 'ls'; return v && JSON.parse(v); } catch { modo = 'memoria'; }
  }
  function guardar(estado) {
    const v = JSON.parse(JSON.stringify(estado));
    return cola = cola.catch(() => {}).then(async () => {
      if (modo === 'idb') await op('readwrite', s => s.put(v, 'estado'));
      else if (modo === 'ls') localStorage.setItem(CLAVE, JSON.stringify(v));
      canal?.postMessage('cambio');
    });
  }
  return { leer, guardar, get modo() { return modo; }, alCambiar: f => canal && (canal.onmessage = f) };
})();
