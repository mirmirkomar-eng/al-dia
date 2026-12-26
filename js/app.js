{
const C = Core, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const svg = (k, set = UI) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${set[k] || ''}</svg>`;
const may = s => s[0].toUpperCase() + s.slice(1), quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const VISTAS = { inicio: 'Al día', estadisticas: 'Estadísticas', gestion: 'Suscripciones', widgets: 'Widgets', widget: 'Widget' };

let E = C.sanear({ subs: [] }), hoy = C.hoyLocal();
const V = { vista: 'inicio', y: hoy.y, m: hoy.m, filtro: null, unidad: null, mesGraf: 0 };
let F = null, ultima = null, instalar = null;

/* ---------- utilidades de pantalla ---------- */
const letras = n => { const p = n.trim().split(/\s+/); return ((p[0]?.[0] || '?') + (p[1]?.[0] || '')).toUpperCase(); };
function ico(s) {
  const i = s.icono, dentro = i.t === 'imagen' ? `<img src="${esc(i.v)}" alt="">` : i.t === 'dibujo' && DIBUJOS[i.v] ? svg(i.v, DIBUJOS) : esc(i.v || letras(s.nombre));
  return `<span class="ico" style="--c:${esc(s.color)}" aria-hidden="true">${dentro}</span>`;
}
const pagoTxt = p => p === 'tarjeta' ? 'Con tarjeta de crédito' : 'Sin tarjeta de crédito';
const pagoIco = p => `<span class="pg" title="${pagoTxt(p)}">${svg(p === 'tarjeta' ? 'tarjeta' : 'billete')}<span class="sr">${pagoTxt(p)}</span></span>`;
// [principal, secundario, ¿el secundario es parte de la cifra?]
function partes(t) {
  if (!t.usd) return [C.formato(t.ars)];
  if (t.est != null) return ['≈\u00a0' + C.formato(t.est), t.ars ? `${C.formato(t.ars)} + ${C.formato(t.usd, 'USD')}` : C.formato(t.usd, 'USD')];
  return t.ars ? [C.formato(t.ars), '+ ' + C.formato(t.usd, 'USD'), true] : [C.formato(t.usd, 'USD')];
}
const corto = t => { const p = partes(t); return p[2] ? p[0] + ' ' + p[1] : p[0]; };
const visibles = () => V.filtro ? E.subs.filter(s => s.pago === V.filtro) : E.subs;
const cambio = () => { try { self.AlDiaNativo?.guardarWidget(JSON.stringify(C.fotoWidget(E.subs, C.hoyLocal(), E.ajustes))); } catch {} // puente para widgets nativos, ver LEEME
  Datos.guardar(E).catch(() => avisar('No se pudo guardar. Exportá una copia desde Ajustes.')); };

/* ---------- inicio ---------- */
function resumen(r) {
  const act = r.rel === 0, t = act ? r.queda : r.total, p = partes(t), con = V.filtro ? (V.filtro === 'tarjeta' ? ' con tarjeta' : ' sin tarjeta') : '';
  const mes = C.MESES[V.m] + (V.y !== hoy.y ? ' de ' + V.y : '');
  const tit = act ? 'Queda este mes' + con : r.rel > 0 ? `A pagar en ${mes}${con}` : `Cargos de ${mes}${con}`;
  const n = act ? r.pendientes.length : r.todos.length, car = n === 1 ? 'cargo' : 'cargos';
  const det = act ? `${n} ${car} ${n === 1 ? 'pendiente' : 'pendientes'} · ${corto(r.total)} en total` : `${n} ${car} ${n === 1 ? 'previsto' : 'previstos'}`;
  const base = C.resumenMes(E.subs, V.y, V.m, hoy, E.ajustes), lista = act ? base.pendientes : base.todos;
  const lado = (k, tx) => `<button data-a="filtro" data-v="${k}" aria-pressed="${V.filtro === k}"><span>${svg(k === 'tarjeta' ? 'tarjeta' : 'billete')}${tx}</span><b>${corto(C.total(lista.filter(c => c.pago === k), E.ajustes)).replace(' + ', '<br>+ ')}</b></button>`;
  return `<div class="fila1"><h1 class="tit">${tit}</h1>${act ? '' : '<button class="pill" data-a="hoy">Volver a hoy</button>'}</div>
  <div class="cifra" id="cifra" style="--n:${p[0].length}" aria-label="${p[0]}">${conCent(p[0])}</div>${p[2] ? `<div class="cifra seg" style="--n:${p[1].length}">${conCent(p[1])}</div>` : ''}
  <p class="det">${p[1] && !p[2] ? p[1] + '<br>' : ''}${det}</p>
  ${t.usd && t.est == null ? '<button class="link chico" data-a="ajustes" data-v="cot">Poner cotización para ver el total en pesos</button>' : ''}
  <div class="pagos${V.filtro ? ' f' : ''}" role="group" aria-label="Separar por forma de pago">${lado('tarjeta', 'Con tarjeta')}${lado('otro', 'Sin tarjeta')}</div>`;
}
const conCent = s => s.replace(/,(\d\d)$/, '<small>,$1</small>');
const circulo = '<svg class="circ" viewBox="0 0 36 31" aria-hidden="true"><path d="M25 4C16 .5 4.500 4 2.500 13.500 1 22 9 28.500 19 28c9.500-.5 15.500-6.500 14.500-14C32.500 6.500 23 1.500 12.500 4.500"/></svg>';
function pagina(r) {
  const n = C.diasDelMes(V.y, V.m), col = C.columna(V.y, V.m, 1), k0 = C.clave(hoy), por = {};
  for (const c of r.todos) (por[c.fecha.d] ||= []).push(c);
  let h = '';
  for (let d = 1; d <= n; d++) {
    const k = C.clave({ y: V.y, m: V.m, d }), cs = por[d] || [], ver = cs.length > 4 ? cs.slice(0, 3) : cs, es = k === k0;
    h += `<button class="dia${k < k0 ? ' pas' : ''}${es ? ' hoy' : ''}" data-a="dia" data-d="${d}"${d === 1 ? ` style="grid-column:${col + 1}"` : ''} aria-label="${d} de ${C.MESES[V.m]}${es ? ', hoy' : ''}${cs.length ? ': ' + esc(cs.map(c => c.s.nombre).join(', ')) : ', sin cargos'}"${es ? ' aria-current="date"' : ''}>
    <span class="n">${es ? circulo : ''}${d}</span>${cs.length ? `<span class="ics${cs.length > 1 ? ' v' : ''}">${ver.map(c => ico(c.s)).join('')}${cs.length > 4 ? `<span class="mas">+${cs.length - 3}</span>` : ''}</span>` : ''}</button>`;
  }
  return `<div class="tira"><button data-a="mes" data-v="-1" aria-label="Mes anterior">${svg('izq')}</button><button class="mes" data-a="elegirmes" aria-label="${may(C.MESES[V.m])} ${V.y}, elegir mes">${may(C.MESES[V.m])} <i>${V.y}</i></button><button data-a="mes" data-v="1" aria-label="Mes siguiente">${svg('der')}</button></div>
  <div class="sem" aria-hidden="true">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(x => `<span>${x}</span>`).join('')}</div><div class="dias">${h}</div>`;
}
function filaCargo(c, conDia = true) {
  const p = c.moneda === 'USD' ? C.aPesos(c.importe, 'USD', c.pago, E.ajustes) : null;
  return `<li><button class="fila" data-a="editar" data-id="${c.s.id}">${ico(c.s)}<span><b>${esc(c.s.nombre)}</b><span class="sub">${conDia ? `${C.cuando(hoy, c.fecha)} · ${C.fechaTxt(c.fecha)}` : c.s.frecuencia === 'anual' ? 'Cada año' : 'Cada mes'}${conDia ? pagoIco(c.pago) : ''}</span></span><span class="imp">${C.formato(c.importe, c.moneda)}${p != null ? `<span class="sub">≈ ${C.formato(p)}</span>` : ''}</span></button></li>`;
}
function lista(r) {
  const act = r.rel === 0, tit = act || r.rel > 0 ? 'Próximos cargos' : 'Cargos de ' + C.MESES[V.m];
  let h = `<h2>${tit}</h2>`;
  if (r.pendientes.length) h += `<ul class="filas">${r.pendientes.map(c => filaCargo(c)).join('')}</ul>`;
  else {
    const s = C.proximos(visibles(), hoy, 1)[0];
    h += `<div class="listo"><span class="sello">${svg('tilde')}</span><h3>${act ? 'Todo al día este mes' : 'Sin cargos en ' + C.MESES[V.m]}</h3>${s ? `<p class="suave">El siguiente es ${esc(s.s.nombre)}, el ${C.fechaTxt(s.fecha)}</p><p><b>${C.formato(s.importe, s.moneda)}</b></p>` : '<p class="suave">No hay cargos previstos.</p>'}</div>`;
  }
  if (r.pasados.length) h += `<details><summary>${svg('der')}${r.pasados.length === 1 ? '1 cargo que ya pasó' : r.pasados.length + ' cargos que ya pasaron'}</summary><ul class="filas">${r.pasados.map(c => filaCargo(c)).join('')}</ul></details>`;
  return h;
}
const cartel = () => (E.ejemplo ? '<div class="nota"><span>Estás viendo datos de ejemplo</span><button class="link" data-a="cero">Empezar de cero</button></div>' : '') + (Datos.modo === 'memoria' ? '<div class="nota">Este navegador no permite guardar: al cerrar se pierde lo cargado.</div>' : '');
function inicio() {
  const r = C.resumenMes(visibles(), V.y, V.m, hoy, E.ajustes), car = cartel(), vacio = !E.subs.length;
  return `<div class="ini${car ? ' con' : ''}">${car}<section class="res" id="res">${vacio ? bienvenida() : resumen(r)}</section>
  <section class="cal" id="cal" aria-label="Calendario de cargos"><div class="anillas" aria-hidden="true">${'<i></i>'.repeat(innerWidth < 700 ? 9 : 14)}</div><div class="hojas"><div class="pagina" id="pagina">${pagina(r)}</div></div></section>
  <section class="sec" id="lista">${vacio ? '' : lista(r)}</section></div>`;
}
const bienvenida = () => `<div class="vac" style="padding:18px 0 6px"><h1>Tus suscripciones, en un calendario</h1><p class="suave">Cargá cada una con su importe y su día. Todo queda guardado en este dispositivo.</p><button class="btn" data-a="agregar">Agregar la primera</button><button class="btn sec2" data-a="ejemplo">Ver un ejemplo</button></div>`;

let anim = 0;
function contar(de, a) { // solo anima si la moneda y el formato no cambian
  const el = $('#cifra'); if (!el || de == null || de === a || quieto()) return;
  const num = s => Number(s.replace(/\D/g, '')), pre = s => s.replace(/[\d.,].*$/, '');
  if (pre(de) !== pre(a)) return;
  const x = num(de), y = num(a), t0 = performance.now(), id = ++anim, mon = a.includes('US$') ? 'USD' : 'ARS', q = a.startsWith('≈') ? '≈\u00a0' : '';
  const paso = t => { if (id !== anim || !el.isConnected) return; const p = Math.min(1, (t - t0) / 520), e = 1 - Math.pow(1 - p, 4); el.innerHTML = conCent(p === 1 ? a : q + C.formato(Math.round(x + (y - x) * e), mon)); if (p < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
function refrescar(dir = 0, desde = 0) { // calendario, importes y lista, siempre juntos
  if (V.vista !== 'inicio' || !$('#pagina') || !E.subs.length !== !!$('.vac')) return pintar();
  const pag = $('#pagina'), foco = document.activeElement?.dataset, r = C.resumenMes(visibles(), V.y, V.m, hoy, E.ajustes), antes = $('#cifra')?.getAttribute('aria-label');
  $$('.vuela').forEach(x => x.remove());
  const copia = dir && !quieto() ? pag.cloneNode(true) : null;
  pag.innerHTML = pagina(r); pag.style.transform = '';
  if (copia) {
    copia.removeAttribute('id'); copia.inert = true; copia.classList.add('vuela'); copia.style.transform = '';
    const giro = [{ transform: `rotateX(${dir > 0 ? desde : 0}deg)`, opacity: 1, filter: 'brightness(1)' }, { opacity: 1, offset: .7 }, { transform: 'rotateX(98deg)', opacity: 0, filter: 'brightness(.86)' }];
    if (dir < 0) { const nueva = pag.innerHTML; pag.innerHTML = copia.innerHTML; copia.innerHTML = nueva; }
    pag.after(copia);
    const a = copia.animate(giro, { duration: dir > 0 ? 430 : 400, easing: dir > 0 ? 'cubic-bezier(.45,.05,.55,.95)' : 'cubic-bezier(.6,0,.7,.4)', direction: dir > 0 ? 'normal' : 'reverse', fill: 'both' });
    a.onfinish = () => { if (!copia.isConnected) return; if (dir < 0) pag.innerHTML = pagina(C.resumenMes(visibles(), V.y, V.m, hoy, E.ajustes)); copia.remove(); };
  }
  if (E.subs.length) {
    $('#res').innerHTML = resumen(r); $('#lista').innerHTML = lista(r);
    if (dir) $('#lista').animate?.([{ opacity: 0 }, { opacity: 1 }], 260);
    contar(antes, $('#cifra').getAttribute('aria-label'));
  }
  if (foco?.a) $(`main [data-a="${foco.a}"]${foco.v ? `[data-v="${foco.v}"]` : ''}`)?.focus({ preventScroll: true });
}
function irMes(n, desde) { const x = C.sumarMes(V.y, V.m, n); if (x.y < 2000 || x.y > 2100) return; Object.assign(V, x); refrescar(n, desde); }
function irA(y, m) { const d = Math.sign(C.claveMes(y, m) - C.claveMes(V.y, V.m)); V.y = y; V.m = m; refrescar(d); }

/* ---------- gestión ---------- */
function gestion() {
  const fila = s => { const p = C.precioActual(s), k = C.pausada(s), c = C.proximos([s], hoy, 1)[0];
    return `<li${k ? ' class="pausa"' : ''}><button class="fila" data-a="editar" data-id="${s.id}">${ico(s)}<span><b>${esc(s.nombre)}</b><span class="sub">${k ? 'Pausada' : `${s.frecuencia === 'anual' ? 'Anual' : 'Mensual'} · ${c ? c.fecha.d + ' de ' + C.MESES[c.fecha.m] : ''}`}</span></span><span class="imp">${C.formato(p.importe, p.moneda)}</span></button></li>`; };
  const act = E.subs.filter(s => !C.pausada(s)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), pau = E.subs.filter(C.pausada);
  const grupo = (t, i, l) => l.length ? `<section class="sec"><h2 style="display:flex;gap:9px;align-items:center">${i ? svg(i) : ''}${t}</h2><ul class="filas">${l.map(fila).join('')}</ul></section>` : '';
  return `<div class="angosto entra">${cartel()}<div class="vac" style="padding:18px 4px 0"><h1>Suscripciones</h1></div>${E.subs.length ? grupo('Con tarjeta de crédito', 'tarjeta', act.filter(s => s.pago === 'tarjeta')) + grupo('Sin tarjeta de crédito', 'billete', act.filter(s => s.pago !== 'tarjeta')) + grupo('Pausadas', '', pau) : '<p class="suave" style="padding:0 4px">Todavía no cargaste ninguna.</p><div style="padding:18px 4px"><button class="btn" data-a="agregar">Agregar la primera</button></div>'}</div>`;
}

/* ---------- estadísticas ---------- */
function unidades() {
  const m = new Set(E.subs.filter(s => !C.pausada(s)).map(s => C.precioActual(s).moneda));
  if (!m.has('USD')) return ['ARS']; if (E.ajustes.cotizacion) return ['EST']; return m.has('ARS') ? ['ARS', 'USD'] : ['USD'];
}
function estad() {
  if (!E.subs.length) return `<div class="angosto entra vac"><h1>Estadísticas</h1><p class="suave">Aparecen cuando cargues tu primera suscripción.</p><button class="btn" data-a="agregar">Agregar suscripción</button></div>`;
  const us = unidades(), u = us.includes(V.unidad) ? V.unidad : us[0], e = C.estadisticas(E.subs, E.ajustes, u), pv = C.prevision(E.subs, hoy, E.ajustes, u);
  const f = v => (u === 'EST' ? '≈\u00a0' : '') + C.formato(v, u === 'USD' ? 'USD' : 'ARS'), max = Math.max(...pv.map(x => x.v), 1), pct = v => e.anual ? (v / e.anual * 100).toFixed(1).replace('.', ',') + '\u00a0%' : '0\u00a0%';
  const s = pv[V.mesGraf] || pv[0], mx = e.filas[0]?.anual || 1;
  return `<div class="entra">${cartel()}<div class="vac" style="padding:18px 4px 0"><h1>Estadísticas</h1>${u === 'EST' ? '<p class="suave">Dólares pasados a pesos con tu cotización.</p>' : ''}</div>
  ${us.length > 1 ? `<div class="segm" style="max-width:320px;background:var(--papel);margin:14px 4px 0" role="group" aria-label="Moneda">${us.map(x => `<label><input type="radio" name="unidad" value="${x}"${x === u ? ' checked' : ''}><span>${x === 'ARS' ? 'En pesos' : 'En dólares'}</span></label>`).join('')}</div><button class="link chico" style="margin:8px 4px 0" data-a="ajustes" data-v="cot">Poner cotización para sumarlas</button>` : ''}
  <div class="cuatro" style="margin-inline:4px"><div><span>Mensual recurrente</span><b>${f(e.mensual)}</b></div><div><span>Anual estimado</span><b>${f(e.anual)}</b></div><div><span>Promedio mensual, con anuales</span><b>${f(e.promedio)}</b></div><div><span>Suscripciones activas</span><b>${e.activas}${e.pausadas ? ` <small class="suave chico" style="font-weight:450;letter-spacing:0">y ${e.pausadas} en pausa</small>` : ''}</b></div></div>
  <div class="est"><section class="panel todo"><h2>Próximos doce meses</h2><div class="lect" id="lect">${lectura(s, f)}</div><div class="graf">${pv.map((x, i) => `<button data-a="barra" data-i="${i}" class="${i === V.mesGraf ? 'on' : ''}" aria-label="${C.MESES[x.m]} ${x.y}: ${f(x.v)}"><i style="height:${x.v / max * 138}px;animation-delay:${i * 22}ms"></i>${C.MESES[x.m][0].toUpperCase()}</button>`).join('')}</div></section>
  <section class="panel"><h2>Con y sin tarjeta</h2><p class="suave chico">Sobre el gasto anual</p>${e.anual ? `<div class="repa" aria-hidden="true">${e.tarjeta ? `<i style="flex:${e.tarjeta};background:var(--c1)"></i>` : ''}${e.sin ? `<i style="flex:${e.sin};background:var(--c2)"></i>` : ''}</div>` : ''}<div class="ley"><div><i style="background:var(--c1)"></i>Con tarjeta, ${pct(e.tarjeta)}<b>${f(e.tarjeta)}</b></div><div><i style="background:var(--c2)"></i>Sin tarjeta, ${pct(e.sin)}<b>${f(e.sin)}</b></div></div></section>
  <section class="panel"><h2>Las más caras</h2><p class="suave chico">Costo por año y parte del total</p>${e.filas.length ? e.filas.slice(0, 6).map(x => `<button class="bar" data-a="editar" data-id="${x.s.id}">${ico(x.s)}<span><p><b>${esc(x.s.nombre)}</b><span class="num">${f(x.anual)}</span></p><p class="suave chico"><span class="via" style="flex:1"><i style="width:${x.anual / mx * 100}%"></i></span><span class="num">${pct(x.anual)}</span></p></span></button>`).join('') : '<p class="suave" style="margin-top:12px">Nada en esta moneda.</p>'}</section></div></div>`;
}
const lectura = (x, f) => `<div><span class="suave chico">${may(C.MESES[x.m])} ${x.y} · ${x.n === 1 ? '1 cargo' : x.n + ' cargos'}</span><b>${f(x.v)}</b></div><button class="link chico" data-a="vermes" data-y="${x.y}" data-m="${x.m}">Ver mes</button>`;

/* ---------- widgets: usan solo fotoWidget(), el mismo contrato que un widget nativo ---------- */
function widget(tam, est, tag = 'a') {
  const w = C.fotoWidget(E.subs, hoy, E.ajustes), p = partes({ ars: w.queda.pesos, usd: w.queda.dolares, est: w.queda.estimadoPesos });
  const f = k => ({ y: Math.floor(k / 1e4), m: Math.floor(k / 100) % 100 - 1, d: k % 100 }), cu = k => { const x = f(k), n = C.diasEntre(hoy, x); return n < 2 ? C.cuando(hoy, x) : `${x.d} ${C.MESES[x.m].slice(0, 3)}`; };
  const px = (c, l) => { const i = C.formato(c.importe, c.moneda), n = `<b>${esc(c.nombre)}</b>`, d = `<span>${cu(c.fecha)}</span>`; return `<div class="px">${ico(c)}<div>${l ? `<p>${n}${d}</p>` : tam === 'mediano' ? `<p>${n}${d}</p><strong>${i}</strong>` : n + d + `<strong>${i}</strong>`}</div>${l ? `<strong>${i}</strong>` : ''}</div>`; };
  const imp = `<div><div class="t">Queda este mes</div><div class="g" style="--n:${p[0].length};--w:${tam === 'chico' ? '134px' : tam === 'mediano' ? '122px' : '170px'}">${p[0]}</div>${p[1] ? `<div class="g2">${p[2] || tam === 'grande' ? p[1] : p[1].replace(' + ', '<br>+ ')}</div>` : ''}</div>`;
  const nada = '<div class="t">Sin cargos previstos</div>'; let h;
  if (tam === 'chico') h = (p[2] ? imp : imp.replace(/<div class="g2">.*<\/div>(?=<\/div>$)/, '')) + (w.proximos[0] ? px(w.proximos[0]) : nada);
  else if (tam === 'mediano') h = `<div>${imp}</div><div class="tres">${w.proximos.map(c => px(c)).join('') || nada}</div>`;
  else {
    let d = '<i class="t">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].join('</i><i class="t">') + '</i>';
    for (let i = 1; i <= w.mes.dias; i++) d += `<i${i === hoy.d ? ' class="h"' : ''}${i === 1 ? ` style="grid-column:${w.mes.primeraColumna + 1}"` : ''}>${i}<u>${w.marcas.filter(x => x.dia === i).slice(0, 3).map(x => `<s style="--c:${esc(x.color)}"></s>`).join('')}</u></i>`;
    h = `<div class="arr">${imp}<div class="t">${may(C.MESES[hoy.m])}</div></div><div class="mini">${d}</div><div class="tres">${w.proximos.map(c => px(c, 1)).join('') || nada}</div>`;
  }
  return `<a href="#inicio" class="wid ${tam} ${est}" aria-label="Abrir Al día. Queda este mes ${p[0]}">${h}</a>`;
}
function widgets() {
  const a = E.ajustes, r = (n, v, t, act) => `<label><input type="radio" name="${n}" value="${v}"${act === v ? ' checked' : ''}><span>${t}</span></label>`;
  return `<div class="entra" style="padding:0 4px">${cartel()}<div class="vac" style="padding:18px 0 14px"><h1>Widgets</h1><p class="suave">Elegí un tamaño y un estilo. Muestran tus datos y abren la app al tocarlos.</p></div>
  <div class="segm" style="background:var(--papel);max-width:344px" role="group" aria-label="Estilo">${r('estilo', 'papel', 'Papel', a.estilo)}${r('estilo', 'color', 'Color', a.estilo)}${r('estilo', 'noche', 'Noche', a.estilo)}</div>
  <div class="elige x">${[['chico', 'Chico'], ['mediano', 'Mediano'], ['grande', 'Grande']].map(([k, t]) => `<div style="display:grid;gap:12px;width:min(344px,100%)"><div class="cb"><h2>${t}</h2><button class="pill" data-a="elegirw" data-v="${k}" aria-pressed="${a.widget === k}">${a.widget === k ? 'Elegido' : 'Elegir'}</button></div>${widget(k, a.estilo)}</div>`).join('')}</div>
  <div style="margin-top:32px;max-width:480px"><a class="btn" href="#widget">Abrir el widget elegido solo</a><p class="suave chico" style="margin-top:12px">Un navegador no puede poner widgets en la pantalla de inicio del teléfono. Esta versión se abre como ventana propia; la guía incluida explica cómo hacer el nativo.</p></div></div>`;
}

/* ---------- pintar ---------- */
function cabecera() {
  const t = E.ajustes.tema, a = (h, i, l) => `<a href="#${h}" aria-label="${l}" title="${l}"${V.vista === h ? ' aria-current="page"' : ''}>${svg(i)}</a>`;
  $('#nav').innerHTML = a('gestion', 'lista', 'Suscripciones') + a('estadisticas', 'barras', 'Estadísticas') + a('widgets', 'widget', 'Widgets').replace('<a ', '<a class="ancho" ') + `<button data-a="tema" aria-label="Tema: ${t === 'auto' ? 'automático' : t}. Cambiar" title="Tema ${t === 'auto' ? 'automático' : t}">${svg({ auto: 'auto', claro: 'sol', oscuro: 'luna' }[t])}</button><button data-a="ajustes" aria-label="Ajustes" title="Ajustes">${svg('ajustes')}</button>` + ('<button id="mas" data-a="agregar" aria-label="Agregar suscripción" title="Agregar suscripción">' + svg('mas') + '</button>');
}
function tema() {
  const r = document.documentElement, t = E.ajustes.tema; if (t === 'auto') delete r.dataset.tema; else r.dataset.tema = t;
  $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
}
function pintar() {
  hoy = C.hoyLocal(); cabecera();
  document.body.classList.toggle('solo', V.vista === 'widget');
  $('#app').innerHTML = V.vista === 'widget' ? `<div class="centro">${widget(E.ajustes.widget, E.ajustes.estilo)}</div>` : { inicio, gestion, estadisticas: estad, widgets }[V.vista]();
  $('#app').className = V.vista === 'inicio' ? '' : 'v';
}
function ruta() {
  const h = location.hash.slice(1);
  if (h === 'agregar') { V.vista = 'inicio'; pintar(); return acc.agregar(); }
  V.vista = VISTAS[h] ? h : 'inicio'; pintar(); scrollTo(0, 0);
}

/* ---------- hoja inferior ---------- */
const hoja = $('#hoja');
function abrir(tit, html) {
  $('#hoja-c').innerHTML = `<div class="hc"><h2 id="hoja-t">${tit}</h2><button data-a="cerrar" aria-label="Cerrar">${svg('cerrar')}</button></div>${html}`;
  hoja.classList.remove('sale'); hoja.style.transform = ''; clearTimeout(cerrar.t); hoja.scrollTop = 0;
  if (!hoja.open) hoja.showModal();
}
function cerrar() { if (!hoja.open) return; F = null; hoja.style.transform = ''; hoja.classList.add('sale'); cerrar.t = setTimeout(() => { hoja.close(); hoja.classList.remove('sale'); }, quieto() ? 0 : 200); }
hoja.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
hoja.addEventListener('click', e => { if (e.target === hoja) cerrar(); });
let arr = null;
hoja.addEventListener('pointerdown', e => { if (e.target.closest('.hc') && !e.target.closest('button') && innerWidth < 700) { arr = e.clientY; hoja.setPointerCapture(e.pointerId); hoja.style.transition = 'none'; } });
hoja.addEventListener('pointermove', e => { if (arr != null) hoja.style.transform = `translateY(${Math.max(0, e.clientY - arr)}px)`; });
for (const t of ['pointerup', 'pointercancel']) hoja.addEventListener(t, e => { if (arr == null) return; const d = e.clientY - arr; arr = null; hoja.style.transition = ''; if (t === 'pointerup' && d > 90) cerrar(); else hoja.style.transform = ''; });

function avisar(txt, deshacer) {
  const a = $('#aviso'); a.innerHTML = `<span>${esc(txt)}</span>${deshacer ? '<button data-a="deshacer">Deshacer</button>' : ''}`; ultima = deshacer || null;
  a.classList.add('ve'); clearTimeout(avisar.t); avisar.t = setTimeout(() => { a.classList.remove('ve'); ultima = null; }, deshacer ? 7000 : 3200);
}
const foto = () => { const antes = JSON.parse(JSON.stringify(E)); return () => { E = antes; tema(); cambio(); pintar(); }; };

function hojaDia(d) {
  const f = { y: V.y, m: V.m, d }, cs = C.cargosDelMes(visibles(), V.y, V.m).filter(c => c.fecha.d === d), sem = C.DIAS[C.columna(V.y, V.m, d)];
  const t = C.total(cs, E.ajustes), p = partes(t), g = k => cs.filter(c => c.pago === k);
  const bloque = (k, tx) => g(k).length ? `${`<p class="lab" style="margin:14px 0 0;display:flex;justify-content:space-between"><span>${tx}</span><span>${corto(C.total(g(k), E.ajustes))}</span></p>`}<ul class="filas">${g(k).map(c => filaCargo(c, false)).join('')}</ul>` : '';
  abrir(`${may(sem)} ${C.fechaTxt(f)}`, `<p class="suave chico">${C.cuando(hoy, f)}</p>${cs.length ? bloque('tarjeta', 'Con tarjeta de crédito') + bloque('otro', 'Sin tarjeta de crédito') + `<div class="tot"><span>Total del día</span><span style="text-align:right">${p[0]}${p[1] ? `<br><span class="suave chico" style="font-weight:450">${p[1]}</span>` : ''}</span></div>` : '<p style="padding:18px 0">No hay cargos este día.</p>'}<button class="btn sec2 anc" data-a="agregar" data-dia="${d}">Agregar uno este día</button>`);
}
function hojaMes(y) {
  abrir('Elegir mes', `<div class="anio"><button data-a="anio" data-v="${y - 1}" aria-label="Año anterior">${svg('izq')}</button><span>${y}</span><button data-a="anio" data-v="${y + 1}" aria-label="Año siguiente">${svg('der')}</button></div><div class="meses">${C.MESES.map((n, m) => `<button data-a="ponermes" data-y="${y}" data-m="${m}"${y === V.y && m === V.m ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>`);
}

