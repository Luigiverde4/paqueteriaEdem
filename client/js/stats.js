import { apiRequest } from './api.js';

// Las fechas del API son días YYYY-MM-DD ya calculados en hora de Madrid. Se
// formatean en UTC para que el navegador no las mueva al día anterior.
const SHORT_DAY_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const LONG_DAY_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const NUMBER_FORMATTER = new Intl.NumberFormat('es-ES');
const LOADING_TEXT = 'Cargando…';
const NO_PICKUPS_TEXT = '—';
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
// Con muchos días no caben todas las fechas bajo el eje: se deja este ancho por
// fecha (lo que ocupa «30 nov» con aire) y el resto se ve en el tooltip y la tabla.
const X_AXIS_LABEL_WIDTH_PX = 64;
// Líneas de referencia del eje Y, contando la del 0.
const Y_AXIS_TICK_COUNT = 3;

const form = document.getElementById('stats-form');
const fromInput = document.getElementById('stats-from');
const toInput = document.getElementById('stats-to');
const statusMessage = document.getElementById('stats-status');
const content = document.getElementById('stats-content');
const inStorageValue = document.getElementById('stat-in-storage');
const receivedValue = document.getElementById('stat-received');
const pickupTimeValue = document.getElementById('stat-pickup-time');
const bars = document.getElementById('chart-bars');
const yAxis = document.getElementById('chart-y-axis');
const xAxis = document.getElementById('chart-x-axis');
const tooltip = document.getElementById('chart-tooltip');
const tableBody = document.getElementById('chart-table-body');

function showStatus(text, { isError = false } = {}) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle('alert', isError);
  statusMessage.classList.toggle('alert--error', isError);
}

function parseDay(day) {
  return new Date(`${day}T00:00:00Z`);
}

function formatPackages(count) {
  return count === 1
    ? '1 paquete'
    : `${NUMBER_FORMATTER.format(count)} paquetes`;
}

