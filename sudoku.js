let solucion = [];
let tableroActual = [];
let celdasFijas = [];
let celdaSeleccionada = null;
let errores = 0;
let pistas = 3;
let juegoTerminado = false;
let segundos = 0;
let intervaloTiempo = null;

const tableroEl = document.getElementById('tablero');
const erroresEl = document.getElementById('errores');
const tiempoEl = document.getElementById('tiempo');
const pistasEl = document.getElementById('pistasRestantes');
const mensajeEl = document.getElementById('mensaje');

// Inicia una nueva partida
function nuevoJuego() {
  const huecos = parseInt(document.getElementById('dificultad').value);
  errores = 0;
  pistas = 3;
  juegoTerminado = false;
  celdaSeleccionada = null;

  erroresEl.textContent = errores;
  pistasEl.textContent = pistas;
  mensajeEl.textContent = '';

  generarTableroCompleto();
  prepararTableroJugable(huecos);
  dibujarTablero();
  iniciarTemporizador();
}

// Genera una solución valida de Sudoku 9x9 mezclando filas/columnas de un patron base
function generarTableroCompleto() {
    const base = new Array(1, 2, 3, 4, 5, 6, 7, 8, 9);
  mezclar(base);

  const patron = new Array(0, 3, 6, 1, 4, 7, 2, 5, 8);

  solucion = Array.from({ length: 9 }, (_, f) =>
    Array.from({ length: 9 }, (_, c) => base[(patron[f] + c) % 9])
  );

  // Mezclar filas dentro de cada bloque de 3 y columnas dentro de cada bloque de 3
  for (let bloque = 0; bloque < 3; bloque++) {
    const filas = [bloque * 3, bloque * 3 + 1, bloque * 3 + 2];
    mezclar(filas);
    const copiaFilas = filas.map(idx => [...solucion[idx]]);
    for (let i = 0; i < 3; i++) solucion[bloque * 3 + i] = copiaFilas[i];
  }

  for (let bloque = 0; bloque < 3; bloque++) {
    const cols = [bloque * 3, bloque * 3 + 1, bloque * 3 + 2];
    mezclar(cols);
    const copiaTablero = solucion.map(fila => [...fila]);
    for (let f = 0; f < 9; f++) {
      for (let i = 0; i < 3; i++) {
        solucion[f][bloque * 3 + i] = copiaTablero[f][cols[i]];
      }
    }
  }
}

// Quita números según la dificultad
function prepararTableroJugable(huecos) {
  tableroActual = solucion.map(fila => [...fila]);
  celdasFijas = Array.from({ length: 9 }, () => Array(9).fill(true));

  let eliminados = 0;
  while (eliminados < huecos) {
    const f = Math.floor(Math.random() * 9);
    const c = Math.floor(Math.random() * 9);
    if (tableroActual[f][c] !== 0) {
      tableroActual[f][c] = 0;
      celdasFijas[f][c] = false;
      eliminados++;
    }
  }
}

// Dibuja la cuadrícula en el HTML
function dibujarTablero() {
  tableroEl.innerHTML = '';

  for (let f = 0; f < 9; f++) {
    for (let c = 0; c < 9; c++) {
      const celda = document.createElement('div');
      celda.classList.add('celda');
      celda.dataset.fila = f;
      celda.dataset.col = c;

      // Bordes gruesos para separar los bloques 3x3
      if (c === 2 || c === 5) celda.classList.add('borde-derecho');
      if (f === 2 || f === 5) celda.classList.add('borde-inferior');

      const valor = tableroActual[f][c];
      if (valor !== 0) {
        celda.textContent = valor;
        if (celdasFijas[f][c]) {
          celda.classList.add('fija');
        } else {
          celda.classList.add('usuario');
          if (valor !== solucion[f][c]) celda.classList.add('error');
        }
      }

      celda.onclick = () => seleccionarCelda(f, c);
      tableroEl.appendChild(celda);
    }
  }
}

function seleccionarCelda(f, c) {
  if (juegoTerminado) return;
  celdaSeleccionada = { f, c };

  // Resaltar celda seleccionada, su fila, columna y números iguales
  const valorSeleccionado = tableroActual[f][c];
  document.querySelectorAll('.celda').forEach(el => {
    el.classList.remove('seleccionada', 'resaltada', 'mismo-numero');
    const ef = parseInt(el.dataset.fila);
    const ec = parseInt(el.dataset.col);

    if (ef === f && ec === c) {
      el.classList.add('seleccionada');
    } else if (ef === f || ec === c) {
      el.classList.add('resaltada');
    }

    if (valorSeleccionado !== 0 && tableroActual[ef][ec] === valorSeleccionado) {
      el.classList.add('mismo-numero');
    }
  });
}

function ingresarNumero(num) {
  if (juegoTerminado || !celdaSeleccionada) return;
  const { f, c } = celdaSeleccionada;

  // No permitir modificar los nums iniciales
  if (celdasFijas[f][c]) return;

  tableroActual[f][c] = num;

  if (num !== 0 && num !== solucion[f][c]) {
    errores++;
    erroresEl.textContent = errores;
    if (errores >= 3) {
      juegoTerminado = true;
      clearInterval(intervaloTiempo);
      mensajeEl.textContent = 'Has cometido 3 errores. ¡Inténtalo de nuevo!';
    }
  }

  dibujarTablero();
  seleccionarCelda(f, c);
  verificarVictoria();
}

function darPista() {
  if (juegoTerminado || pistas <= 0 || !celdaSeleccionada) return;
  const { f, c } = celdaSeleccionada;
  if (celdasFijas[f][c] || tableroActual[f][c] === solucion[f][c]) return;

  tableroActual[f][c] = solucion[f][c];
  celdasFijas[f][c] = true; // La bloquea como correcta
  pistas--;
  pistasEl.textContent = pistas;

  dibujarTablero();
  seleccionarCelda(f, c);
  verificarVictoria();
}

function verificarVictoria() {
  const completo = tableroActual.every((fila, f) =>
    fila.every((val, c) => val === solucion[f][c])
  );

  if (completo) {
    juegoTerminado = true;
    clearInterval(intervaloTiempo);
    mensajeEl.textContent = `¡Felicidades! Completaste el Sudoku en ${tiempoEl.textContent}.`;
  }
}

function iniciarTemporizador() {
  clearInterval(intervaloTiempo);
  segundos = 0;
  tiempoEl.textContent = '00:00';
  intervaloTiempo = setInterval(() => {
    segundos++;
    const min = String(Math.floor(segundos / 60)).padStart(2, '0');
    const seg = String(segundos % 60).padStart(2, '0');
    tiempoEl.textContent = `${min}:${seg}`;
  }, 1000);
}

function mezclar(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// Soporte para escribir directamente con el teclado de la computadora
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '9') {
    ingresarNumero(parseInt(e.key));
  } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
    ingresarNumero(0);
  }
});

// Arrancar al cargar
nuevoJuego();