/* ---------- alta y edición ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const enCat = n => CATALOGO.find(c => c.alias.some(a => norm(a) === norm(n)));
function hojaCatalogo(dia) {
  F = null; abrir('Agregar suscripción', `<label class="campo" style="margin-top:6px"><span class="sr">Buscar servicio</span><input type="search" id="buscar" placeholder="Buscar o escribir un nombre" autocomplete="off" maxlength="40"></label><div class="cat" id="cat" data-dia="${dia || ''}"></div>`); pintarCat('');
}
function pintarCat(q) {
  const n = norm(q), l = CATALOGO.map((c, i) => [c, i]).filter(([c]) => !n || c.alias.some(a => norm(a).includes(n)));
  $('#cat').innerHTML = l.map(([c, i]) => `<button data-a="servicio" data-i="${i}">${ico(c)}${esc(c.nombre)}</button>`).join('') + `<button data-a="servicio" data-i="-1">${ico({ nombre: q || '+', icono: { t: 'letra', v: q ? '' : '+' }, color: '#8a7a80' })}${q ? 'Usar «' + esc(q) + '»' : 'Otro servicio'}</button>`;
}
function formulario(s) { // F: borrador con {id, nombre, importe, moneda, dia, frecuencia, mes, pago, icono, color}
  F = s; const nueva = !s.id, rad = (n, v, t, act) => `<label><input type="radio" name="${n}" value="${v}"${act === v ? ' checked' : ''}><span>${t}</span></label>`;
  const sub = E.subs.find(x => x.id === s.id), pau = sub && C.pausada(sub);
  abrir(nueva ? 'Nueva suscripción' : 'Editar suscripción', `<form id="form" novalidate autocomplete="off">
  <div class="vista"><span id="vi">${ico(s)}</span><div><label class="sr" for="f-nombre">Nombre del servicio</label><input type="text" id="f-nombre" name="nombre" value="${esc(s.nombre)}" placeholder="Nombre del servicio" maxlength="40"></div></div><p class="err" id="e-nombre"></p>
  <label class="lab" for="f-importe" style="margin-top:16px">Importe</label><div class="dos"><input type="text" id="f-importe" name="importe" inputmode="decimal" placeholder="0,00" value="${esc(s.importe)}"><div class="segm" role="group" aria-label="Moneda">${rad('moneda', 'ARS', '$', s.moneda)}${rad('moneda', 'USD', 'US$', s.moneda)}</div></div><p class="err" id="e-importe"></p>
  ${nueva ? '' : `<fieldset class="campo" id="desde" hidden><legend>El nuevo importe vale</legend><div class="segm">${rad('desde', 'este', 'Desde este mes', s.desde)}${rad('desde', 'prox', 'Desde el próximo', s.desde)}${rad('desde', 'todo', 'Siempre', s.desde)}</div></fieldset>`}
  <fieldset class="campo"><legend>Cómo lo pagás</legend><div class="segm">${rad('pago', 'tarjeta', svg('tarjeta') + 'Con tarjeta de crédito', s.pago)}${rad('pago', 'otro', svg('billete') + 'Sin tarjeta de crédito', s.pago)}</div><p class="err" id="e-pago"></p></fieldset>
  <fieldset class="campo"><legend>Se renueva</legend><div class="segm">${rad('frecuencia', 'mensual', 'Cada mes', s.frecuencia)}${rad('frecuencia', 'anual', 'Cada año', s.frecuencia)}</div></fieldset>
  <div class="par"><label class="campo"><span>Día</span><select id="f-dia" name="dia"><option value="">Elegir</option>${Array.from({ length: 31 }, (_, i) => `<option${s.dia === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><label class="campo" id="c-mes"${s.frecuencia === 'anual' ? '' : ' hidden'}><span>Mes</span><select id="f-mes" name="mes">${C.MESES.map((m, i) => `<option value="${i}"${s.mes === i ? ' selected' : ''}>${may(m)}</option>`).join('')}</select></label></div><p class="err" id="e-dia"></p><p class="suave chico" id="corto" style="margin-top:6px"></p>
  <fieldset class="campo"><legend>Icono</legend><div class="ops" id="ops-ico">${opsIco(s)}</div><input type="file" id="f-img" accept="image/*" hidden></fieldset>
  <fieldset class="campo"><legend>Color</legend><div class="ops">${[...new Set([s.color, ...COLORES])].map(c => `<label class="col" style="--c:${esc(c)}"><input type="radio" name="color" value="${esc(c)}" aria-label="Color ${esc(c)}"${c === s.color ? ' checked' : ''}><span></span></label>`).join('')}<label class="col lib"><input type="color" id="f-libre" value="${esc(s.color)}" aria-label="Otro color"><span></span></label></div></fieldset>
  <div class="pie"><button class="btn anc" type="submit">${nueva ? 'Agregar' : 'Guardar cambios'}</button>${nueva ? '' : `<div class="par"><button type="button" class="btn sec2" data-a="pausar" data-id="${s.id}">${pau ? 'Reactivar' : 'Pausar'}</button><button type="button" class="btn mal" data-a="eliminar" data-id="${s.id}">Eliminar</button></div>`}</div></form>`);
  sincro();
}
const opsIco = s => { const k = s.icono.t === 'letra' ? 'letra' : s.icono.t === 'imagen' ? 'imagen' : s.icono.v; return `<label><input type="radio" name="icono" value="letra" aria-label="Iniciales"${k === 'letra' ? ' checked' : ''}><span>Aa</span></label><label><input type="radio" name="icono" value="imagen" aria-label="Subir una imagen"${k === 'imagen' ? ' checked' : ''}><span>${svg('imagen')}</span></label>` + Object.keys(DIBUJOS).map(d => `<label><input type="radio" name="icono" value="${d}" aria-label="${d}"${k === d ? ' checked' : ''}><span>${svg(d, DIBUJOS)}</span></label>`).join(''); };
function leerForm() { const d = new FormData($('#form')); for (const k of ['nombre', 'importe', 'moneda', 'pago', 'frecuencia', 'desde']) if (d.has(k)) F[k] = d.get(k); F.dia = Number(d.get('dia')) || null; F.mes = Number(d.get('mes')); }
function sincro() {
  leerForm(); $('#vi').innerHTML = ico({ ...F, nombre: F.nombre || '?' }); $('#c-mes').hidden = F.frecuencia !== 'anual';
  const max = F.frecuencia === 'anual' ? (F.mes === 1 ? 28 : C.diasDelMes(2027, F.mes)) : 28;
  $('#corto').textContent = F.dia > max ? 'En los meses más cortos pasa al último día.' : '';
  if ($('#desde')) $('#desde').hidden = C.leerImporte(F.importe) === F.orig.importe && F.moneda === F.orig.moneda;
}
function guardarForm() {
  leerForm(); const imp = C.leerImporte(F.importe), e = { nombre: F.nombre.trim() ? '' : 'Poné un nombre.', importe: imp > 0 ? '' : 'Poné un importe, por ejemplo 12.500,50.', pago: F.pago ? '' : 'Elegí si va con tarjeta de crédito o sin tarjeta.', dia: F.dia ? '' : 'Elegí el día de renovación.' };
  for (const k in e) $('#e-' + k).textContent = e[k];
  const mal = Object.keys(e).find(k => e[k]); if (mal) { const el = $(mal === 'pago' ? '[name=pago]' : '#f-' + mal); el.focus(); el.scrollIntoView({ block: 'center' }); return; }
  const base = { nombre: F.nombre.trim(), dia: F.dia, frecuencia: F.frecuencia, mes: F.mes, pago: F.pago, icono: F.icono, color: F.color }, vieja = E.subs.find(s => s.id === F.id);
  if (vieja) {
    if (imp !== F.orig.importe || F.moneda !== F.orig.moneda) {
      const x = C.sumarMes(hoy.y, hoy.m, F.desde === 'prox' ? 1 : 0), desde = F.desde === 'todo' ? 0 : C.claveMes(x.y, x.m);
      vieja.precios = [...vieja.precios.filter(p => p.desde < desde), { desde, importe: imp, moneda: F.moneda }];
    }
    Object.assign(vieja, base);
  } else {
    if (E.ejemplo) { E.subs = []; E.ejemplo = false; E.ajustes.cotizacion = E.ajustes.cotFecha = null; }
    E.subs.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...base, precios: [{ desde: 0, importe: imp, moneda: F.moneda }], pausas: [] });
    navigator.storage?.persist?.().catch(() => {});
  }
  const n = base.nombre; cerrar(); cambio(); refrescar(); avisar(vieja ? 'Cambios guardados' : `${n} agregada`);
}
async function imagen(file) {
  try {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'), t = 128, w = im.naturalWidth || t, h = im.naturalHeight || t, k = Math.max(t / w, t / h); c.width = c.height = t;
    c.getContext('2d').drawImage(im, (t - w * k) / 2, (t - h * k) / 2, w * k, h * k); URL.revokeObjectURL(url);
    F.icono = { t: 'imagen', v: c.toDataURL('image/png') }; F.tocado = true;
  } catch { avisar('Esa imagen no se pudo leer'); }
  $('#ops-ico').innerHTML = opsIco(F); sincro();
}

/* ---------- ajustes ---------- */
function hojaAjustes(foco) {
  const a = E.ajustes, r = (v, i, t) => `<label><input type="radio" name="tema" value="${v}"${a.tema === v ? ' checked' : ''}><span>${svg(i)}${t}</span></label>`, num = c => C.formato(c).replace(/^\$\s/, '');
  const f = a.cotFecha && `Cargada el ${a.cotFecha % 100} de ${C.MESES[Math.floor(a.cotFecha / 100) % 100 - 1]}. No se actualiza sola.`;
  abrir('Ajustes', `<div class="aj"><h3>Tema</h3><div class="segm" role="group" aria-label="Tema">${r('auto', 'auto', 'Auto')}${r('claro', 'sol', 'Claro')}${r('oscuro', 'luna', 'Oscuro')}</div></div>
  <div class="aj"><h3>Dólares a pesos</h3><div class="par"><label><span class="lab">Pesos por dólar</span><input type="text" id="a-cot" inputmode="decimal" placeholder="Sin cotización" value="${a.cotizacion ? num(a.cotizacion) : ''}"></label><label><span class="lab">Recargo con tarjeta, %</span><input type="text" id="a-rec" inputmode="decimal" placeholder="0" value="${a.recargo ? String(a.recargo / 100).replace('.', ',') : ''}"></label></div><p class="err" id="e-cot"></p><p class="suave chico" id="cot-f">${f || 'Sin cotización, pesos y dólares se muestran por separado.'}</p><p class="suave chico">El recargo suma impuestos o percepciones a los cargos en dólares con tarjeta.</p></div>
  <div class="aj"><h3>Widgets</h3><a class="btn sec2 anc" href="#widgets" data-a="cerrar">Ver y elegir widgets</a></div>
  <div class="aj"><h3>Copia de seguridad</h3><div class="par"><button class="btn sec2" data-a="exportar">Exportar</button><button class="btn sec2" data-a="importar">Importar</button></div><input type="file" id="a-imp" accept="application/json,.json" hidden></div>
  ${instalar ? '<div class="aj"><button class="btn anc" data-a="instalar">Instalar en este dispositivo</button></div>' : ''}
  <div class="aj"><p class="suave chico">Tus datos quedan en este dispositivo. La app no pide registro, banco ni datos de tarjetas, y no envía nada.</p>${E.subs.length ? '<button class="btn mal" data-a="borrar">Borrar todas las suscripciones</button>' : ''}</div>`);
  if (foco === 'cot') $('#a-cot').focus();
}
function ajusteCot() {
  const c = $('#a-cot').value.trim(), r = $('#a-rec').value.trim(), nc = c ? C.leerImporte(c) : null, nr = r ? C.leerImporte(r) : 0;
  if ((c && !(nc > 0)) || nr == null || nr > 100000) { $('#e-cot').textContent = 'Revisá el número, por ejemplo 1.450,50.'; return; }
  $('#e-cot').textContent = ''; if (nc !== E.ajustes.cotizacion) { E.ajustes.cotizacion = nc; E.ajustes.cotFecha = nc ? C.clave(hoy) : null; $('#cot-f').textContent = nc ? 'Cargada hoy. No se actualiza sola.' : 'Sin cotización, pesos y dólares se muestran por separado.'; }
  E.ajustes.recargo = nr; cambio(); refrescar();
}
async function exportar() {
  const txt = JSON.stringify({ app: 'al-dia', exportado: C.clave(hoy), ...E }, null, 1), nombre = `al-dia-copia-${C.clave(hoy)}.json`;
  try {
    if (window.claude?.use) { const d = await claude.use('downloads'); if (d) { await d.save({ filename: nombre, data: txt }); return; } await navigator.clipboard.writeText(txt); return avisar('Copia pegada en el portapapeles'); }
    const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  } catch { avisar('No se descargó la copia'); }
}
async function importar(file) {
  try { const n = C.sanear(JSON.parse(await file.text())), des = foto(); E = n; tema(); cambio(); cerrar(); pintar(); avisar(`Copia importada: ${n.subs.length} suscripciones`, des); }
  catch (e) { cerrar(); avisar(e instanceof SyntaxError ? 'Ese archivo no es una copia de Al día' : e.message); }
}
function ejemplo() {
  const s = (nombre, dia, importe, moneda, pago, x = {}) => { const c = enCat(nombre); return { id: 'e' + norm(nombre).replace(/\W/g, ''), nombre, dia, frecuencia: 'mensual', mes: 0, pago, icono: c.icono, color: c.color, precios: [{ desde: 0, importe, moneda }], pausas: [], ...x }; };
  const d = n => { const f = new Date(hoy.y, hoy.m, hoy.d + n); return f.getDate(); };
  E = C.sanear({ ejemplo: true, ajustes: { ...E.ajustes, cotizacion: null }, subs: [s('Netflix', d(1), 1500000, 'ARS', 'tarjeta'), s('Spotify', d(3), 450000, 'ARS', 'tarjeta'), s('Claude', d(3), 2000, 'USD', 'tarjeta'), s('Gimnasio', 5, 4200000, 'ARS', 'otro'), s('Internet', 10, 3150000, 'ARS', 'otro'), s('Celular', 10, 1890000, 'ARS', 'otro'), s('YouTube Premium', 10, 600000, 'ARS', 'tarjeta'), s('iCloud+', 10, 300, 'USD', 'tarjeta'), s('Disney+', 10, 1100000, 'ARS', 'tarjeta'), s('HBO Max', 31, 900000, 'ARS', 'tarjeta'), s('Canva', 18, 5500, 'USD', 'tarjeta', { frecuencia: 'anual', mes: (hoy.m + 2) % 12 })] });
  cambio(); pintar();
}

