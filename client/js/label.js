// Va en un módulo aparte porque la ficha del paquete (FIC-8) lo reutiliza para
// reimprimir la etiqueta igual que en el registro.

// con la zona de Madrid y no la del navegador, para que la etiqueta diga la hora de
// recepción aunque el equipo esté mal configurado
const LABEL_DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

// Code 39 necesita un asterisco al principio y al final para que el lector sepa
// dónde empieza y acaba el código
const BARCODE_DELIMITER = '*';

// el navegador solo descarga la fuente de las barras al usarla; si se imprime
// antes de que llegue, el código saldría como texto y no como barras
const BARCODE_FONT = "10mm 'Libre Barcode 39'";
export const BARCODE_FONT_ERROR_MESSAGE =
  'No se ha podido cargar la fuente del código de barras. Recarga la página e inténtalo de nuevo.';

function createLabelLine(elementName, text) {
  const line = document.createElement('p');
  line.className = `package-label__${elementName}`;
  line.textContent = text;
  return line;
}

function formatRecipient({ recipientName, recipientCompany }) {
  return recipientCompany
    ? `${recipientName} · ${recipientCompany}`
    : recipientName;
}

export function renderLabel(packageData) {
  const { code, location, receivedAt } = packageData;

  const label = document.createElement('article');
  label.className = 'package-label';
  label.setAttribute('aria-label', `Etiqueta del paquete ${code}`);

  // el lector de pantalla leería las barras como texto suelto; el código ya está arriba
  const barcode = createLabelLine(
    'barcode',
    `${BARCODE_DELIMITER}${code}${BARCODE_DELIMITER}`,
  );
  barcode.setAttribute('aria-hidden', 'true');

  label.append(
    createLabelLine('code', code),
    barcode,
    createLabelLine('recipient', formatRecipient(packageData)),
    createLabelLine('location', location),
    createLabelLine('date', LABEL_DATE_FORMATTER.format(new Date(receivedAt))),
  );

  return label;
}

// Sin la fuente las barras saldrían como texto y la etiqueta no se podría escanear,
// así que es mejor no imprimir y avisar. load() rechaza si falla la descarga y
// resuelve vacío si ninguna @font-face coincide.
export async function isBarcodeFontReady() {
  try {
    const loadedFonts = await document.fonts.load(BARCODE_FONT);
    return loadedFonts.length > 0;
  } catch {
    return false;
  }
}
