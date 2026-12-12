// Temporada que viene: el DT nuevo, sus números y los refuerzos. Los datos salen de public/data/mercado.json
// (los carga una persona o Claude, con sus fuentes); las cuentas (porcentajes, edades, totales y lo de Ferro 2026)
// se hacen acá, sobre los números crudos y los partidos cargados.
import { DATA } from "../ctx.js";
import { tabla } from "../lib/charts.js";
import { $, el, S, limitar } from "../lib/dom.js";
import { tarjeta } from "../components/tarjeta.js";
import { caraJug } from "../components/caras.js";
import { irAFicha } from "../lib/nav.js";

const BASE = import.meta.env.BASE_URL;
const pct = (pts, pj) => pj ? (pts / (pj * 3)) * 100 : 0;
const fmtPct = (v, dec = 1) => v.toFixed(dec).replace(".", ",") + "%";
const num = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace(".", ",");
const miles = (v) => v.toLocaleString("es-AR");
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaTxt = (iso) => { const [a, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
const fechaCorta = (iso) => { const [a, m, d] = iso.split("-").map(Number); return `${d}/${m}/${a}`; };
function edad(iso, hoy = new Date()) {
  const [a, m, d] = iso.split("-").map(Number);
  let e = hoy.getFullYear() - a; if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) e--; return e;
}
const mostrar = (id) => { const n = $(id); if (n) n.hidden = false; return n; };
const fuente = (txt) => el("p", "nota t27-fuente", "Fuente: " + txt);
const unaFuente = (txt) => { const s = el("span", "t27-una", "Una sola fuente"); if (txt) s.title = txt; return s; };
function kpi(v, l) { const k = el("div", "kpi"); k.append(el("div", "v", v), el("div", "l", l)); return k; }

// ---------- El nuevo DT ----------
function dibujarDT(dt) {
  const hero = mostrar("#t27-dt-hero");
  const foto = el("img", "t27-foto"); foto.src = BASE + dt.foto; foto.alt = dt.nombre; foto.loading = "lazy";
  const txt = el("div", "t27-hero-txt");
  txt.append(el("span", "t27-eti", "El nuevo DT de Ferro"), el("h3", "t27-nombre", dt.nombre));
  txt.append(el("p", null, `Firmó hasta ${dt.contrato_hasta} y lo presentaron el ${fechaTxt(dt.presentado)}. Toma el lugar que dejó ${dt.reemplaza_a}.`));
  const clubes = dt.clubes || [];
  const tot = clubes.reduce((s, c) => ({ pj: s.pj + c.pj, g: s.g + c.g, e: s.e + c.e, p: s.p + c.p }), { pj: 0, g: 0, e: 0, p: 0 });
  const k = el("div", "kpis");
  k.append(kpi(String(edad(dt.nacimiento)), `años: nació el ${fechaCorta(dt.nacimiento)} en ${dt.lugar}`),
    kpi(String(clubes.length), `clubes como DT en ${new Set(clubes.map(c => c.pais)).size} países`),
    kpi(String(tot.pj), "partidos oficiales como DT de Primera, con copas"),
    kpi(fmtPct(pct(tot.g * 3 + tot.e, tot.pj)), `de los puntos que jugó (${tot.g * 3 + tot.e} de ${tot.pj * 3})`),
    kpi(String((dt.finales || []).length), `finales jugadas como DT: perdió las ${(dt.finales || []).length}`));
  txt.append(k);
  if ((dt.cuerpo_tecnico || []).length) {
    const ct = el("ul", "t27-ct");
    dt.cuerpo_tecnico.forEach(c => { const li = el("li"); li.append(el("b", null, c.nombre), document.createTextNode(` · ${c.rol}`)); if (c.dato) li.append(el("span", "nota", c.dato)); ct.append(li); });
    txt.append(el("div", "pv-h4", "Su cuerpo técnico"), ct);
  }
  hero.append(foto, txt);
  hero.append(fuente((dt.fuentes_llegada || []).join(" · ")));

  if (clubes.length) {
    mostrar("#t27-dt-clubes");
    const filas = clubes.map(c => ({ ...c, gep: `${c.g}-${c.e}-${c.p}`, pc: pct(c.g * 3 + c.e, c.pj) }));
    tabla("#t27-dt-tabla", [
      { k: "club", h: "Club", l: 1, render: (td, v, r) => { td.append(el("b", null, v), el("span", "t27-sub", ` ${r.pais} · ${r.anios}`)); } },
      { k: "pj", h: "Partidos" },
      { k: "gep", h: "G-E-P" },
      { k: "pc", h: "% de puntos", f: v => fmtPct(v, 0) },
      { k: "destacado", h: "Lo más destacado", l: 1, x: 1, f: v => v || "—" },
    ], filas, { sortable: true });
    $("#t27-dt-total").textContent = `En total: ${tot.pj} partidos, ${tot.g} ganados, ${tot.e} empatados y ${tot.p} perdidos (${fmtPct(pct(tot.g * 3 + tot.e, tot.pj))} de los puntos).` + (dt.clubes_total_nota ? " " + dt.clubes_total_nota : "");
    $("#t27-dt-clubes-nota").textContent = dt.clubes_nota || "";
  }

  const lista = (sel, items) => { const u = $(sel); items.forEach(x => { const li = el("li"); li.append(el("span", "t27-anio", x.anios), el("span", null, x.texto)); u.append(li); }); };
  if ((dt.como_jugador || []).length || (dt.como_dt || []).length) { mostrar("#t27-dt-carrera"); lista("#t27-dt-jugador", dt.como_jugador || []); lista("#t27-dt-entrenador", dt.como_dt || []); }

  if (dt.estilo) {
    mostrar("#t27-dt-estilo");
    dibujarCancha($("#t27-dt-cancha"), dt.estilo.dibujo);
    $("#t27-dt-cancha").setAttribute("aria-label", `Dibujo táctico ${dt.estilo.dibujo}`);
    $("#t27-dt-dibujo").textContent = dt.estilo.dibujo_nota;
    const u = $("#t27-dt-items"); dt.estilo.items.forEach(t => u.append(el("li", null, t)));
    if (dt.estilo.cita) { const q = $("#t27-dt-cita"); q.append(el("p", null, `«${dt.estilo.cita.texto}»`), el("footer", null, dt.estilo.cita.quien)); }
  }
  if ((dt.finales || []).length) {
    mostrar("#t27-dt-finales");
    const u = $("#t27-dt-finales-l");
    dt.finales.forEach(f => { const li = el("li"); li.append(el("span", "t27-anio", String(f.anio)), el("span", null, `${f.torneo}, con ${f.club}. ${f.como}`)); u.append(li); });
  }
}

// Un dibujo táctico simple: arquero y las líneas que indique el esquema («4-1-4-1»), de abajo hacia arriba.
function dibujarCancha(svg, esquema) {
  svg.textContent = "";
  S("rect", { x: 4, y: 4, width: 292, height: 192, rx: 6, class: "t27-pasto" }, svg);
  S("line", { x1: 150, y1: 4, x2: 150, y2: 196, class: "t27-raya" }, svg);
  S("circle", { cx: 150, cy: 100, r: 22, class: "t27-raya" }, svg);
  S("rect", { x: 4, y: 55, width: 34, height: 90, class: "t27-raya" }, svg);
  S("rect", { x: 262, y: 55, width: 34, height: 90, class: "t27-raya" }, svg);
  const lineas = esquema.split("-").map(Number);
  const pos = [[22, 100]];
  lineas.forEach((n, i) => { const x = 60 + (i * 205) / Math.max(1, lineas.length - 1 || 1); for (let j = 0; j < n; j++) pos.push([x, 100 + (j - (n - 1) / 2) * (n > 3 ? 40 : 46)]); });
  pos.forEach(([x, y]) => S("circle", { cx: x, cy: y, r: 9, class: "t27-ficha" }, svg));
}

// ---------- Lavallén y Ferro ----------
function dibujarDTyFerro(dt) {
  if (dt.ferroweb) {
    mostrar("#t27-fw");
    const n = $("#t27-fw-nota"); n.append(document.createTextNode(`Nota del ${fechaCorta(dt.ferroweb.fecha)}, después de su presentación. `));
    const a = el("a", null, "Mirala completa en YouTube"); a.href = dt.ferroweb.url; a.target = "_blank"; a.rel = "noopener"; n.append(a);
    const l = $("#t27-fw-l");
    dt.ferroweb.citas.forEach(c => { const d = el("figure", "t27-cita-fw"); d.append(el("figcaption", "pv-h4", c.tema), el("blockquote", null, `«${c.texto}»`)); l.append(d); });
  }
  if (dt.excompaneros) {
    mostrar("#t27-ex");
    $("#t27-ex-intro").textContent = dt.excompaneros.intro;
    const u = $("#t27-ex-l"); dt.excompaneros.lista.forEach(x => { const li = el("li"); li.append(el("b", null, x.nombre), el("span", null, x.ferro)); u.append(li); });
    $("#t27-ex-f").textContent = "Fuentes: " + dt.excompaneros.fuentes.join(" · ");
  }
  if ((dt.hallazgos || []).length) {
    const h = mostrar("#t27-hall");
    dt.hallazgos.forEach(x => {
      const t = tarjeta({ tipo: x.tipo, titulo: x.titulo, detalle: x.detalle, jugador: x.jugador, fuente: (x.fuentes || []).join(" · ") });
      const f = fuente((x.fuentes || []).join(" · ")); if ((x.fuentes || []).length < 2) f.prepend(unaFuente(), document.createTextNode(" "));
      t.append(f); h.append(t);
    });
    limitar(h, 6);
  }
  dibujarLocalVisitante(dt.local_visitante);
  if ((dt.cruce || []).length) {
    mostrar("#t27-cruce");
    $("#t27-cruce-nota").textContent = dt.cruce_nota || "";
    const u = $("#t27-cruce-l");
    dt.cruce.forEach(c => {
      const li = el("li"); const enPlantel = DATA.jugadores.some(j => j.jugador === c.jugador);
      li.append(caraJug(c.jugador));
      const t = el("div"); t.append(el("b", null, `${c.jugador} · ${c.club} ${c.anio}`), el("span", null, c.detalle));
      if (c.una_fuente) t.append(unaFuente("El número sale solo de Sofascore"));
      li.append(t);
      if (enPlantel) { const b = el("button", "ver-mas", "Ver ficha"); b.type = "button"; b.setAttribute("aria-label", "Ver la ficha de " + c.jugador); b.addEventListener("click", () => irAFicha(c.jugador)); li.append(b); }
      u.append(li);
    });
  }
  if ((dt.lado_b || []).length) {
    mostrar("#t27-ladob");
    const l = $("#t27-ladob-l");
    dt.lado_b.forEach(b => { const d = el("article", "t27-b"); d.append(el("b", null, b.titulo), el("p", null, b.detalle)); if (b.una_fuente) { const n = el("p", "nota"); n.append(unaFuente(), document.createTextNode(" " + b.aviso)); d.append(n); } l.append(d); });
  }
}

// Sus equipos de local y de visitante (Sofascore) contra el Ferro 2026, que se calcula con los partidos cargados.
function dibujarLocalVisitante(lv) {
  if (!lv) return;
  const partidos = DATA.partidos || []; if (!partidos.length) return;
  const ptsDe = (r) => r === "G" ? 3 : r === "E" ? 1 : 0;
  const ferro = (cond) => { const q = partidos.filter(p => p.condicion === cond); return { pj: q.length, pts: q.reduce((s, p) => s + ptsDe(p.resultado), 0) }; };
  const fL = ferro("Local"), fV = ferro("Visitante");
  mostrar("#t27-lv");
  const nota = $("#t27-lv-nota"); nota.append(document.createTextNode("Porcentaje de los puntos en juego que sumó cada uno. "));
  if (lv.una_fuente) nota.append(unaFuente(`Los números de Lavallén salen solo de ${lv.fuente}`));
  const filas = [
    ["Sus equipos de local", lv.local, "dt"], ["Sus equipos de visitante", lv.visitante, "dt"],
    ["Ferro 2026 de local", fL, "ferro"], ["Ferro 2026 de visitante", fV, "ferro"],
  ];
  const c = $("#t27-lv-barras");
  filas.forEach(([n, x, cl]) => {
    const v = pct(x.pts, x.pj);
    const f = el("div", "t27-bar " + cl);
    const cab = el("div", "t27-bar-cab"); cab.append(el("span", null, n), el("b", null, `${fmtPct(v, 0)} · ${x.pts} de ${x.pj * 3} puntos en ${x.pj} partidos`));
    const b = el("div", "t27-bar-fondo"); const r = el("div", "t27-bar-r"); r.style.width = v.toFixed(1) + "%"; b.append(r);
    f.append(cab, b); c.append(f);
  });
  const dif = Math.round(pct(lv.local.pts, lv.local.pj)) - Math.round(pct(lv.visitante.pts, lv.visitante.pj));
  const mejorFuera = pct(fV.pts, fV.pj) > pct(fL.pts, fL.pj);
  const pL = pct(lv.local.pts, lv.local.pj), pV = pct(lv.visitante.pts, lv.visitante.pj);
  $("#t27-lv-lectura").textContent = `De local, sus equipos sumaron ${fmtPct(pL, 0)} de los puntos; de visitante, ${fmtPct(pV, 0)}: ${Math.round(dif)} puntos porcentuales menos afuera. ` +
    (mejorFuera ? "El Ferro 2026 fue al revés: rindió más afuera que en Caballito." : "El Ferro 2026 también rindió más en Caballito.");
  const et = lv.entretiempo;
  $("#t27-lv-et").textContent = `${lv.nota} Otro dato de la misma fuente: de los ${et.perdia} partidos que sus equipos iban perdiendo al entretiempo, ganaron ${et.perdia_y_gano}; de los ${et.ganaba} que ganaban, perdieron ${et.ganaba_y_perdio}. Los números de Ferro salen de las síntesis de Ferroweb.`;
}

// ---------- Refuerzos ----------
function dibujarAlta(a) {
  const cont = $("#t27-altas");
  const hero = el("div", "caja t27-hero");
  const fig = el("figure", "t27-fig");
  const foto = el("img", "t27-foto"); foto.src = BASE + a.foto; foto.alt = a.nombre; foto.loading = "lazy"; fig.append(foto);
  if (a.foto_credito) fig.append(el("figcaption", null, "Foto: " + a.foto_credito));
  const txt = el("div", "t27-hero-txt");
  txt.append(el("span", "t27-eti", `Refuerzo · ${fechaCorta(a.fecha)}`), el("h3", "t27-nombre", a.nombre));
  txt.append(el("p", null, `${a.puesto}, ${a.pie}, ${edad(a.nacimiento)} años. Llega ${a.condicion} desde ${a.llega_de} y firmó hasta el ${a.contrato_hasta}. ${a.intro}`));
  if (a.segun_club) txt.append(el("p", "nota", a.segun_club));
  const k = el("div", "kpis"); a.kpis.forEach(x => k.append(kpi(x.v, x.l)));
  const kh = el("div", "pv-h4", `Su 2026 · ${a.kpis_fuente} `); if (a.kpis_una_fuente) kh.append(unaFuente("Sale solo de Sofascore")); txt.append(kh, k);
  hero.append(fig, txt, fuente(a.fuentes.join(" · ")));
  cont.append(hero);

  const g = el("div", "grid2");
  const tr = el("div", "caja"); tr.append(el("h3", null, `El camino de ${a.nombre.split(" ").pop()}`));
  const u = el("ul", "t27-linea");
  a.trayectoria.forEach(x => { const li = el("li"); li.append(el("span", "t27-anio", x.anios)); const s = el("span", null, x.texto + " "); if (x.una_fuente) s.append(unaFuente("Sale solo de La Página Millonaria")); li.append(s); u.append(li); });
  tr.append(u); g.append(tr);

  const vs = (a.vs_ferro || []).map(v => ({ v, p: (DATA.partidos || []).find(p => p.fecha === v.fecha) })).filter(x => x.p);
  if (vs.length) {
    const c = el("div", "caja"); c.append(el("h3", null, `${a.nombre.split(" ").pop()} contra Ferro en 2026`));
    const l = el("ul", "t27-linea");
    vs.forEach(({ v, p }) => {
      const marcador = p.condicion === "Local" ? `Ferro ${p.gf}-${p.gc} ${p.rival.replace("Deportivo ", "")}` : `${p.rival.replace("Deportivo ", "")} ${p.gc}-${p.gf} Ferro`;
      const li = el("li"); li.append(el("span", "t27-anio", `F${p.fecha}`), el("span", null, `${marcador}: ${v.minutos === 90 ? "jugó los 90" : `jugó ${v.minutos} minutos`}.`)); l.append(li);
    });
    c.append(l, el("p", "nota", "Resultados: síntesis de Ferroweb. Minutos: Sofascore."));
    g.append(c);
  }
  cont.append(g);

  if (a.donde_juega && a.mapa) {
    const d = a.donde_juega; const c = el("div", "caja");
    c.append(el("h3", null, `Dónde juega ${a.nombre.split(" ").pop()}`), el("div", "nota", `Mapa de calor de sus ${miles(d.acciones)} acciones en ${d.partidos} partidos de Morón en 2026. Su equipo ataca hacia la derecha.`));
    const img = el("img", "t27-mapa"); img.src = BASE + a.mapa; img.alt = `Mapa de calor de ${a.nombre}: la mayor presencia está en el medio de la cancha, un poco hacia su campo`;
    const esc = el("div", "t27-escala"); esc.append(el("span", null, "Menos"), el("i"), el("span", null, "Más presencia"));
    const l = el("ul", "t27-tercios");
    d.tercios.forEach(t => { const li = el("li"); li.append(el("b", null, t.pct + "%"), el("span", null, t.texto)); l.append(li); });
    const li = el("li"); li.append(el("b", null, d.mitad_propia + "%"), el("span", null, "mirado por mitades: en campo propio")); l.append(li);
    const fm = fuente("Sofascore "); fm.append(unaFuente()); c.append(img, esc, l, fm);
    cont.append(c);
  }
  if (a.contexto) {
    const c = el("div", "caja"); c.append(el("h3", null, "El Morón del que viene"), el("div", "nota", a.contexto.titulo));
    const l = el("ul", "t27-tercios"); a.contexto.items.forEach(t => { const li = el("li"); li.append(el("b", null, t.puesto), el("span", null, t.texto)); l.append(li); });
    const fc = fuente(a.contexto.fuente + " "); fc.append(unaFuente()); c.append(l, fc); cont.append(c);
  }
  if (a.comparacion) dibujarComparacion(cont, a);
}

function dibujarComparacion(cont, a) {
  const cp = a.comparacion; const c = el("div", "caja");
  const ap = a.nombre.split(" ").pop();
  c.append(el("h3", null, `${ap} contra ${cp.con}, volante central de Ferro`));
  c.append(el("div", "nota", `${cp.fuente}. ${ap} jugó ${miles(cp.minutos[a.jugador])} minutos con Morón; ${cp.con}, ${miles(cp.minutos[cp.con])} con Ferro.`));
  const ley = el("div", "t27-ley"); const s1 = el("span", "a", ap), s2 = el("span", "b", cp.con); ley.append(s1, s2); c.append(ley);
  cp.filas.forEach(f => {
    const mx = Math.max(f.a, f.b); const u = f.pct ? "%" : "";
    const fila = el("div", "t27-cmp");
    const cab = el("div", "t27-bar-cab"); cab.append(el("span", null, f.m));
    const vals = el("b"); vals.append(el("span", "a", num(f.a) + u), document.createTextNode(" · "), el("span", "b", num(f.b) + u)); cab.append(vals);
    fila.append(cab);
    [["a", f.a], ["b", f.b]].forEach(([k, v]) => { const fo = el("div", "t27-bar-fondo fina"); const r = el("div", "t27-bar-r " + k); r.style.width = (v / mx * 100).toFixed(1) + "%"; fo.append(r); fila.append(fo); });
    c.append(fila);
  });
  c.append(el("p", "t27-lectura", cp.lectura));
  const b = el("button", "ver-mas", "Ver la ficha de " + cp.con); b.type = "button"; b.addEventListener("click", () => irAFicha(cp.con)); c.append(b);
  cont.append(c);
}

// ---------- Portada: las noticias de la temporada que viene, arriba de todo en Inicio ----------
function dibujarPortada(m) {
  const l = $("#t27-port-l"); if (!l) return;
  const tarj = (href, foto, alt, eti, nombre, lineas) => {
    const a = el("a", "t27-port-c"); a.href = href;
    const img = el("img"); img.src = BASE + foto; img.alt = alt; a.append(img);
    const t = el("div"); t.append(el("span", "t27-eti", eti), el("b", null, nombre)); lineas.forEach(x => t.append(el("span", null, x)));
    t.append(el("span", "t27-port-ir", "Ver más →")); a.append(t); return a;
  };
  if (m.dt) {
    const c = m.dt.clubes || []; const pj = c.reduce((s, x) => s + x.pj, 0), pts = c.reduce((s, x) => s + x.g * 3 + x.e, 0);
    l.append(tarj("#/t2027/dt", m.dt.foto, m.dt.nombre, "El nuevo DT de Ferro", m.dt.nombre,
      [`Firmó hasta ${m.dt.contrato_hasta}. Lo presentaron el ${fechaCorta(m.dt.presentado)}.`, `${pj} partidos como DT de Primera en ${c.length} clubes: ${fmtPct(pct(pts, pj))} de los puntos.`]));
  }
  (m.altas || []).forEach(a => {
    l.append(tarj("#/t2027/refuerzos", a.foto, a.nombre, `Refuerzo · ${fechaCorta(a.fecha)}`, a.nombre,
      [`${a.puesto}. Llega ${a.condicion} desde ${a.llega_de} y firmó hasta el ${a.contrato_hasta}.`, a.intro.split(". ")[0] + "."]));
  });
  if (l.children.length) $("#t27-portada").hidden = false;
}

export default {
  init() {
    const m = DATA.mercado; if (!m) return;
    try { dibujarPortada(m); } catch (e) { console.error("Temporada 2027: portada", e); }
    try { if (m.dt) { dibujarDT(m.dt); dibujarDTyFerro(m.dt); } } catch (e) { console.error("Temporada 2027: DT", e); }
    try { (m.altas || []).forEach(dibujarAlta); } catch (e) { console.error("Temporada 2027: altas", e); }
  },
};