/* ---------- acciones ---------- */
const acc = {
  mes: b => irMes(Number(b.dataset.v)), hoy: () => irA(hoy.y, hoy.m), elegirmes: () => hojaMes(V.y), anio: b => hojaMes(Number(b.dataset.v)),
  ponermes: b => { cerrar(); irA(+b.dataset.y, +b.dataset.m); }, filtro: b => { V.filtro = V.filtro === b.dataset.v ? null : b.dataset.v; refrescar(); },
  dia: b => hojaDia(Number(b.dataset.d)), cerrar, agregar: b => hojaCatalogo(b?.dataset.dia),
  servicio: b => { const c = CATALOGO[+b.dataset.i], q = $('#buscar').value.trim(), dia = Number($('#cat').dataset.dia) || null; formulario({ nombre: c ? c.nombre : q, importe: '', moneda: 'ARS', dia, frecuencia: 'mensual', mes: V.m, pago: null, icono: c ? { ...c.icono } : { t: 'letra', v: '' }, color: c ? c.color : COLORES[E.subs.length % COLORES.length] }); $(c || q ? '#f-importe' : '#f-nombre').focus(); },
  editar: b => { const s = E.subs.find(x => x.id === b.dataset.id); if (!s) return; const p = C.precioActual(s), paso = C.cargo(s, hoy.y, hoy.m); formulario({ ...s, icono: { ...s.icono }, importe: C.formato(p.importe).replace(/^\$\s/, ''), moneda: p.moneda, orig: p, desde: paso && paso.k < C.clave(hoy) ? 'prox' : 'este', tocado: true }); },
  pausar: b => { const des = foto(), s = E.subs.find(x => x.id === b.dataset.id), a = s.pausas.find(p => p.a == null), k = C.clave(hoy); if (a) a.a = k; else s.pausas.push({ de: k, a: null }); cerrar(); cambio(); refrescar(); avisar(a ? `${s.nombre} reactivada` : `${s.nombre} en pausa`, des); },
  eliminar: b => { const des = foto(), s = E.subs.find(x => x.id === b.dataset.id); E.subs = E.subs.filter(x => x !== s); cerrar(); cambio(); refrescar(); avisar(`${s.nombre} eliminada`, des); },
  borrar: () => { const des = foto(); E.subs = []; E.ejemplo = false; cerrar(); cambio(); pintar(); avisar('Suscripciones borradas', des); },
  cero: () => { E.subs = []; E.ejemplo = false; E.ajustes.cotizacion = E.ajustes.cotFecha = null; V.filtro = null; cambio(); pintar(); }, ejemplo,
  deshacer: () => { const f = ultima; $('#aviso').classList.remove('ve'); ultima = null; f?.(); },
  tema: () => { const o = ['auto', 'claro', 'oscuro'], t = o[(o.indexOf(E.ajustes.tema) + 1) % 3]; E.ajustes.tema = t; tema(); cambio(); cabecera(); $('[data-a=tema]').focus(); avisar({ auto: 'Tema automático', claro: 'Tema claro', oscuro: 'Tema oscuro' }[t]); },
  ajustes: b => hojaAjustes(b.dataset.v), exportar, importar: () => $('#a-imp').click(), instalar: () => { instalar?.prompt(); instalar = null; cerrar(); },
  barra: b => { V.mesGraf = +b.dataset.i; marcar(b); }, vermes: b => { V.y = +b.dataset.y; V.m = +b.dataset.m; location.hash = 'inicio'; },
  elegirw: b => { E.ajustes.widget = b.dataset.v; cambio(); const y = scrollY; pintar(); scrollTo(0, y); $(`[data-a=elegirw][data-v=${b.dataset.v}]`).focus({ preventScroll: true }); }
};
function marcar(b) {
  $$('.graf button').forEach(x => x.classList.toggle('on', x === b));
  const us = unidades(), u = us.includes(V.unidad) ? V.unidad : us[0];
  $('#lect').innerHTML = lectura(C.prevision(E.subs, hoy, E.ajustes, u)[+b.dataset.i], v => (u === 'EST' ? '≈\u00a0' : '') + C.formato(v, u === 'USD' ? 'USD' : 'ARS'));
}
let sorda = 0;
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !(performance.now() < sorda && b.closest('.hojas'))) acc[b.dataset.a]?.(b); });
document.addEventListener('mouseover', e => { const b = e.target.closest('.graf button'); if (b && +b.dataset.i !== V.mesGraf) { V.mesGraf = +b.dataset.i; marcar(b); } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'form') guardarForm(); });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'buscar') return pintarCat(t.value.trim());
  if (!t.closest('#form') || t.type === 'file') return;
  if (t.id === 'f-nombre' && !F.tocado) { const c = enCat(t.value); if (c) { F.icono = { ...c.icono }; F.color = c.color; $('#ops-ico').innerHTML = opsIco(F); } else if (F.icono.t === 'letra') F.icono.v = ''; }
  $$('#form .err').forEach(x => { if (x.id.slice(2) === t.name) x.textContent = ''; });
  if (t.name === 'color' || t.id === 'f-libre') { F.color = t.value; F.tocado = true; if (t.id === 'f-libre') $$('[name=color]').forEach(x => x.checked = false); }
  if (t.name === 'icono' && t.value !== 'imagen') { F.icono = t.value === 'letra' ? { t: 'letra', v: enCat(F.nombre)?.icono.t === 'letra' ? enCat(F.nombre).icono.v : '' } : { t: 'dibujo', v: t.value }; F.tocado = true; }
  sincro();
});
document.addEventListener('click', e => { if (e.target.name === 'icono' && e.target.value === 'imagen') $('#f-img').click(); });
$('#hoja').addEventListener('keydown', e => { if (e.target.id === 'buscar' && e.key === 'Enter') { e.preventDefault(); $('#cat button')?.click(); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'f-img' && t.files[0]) imagen(t.files[0]); else if (t.id === 'a-imp' && t.files[0]) importar(t.files[0]);
  else if (t.id === 'a-cot' || t.id === 'a-rec') ajusteCot(); else if (t.name === 'tema') { E.ajustes.tema = t.value; tema(); cambio(); cabecera(); }
  else if (t.name === 'unidad') { V.unidad = t.value; pintar(); $(`[name=unidad][value=${t.value}]`).focus(); } else if (t.name === 'estilo') { E.ajustes.estilo = t.value; cambio(); const y = scrollY; pintar(); scrollTo(0, y); $(`[name=estilo][value=${t.value}]`).focus({ preventScroll: true }); }
});
document.addEventListener('keydown', e => { if (V.vista === 'inicio' && !hoja.open && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) irMes(e.key === 'ArrowRight' ? 1 : -1); });

