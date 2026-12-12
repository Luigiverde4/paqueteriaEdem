const TOAST_EXIT_ANIMATION = 'toast-out';

// La región se crea al cargar el módulo y no con el primer aviso: una zona
// aria-live que se inserta a la vez que su texto no siempre se anuncia.
const toastRegion = document.createElement('div');
toastRegion.className = 'toast-region';
toastRegion.setAttribute('role', 'status');
document.body.append(toastRegion);

// La duración la marca la animación del CSS: el aviso se quita cuando acaba la
// de salida, así que pausarla con el ratón encima también lo mantiene visible.
export function showToast(message) {
  const toast = document.createElement('p');
  toast.className = 'toast';
  toast.textContent = message;
  toast.addEventListener('animationend', event => {
    if (event.animationName === TOAST_EXIT_ANIMATION) {
      toast.remove();
    }
  });
  toastRegion.append(toast);
}
