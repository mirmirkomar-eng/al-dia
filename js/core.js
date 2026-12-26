/* Al día · lógica pura (fechas, importes, cálculos). Sin DOM: se puede probar con Node. */
(function (g) {
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const DIAS = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];

  /* ---------- fechas: siempre {y, m (0-11), d} locales, nunca UTC ---------- */
  const diasDelMes = (y, m) => new Date(y, m + 1, 0).getDate();
  const clave = f => f.y * 10000 + (f.m + 1) * 100 + f.d;
  const claveMes = (y, m) => y * 100 + m + 1;
  const sumarMes = (y, m, n) => { const t = y * 12 + m + n; return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 }; };
  const diasEntre = (a, b) => Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 864e5);
  const columna = (y, m, d) => (new Date(y, m, d).getDay() + 6) % 7; // lunes = 0
  const hoyLocal = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }; };

  /* ---------- importes: enteros en centavos ---------- */
  function leerImporte(txt) {
    let s = String(txt).replace(/[^\d.,]/g, '');
    if (!s || !/\d/.test(s)) return null;
    if (s.includes(',')) {
      if (s.lastIndexOf('.') > s.lastIndexOf(',')) s = s.replace(/,/g, '');      // 1,234.56
      else s = s.replace(/\./g, '').replace(',', '.');                           // 1.234,56
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');          // 12.500
    if (!/^\d*(\.\d*)?$/.test(s)) return null;
    const [e, c = ''] = s.split('.');
    if (c.length > 2 || e.length > 11) return null;
    return Number(e || 0) * 100 + Number((c + '00').slice(0, 2));
  }
  function formato(cent, mon = 'ARS') {
    const a = Math.abs(cent), e = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
    return (cent < 0 ? '−' : '') + (mon === 'USD' ? 'US$' : '$') + '\u00a0' + e + ',' + String(a % 100).padStart(2, '0');
  }
  // cotización: centavos de peso por dólar. recargo: centésimos de punto (3000 = 30 %), solo dólares con tarjeta
  function aPesos(cent, mon, pago, aj) {
    if (mon === 'ARS') return cent;
    if (!aj || !aj.cotizacion) return null;
    const rec = pago === 'tarjeta' ? (aj.recargo || 0) : 0;
    return Math.round(cent * aj.cotizacion * (10000 + rec) / 1e6);
  }

  /* ---------- suscripciones ---------- */
  // precios: [{desde: aaaamm, importe, moneda}] ordenados. Un aumento no reescribe los meses pasados.
  function precioEn(s, y, m) {
    const k = claveMes(y, m); let p = s.precios[0];
    for (const x of s.precios) if (x.desde <= k) p = x;
    return p;
  }
  const precioActual = s => s.precios[s.precios.length - 1];
  const pausada = s => s.pausas.some(p => p.a == null);
  const enPausa = (s, k) => s.pausas.some(p => p.de <= k && (p.a == null || k < p.a));

  function cargo(s, y, m) {
    if (s.frecuencia === 'anual' && s.mes !== m) return null;
    const f = { y, m, d: Math.min(s.dia, diasDelMes(y, m)) }; // 31 → último día disponible; s.dia no cambia
    if (enPausa(s, clave(f))) return null;
    const p = precioEn(s, y, m);
    return { s, fecha: f, k: clave(f), importe: p.importe, moneda: p.moneda, pago: s.pago };
  }
  const cargosDelMes = (subs, y, m) => subs.map(s => cargo(s, y, m)).filter(Boolean)
    .sort((a, b) => a.k - b.k || a.s.nombre.localeCompare(b.s.nombre, 'es'));

  function proximos(subs, hoy, n = 3) {
    const r = [], k = clave(hoy);
    for (let i = 0; i < 25 && r.length < n; i++) {
      const { y, m } = sumarMes(hoy.y, hoy.m, i);
      r.push(...cargosDelMes(subs, y, m).filter(c => c.k >= k));
    }
    return r.slice(0, n);
  }
  function total(cargos, aj) {
    const t = { ars: 0, usd: 0, est: 0, n: cargos.length };
    for (const c of cargos) {
      if (c.moneda === 'USD') t.usd += c.importe; else t.ars += c.importe;
      const p = aPesos(c.importe, c.moneda, c.pago, aj);
      t.est = p == null || t.est == null ? null : t.est + p;
    }
    return t;
  }
  function resumenMes(subs, y, m, hoy, aj) {
    const todos = cargosDelMes(subs, y, m), rel = Math.sign(claveMes(y, m) - claveMes(hoy.y, hoy.m)), k = clave(hoy);
    const pendientes = rel === 0 ? todos.filter(c => c.k >= k) : todos;
    return { rel, todos, pendientes, pasados: rel === 0 ? todos.filter(c => c.k < k) : [], total: total(todos, aj), queda: total(pendientes, aj) };
  }
  function cuando(hoy, f) {
    const n = diasEntre(hoy, f);
    if (n === 0) return 'Hoy'; if (n === 1) return 'Mañana'; if (n === -1) return 'Ayer';
    return n < 0 ? `Hace ${-n} días` : `En ${n} días`;
  }
  const fechaTxt = f => `${f.d} de ${MESES[f.m]}`;

  /* ---------- estadísticas: valores anuales en centavos, se prorratean al final ---------- */
  function estadisticas(subs, aj, unidad) {
    const val = (i, mon, pago) => unidad === 'EST' ? aPesos(i, mon, pago, aj) : mon === unidad ? i : 0;
    const act = subs.filter(s => !pausada(s));
    const filas = act.map(s => {
      const p = precioActual(s), v = val(p.importe, p.moneda, s.pago);
      return { s, p, anual: s.frecuencia === 'anual' ? v : v * 12, mensual: s.frecuencia === 'anual' ? 0 : v };
    }).filter(f => f.anual > 0).sort((a, b) => b.anual - a.anual);
    const sum = (k, l = filas) => l.reduce((a, f) => a + f[k], 0);
    const anual = sum('anual');
    return { activas: act.length, pausadas: subs.length - act.length, filas, anual, mensual: sum('mensual'), promedio: Math.round(anual / 12),
      tarjeta: sum('anual', filas.filter(f => f.s.pago === 'tarjeta')), sin: sum('anual', filas.filter(f => f.s.pago !== 'tarjeta')) };
  }
  function prevision(subs, hoy, aj, unidad) {
    return Array.from({ length: 12 }, (_, i) => {
      const { y, m } = sumarMes(hoy.y, hoy.m, i), cs = cargosDelMes(subs, y, m);
      return { y, m, n: cs.length, v: cs.reduce((a, c) => a + (unidad === 'EST' ? aPesos(c.importe, c.moneda, c.pago, aj) : c.moneda === unidad ? c.importe : 0), 0) };
    });
  }

  /* ---------- foto de datos para widgets (web y nativos) ---------- */
  function fotoWidget(subs, hoy, aj) {
    const r = resumenMes(subs, hoy.y, hoy.m, hoy, aj);
    return {
      version: 1, generado: clave(hoy), mes: { anio: hoy.y, mes: hoy.m + 1, dias: diasDelMes(hoy.y, hoy.m), primeraColumna: columna(hoy.y, hoy.m, 1) },
      queda: { pesos: r.queda.ars, dolares: r.queda.usd, estimadoPesos: r.queda.est },
      proximos: proximos(subs, hoy, 3).map(c => ({ nombre: c.s.nombre, fecha: c.k, importe: c.importe, moneda: c.moneda, pago: c.pago, color: c.s.color, icono: c.s.icono })),
      // cargos desde el 1.º de este mes y por tres meses: el widget nativo se mantiene al día sin abrir la app
      agenda: [0, 1, 2].flatMap(i => { const x = sumarMes(hoy.y, hoy.m, i); return cargosDelMes(subs, x.y, x.m); }).map(c => ({ nombre: c.s.nombre, fecha: c.k, importe: c.importe, moneda: c.moneda, pago: c.pago, color: c.s.color, enPesos: aPesos(c.importe, c.moneda, c.pago, aj) })),
      marcas: r.todos.map(c => ({ dia: c.fecha.d, color: c.s.color }))
    };
  }

  /* ---------- validación de datos importados ---------- */
  function sanear(o) {
    const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    if (!o || !Array.isArray(o.subs) || o.subs.length > 1000) throw new Error('El archivo no es una copia de Al día.');
    const vistos = new Set();
    const subs = o.subs.map((s, i) => {
      const mal = c => { throw new Error(`La suscripción ${i + 1} tiene un dato inválido (${c}).`); };
      if (typeof s?.nombre !== 'string' || !s.nombre.trim()) mal('nombre');
      if (!ent(s.dia, 1, 31)) mal('día');
      if (!['mensual', 'anual'].includes(s.frecuencia)) mal('periodicidad');
      if (s.frecuencia === 'anual' && !ent(s.mes, 0, 11)) mal('mes');
      if (!['tarjeta', 'otro'].includes(s.pago)) mal('forma de pago');
      if (!Array.isArray(s.precios) || !s.precios.length) mal('importe');
      const precios = s.precios.map(p => {
        if (!ent(p?.importe, 1, 1e13) || !['ARS', 'USD'].includes(p.moneda) || !ent(p.desde, 0, 999912)) mal('importe');
        return { desde: p.desde, importe: p.importe, moneda: p.moneda };
      }).sort((a, b) => a.desde - b.desde);
      const pausas = (Array.isArray(s.pausas) ? s.pausas : []).map(p => {
        if (!ent(p?.de, 0, 99991231) || !(p.a == null || ent(p.a, 0, 99991231))) mal('pausa');
        return { de: p.de, a: p.a ?? null };
      });
      const ic = s.icono || {}; let icono = { t: 'letra', v: '' };
      if (ic.t === 'letra') icono.v = String(ic.v || '').slice(0, 2);
      else if (ic.t === 'dibujo' && /^[a-z]{2,12}$/.test(ic.v)) icono = { t: 'dibujo', v: ic.v };
      else if (ic.t === 'imagen' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(ic.v) && ic.v.length < 2e5) icono = { t: 'imagen', v: ic.v };
      let id = /^[\w-]{1,40}$/.test(s.id) ? s.id : 's' + i; while (vistos.has(id)) id += 'x'; vistos.add(id);
      return { id, nombre: s.nombre.trim().slice(0, 40), dia: s.dia, frecuencia: s.frecuencia, mes: ent(s.mes, 0, 11) ? s.mes : 0, pago: s.pago, precios, pausas, icono,
        color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#9a7aa0' };
    });
    const a = o.ajustes || {};
    return { version: 1, subs, ejemplo: !!o.ejemplo, ajustes: {
      tema: ['auto', 'claro', 'oscuro'].includes(a.tema) ? a.tema : 'auto', cotizacion: ent(a.cotizacion, 1, 1e10) ? a.cotizacion : null, cotFecha: ent(a.cotFecha, 0, 99991231) ? a.cotFecha : null,
      recargo: ent(a.recargo, 0, 100000) ? a.recargo : 0, widget: ['chico', 'mediano', 'grande'].includes(a.widget) ? a.widget : 'mediano', estilo: ['papel', 'color', 'noche'].includes(a.estilo) ? a.estilo : 'papel' } };
  }

  const Core = { MESES, DIAS, diasDelMes, clave, claveMes, sumarMes, diasEntre, columna, hoyLocal, leerImporte, formato, aPesos, precioEn, precioActual, pausada, cargo, cargosDelMes, proximos, total, resumenMes, cuando, fechaTxt, estadisticas, prevision, fotoWidget, sanear };
  if (typeof module !== 'undefined') module.exports = Core; else g.Core = Core;
})(globalThis);
