import { ValidationError } from '../domain/errors.js';
import {
  countPackagesInStorage,
  findDeliveriesBetween,
  findReceivedDatesBetween,
} from '../repositories/stats.repository.js';

const DEFAULT_RANGE_DAYS = 30;
const MAX_RANGE_DAYS = 366;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

// Los días se cuentan en hora de Madrid, que es donde está la recepción, aunque
// el servidor esté en UTC. en-CA da el formato YYYY-MM-DD, el mismo que el de
// la query y el de <input type="date">.
const MADRID_DAY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
});

function toMadridDay(date) {
  return MADRID_DAY_FORMATTER.format(date);
}

// Los días YYYY-MM-DD se tratan como medianoche UTC solo para sumar y restar
// días: así no influye el cambio de hora.
function parseDay(day) {
  return new Date(`${day}T00:00:00Z`);
}

function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(day, days) {
  return formatDay(new Date(parseDay(day).getTime() + days * MS_PER_DAY));
}

function countDays(from, to) {
  return Math.round((parseDay(to) - parseDay(from)) / MS_PER_DAY) + 1;
}

// Las fechas llegan ya validadas por statsQuerySchema (AAAA-MM-DD o undefined);
// aquí se ponen las que faltan y se comprueba el intervalo entre las dos.
function parseRange(rawFrom, rawTo) {
  const to = rawTo ?? toMadridDay(new Date());
  const from = rawFrom ?? addDays(to, 1 - DEFAULT_RANGE_DAYS);

  if (from > to) {
    throw new ValidationError(
      'La fecha «desde» no puede ser posterior a «hasta»',
    );
  }
  if (countDays(from, to) > MAX_RANGE_DAYS) {
    throw new ValidationError(
      `El intervalo no puede tener más de ${MAX_RANGE_DAYS} días`,
    );
  }
  return { from, to };
}

// Madrid va como mucho 2 horas por delante de UTC: con un día de margen a cada
// lado la ventana UTC cubre seguro todo el intervalo, y lo que sobra se descarta
// al agrupar por día de Madrid. Así no hay que calcular el desfase a mano.
function getQueryWindow(from, to) {
  return {
    start: parseDay(addDays(from, -1)),
    end: parseDay(addDays(to, 2)),
  };
}

function isInRange(day, from, to) {
  return day >= from && day <= to;
}

// Todos los días del intervalo, también los que tienen 0, para que el gráfico
// no tenga huecos.
function countReceivedPerDay(receivedDates, from, to) {
  const countsByDay = new Map();
  for (let index = 0; index < countDays(from, to); index++) {
    countsByDay.set(addDays(from, index), 0);
  }

  for (const { receivedAt } of receivedDates) {
    const day = toMadridDay(receivedAt);
    if (countsByDay.has(day)) {
      countsByDay.set(day, countsByDay.get(day) + 1);
    }
  }
  return [...countsByDay].map(([date, count]) => ({ date, count }));
}

function getAveragePickupMinutes(deliveries, from, to) {
  const pickupTimes = deliveries
    .filter(({ deliveredAt }) => isInRange(toMadridDay(deliveredAt), from, to))
    .map(({ receivedAt, deliveredAt }) => deliveredAt - receivedAt);

  if (pickupTimes.length === 0) {
    return null;
  }
  const totalMs = pickupTimes.reduce((sum, time) => sum + time, 0);
  return Math.round(totalMs / pickupTimes.length / MS_PER_MINUTE);
}

export async function getStats(rawFrom, rawTo) {
  const { from, to } = parseRange(rawFrom, rawTo);
  const { start, end } = getQueryWindow(from, to);

  const [inStorageCount, receivedDates, deliveries] = await Promise.all([
    countPackagesInStorage(),
    findReceivedDatesBetween(start, end),
    findDeliveriesBetween(start, end),
  ]);

  const receivedPerDay = countReceivedPerDay(receivedDates, from, to);
  return {
    from,
    to,
    inStorageCount,
    receivedCount: receivedPerDay.reduce((sum, { count }) => sum + count, 0),
    averagePickupMinutes: getAveragePickupMinutes(deliveries, from, to),
    receivedPerDay,
  };
}
