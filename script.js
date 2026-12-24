const inicio = document.getElementById('inicio');
const sobre = document.getElementById('sobre');
const musica = document.getElementById('musica');
const botonSonido = document.getElementById('sonido');

const VOLUMEN_FINAL = 0.2; // bajito: de 0 (nada) a 1 (máximo)
let yaAbierto = false;

// Aparición de elementos al hacer scroll
function iniciarReveal() {
  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.2 },
  );

  document.querySelectorAll('.reveal').forEach((el) => observador.observe(el));
}

// Subida suave del volumen
function subirVolumen() {
  musica.volume = 0;
  const intervalo = setInterval(() => {
    if (musica.volume < VOLUMEN_FINAL - 0.02) {
      musica.volume = Math.min(musica.volume + 0.02, VOLUMEN_FINAL);
    } else {
      musica.volume = VOLUMEN_FINAL;
      clearInterval(intervalo);
    }
  }, 150);
}

// Secuencia de apertura del sobre
function abrirSobre() {
  if (yaAbierto) return;
  yaAbierto = true;

  // Música (tiene que arrancar dentro del clic)
  musica
    .play()
    .then(subirVolumen)
    .catch((error) => console.log('No se pudo reproducir:', error));

  inicio.classList.add('abriendo');

  // 1. Tiran de una cola del lazo
  sobre.classList.add('tirando');

  // 2. El nudo se va deshaciendo
  setTimeout(() => sobre.classList.add('deshaciendo'), 600);

  // 3. La cinta cae y se escurre del sobre
  setTimeout(() => sobre.classList.add('suelto'), 2000);

  // 4. Se abre la solapa
  setTimeout(() => sobre.classList.add('abierto'), 3100);

  // 5. Sube la carta
  setTimeout(() => sobre.classList.add('sale'), 4000);

  // 6. Desaparece el sobre y estallan las flores
  setTimeout(() => {
    sobre.classList.add('final');
    botonSonido.classList.add('activo');

    Flores.iniciar({
      // Cuando las flores se difuminan, aparece la carta
      alMostrarCarta: () => {
        inicio.classList.add('oculto');
        document.body.classList.remove('bloqueado');
        window.scrollTo(0, 0);
        iniciarReveal();
        window.dispatchEvent(new Event('carta-lista')); // avisa al ramo de rosas
      },
    });
  }, 5400);
}

sobre.addEventListener('click', abrirSobre);
sobre.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') abrirSobre();
});

// Botón para silenciar o reactivar
botonSonido.addEventListener('click', () => {
  if (musica.paused) {
    musica.play();
    botonSonido.classList.remove('silenciado');
  } else {
    musica.pause();
    botonSonido.classList.add('silenciado');
  }
});

// Nieve suave (cae de forma continua)
const contenedor = document.getElementById('nieve');
for (let i = 0; i < 55; i++) {
  const copo = document.createElement('div');
  copo.className = 'copo';
  const tamano = Math.random() * 4 + 2;
  copo.style.width = tamano + 'px';
  copo.style.height = tamano + 'px';
  copo.style.left = Math.random() * 100 + 'vw';
  copo.style.animationDuration = Math.random() * 10 + 10 + 's'; // más lento
  copo.style.animationDelay = Math.random() * -20 + 's';
  contenedor.appendChild(copo);
}
