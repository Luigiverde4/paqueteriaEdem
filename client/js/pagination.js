export const FIRST_PAGE = 1;
// El mismo máximo que acepta el servidor (server/src/utils/pagination.js).
const MAX_PAGE = 1_000_000;

const NUMBER_FORMATTER = new Intl.NumberFormat('es-ES');

export function getPageCount({ pageSize, total }) {
  return Math.max(FIRST_PAGE, Math.ceil(total / pageSize));
}

// Pasa al devolver o entregar el último paquete de la última página, o con una
// página vieja en la URL: quien lo usa salta a la última que existe.
export function isPageOutOfRange(pageResult) {
  return pageResult.items.length === 0 && pageResult.total > 0;
}

// Una página mal escrita a mano en la URL no debe acabar en un error: se empieza
// por la primera. Un número enorme tampoco, porque el servidor lo rechazaría.
export function readPageParam(params) {
  const page = Number(params.get('page'));
  return Number.isInteger(page) && page >= FIRST_PAGE && page <= MAX_PAGE
    ? page
    : FIRST_PAGE;
}

// Controles «Anterior · Página X de Y · Siguiente» de un listado paginado. Solo
// pinta y avisa del cambio: qué página se pide y cómo la decide quien lo usa.
export function createPagination(nav, onPageChange) {
  const previousButton = nav.querySelector('[data-action="previous-page"]');
  const nextButton = nav.querySelector('[data-action="next-page"]');
  const summary = nav.querySelector('[data-field="page-summary"]');
  let currentPage = FIRST_PAGE;

  previousButton.addEventListener('click', () => onPageChange(currentPage - 1));
  nextButton.addEventListener('click', () => onPageChange(currentPage + 1));

  // Con una sola página los controles sobran y se ocultan.
  function render(pageResult) {
    const pageCount = getPageCount(pageResult);
    const focusedButton = [previousButton, nextButton].find(
      button => button === document.activeElement,
    );
    currentPage = pageResult.page;
    nav.hidden = pageCount <= FIRST_PAGE;
    previousButton.disabled = currentPage <= FIRST_PAGE;
    nextButton.disabled = currentPage >= pageCount;
    // Al llegar a la primera o a la última, el botón pulsado se desactiva y quien
    // usa el teclado perdería el foco: pasa al otro botón.
    if (focusedButton?.disabled) {
      const otherButton =
        focusedButton === previousButton ? nextButton : previousButton;
      otherButton.focus();
    }
    summary.textContent = `Página ${currentPage} de ${pageCount} · ${NUMBER_FORMATTER.format(pageResult.total)} paquetes`;
  }

  function hide() {
    nav.hidden = true;
  }

  return { render, hide };
}
