// ==========================================================
//  Ramo de rosas en "pantalla de puntos"
//  (inspirado en el vídeo de la flor: lluvia verde, el ramo
//   crece, salen los capullos, se abren y aparece el nombre)
// ==========================================================
(() => {
  const lienzo = document.getElementById('fondo-ramo'); // lienzo fijo del fondo
  const marcador = document.getElementById('marcador-ramo'); // punto de la carta donde empieza
  if (!lienzo) return;
  const ctx = lienzo.getContext('2d');

  // ----- Ajustes que puedes tocar -----
  const DISOLVER_AL_FINAL = false; // true = al acabar, el ramo se deshace en puntitos
  const CRECER_INI = 0.7,
    CRECER_DUR = 3.6; // segundos: crecimiento de los tallos
  const FLOR_INI = 4.7,
    FLOR_DUR = 2.4; // segundos: apertura de las rosas
  const T_FIN = 9.2; // fin de la animación
  const T_DISOLVER = 12,
    DUR_DISOLVER = 3;
  const MARGEN_MINIMO = 170; // px libres a cada lado de la carta para poner un ramo a cada lado
  // -------------------------------------

  const W = 160,
    H = 160; // resolución "de puntos"
  const fuente = document.createElement('canvas');
  fuente.width = W;
  fuente.height = H;
  const fx = fuente.getContext('2d', { willReadFrequently: true });
  let S = 3,
    TAM = 2; // tamaño de cada punto en pantalla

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

  // ---------- la planta ----------
  const VERDE = '#62b93d',
    VERDE_OSC = '#3b8a2a';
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

  function hoja(x, y, ang, largo, ancho) {
    fx.beginPath();
    fx.ellipse(
      x + Math.cos(ang) * largo * 0.5,
      y + Math.sin(ang) * largo * 0.5,
      largo * 0.5,
      ancho * 0.5,
      ang,
      0,
      Math.PI * 2,
    );
    fx.fillStyle = VERDE;
    fx.fill();
    fx.strokeStyle = VERDE_OSC;
    fx.lineWidth = 0.7;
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
      hoja(p.x, p.y, tan + lado * 0.95, 15 * crec, 6 * crec);
    });
  }

  function dibujarCabeza(s, g, b) {
    const p = punto(s, g),
      tan = tangente(s, g);
    if (b <= 0) {
      // capullo verde
      const c = 4.2 * clamp((g - 0.3) * 2);
      if (c <= 0) return;
      fx.beginPath();
      fx.ellipse(
        p.x + Math.cos(tan) * c * 0.6,
        p.y + Math.sin(tan) * c * 0.6,
        c * 1.3,
        c * 0.8,
        tan,
        0,
        Math.PI * 2,
      );
      fx.fillStyle = '#8fd44a';
      fx.fill();
      fx.strokeStyle = VERDE_OSC;
      fx.lineWidth = 0.7;
      fx.stroke();
      return;
    }
    const r = 4 + (s.radio - 4) * salidaCubica(b);
    const tinte = suave(clamp(b * 1.6));
    const base = mezclar('#8fd44a', s.color, tinte);
    const oscuro = (k) => mezclar(s.color, '#2a0610', k);
    const claro = (k) => mezclar(s.color, '#ffffff', k);
    // base (cáliz)
    fx.beginPath();
    fx.arc(p.x, p.y, r * 0.88, 0, Math.PI * 2);
    fx.fillStyle = tinte < 0.4 ? mezclar('#62b93d', '#2a0610', tinte) : oscuro(0.3);
    fx.fill();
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
        fx.beginPath();
        fx.arc(
          p.x + Math.cos(a) * r * capa.d,
          p.y + Math.sin(a) * r * capa.d,
          r * capa.r,
          0,
          Math.PI * 2,
        );
        fx.fillStyle = capa.col;
        fx.fill();
        fx.strokeStyle = 'rgba(60,0,20,.3)';
        fx.lineWidth = 0.6;
        fx.stroke();
      }
    });
    fx.strokeStyle = 'rgba(30,0,10,.55)';
    fx.lineWidth = 0.7;
    fx.beginPath();
    fx.arc(p.x, p.y, r * 0.1, 0.3, 5.3);
    fx.stroke();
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

    // lluvia (por toda la pantalla)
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

  // ---------- control ----------
  let iniciado = false,
    corriendo = false,
    tUltimo = 0;
  let posiciones = [{ ox: 0, oy: 0, espejo: false }];

  function preparar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = lienzo.clientWidth || window.innerWidth;
    const ch = lienzo.clientHeight || window.innerHeight;
    lienzo.width = Math.round(cw * dpr);
    lienzo.height = Math.round(ch * dpr);

    // ¿Cuánto sitio queda a cada lado de la carta?
    const carta = document.querySelector('.carta');
    const anchoCarta = carta ? carta.getBoundingClientRect().width : 560;
    const margen = (cw - anchoCarta) / 2;
    const aLosLados = margen >= MARGEN_MINIMO; // pantalla ancha: un ramo a cada lado

    const lado = aLosLados
      ? Math.min(margen * 1.4, ch * 0.9, 700) // tamaño de cada ramo lateral (parte queda bajo el papel)
      : Math.min(cw * 1.05, ch * 1.0, 900); // un solo ramo detrás de la carta
    S = (lado * dpr) / W;
    S = S >= 3 ? Math.round(S) : Math.max(1.2, S); // con ramos pequeños, los puntos se afinan
    TAM = Math.max(1, Math.round(S - (S >= 3 ? 1 : 0.35)));
    columnas = Math.floor(lienzo.width / S);
    filas = Math.floor(lienzo.height / S);

    const oy = lienzo.height - H * S + 6 * S; // pegado abajo
    if (aLosLados) {
      const centro = Math.max(margen / 2, lado * 0.4); // que no se salga de la pantalla
      const izq = centro * dpr,
        der = (cw - centro) * dpr;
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

  // Si cambia el tamaño de la pantalla (o se gira el móvil), se vuelve a dibujar
  let temporizador;
  window.addEventListener('resize', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      if (!iniciado || corriendo) return;
      preparar();
      pintar(tUltimo, 0);
    }, 200);
  });

  // Empieza cuando ella llega al marcador de la carta (y la carta ya se ve)
  window.addEventListener('carta-lista', () => {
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
