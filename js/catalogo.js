/* Catálogo de servicios y dibujos propios. Para sumar un servicio: [nombre, letras o dibujo, color, alias]. */
const CATALOGO = [
  ['Netflix','N','#d0323a',''],['Spotify','S','#2fa85c',''],['Amazon Prime','P','#2f9fd0','prime video|prime|amazon'],['Disney+','D+','#3355b8','disney plus|disney'],
  ['HBO Max','HB','#7a4bc4','hbo|max'],['YouTube Premium','YT','#e0463e','youtube|yt premium'],['Apple Music','AM','#e8566f',''],['iCloud+','iC','#4a9be0','icloud'],
  ['Google One','G1','#4c7fe0','google one|drive'],['ChatGPT','GP','#3b9b83','openai|chat gpt'],['Claude','C','#d07a55','anthropic'],['Microsoft 365','M3','#d9703a','office|office 365|microsoft'],
  ['Adobe','A','#d8433a','adobe creative cloud|photoshop'],['PlayStation Plus','PS','#3a62c0','ps plus|playstation|ps+'],['Xbox Game Pass','XB','#4d9a45','game pass|xbox'],['DAZN','DZ','#7d8450',''],
  ['Movistar TV','MT','#3aa0c8','movistar+|movistar plus|movistar'],['Canva','Ca','#38a8b8',''],['Paramount+','P+','#4a6fe0','paramount'],['Crunchyroll','CR','#e08a3a',''],
  ['Flow','F','#3fa89a','cablevision'],['Meli+','M+','#c9a52c','meli|mercado libre|mercadolibre'],['Internet','wifi','#6d86c9','fibra|personal|telecentro'],['Celular','celular','#8c7ac0','claro|tuenti|telefono'],
  ['Gimnasio','pesas','#c9785f','gym|gimnasio'],['Seguro','escudo','#6b9a8a','seguro del auto']
].map(([nombre, v, color, a]) => ({ nombre, color, icono: v.length > 2 ? { t: 'dibujo', v } : { t: 'letra', v }, alias: [nombre.toLowerCase(), ...a.split('|').filter(Boolean)] }));

const DIBUJOS = {
  nota: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  pantalla: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M10.5 8.8v4.4l3.6-2.2z"/>',
  nube: '<path d="M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.5 1.3 3.9 3.9 0 0 1-.6 7.7z"/>',
  juego: '<path d="M7.5 8h9a5 5 0 0 1 4.8 6.2c-.7 3-3.4 3.4-5 1.3L15.300 14H8.700l-1 1.500c-1.600 2.100-4.300 1.700-5-1.300A5 5 0 0 1 7.500 8z"/><path d="M8 10v2.600M6.700 11.300h2.600M15.500 11.300h.01"/>',
  libro: '<path d="M12 7c-2-1.600-4.700-2-8-2v13c3.300 0 6 .4 8 2 2-1.600 4.700-2 8-2V5c-3.300 0-6 .4-8 2zM12 7v13"/>',
  pesas: '<path d="M8.500 12h7M6.500 7v10M17.500 7v10M3.500 9.500v5M20.500 9.500v5"/>',
  wifi: '<path d="M3.500 9.500a12.500 12.500 0 0 1 17 0M6.700 13a8 8 0 0 1 10.600 0M9.800 16.300a3.500 3.500 0 0 1 4.400 0M12 19.500h.01"/>',
  celular: '<rect x="7" y="2.800" width="10" height="18.400" rx="2.500"/><path d="M11 18h2"/>',
  escudo: '<path d="M12 3l7.500 2.800v5.400c0 4.700-3 8.200-7.500 9.800-4.500-1.600-7.500-5.100-7.500-9.800V5.800z"/><path d="M9 12l2.200 2.200L15.300 10"/>',
  casa: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>',
  rayo: '<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.800z"/>',
  corazon: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>'
};
const UI = {
  mas: '<path d="M12 5v14M5 12h14"/>', izq: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', der: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  lista: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>', barras: '<path d="M5 20v-7M12 20V4M19 20v-10"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/>',
  luna: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', auto: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17a8.500 8.500 0 0 0 0-17z" fill="currentColor"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  tarjeta: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M7 15h3"/>', billete: '<rect x="3" y="6.500" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.500"/><path d="M6.500 12h.01M17.500 12h.01"/>',
  tilde: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', lapiz: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>', imagen: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 4.500"/><circle cx="15.500" cy="9" r="1.300"/>',
  widget: '<rect x="3.500" y="3.500" width="7" height="7" rx="2"/><rect x="13.500" y="3.500" width="7" height="7" rx="2"/><rect x="3.500" y="13.500" width="17" height="7" rx="2"/>'
};
const COLORES = ['#d0626a','#d9835a','#c9a044','#6da06a','#4fa398','#4f93c4','#6478c8','#9673bd','#c06a9d','#8a7a80'];
if (typeof module !== 'undefined') module.exports = { CATALOGO };
