// ==========================================================
//  Ramo de rosas + enredadera, en "pantalla de puntos"
//  (inspirado en el vídeo de la flor: lluvia verde, el ramo
//   crece, salen los capullos y se abren las rosas)
//
//  - El ramo se queda arriba, al principio de la carta.
//  - Según se baja, una enredadera de rosas va creciendo por
//    los dos lados hasta el final, tenga la carta el largo que tenga.
// ==========================================================
(() => {
  const lienzo = document.getElementById('fondo-ramo'); // lienzo del ramo (primera pantalla)
  const marcador = document.getElementById('marcador-ramo'); // punto de la carta donde empieza
  if (!lienzo) return;
  const ctx = lienzo.getContext('2d');

  // ----- Ajustes que puedes tocar -----
  const DISOLVER_AL_FINAL = false; // true = al acabar, el ramo se deshace en puntitos
  const CRECER_INI = 0.7,
    CRECER_DUR = 3.6; // segundos: crecimiento de los tallos
  const FLOR_INI = 4.7,
    FLOR_DUR = 2.4; // segundos: apertura de las rosas
  const T_FIN = 9.2; // fin de la animación del ramo
  const T_DISOLVER = 12,
    DUR_DISOLVER = 3;
  const MARGEN_MINIMO = 170; // px libres a cada lado de la carta para poner un ramo a cada lado
  const ENREDADERA = true; // false = sin enredadera por los lados
  const ALTO_TRAMO = 420; // px de cada tramo de enredadera
  const T_FRENTE = 2.4,
    T_ROSA = 1.4; // segundos: lo que tarda en crecer cada tramo y en abrirse sus rosas
  // -------------------------------------

  const T_TRAMO = T_FRENTE + T_ROSA;
  const W = 160,
    H = 160; // resolución "de puntos" del ramo
  const fuente = document.createElement('canvas');
  fuente.width = W;
  fuente.height = H;
  const fx = fuente.getContext('2d', { willReadFrequently: true });
  let S = 3,
    TAM = 2; // separación y tamaño de cada punto del ramo

  // ---------- utilidades ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const suave = (x) => x * x * (3 - 2 * x);
  const salidaCubica = (x) => 1 - Math.pow(1 - x, 3);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mezclar = (a, b, t) => {
    const A = hex(a),
      B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };
  const hash = (x, y) => {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  };
  const ruido = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ruido[y * W + x] = hash(x, y);

  const VERDE = '#62b93d',
    VERDE_OSC = '#3b8a2a';

  // ---------- piezas de dibujo (valen para el ramo y la enredadera) ----------
  function hoja(c, x, y, ang, largo, ancho) {
    c.beginPath();
    c.ellipse(
      x + Math.cos(ang) * largo * 0.5,
      y + Math.sin(ang) * largo * 0.5,
      largo * 0.5,
      ancho * 0.5,
      ang,
      0,
      Math.PI * 2,
    );
    c.fillStyle = VERDE;
    c.fill();
    c.strokeStyle = VERDE_OSC;
    c.lineWidth = 0.7;
    c.stroke();
  }

  function capullo(c, x, y, tam, ang) {
    if (tam <= 0) return;
    c.beginPath();
    c.ellipse(
      x + Math.cos(ang) * tam * 0.6,
      y + Math.sin(ang) * tam * 0.6,
      tam * 1.3,
      tam * 0.8,
      ang,
      0,
      Math.PI * 2,
    );
    c.fillStyle = '#8fd44a';
    c.fill();
    c.strokeStyle = VERDE_OSC;
    c.lineWidth = 0.7;
    c.stroke();
  }

  // Rosa: R = radio final, b = cuánto se ha abierto (0 a 1)
  function rosa(c, x, y, R, b, color) {
    const r0 = Math.max(2, R * 0.25);
    const r = r0 + (R - r0) * salidaCubica(b);
    const tinte = suave(clamp(b * 1.6));
    const base = mezclar('#8fd44a', color, tinte);
    const oscuro = (k) => mezclar(color, '#2a0610', k);
    const claro = (k) => mezclar(color, '#ffffff', k);
    c.beginPath();
    c.arc(x, y, r * 0.88, 0, Math.PI * 2);
    c.fillStyle = tinte < 0.4 ? mezclar('#62b93d', '#2a0610', tinte) : oscuro(0.3);
    c.fill();
    const capas = [
      { n: 5, d: 0.56, r: 0.46, col: tinte > 0.3 ? claro(0.22) : base },
      { n: 5, d: 0.4, r: 0.4, col: base },
      { n: 4, d: 0.24, r: 0.34, col: tinte > 0.3 ? oscuro(0.16) : base },
      { n: 3, d: 0.1, r: 0.28, col: tinte > 0.3 ? oscuro(0.3) : base },
    ];
    capas.forEach((capa, k) => {
      const off = k * 0.8 + (1 - b) * 1.6;
      for (let i = 0; i < capa.n; i++) {
        const a = off + (i / capa.n) * Math.PI * 2;
        c.beginPath();
        c.arc(
          x + Math.cos(a) * r * capa.d,
          y + Math.sin(a) * r * capa.d,
          r * capa.r,
          0,
          Math.PI * 2,
        );
        c.fillStyle = capa.col;
        c.fill();
        c.strokeStyle = 'rgba(60,0,20,.3)';
        c.lineWidth = 0.6;
        c.stroke();
      }
    });
    c.strokeStyle = 'rgba(30,0,10,.55)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.arc(x, y, r * 0.1, 0.3, 5.3);
    c.stroke();
  }

  // ---------- medidas de la pantalla (las usan el ramo y la enredadera) ----------
  function medidas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = document.documentElement.clientWidth || window.innerWidth;
    const ch = window.innerHeight;
    const carta = document.querySelector('.carta');
    const anchoCarta = carta ? carta.getBoundingClientRect().width : 560;
    const margen = (cw - anchoCarta) / 2;
    const lados = margen >= MARGEN_MINIMO; // pantalla ancha: un ramo a cada lado
    const lado = lados
      ? Math.min(margen * 1.4, ch * 0.9, 700) // tamaño de cada ramo lateral
      : Math.min(cw * 1.05, ch * 1.0, 900); // un solo ramo detrás de la carta
    const centro = Math.max(margen / 2, lado * 0.4); // centro del ramo lateral (sin salirse de la pantalla)
    return { dpr, cw, ch, margen, lados, lado, centro };
  }

  // =====================================================
  //  EL RAMO
  // =====================================================
  const colores = ['#ff6b8b', '#e5446d', '#f6a5b8', '#d90f45', '#ff8fa8', '#c1123f'];
  const angulos = [-52, -42, -32, -22, -12, 0, 12, 22, 32, 42, 52];

  const tallos = angulos.map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const larga = i % 2 === 0; // alterna tallos largos y cortos
    const largo = (larga ? 92 : 72) - Math.abs(deg) * 0.35;
    return {
      deg,
      i,
      color: colores[i % colores.length],
      flor: true,
      radio: (larga ? 15.5 : 13.5) - Math.abs(deg) * 0.03,
      p0: { x: 80, y: 150 },
      p1: { x: 80 + Math.sin(a) * largo * 0.3, y: 150 - largo * 0.55 },
      p2: { x: 80 + Math.sin(a) * largo, y: 150 - Math.cos(a) * largo },
      retraso: (Math.abs(deg) / 52) * 0.5,
      retrasoFlor: (Math.abs(deg) / 52) * 1.4,
    };
  });
  // Tallos de relleno (solo hojas)
  [-58, -20, 20, 58].forEach((deg, k) => {
    const a = (deg * Math.PI) / 180,
      largo = 56 + k * 3;
    tallos.push({
      deg,
      i: 20 + k,
      flor: false,
      color: VERDE,
      p0: { x: 80, y: 150 },
      p1: { x: 80 + Math.sin(a) * largo * 0.35, y: 150 - largo * 0.5 },
      p2: { x: 80 + Math.sin(a) * largo, y: 150 - Math.cos(a) * largo },
      retraso: 0.2 + k * 0.1,
      retrasoFlor: 0,
    });
  });
  const ordenCabezas = tallos.filter((t) => t.flor).sort((a, b) => a.p2.y - b.p2.y);

  const punto = (s, t) => {
    const u = 1 - t;
    return {
      x: u * u * s.p0.x + 2 * u * t * s.p1.x + t * t * s.p2.x,
      y: u * u * s.p0.y + 2 * u * t * s.p1.y + t * t * s.p2.y,
    };
  };
  const tangente = (s, t) => {
    const u = 1 - t;
    return Math.atan2(
      2 * u * (s.p1.y - s.p0.y) + 2 * t * (s.p2.y - s.p1.y),
      2 * u * (s.p1.x - s.p0.x) + 2 * t * (s.p2.x - s.p1.x),
    );
  };

  function dibujarTallo(s, g) {
    fx.strokeStyle = VERDE;
    fx.lineWidth = 2;
    fx.lineCap = 'round';
    fx.beginPath();
    const N = 26;
    for (let k = 0; k <= N; k++) {
      const p = punto(s, (k / N) * g);
      k === 0 ? fx.moveTo(p.x, p.y) : fx.lineTo(p.x, p.y);
    }
    fx.stroke();
  }

  function dibujarHojas(s, g) {
    const posiciones = s.flor ? [0.3, 0.5, 0.7] : [0.35, 0.55, 0.75, 1];
    posiciones.forEach((tt, k) => {
      const crec = clamp((g - tt) * 5);
      if (crec <= 0) return;
      const p = punto(s, tt),
        tan = tangente(s, tt);
      const lado = (k + s.i) % 2 === 0 ? 1 : -1;
      hoja(fx, p.x, p.y, tan + lado * 0.95, 15 * crec, 6 * crec);
    });
  }

  function dibujarCabeza(s, g, b) {
    const p = punto(s, g),
      tan = tangente(s, g);
    if (b <= 0) {
      capullo(fx, p.x, p.y, 4.2 * clamp((g - 0.3) * 2), tan);
      return;
    }
    rosa(fx, p.x, p.y, s.radio, b, s.color);
  }

  function dibujarPlanta(t) {
    fx.clearRect(0, 0, W, H);
    const crecimiento = new Map();
    tallos.forEach((s) => {
      const g = suave(clamp((t - CRECER_INI - s.retraso) / CRECER_DUR));
      crecimiento.set(s, g);
      if (g > 0) dibujarTallo(s, g);
    });
    tallos.forEach((s) => {
      const g = crecimiento.get(s);
      if (g > 0) dibujarHojas(s, g);
    });
    ordenCabezas.forEach((s) => {
      const g = crecimiento.get(s);
      if (g <= 0) return;
      dibujarCabeza(s, g, clamp((t - FLOR_INI - s.retrasoFlor) / FLOR_DUR));
    });
  }

  // ---------- lluvia verde ----------
  let gotas = [],
    columnas = 0,
    filas = 0;
  function nuevaGota(inicial) {
    return {
      x: Math.floor(Math.random() * columnas),
      y: inicial ? -Math.random() * filas * 0.6 : -Math.random() * 20,
      v: 45 + Math.random() * 55,
      largo: 6 + Math.floor(Math.random() * 9),
    };
  }
  function crearGotas() {
    gotas = Array.from({ length: Math.max(40, Math.round(columnas / 3)) }, () => nuevaGota(true));
  }

  // ---------- pintado en puntos ----------
  function pintar(t, dt) {
    dibujarPlanta(t);
    const datos = fx.getImageData(0, 0, W, H).data;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);

    // lluvia (por toda la primera pantalla)
    if (t < 7) {
      const llueve = t < 3.4;
      ctx.fillStyle = 'rgb(95,190,60)';
      gotas.forEach((g, idx) => {
        g.y += g.v * dt;
        if (g.y - g.largo > filas) {
          if (llueve) gotas[idx] = nuevaGota(false);
          else g.muerta = true;
        }
        if (g.muerta) return;
        for (let k = 0; k < g.largo; k++) {
          const yy = Math.floor(g.y) - k;
          if (yy < 0 || yy >= filas) continue;
          ctx.globalAlpha = (1 - k / g.largo) * 0.6;
          ctx.fillRect(
            Math.round(g.x * S + S * 0.25),
            Math.round(yy * S),
            Math.max(1, Math.round(S * 0.5)),
            TAM,
          );
        }
      });
      ctx.globalAlpha = 1;
    }

    // puntos del ramo (se calculan una vez y se dibujan en cada posición)
    const d = DISOLVER_AL_FINAL ? clamp((t - T_DISOLVER) / DUR_DISOLVER) : 0;
    const celdas = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (datos[i + 3] < 90) continue;
        const r = ruido[y * W + x];
        let px = x,
          py = y;
        if (d > 0) {
          if (r < d) continue;
          px += (hash(y, x) - 0.5) * d * 46;
          py -= d * (10 + hash(x + 7, y) * 50);
        }
        const br = 1 + r * 0.18;
        celdas.push(
          px,
          py,
          `rgb(${Math.min(255, datos[i] * br) | 0},${Math.min(255, datos[i + 1] * br) | 0},${Math.min(255, datos[i + 2] * br) | 0})`,
        );
      }
    }
    for (const pos of posiciones) {
      for (let k = 0; k < celdas.length; k += 3) {
        const px = pos.espejo ? W - 1 - celdas[k] : celdas[k];
        ctx.fillStyle = celdas[k + 2];
        ctx.fillRect(pos.ox + Math.round(px * S), pos.oy + Math.round(celdas[k + 1] * S), TAM, TAM);
      }
    }
  }

  // ---------- control del ramo ----------
  let iniciado = false,
    corriendo = false,
    tUltimo = 0;
  let posiciones = [{ ox: 0, oy: 0, espejo: false }];

  function preparar() {
    const m = medidas();
    lienzo.style.height = m.ch + 'px'; // el ramo ocupa la primera pantalla y se queda arriba
    lienzo.width = Math.round(m.cw * m.dpr);
    lienzo.height = Math.round(m.ch * m.dpr);

    S = (m.lado * m.dpr) / W;
    S = S >= 3 ? Math.round(S) : Math.max(1.2, S); // con ramos pequeños, los puntos se afinan
    TAM = Math.max(1, Math.round(S - (S >= 3 ? 1 : 0.35)));
    columnas = Math.floor(lienzo.width / S);
    filas = Math.floor(lienzo.height / S);

    const oy = lienzo.height - H * S + 6 * S; // pegado abajo de la primera pantalla
    if (m.lados) {
      const izq = m.centro * m.dpr,
        der = (m.cw - m.centro) * m.dpr;
      posiciones = [
        { ox: Math.round(izq - (W * S) / 2), oy, espejo: false },
        { ox: Math.round(der - (W * S) / 2), oy, espejo: true }, // el de la derecha, en espejo
      ];
    } else {
      posiciones = [{ ox: Math.floor((lienzo.width - W * S) / 2), oy, espejo: false }];
    }
  }

  function reproducir() {
    if (corriendo || iniciado) return;
    corriendo = iniciado = true;
    preparar();
    crearGotas();
    lienzo.classList.add('activo');
    const t0 = performance.now();
    let ultimo = t0;
    const fin = DISOLVER_AL_FINAL ? T_DISOLVER + DUR_DISOLVER : T_FIN;

    function cuadro(ahora) {
      const t = (ahora - t0) / 1000;
      const dt = Math.min(0.05, (ahora - ultimo) / 1000);
      ultimo = ahora;
      tUltimo = Math.min(t, fin);
      pintar(t, dt);
      if (t < fin) requestAnimationFrame(cuadro);
      else corriendo = false;
    }
    requestAnimationFrame(cuadro);
  }

  // =====================================================
  //  LA ENREDADERA (los dos lados de la carta, hasta abajo)
  // =====================================================
  const colRosas = ['#ff6b8b', '#e5446d', '#f6a5b8', '#d90f45', '#ff8fa8', '#c1123f'];
  const colFlores = ['#fff1f3', '#ffd0da', '#ffe9a8', '#ffffff'];
  const crecidos = new Set(); // tramos que ya han crecido (para no repetirlos si cambia el tamaño)
  let capa = null,
    observadorTramos = null,
    tramos = [],
    G = null;
  let enredaderaLista = false;

  function crearElementos(i) {
    const { Hc, Wc } = G;
    const h = (k) => hash(i * 31 + k, 977 + k);
    const rosas = [],
      hojas = [],
      flores = [];
    [0.3, 0.78].forEach((fy, k) => {
      const y = Math.round(Hc * (fy + (h(k) - 0.5) * 0.08));
      rosas.push({
        y,
        signo: (i + k) % 2 === 0 ? 1 : -1,
        color: colRosas[(i * 2 + k) % colRosas.length],
        inicio: (y / Hc) * T_FRENTE * 0.9 + 0.3,
      });
    });
    const nh = Math.max(4, Math.round(Hc / 22));
    for (let k = 0; k < nh; k++) {
      hojas.push({
        y: 6 + ((k + 0.5 * h(50 + k)) * (Hc - 12)) / nh,
        signo: k % 2 ? 1 : -1,
        lado: k % 2 ? 1 : -1,
      });
    }
    for (let k = 0; k < 3; k++) {
      flores.push({
        y: Hc * (0.14 + 0.3 * k + 0.08 * h(90 + k)),
        signo: k % 2 ? 1 : -1,
        color: colFlores[Math.floor(h(70 + k) * colFlores.length)],
      });
    }
    return { rosas, hojas, flores };
  }

  function dibujarTramo(tl, t) {
    const { Wc, Hc, amp, K, R, largoHoja } = G;
    const f = tl.fx,
      i = tl.i;
    f.clearRect(0, 0, Wc, Hc);
    const frente = suave(clamp(t / T_FRENTE)) * Hc;
    const xh = (y, sg) => Wc / 2 + sg * amp * Math.sin((i * Hc + y) * K);

    // dos tallos que se cruzan, como una trenza
    f.lineCap = 'round';
    for (const sg of [1, -1]) {
      for (const [col, ancho] of [
        [VERDE_OSC, 2.6],
        [VERDE, 1.4],
      ]) {
        f.strokeStyle = col;
        f.lineWidth = ancho;
        f.beginPath();
        for (let y = 0; y <= frente; y++) {
          const x = xh(y, sg);
          y === 0 ? f.moveTo(x, y) : f.lineTo(x, y);
        }
        f.stroke();
      }
    }
    // hojas
    tl.hojas.forEach((ho) => {
      if (ho.y > frente) return;
      const crec = clamp((frente - ho.y) / 16);
      hoja(
        f,
        xh(ho.y, ho.signo),
        ho.y,
        ho.lado > 0 ? 0.65 : Math.PI - 0.65,
        largoHoja * crec,
        largoHoja * 0.42 * crec,
      );
    });
    // florecillas
    tl.flores.forEach((fl) => {
      if (fl.y > frente) return;
      const crec = clamp((frente - fl.y) / 14),
        x = xh(fl.y, fl.signo),
        rf = Math.max(2, Math.min(3.2, Wc * 0.05)) * crec;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        f.beginPath();
        f.arc(x + Math.cos(a) * rf, fl.y + Math.sin(a) * rf, rf * 0.8, 0, Math.PI * 2);
        f.fillStyle = fl.color;
        f.fill();
      }
      f.beginPath();
      f.arc(x, fl.y, rf * 0.5, 0, Math.PI * 2);
      f.fillStyle = '#f2c230';
      f.fill();
    });
    // rosas
    tl.rosas.forEach((ro) => {
      if (frente < ro.y - 2) return;
      const x = xh(ro.y, ro.signo);
      const b = clamp((t - ro.inicio) / T_ROSA);
      if (b <= 0) capullo(f, x, ro.y, R * 0.4 * clamp((frente - ro.y) / 10 + 0.3), Math.PI / 2);
      else rosa(f, x, ro.y, R, b, ro.color);
    });
    puntosTramo(tl);
  }

  function puntosTramo(tl) {
    const { Wc, Hc, S: s, TAM: tam } = G;
    const datos = tl.fx.getImageData(0, 0, Wc, Hc).data;
    const c = tl.ctxL;
    c.clearRect(0, 0, tl.cv.width, tl.cv.height);
    for (let y = 0; y < Hc; y++) {
      for (let x = 0; x < Wc; x++) {
        const k = (y * Wc + x) * 4;
        if (datos[k + 3] < 90) continue;
        const br = 1 + hash(x, y + tl.i * Hc) * 0.18;
        c.fillStyle = `rgb(${Math.min(255, datos[k] * br) | 0},${Math.min(255, datos[k + 1] * br) | 0},${Math.min(255, datos[k + 2] * br) | 0})`;
        c.fillRect(x * s, y * s, tam, tam);
      }
    }
    tl.ctxR.clearRect(0, 0, tl.cv.width, tl.cv.height);
    tl.ctxR.drawImage(tl.cv, 0, 0); // el lado derecho es el izquierdo en espejo
  }

  let animando = false;
  function paso(ahora) {
    let hay = false;
    for (const tl of tramos) {
      if (tl.estado !== 1) continue;
      const t = (ahora - tl.t0) / 1000;
      if (t >= T_TRAMO + 0.3) {
        dibujarTramo(tl, T_TRAMO + 1);
        tl.estado = 2;
        crecidos.add(tl.i);
      } else {
        dibujarTramo(tl, t);
        hay = true;
      }
    }
    if (hay) requestAnimationFrame(paso);
    else animando = false;
  }
  function arrancarBucle() {
    if (!animando) {
      animando = true;
      requestAnimationFrame(paso);
    }
  }

  function prepararEnredadera() {
    if (!ENREDADERA) return;
    if (!capa) {
      capa = document.createElement('div');
      capa.className = 'capa-enredadera';
      document.body.appendChild(capa);
    }
    capa.textContent = '';
    if (observadorTramos) observadorTramos.disconnect();
    tramos = [];

    const m = medidas();
    const anchoCss = m.lados
      ? Math.min(m.centro * 1.8, 230)
      : Math.max(46, Math.min(m.margen + 28, 120));
    const centro = m.lados ? m.centro : anchoCss / 2;
    const s = Math.max(2, Math.round((anchoCss > 100 ? 3 : 2) * m.dpr));
    const Wc = Math.max(10, Math.floor((anchoCss * m.dpr) / s));
    const Hc = Math.max(40, Math.round((ALTO_TRAMO * m.dpr) / s));
    const anchoReal = (Wc * s) / m.dpr,
      altoReal = (Hc * s) / m.dpr;
    G = {
      Wc,
      Hc,
      S: s,
      TAM: Math.max(1, s - 1),
      amp: Wc * 0.26,
      K: 0.085,
      R: Math.max(4, Math.min(13, Math.floor(Wc * 0.22))),
      largoHoja: clamp(Wc * 0.3, 6, 16),
    };

    const yIni = m.ch - 40; // empieza donde acaba el ramo
    const docH = document.documentElement.scrollHeight;
    const n = Math.max(0, Math.ceil((docH - 20 - yIni) / altoReal));

    observadorTramos = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach((e) => {
          if (!e.isIntersecting) return;
          const tl = e.target.__tramo;
          if (tl.estado === 0) {
            tl.estado = 1;
            tl.t0 = performance.now();
            arrancarBucle();
          }
          obs.unobserve(e.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px' },
    );

    for (let i = 0; i < n; i++) {
      const crear = (espejo) => {
        const cv = document.createElement('canvas');
        cv.className = 'tramo';
        cv.width = Wc * s;
        cv.height = Hc * s;
        cv.style.width = anchoReal + 'px';
        cv.style.height = altoReal + 'px';
        cv.style.top = yIni + i * altoReal + 'px';
        cv.style.left = (espejo ? m.cw - centro - anchoReal / 2 : centro - anchoReal / 2) + 'px';
        if (espejo) cv.style.transform = 'scaleX(-1)';
        capa.appendChild(cv);
        return cv;
      };
      const cv = crear(false),
        cvR = crear(true);
      const src = document.createElement('canvas');
      src.width = Wc;
      src.height = Hc;
      const tl = {
        i,
        cv,
        ctxL: cv.getContext('2d'),
        ctxR: cvR.getContext('2d'),
        fx: src.getContext('2d', { willReadFrequently: true }),
        estado: 0,
        t0: 0,
        ...crearElementos(i),
      };
      cv.__tramo = tl;
      tramos.push(tl);
      if (crecidos.has(i)) {
        tl.estado = 2;
        dibujarTramo(tl, T_TRAMO + 1);
      } else observadorTramos.observe(cv);
    }
    enredaderaLista = true;
  }

  // =====================================================
  //  EVENTOS
  // =====================================================
  // Si cambia el tamaño de la pantalla o de la carta, se recoloca todo
  let ultCw = 0,
    ultCh = 0,
    ultDoc = 0,
    temporizador;
  function revisar() {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      const cw = document.documentElement.clientWidth,
        ch = window.innerHeight,
        doc = document.documentElement.scrollHeight;
      const cambio =
        Math.abs(cw - ultCw) > 2 || Math.abs(ch - ultCh) > 150 || Math.abs(doc - ultDoc) > 30;
      if (!cambio) return;
      ultCw = cw;
      ultCh = ch;
      ultDoc = doc;
      if (iniciado && !corriendo) {
        preparar();
        pintar(tUltimo, 0);
      }
      if (enredaderaLista) prepararEnredadera();
    }, 250);
  }
  window.addEventListener('resize', revisar);
  if (window.ResizeObserver) new ResizeObserver(revisar).observe(document.body);

  // La carta ya se ve: sale la enredadera y el ramo empieza al llegar al marcador
  window.addEventListener('carta-lista', () => {
    ultCw = document.documentElement.clientWidth;
    ultCh = window.innerHeight;
    ultDoc = document.documentElement.scrollHeight;
    prepararEnredadera();
    if (!marcador) {
      setTimeout(reproducir, 1500);
      return;
    }
    new IntersectionObserver((entradas, obs) => {
      if (entradas[0].isIntersecting) {
        reproducir();
        obs.disconnect();
      }
    }).observe(marcador);
  });
})();