/* gesto: la hoja se levanta con el dedo y pasa al soltar */
let g = null;
const app = $('#app');
app.addEventListener('pointerdown', e => { if (e.button === 0 && e.target.closest('.hojas')) g = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
  if (!g.on && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - g.y) * 1.3) g.on = true;
  if (g.on && !quieto()) $('#pagina').style.transform = `rotateX(${g.ang = dx < 0 ? Math.min(26, -dx / 6) : Math.min(5, dx / 30)}deg)`;
});
addEventListener('pointerup', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, x = g; g = null; if (!x.on) return; sorda = performance.now() + 350; if (Math.abs(dx) > 48) irMes(dx < 0 ? 1 : -1, x.ang || 0); else $('#pagina').style.transform = ''; });
addEventListener('pointercancel', () => { if (g?.on) $('#pagina').style.transform = ''; g = null; });

/* ---------- arranque ---------- */
const nuevoDia = () => { const h = C.hoyLocal(); if (C.clave(h) === C.clave(hoy)) return; const enMes = V.y === hoy.y && V.m === hoy.m; hoy = h; if (enMes) { V.y = h.y; V.m = h.m; } if (!hoja.open) pintar(); };
setInterval(nuevoDia, 30000); document.addEventListener('visibilitychange', () => document.hidden || nuevoDia());
addEventListener('hashchange', ruta); addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tema);
async function cargar() { const v = await Datos.leer(); if (v) try { E = C.sanear(v); } catch (e) { avisar('No se pudieron leer los datos guardados'); } }
Datos.alCambiar(async () => { await cargar(); tema(); if (!hoja.open) pintar(); });
async function arrancar(d = {}) {
  await cargar(); tema();
  if (d.y) { V.y = d.y; V.m = d.m; V.filtro = d.filtro; } ruta(); if (d.F) formulario(d.F);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => { if (F && $('#form')) leerForm(); return { y: V.y, m: V.m, filtro: V.filtro, F }; });
hot?.ready ? hot.ready(arrancar) : arrancar(hot?.data ?? {});
if ('serviceWorker' in navigator && self === top && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
