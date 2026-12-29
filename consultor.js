// Consultor de precios: teléfonos, portátiles y consolas de J.J., Depau y Megasur.
// Los datos van cifrados en consultor.enc (misma clave que la tarifa); se actualizan los lunes con la tarifa de J.J.
// Coste real = lo que le cuesta a la tienda con IVA y recargo de equivalencia (y canon). PVP sugerido = coste / (1 − margen), acabado en 9.
(function () {
  if (!window.RN_ABRIR) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => (Math.round(n * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
  const MARGEN = { m: 25, ma: 8, p: 20, c: 10 }; // tablets (t): las de Apple van con la regla del iPhone (coste + 80/100 €; Miguel 27/11/2026: iPad en el consultor) // móvil Android, móvil Apple (nuevo), portátil, consola (Miguel 18/11/2026: consolas también)
  const GANA_MIN_MOVIL = 70; // Miguel 28/10/2026: en cada teléfono que se pida hay que ganar como mínimo 70–80 €
  const a9 = p => Math.ceil((p + 1) / 10) * 10 - 1;   // redondeo hacia arriba a un precio acabado en 9
  const GANA_MIN_TABLET = 50; // Miguel 27/11/2026: en una tablet no se puede ganar menos de 50 €
  const pvp = (c, mg, movil, tablet) => { let p = a9(c / (1 - mg / 100)); if (movil && p - c < GANA_MIN_MOVIL) p = a9(c + GANA_MIN_MOVIL); if (tablet && p - Math.ceil(c) < GANA_MIN_TABLET) p = a9(Math.ceil(c) + GANA_MIN_TABLET); return p; };
  // Miguel 20-21/11/2026: iPhone nuevo = coste + lo mínimo que hay que ganar (80 € hasta 1.200 € de coste, 100 € de 1.200 € en adelante), acabado en 9
  // Miguel 09/12/2026: desde 1.200 € de coste se ganan 120 € (antes 100 €).
  const pvpIphone = c => a9(Math.ceil(c) + (c < 1200 ? 80 : 120));
  // Miguel 27/11/2026: «hay que ser más competitivo en las Samsung» → tablets Samsung = coste + 50 € (hasta 300 €), + 70 € (300–800 €), + 100 € (desde 800 €), acabado en 9
  // Miguel 27/11/2026: en las Galaxy Tab S11 y S12 hay que ganar como mínimo 150 €
  const pvpTabSamsung = (c, n) => a9(Math.ceil(c) + Math.max(c < 300 ? 50 : c < 800 ? 70 : 100, /Tab S1[12]\b/i.test(n || '') ? 150 : 0));
  // modelo + capacidad, para no repetir un iPhone «vendido antes» que ya vuelve a estar en la tarifa de J.J.
  const claveIph = x => { const m = /iPhone\s+(.+?)\s+(\d+)\s*(GB|TB)/i.exec(x.n); return m ? (m[1].toLowerCase().replace(/\s+/g, ' ') + '|' + (+m[2] * (/tb/i.test(m[3]) ? 1024 : 1))) : null; };
  const gb = n => n >= 1024 ? (n / 1024) + ' TB' : n + ' GB';

  const css = document.createElement('style');
  css.textContent = `
  #rn-con,#rn-tas{display:inline-flex;align-items:center;gap:6px;font:600 .8rem var(--body,system-ui);border:1px solid var(--line,#d9e0e3);background:var(--panel,#fff);color:var(--fg,#14232b);border-radius:999px;padding:5px 11px;cursor:pointer;margin-left:6px}
  #rn-conbox{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.35);display:flex;align-items:flex-start;justify-content:center;padding:calc(14px + env(safe-area-inset-top,0px)) 8px 14px}
  #rn-conbox .pan{box-sizing:border-box;overflow-x:hidden;background:var(--panel,#fff);color:var(--fg,#14232b);border-radius:14px;max-width:980px;width:100%;max-height:calc(100vh - 28px);overflow:auto;padding:14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.3)}
  #rn-conbox h2{font:700 1.25rem var(--display,system-ui);margin:0 0 4px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  #rn-conbox h2 button{border:0;background:var(--soft,#e4f0f3);color:var(--accent,#0b6e8a);font:700 .95rem var(--body,system-ui);border-radius:8px;padding:6px 12px;cursor:pointer}
  #rn-conbox .q{color:var(--muted,#5b6b73);font-size:.85rem}
  #rn-conbox *{box-sizing:border-box}
  #rn-conbox form{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:10px 0;padding:10px;border:1px solid var(--line,#d9e0e3);border-radius:10px;background:var(--bg,#f3f5f6)}
  #rn-conbox label{display:flex;flex-direction:column;gap:3px;min-width:0;font:600 .78rem var(--body,system-ui);color:var(--muted,#5b6b73)}
  #rn-conbox label.ck{flex-direction:row;align-items:center;gap:6px;color:var(--fg,#14232b);font-size:.9rem}
  #rn-conbox input,#rn-conbox select{font:500 .95rem var(--body,system-ui);padding:7px 8px;border:1px solid var(--line,#d9e0e3);border-radius:8px;background:var(--panel,#fff);color:var(--fg,#14232b);min-width:0;width:100%;box-sizing:border-box}
  #rn-conbox input[type=checkbox]{width:18px;height:18px;flex:none}
  #rn-conbox .seg{display:flex;gap:4px;grid-column:1/-1}
  #rn-conbox .seg button{flex:1;border:1px solid var(--line,#d9e0e3);background:var(--panel,#fff);border-radius:8px;padding:8px;font:700 .95rem var(--body,system-ui);cursor:pointer;color:var(--fg,#14232b)}
  #rn-conbox .seg button.on{background:var(--accent,#0b6e8a);border-color:var(--accent,#0b6e8a);color:#fff}
  #rn-conbox .res{display:grid;gap:8px}
  #rn-conbox .it{border:1px solid var(--line,#d9e0e3);border-left:4px solid var(--accent,#0b6e8a);border-radius:10px;padding:9px 11px;display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center}
  #rn-conbox .it b{font-size:1rem} #rn-conbox .it .pr{text-align:right;white-space:nowrap}
  #rn-conbox .it .pv{font:800 1.15rem var(--display,system-ui);color:#c62828}
  #rn-conbox .tag{display:inline-block;font:700 .72rem var(--body,system-ui);border-radius:999px;padding:2px 8px;margin-right:4px;background:var(--soft,#e4f0f3);color:var(--accent,#0b6e8a)}
  #rn-conbox .tag.st{background:#e3f4e8;color:#1f8a4c} #rn-conbox .tag.best{background:#fff1d6;color:#9a5b00}
  @media (max-width:600px){#rn-conbox .it{grid-template-columns:1fr}#rn-conbox .it .pr{text-align:left;white-space:normal}#rn-conbox form{grid-template-columns:1fr 1fr}}
  #rn-conbox .vacio{padding:20px;text-align:center;color:var(--muted,#5b6b73)}
  `;
  document.head.appendChild(css);

  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'rn-con'; btn.textContent = '💶 Consultor';
  btn.title = 'Consultor de precios de teléfonos, portátiles y consolas (J.J., Depau, Megasur)';
  (document.querySelector('header') || document.body).appendChild(btn);
  // Miguel 13/11: el tasador de iPhone, al lado del consultor. Abre la sección «Tasador de iPhone» de la vista Más.
  const tas = document.createElement('button'); tas.type = 'button'; tas.id = 'rn-tas'; tas.textContent = '📱 Tasador';
  tas.title = 'Tasador de iPhone usados: cuánto le damos por su móvil';
  btn.after(tas);
  tas.onclick = () => {
    const v = document.querySelector('.vnav button[data-v="mas"]'); if (v) v.click();
    const d = document.getElementById('tasador'); if (!d) return;
    setTimeout(() => { d.hidden = false; d.removeAttribute('data-oculto'); d.open = true; d.style.scrollMarginTop = '90px'; d.scrollIntoView({block: 'start', behavior: 'smooth'}); }, 50);
  };

  let datos = null, items = [];
  const f = { t: 'm', mc: '', md: '', ram: 0, alm: 0, pmin: '', pmax: '', g5: false, so: '', max: '', txt: '', mg: '', prov: '', tienda: false, ord: 'c' };
  try { Object.assign(f, JSON.parse(localStorage.getItem('rn_con_f') || '{}')); } catch (e) {}

  async function carga() {
    if (datos) return;
    datos = await window.RN_ABRIR('consultor.enc');
    items = [];
    Object.entries(datos.prov || {}).filter(([k]) => k !== 'hist').forEach(([, p]) => (p.items || []).forEach(x => items.push(Object.assign({ prov: p.nombre, fecha: p.fecha }, x))));
    // iPhone que ya hemos vendido y J.J. ya no tiene: se quedan con su último coste conocido (Miguel 21/11/2026)
    const h = (datos.prov || {}).hist;
    if (h) { const hay = new Set(items.filter(x => x.mc === 'Apple' && x.t === 'm').map(claveIph)); (h.items || []).forEach(x => { if (!hay.has(claveIph(x))) items.push(Object.assign({ prov: h.nombre }, x)); }); }
  }

  // modelo sin memoria ni color: «Xiaomi Redmi Note 17 6GB/256GB» -> «Redmi Note 17»
  const base = x => { const b = base0(x); return /^\d/.test(b) ? (x.mc + ' ' + b) : b; };
  const base0 = x => x.n.split('/')[0].replace(/\s+\d+\s*(GB|TB)\b.*$/i, '').replace(new RegExp('^' + (x.mc || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i'), '').trim();

  function margenDe(x) { if (f.mg !== '' && !isNaN(+f.mg)) return +f.mg; return x.t === 'p' ? MARGEN.p : x.t === 'c' ? MARGEN.c : (x.mc === 'Apple' ? MARGEN.ma : MARGEN.m); }

  function filtra() {
    // consultor sencillo: solo marca, modelo/RAM/pantalla y almacenamiento; lo demás no se filtra
    f.so = ''; f.max = ''; f.txt = ''; f.mg = ''; f.prov = ''; f.tienda = false; f.ord = 'c'; f.g5 = false;
    if (f.t === 'm') { f.ram = 0; f.pan = ''; }
    const P = { '13': [0, 13.9], '14': [14, 14.9], '15': [15, 15.9], '16': [16, 99] }[f.pan || ''];
    f.pmin = P ? P[0] : ''; f.pmax = P ? P[1] : '';
    const txt = f.txt.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let r = items.filter(x => x.t === f.t
      && (!f.mc || x.mc === f.mc) && (!f.md || f.t !== 'm' || base(x) === f.md) && (!f.prov || x.prov === f.prov)
      && (!f.ram || (x.ram || 0) >= f.ram) && (!f.alm || (f.t === 'm' || f.t === 't' ? x.alm === f.alm : (x.alm || 0) >= f.alm))
      && (f.pmin === '' || (x.pant || 0) >= +f.pmin) && (f.pmax === '' || (x.pant || 99) <= +f.pmax)
      && (!f.g5 || x.g5) && (!f.tienda || x.ti)
      && (!f.so || (f.so === 'win' ? /win/i.test(x.so || x.n) : f.so === 'sin' ? /sin sistema|freedos/i.test(x.so || x.n) : f.so === 'mac' ? x.mc === 'Apple' : /chrome/i.test(x.so || x.n)))
      && txt.every(w => x.n.toLowerCase().includes(w)));
    r.forEach(x => { x._mg = margenDe(x); x._pvp = (x.pv && f.mg === '') ? x.pv /* PVP fijado por Miguel (29/12/2026) */ : ((x.t === 'm' || x.t === 't') && x.mc === 'Apple' && f.mg === '') ? pvpIphone(x.c) : (x.t === 't' && x.mc === 'Samsung' && f.mg === '') ? pvpTabSamsung(x.c, x.n) : pvp(x.c, x._mg, x.t === 'm', x.t === 't'); });
    if (f.max !== '') r = r.filter(x => x._pvp <= +f.max);
    r.sort(f.ord === 'ram' ? (a, b) => (b.ram || 0) - (a.ram || 0) || a.c - b.c : f.ord === 'alm' ? (a, b) => (b.alm || 0) - (a.alm || 0) || a.c - b.c : (a, b) => a.c - b.c);
    // el más barato del mismo modelo entre proveedores
    const min = {}; r.forEach(x => { const k = x.n.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!(k in min) || x.c < min[k]) min[k] = x.c; x._k = k; });
    r.forEach(x => x._best = Object.keys(datos.prov).length > 1 && r.filter(y => y._k === x._k).length > 1 && x.c === min[x._k]);
    return r;
  }

  function opciones(arr, val, fmt) { return arr.map(v => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${fmt ? fmt(v) : v}</option>`).join(''); }

  function pinta(box) {
    const pan = box.querySelector('.pan');
    const marcas = [...new Set(items.filter(x => x.t === f.t).map(x => x.mc))].sort();
    const modelos = [...new Set(items.filter(x => x.t === 'm' && (!f.mc || x.mc === f.mc)).map(base))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    if (f.md && !modelos.includes(f.md)) f.md = '';
    const provs = [...new Set(items.map(x => x.prov))].sort();
    const fechas = Object.values(datos.prov || {}).filter(p => p.fecha).map(p => `${esc(p.nombre)} ${esc((p.fecha || '').split('-').reverse().join('/'))}`).join(' · ');
    const r = filtra();
    pan.innerHTML = `<h2><span>💶 Consultor de precios</span><button type="button" data-x>Cerrar</button></h2>
      <div class="q">Precios de ${fechas}. El PVP ya lleva tu margen.</div>
      <form>
        <div class="seg"><button type="button" data-t="m" class="${f.t === 'm' ? 'on' : ''}">📱 Teléfonos</button><button type="button" data-t="p" class="${f.t === 'p' ? 'on' : ''}">💻 Portátiles</button><button type="button" data-t="t" class="${f.t === 't' ? 'on' : ''}">📲 Tablets</button><button type="button" data-t="c" class="${f.t === 'c' ? 'on' : ''}">🎮 Consolas</button></div>
        <label>Marca<select name="mc"><option value="">Todas</option>${opciones(marcas, f.mc)}</select></label>
        ${f.t === 'm' ? `<label>Modelo<select name="md"><option value="">Todos</option>${opciones(modelos, f.md)}</select></label>` : ''}
        ${f.t === 'p' ? `<label>RAM mínima<select name="ram"><option value="0">Cualquiera</option>${opciones([4, 8, 16, 32], f.ram, v => v + ' GB')}</select></label>
        <label>Pantalla<select name="pan"><option value="">Cualquiera</option>${opciones(['13', '14', '15', '16'], f.pan, v => ({ '13': 'Hasta 13,6"', '14': '14"', '15': '15,6"', '16': '16" o más' })[v])}</select></label>` : ''}
        ${f.t !== 'c' ? `<label>Almacenamiento${f.t === 'p' ? ' mín.' : ''}<select name="alm"><option value="0">Cualquiera</option>${opciones(f.t === 'm' || f.t === 't' ? [64, 128, 256, 512, 1024] : [256, 512, 1024, 2048], f.alm, gb)}</select></label>` : ''}
      </form>
      <div class="q" style="margin-bottom:6px">${r.length} resultado${r.length === 1 ? '' : 's'}</div>
      <div class="res">${r.slice(0, 150).map(x => `<div class="it">
          <div><b>${esc(x.n.replace(/\//g, ' / '))}</b><br>
            <span class="tag">${esc(x.prov)}</span>${x.promo ? `<span class="tag best">${esc(x.promo)}</span>` : ''}${x.uc ? `<span class="tag">Último coste ${esc(x.uc.split('-').reverse().join('/'))} · ya no está en J.J.</span>` : ''}${x.ti ? `<span class="tag st">En tienda: ${x.ti} a ${eur(Math.ceil(x.pt))}</span>` : ''}
            <span class="q">${[x.ram ? x.ram + ' GB RAM' : '', x.alm ? gb(x.alm) : '', x.pant ? x.pant + '"' : '', x.g5 ? '5G' : '', x.cpu || '', x.col && x.col.length ? x.col.join(', ') : ''].filter(Boolean).map(esc).join(' · ')}</span></div>
          <div class="pr"><span class="pv">${eur(x._pvp)}</span><br><span class="q">Coste ${eur(Math.ceil(x.c))} · ganas ${eur(x._pvp - Math.ceil(x.c))} (${Math.round((x._pvp - Math.ceil(x.c)) / x._pvp * 100)} %)</span></div>
        </div>`).join('') || '<div class="vacio">No hay ningún equipo con esos datos. Prueba a quitar algún filtro.</div>'}</div>`;
    pan.querySelector('[data-x]').onclick = () => box.remove();
    pan.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { f.t = b.dataset.t; f.mc = ''; f.md = ''; f.alm = 0; f.pan = ''; f.ram = 0; f.so = ''; guarda(); pinta(box); });
    const form = pan.querySelector('form');
    const lee = () => {
      const fd = new FormData(form);
      ['mc', 'md', 'pan'].forEach(k => { if (fd.has(k)) f[k] = String(fd.get(k)).replace(',', '.'); });
      f.ram = +fd.get('ram') || 0; f.alm = +fd.get('alm') || 0; f.g5 = fd.has('g5'); f.tienda = fd.has('tienda');
      guarda();
    };
    form.addEventListener('change', e => { lee(); const foco = e.target.name; pinta(box); });
    form.addEventListener('input', e => { if (e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return; clearTimeout(form._t); const n = e.target.name, pos = e.target.selectionStart; form._t = setTimeout(() => { lee(); pinta(box); const el = box.querySelector(`[name="${n}"]`); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} } }, 400); });
    form.addEventListener('submit', e => e.preventDefault());
  }
  function guarda() { try { localStorage.setItem('rn_con_f', JSON.stringify(f)); } catch (e) {} }

  btn.onclick = async () => {
    const box = document.createElement('div'); box.id = 'rn-conbox'; box.innerHTML = '<div class="pan"><p class="q">Cargando precios…</p></div>';
    box.addEventListener('click', e => { if (e.target === box) box.remove(); });
    document.body.appendChild(box);
    // Miguel 21/11/2026: al abrir, siempre Teléfonos + Apple
    Object.assign(f, { t: 'm', mc: 'Apple', md: '', alm: 0, pan: '', ram: 0, so: '' });
    try { await carga(); pinta(box); }
    catch (e) { box.querySelector('.pan').innerHTML = `<p class="q">No se han podido cargar los precios (${esc(e.message)}).</p><button type="button" onclick="this.closest('#rn-conbox').remove()">Cerrar</button>`; }
  };
})();
