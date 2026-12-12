// Longitudes máximas de los campos del paquete. Las comparten el registro, la
// consulta pública y la ficha: si cada uno usara su propio límite, se podría guardar
// un dato que luego no se acepta al consultarlo o al editarlo.
export const RECIPIENT_NAME_MAX_LENGTH = 100;
export const RECIPIENT_COMPANY_MAX_LENGTH = 100;
export const CARRIER_MAX_LENGTH = 50;
export const TRACKING_NUMBER_MAX_LENGTH = 50;
export const LOCATION_MAX_LENGTH = 50;
export const DESCRIPTION_MAX_LENGTH = 200;
