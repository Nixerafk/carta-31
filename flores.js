// ==========================================================
//  Explosión de flores al abrir la carta
//  (inspirada en el vídeo de referencia: primero un corazón
//   de flores y luego se llena toda la pantalla)
// ==========================================================
const Flores = (() => {
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const TAM_SPRITE = 192; // resolución de cada flor dibujada
  const DURACION_FLOR = 0.75; // segundos que tarda en abrirse cada flor
  const T_FUNDIDO = 4.6; // cuándo empiezan a difuminarse las flores
  const T_FIN = T_FUNDIDO + 2.0; // cuándo se elimina el lienzo

  // ---------- utilidades de color ----------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mezclar = (a, b, t) => {
    const A = hex(a),
      B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- dibujo de cada tipo de flor ----------
  function circulo(ctx, x, y, r, relleno, borde) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = relleno;
    ctx.fill();
    if (borde) {
      ctx.strokeStyle = borde;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  function elipse(ctx, x, y, rx, ry, ang, relleno, borde) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    ctx.fillStyle = relleno;
    ctx.fill();
    if (borde) {
      ctx.strokeStyle = borde;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function rosa(ctx, s, base) {
    const c = s / 2,
      R = s * 0.46;
    const capas = [
      { n: 7, d: 0.56, r: 0.42, col: mezclar(base, '#ffffff', 0.35) },
      { n: 6, d: 0.42, r: 0.38, col: mezclar(base, '#ffffff', 0.12) },
      { n: 5, d: 0.28, r: 0.32, col: base },
      { n: 4, d: 0.14, r: 0.26, col: mezclar(base, '#6b1a2a', 0.25) },
    ];
    capas.forEach((capa) => {
      const off = Math.random() * 6;
      for (let i = 0; i < capa.n; i++) {
        const a = off + (i / capa.n) * Math.PI * 2;
        circulo(
          ctx,
          c + Math.cos(a) * R * capa.d,
          c + Math.sin(a) * R * capa.d,
          R * capa.r,
          capa.col,
          'rgba(150,70,80,.35)',
        );
      }
    });
    ctx.strokeStyle = 'rgba(120,40,55,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, c, R * 0.12, 0.4, 5.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c + 2, c, R * 0.22, 3.2, 8.2);
    ctx.stroke();
  }

  function margarita(ctx, s) {
    const c = s / 2,
      R = s * 0.46,
      n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      elipse(
        ctx,
        c + Math.cos(a) * R * 0.58,
        c + Math.sin(a) * R * 0.58,
        R * 0.42,
        R * 0.17,
        a,
        '#ffffff',
        'rgba(190,180,170,.6)',
      );
    }
    circulo(ctx, c, c, R * 0.3, '#f4c542', 'rgba(190,130,20,.6)');
    circulo(ctx, c, c, R * 0.14, '#e0a21f');
  }

  function pensamiento(ctx, s, col1, col2) {
    const c = s / 2,
      R = s * 0.46;
    const petalos = [
      [-0.45, -0.5, 0.5, col1],
      [0.45, -0.5, 0.5, col1],
      [-0.62, 0.05, 0.46, col2],
      [0.62, 0.05, 0.46, col2],
      [0, 0.55, 0.55, mezclar(col2, '#ffffff', 0.3)],
    ];
    petalos.forEach(([x, y, r, col]) =>
      circulo(ctx, c + x * R, c + y * R, r * R, col, 'rgba(60,40,110,.4)'),
    );
    circulo(ctx, c, c, R * 0.2, '#f7d65a');
    circulo(ctx, c, c, R * 0.08, '#4a2a7a');
  }

  function florecilla(ctx, s, col) {
    const c = s / 2,
      R = s * 0.46;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      circulo(
        ctx,
        c + Math.cos(a) * R * 0.5,
        c + Math.sin(a) * R * 0.5,
        R * 0.42,
        col,
        'rgba(160,110,40,.4)',
      );
    }
    circulo(ctx, c, c, R * 0.22, mezclar(col, '#a0641e', 0.5));
  }

  function campanilla(ctx, s, col) {
    const c = s / 2,
      R = s * 0.46;
    for (let k = 0; k < 7; k++) {
      const px = c + rnd(-0.5, 0.5) * R,
        py = c + rnd(-0.5, 0.5) * R,
        r = R * rnd(0.22, 0.3);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + k;
        circulo(
          ctx,
          px + Math.cos(a) * r * 0.7,
          py + Math.sin(a) * r * 0.7,
          r * 0.7,
          col,
          'rgba(80,80,150,.35)',
        );
      }
      circulo(ctx, px, py, r * 0.3, '#fff6d0');
    }
  }

  function crearSprite(dibujar) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = TAM_SPRITE;
    dibujar(cv.getContext('2d'), TAM_SPRITE);
    return cv;
  }

  function crearSprites() {
    const lista = [];
    const rosas = ['#f4a6a0', '#ee8e92', '#e5707f', '#f7c4b0', '#fbd5c2'];
    rosas.forEach((col) => {
      lista.push(crearSprite((c, s) => rosa(c, s, col)));
      lista.push(crearSprite((c, s) => rosa(c, s, col)));
    });
    lista.push(crearSprite(margarita), crearSprite(margarita));
    lista.push(crearSprite((c, s) => pensamiento(c, s, '#8e6fcf', '#b7a3ea')));
    lista.push(crearSprite((c, s) => pensamiento(c, s, '#7d93df', '#a9b9f0')));
    lista.push(crearSprite((c, s) => florecilla(c, s, '#f6d66f')));
    lista.push(crearSprite((c, s) => florecilla(c, s, '#fbd9a6')));
    lista.push(crearSprite((c, s) => campanilla(c, s, '#aeb4ec')));
    lista.push(crearSprite((c, s) => campanilla(c, s, '#c3b1ea')));
    return lista;
  }

  // ---------- colocación de las flores ----------
  function dentroCorazon(x, y, escala) {
    const nx = x / escala,
      ny = -y / escala + 0.1;
    return Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny <= 0;
  }

  function generar(w, h, sprites) {
    const base = Math.max(64, Math.min(120, Math.min(w, h) / 5));
    const paso = base * 0.58;
    const cx = w / 2,
      cy = h / 2;
    const escala = Math.min(w, h) * 0.3;
    const maxDist = Math.hypot(cx, cy);
    const lista = [];
    for (let y = -paso; y < h + paso * 1.5; y += paso) {
      for (let x = -paso; x < w + paso * 1.5; x += paso) {
        const px = x + rnd(-0.35, 0.35) * paso;
        const py = y + rnd(-0.35, 0.35) * paso;
        const dist = Math.hypot(px - cx, py - cy);
        const corazon = dentroCorazon(px - cx, py - cy, escala);
        lista.push({
          x: px,
          y: py,
          tam: base * rnd(0.8, 1.4),
          sprite: sprites[Math.floor(Math.random() * sprites.length)],
          rot: rnd(0, 6.28),
          giro: rnd(-1, 1),
          delay: corazon
            ? (dist / escala) * 0.55 + rnd(0, 0.35)
            : 1.35 + (dist / maxDist) * 1.9 + rnd(0, 0.35),
        });
      }
    }
    return lista.sort((a, b) => a.delay - b.delay);
  }

  const salida = (x) => {
    const c1 = 1.70158,
      c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  // ---------- animación ----------
  function iniciar({ alMostrarCarta } = {}) {
    const w = window.innerWidth,
      h = window.innerHeight;
    const lienzo = document.createElement('canvas');
    lienzo.className = 'flores';
    lienzo.width = w * DPR;
    lienzo.height = h * DPR;
    document.body.appendChild(lienzo);
    const ctx = lienzo.getContext('2d');
    ctx.scale(DPR, DPR);

    const flores = generar(w, h, crearSprites());
    const t0 = performance.now();
    let difuminado = false;

    function cuadro(ahora) {
      const t = (ahora - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const f of flores) {
        const p = (t - f.delay) / DURACION_FLOR;
        if (p <= 0) break;
        const e = salida(Math.min(p, 1));
        const tam = f.tam * Math.max(e, 0);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot + (1 - Math.min(p, 1)) * f.giro * 2.5);
        ctx.drawImage(f.sprite, -tam / 2, -tam / 2, tam, tam);
        ctx.restore();
      }
      if (!difuminado && t > T_FUNDIDO) {
        difuminado = true;
        lienzo.classList.add('desvanece');
        if (alMostrarCarta) alMostrarCarta();
      }
      if (t > T_FIN) {
        lienzo.remove();
        return;
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  return { iniciar };
})();
