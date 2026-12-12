const STROKE_WIDTH = 2.5;
const STROKE_COLOR = '#0b1f3a';
const MAIN_MOUSE_BUTTON = 0;

// Firma manuscrita sobre <canvas> con Pointer Events: un único código sirve para
// ratón, dedo y lápiz. El canvas necesita `touch-action: none` en el CSS para que
// el dedo dibuje en vez de hacer scroll.
export class SignaturePad {
  #canvas;
  #context;
  #activePointerId = null;
  #hasStrokes = false;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
    this.#resize();

    // Si el canvas cambia de tamaño (girar la tablet, redimensionar la ventana),
    // hay que volver a medirlo o el trazo deja de salir bajo el dedo.
    new ResizeObserver(() => this.#resize()).observe(canvas);

    canvas.addEventListener('pointerdown', event => this.#startStroke(event));
    canvas.addEventListener('pointermove', event =>
      this.#continueStroke(event),
    );
    canvas.addEventListener('pointerup', event => this.#endStroke(event));
    canvas.addEventListener('pointercancel', event => this.#endStroke(event));
  }

  clear() {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#hasStrokes = false;
  }

  isEmpty() {
    return !this.#hasStrokes;
  }

  toDataURL() {
    return this.#canvas.toDataURL('image/png');
  }

  // Se dibuja a la resolución real de la pantalla (devicePixelRatio) para que la
  // firma no salga pixelada en móviles y pantallas retina. Cambiar el tamaño del
  // canvas borra lo dibujado, así que la firma se tiene que repetir.
  #resize() {
    const ratio = window.devicePixelRatio || 1;
    const { width, height } = this.#canvas.getBoundingClientRect();
    const bitmapWidth = Math.round(width * ratio);
    const bitmapHeight = Math.round(height * ratio);

    // Oculto (mide 0) o sin cambios: no hay nada que rehacer ni que borrar.
    const isHidden = bitmapWidth === 0 || bitmapHeight === 0;
    const isSameSize =
      bitmapWidth === this.#canvas.width &&
      bitmapHeight === this.#canvas.height;
    if (isHidden || isSameSize) {
      return;
    }

    this.#canvas.width = bitmapWidth;
    this.#canvas.height = bitmapHeight;
    this.#context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.#context.lineWidth = STROKE_WIDTH;
    this.#context.lineCap = 'round';
    this.#context.lineJoin = 'round';
    this.#context.strokeStyle = STROKE_COLOR;
    this.#activePointerId = null;
    this.#hasStrokes = false;
  }

  #getPoint(event) {
    const rect = this.#canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  #startStroke(event) {
    // Solo el primer dedo y el botón principal: un segundo dedo, la palma o un
    // clic derecho no deben dibujar ni contar como firma.
    const isMainPointer = event.isPrimary && event.button === MAIN_MOUSE_BUTTON;
    if (!isMainPointer || this.#activePointerId !== null) {
      return;
    }

    // La captura hace que el trazo siga aunque el puntero salga del canvas.
    this.#canvas.setPointerCapture(event.pointerId);
    this.#activePointerId = event.pointerId;

    const { x, y } = this.#getPoint(event);
    this.#context.beginPath();
    this.#context.moveTo(x, y);
    // Un toque sin mover también deja un punto.
    this.#context.lineTo(x, y);
    this.#context.stroke();
    this.#hasStrokes = true;
  }

  #continueStroke(event) {
    if (event.pointerId !== this.#activePointerId) {
      return;
    }
    const { x, y } = this.#getPoint(event);
    this.#context.lineTo(x, y);
    this.#context.stroke();
  }

  #endStroke(event) {
    if (event.pointerId === this.#activePointerId) {
      this.#activePointerId = null;
    }
  }
}