// «1 d 4 h», «3 h 20 min» o «45 min»: con dos unidades basta para hacerse una idea.
function formatDuration(totalMinutes) {
  if (totalMinutes === null) {
    return NO_PICKUPS_TEXT;
  }

  const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const hours = Math.floor((totalMinutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;

  if (days > 0) {
    return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  }
  return `${minutes} min`;
}

// El tope del eje es un número redondo que deja las marcas en enteros: no tiene
// sentido una línea en «1,5 paquetes».
function getAxisMax(maxCount) {
  const intervals = Y_AXIS_TICK_COUNT - 1;
  return Math.max(intervals, Math.ceil(maxCount / intervals) * intervals);
}

function renderYAxis(axisMax) {
  const intervals = Y_AXIS_TICK_COUNT - 1;
  const ticks = Array.from({ length: Y_AXIS_TICK_COUNT }, (_, index) => {
    const value = (axisMax / intervals) * index;
    const tick = document.createElement('li');
    tick.className = 'stats__y-tick';
    tick.style.setProperty('--tick-position', value / axisMax);
    tick.textContent = NUMBER_FORMATTER.format(value);
    return tick;
  });
  yAxis.replaceChildren(...ticks);
}

function getBarLabel({ date, count }) {
  return `${LONG_DAY_FORMATTER.format(parseDay(date))}: ${formatPackages(count)}`;
}

function renderBars(receivedPerDay, axisMax) {
  const barItems = receivedPerDay.map(day => {
    const item = document.createElement('li');
    item.className = 'stats__bar-slot';
    item.tabIndex = 0;
    item.setAttribute('aria-label', getBarLabel(day));
    item.dataset.label = getBarLabel(day);

    const bar = document.createElement('span');
    bar.className = 'stats__bar';
    bar.style.setProperty('--bar-value', day.count / axisMax);
    item.append(bar);
    return item;
  });
  bars.style.setProperty('--day-count', receivedPerDay.length);
  bars.replaceChildren(...barItems);
}

// Días que se están enseñando, para volver a rotular el eje al cambiar el ancho.
let shownDays = [];

// Una de cada step fechas, las que quepan en el ancho del gráfico. Las demás
// quedan vacías para que cada rótulo siga debajo de su barra.
function renderXAxis(receivedPerDay) {
  const maxLabels = Math.max(
    1,
    Math.floor(bars.clientWidth / X_AXIS_LABEL_WIDTH_PX),
  );
  const step = Math.ceil(receivedPerDay.length / maxLabels);
  const labels = receivedPerDay.map(({ date }, index) => {
    const label = document.createElement('li');
    label.className = 'stats__x-label';
    if (index % step === 0) {
      label.textContent = SHORT_DAY_FORMATTER.format(parseDay(date));
    }
    return label;
  });
  xAxis.style.setProperty('--day-count', receivedPerDay.length);
  xAxis.replaceChildren(...labels);
}

function renderTable(receivedPerDay) {
  const rows = receivedPerDay.map(({ date, count }) => {
    const row = document.createElement('tr');
    row.className = 'table__row';
    // En el móvil cada fila es una tarjeta sin cabecera: data-label pone
    // delante de cada dato el nombre de su columna, como en las demás tablas
    const dayCell = document.createElement('td');
    dayCell.className = 'table__cell';
    dayCell.dataset.label = 'Día';
    dayCell.textContent = LONG_DAY_FORMATTER.format(parseDay(date));
    const countCell = document.createElement('td');
    countCell.className = 'table__cell stats__table-count';
    countCell.dataset.label = 'Paquetes';
    countCell.textContent = NUMBER_FORMATTER.format(count);
    row.append(dayCell, countCell);
    return row;
  });
  tableBody.replaceChildren(...rows);
}

function renderStats(stats) {
  inStorageValue.textContent = NUMBER_FORMATTER.format(stats.inStorageCount);
  receivedValue.textContent = NUMBER_FORMATTER.format(stats.receivedCount);
  pickupTimeValue.textContent = formatDuration(stats.averagePickupMinutes);

  const maxCount = Math.max(...stats.receivedPerDay.map(({ count }) => count));
  const axisMax = getAxisMax(maxCount);
  renderYAxis(axisMax);
  renderBars(stats.receivedPerDay, axisMax);
  shownDays = stats.receivedPerDay;
  renderXAxis(shownDays);
  renderTable(stats.receivedPerDay);
}

// El intervalo va en la URL para que se mantenga al recargar o al compartirla.
function saveRangeInUrl({ from, to }) {
  const url = new URL(location.href);
  url.search = new URLSearchParams({ from, to }).toString();
  history.replaceState(null, '', url);
}

// Si se piden dos intervalos seguidos, la respuesta del primero puede llegar
// después: solo se pinta la de la última petición.
let latestStatsRequestId = 0;

async function loadStats(from, to) {
  latestStatsRequestId++;
  const requestId = latestStatsRequestId;
  showStatus(LOADING_TEXT);
  const query = new URLSearchParams();
  // Sin fechas, el servidor usa los últimos 30 días.
  if (from) {
    query.set('from', from);
  }
  if (to) {
    query.set('to', to);
  }

  try {
    const stats = await apiRequest(`/stats?${query}`);
    if (requestId !== latestStatsRequestId) {
      return;
    }
    // El servidor completa el intervalo por defecto: se enseña en los campos.
    fromInput.value = stats.from;
    toInput.value = stats.to;
    saveRangeInUrl(stats);
    // visible antes de pintar: el eje X mide el ancho del gráfico para decidir
    // cuántas fechas caben
    content.hidden = false;
    renderStats(stats);
    showStatus('');
  } catch (error) {
    if (requestId !== latestStatsRequestId) {
      return;
    }
    // Sin ocultarlas, las cifras anteriores parecerían del intervalo que ha
    // fallado.
    content.hidden = true;
    showStatus(error.message, { isError: true });
  }
}

// El tooltip enseña el día y la cifra de la barra que se señala o se enfoca. El
// mismo dato está en el aria-label de la barra y en la tabla.
function showTooltip(barSlot) {
  tooltip.textContent = barSlot.dataset.label;
  tooltip.hidden = false;
  // relativo al contenedor del gráfico, que es donde se posiciona el tooltip
  const plotBox = tooltip.parentElement.getBoundingClientRect();
  const slotBox = barSlot.getBoundingClientRect();
  tooltip.style.setProperty(
    '--tooltip-x',
    `${slotBox.left - plotBox.left + slotBox.width / 2}px`,
  );
}

function hideTooltip() {
  tooltip.hidden = true;
}

bars.addEventListener('pointerover', event => {
  const barSlot = event.target.closest('.stats__bar-slot');
  if (barSlot) {
    showTooltip(barSlot);
  }
});
bars.addEventListener('pointerleave', hideTooltip);
bars.addEventListener('focusin', event => showTooltip(event.target));
bars.addEventListener('focusout', hideTooltip);

// Al girar el móvil o cambiar el tamaño de la ventana caben más o menos fechas.
new ResizeObserver(() => renderXAxis(shownDays)).observe(bars);

form.addEventListener('submit', event => {
  event.preventDefault();
  loadStats(fromInput.value, toInput.value);
});

const initialParams = new URLSearchParams(location.search);
loadStats(initialParams.get('from'), initialParams.get('to'));
