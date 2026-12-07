# Propuesta: gestión de paquetería de Marina de Empresas

**Grupo 2** · Raúl, Ricardo y Nacho

## 1. Objetivo

Sustituir el Excel, las etiquetas escritas a mano y los avisos por WhatsApp por una única aplicación que registra todo el ciclo de vida de un paquete: llegada, ubicación y recogida con firma. El contexto completo y la situación actual están en el [README](../README.md) y en el [enunciado](Digitalizacion_y_Trazabilidad_Paqueteria_EDEM.pdf).

**Idea clave:** no repetimos el trabajo que ya hacen otros. El transportista ya avisa de que el paquete se ha entregado en Marina de Empresas, así que el destinatario solo tiene que consultar en nuestra web, con el número de seguimiento que le ha llegado, si el paquete ya está en recepción. Recepción solo registra la llegada y la recogida, y la aplicación se encarga del resto.

## 2. Cómo responde a los problemas identificados

| #   | Problema                  | Cómo lo resolvemos                                                                                                                              |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Procesos manuales         | Registro en un formulario corto, con escaneo por la cámara del móvil cuando el navegador lo permite; fecha, hora y empleado se guardan solos.   |
| 2   | Sin trazabilidad completa | Cada acción queda como un evento en la BBDD (qué, quién y cuándo), sin sobrescribir nada.                                                       |
| 3   | Etiquetas ineficientes    | El servidor genera un código único sin caracteres ambiguos y se imprime en una etiqueta: no se escribe a mano.                                  |
| 4   | Riesgo de extravío        | Cada paquete tiene estado y ubicación actuales, y hay un listado de paquetes sin recoger ordenados por antigüedad.                              |
| 5   | Comunicación manual       | El aviso ya lo da el transportista; el destinatario consulta por su cuenta. Recepción solo avisa de los paquetes olvidados, y queda registrado. |
| 6   | Información dispersa      | Todo en una sola aplicación y una sola BBDD: registro, ubicación, avisos y firma.                                                               |

Lo que hoy no queda registrado y dónde quedará:

| Dato                           | Dónde se guarda                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------- |
| Fecha y hora de recepción      | `Package.receivedAt` y evento `RECEIVED`                                         |
| Persona que recibió el paquete | `staffId` del evento `RECEIVED` (empleado con sesión iniciada)                   |
| Ubicación física               | `Package.location` y evento `LOCATION_CHANGED` en cada cambio                    |
| Notificaciones realizadas      | Evento `NOTIFIED` cada vez que recepción avisa de un paquete, con el canal usado |
| Fecha y hora de recogida       | `Package.deliveredAt` y evento `DELIVERED`                                       |
| Evidencia de la recogida       | `Package.signature` (imagen de la firma) y `Package.pickedUpByName`              |

## 3. Visión general

Una sola aplicación en Express (sirve la API y el frontend) con dos zonas:

- **`/recepcion`**: panel del personal de recepción, con login. Aquí se registra la llegada, la ubicación y la recogida. Funciona en el PC y en el móvil.
- **`/`**: consulta pública. El destinatario introduce el número de seguimiento y ve si su paquete está en recepción. No necesita cuenta.

No hacen falta dos aplicaciones ni dos despliegues: comparten la API y la BBDD.

## 4. Flujo de recepción

1. **Llega un paquete.** Recepción copia de la etiqueta del transportista el nombre del destinatario y, si aparece, la empresa. Si el paquete tiene número de seguimiento, lo teclea o lo escanea con la cámara del móvil (ver [introducción de códigos](#introducción-de-códigos)). Como atajo, puede hacer una foto a la etiqueta para que el formulario se rellene solo (ver [rellenar el formulario con una foto](#rellenar-el-formulario-con-una-foto)).
2. **Registro.** Se guardan además el transportista, una descripción breve opcional y la **ubicación** (estantería o zona).
3. **Código y etiqueta.** El servidor genera el código (`MDE-7K4P`) y se imprime la etiqueta, que se pega en el paquete (ver [sección 8](#8-etiqueta)).
4. **Recogida.** Recepción busca el paquete por código (tecleando los 4 caracteres o escaneando la etiqueta con el móvil), número de seguimiento o nombre, y ve dónde está. Registra quién lo recoge (el destinatario u otra persona en su nombre), la persona firma en pantalla y el paquete queda **entregado**.
5. **Paquetes olvidados.** El panel muestra los paquetes sin recoger desde hace más de X días. Recepción avisa por el canal que tenga a mano (como hoy, o con el botón de WhatsApp si el paquete tiene un ticket con teléfono, ver [sección 14](#14-extra-tickets-de-aviso-previo)) y lo registra con un clic: queda un evento `NOTIFIED` con el canal. Si aun así nadie lo recoge, se marca como devuelto.

### Rellenar el formulario con una foto

Un extra para no copiar a mano los datos de la etiqueta del transportista. Si falla, no hay conexión o no está configurado, el formulario se rellena a mano como siempre.

1. **Foto.** En el formulario de registro, el botón **Foto de la etiqueta** abre la cámara con `<input type="file" accept="image/*" capture="environment">`. Es HTML nativo: funciona en cualquier móvil, iPhone incluido, y no necesita HTTPS.
2. **Reducción.** El navegador reduce la foto con un `<canvas>` (unos 1.000-1.500 px de lado) antes de enviarla, para que la subida sea rápida y la llamada más barata.
3. **Extracción.** El navegador envía la foto a un endpoint de Express, que la pasa a un modelo de IA con visión y le pide un JSON con un formato fijo: `recipientName`, `recipientCompany`, `carrier` y `trackingNumber`, con `null` en lo que no encuentre.
4. **Revisión.** El formulario se rellena con esos datos y **recepción los revisa y corrige antes de guardar**. Nunca se guarda nada sin que una persona lo vea, porque el modelo puede leer mal un dígito del número de seguimiento.
5. **Fallo.** Si la llamada falla o tarda demasiado, aparece un aviso y se rellena a mano.

**Por qué un modelo con visión y no un OCR clásico:** un OCR (por ejemplo, Tesseract.js) devuelve todo el texto de la etiqueta mezclado (remitente, destinatario, direcciones, referencias), y habría que escribir reglas para cada transportista. Un modelo con visión devuelve directamente cada campo en su sitio. El navegador no tiene ninguna API de OCR, así que en cualquier caso hace falta algo externo.

**Qué necesitamos del modelo:** que admita imágenes (visión) y que pueda devolver la respuesta como JSON con un esquema fijo (salida estructurada). Hoy lo ofrecen los principales proveedores de IA, así que no nos atamos a ninguno: el proveedor y el modelo se eligen al implementarlo, comparando precisión y coste con fotos reales de etiquetas.

**Para poder cambiar de proveedor sin tocar el resto:** toda la llamada al modelo vive en un único módulo del servidor (por ejemplo, `extractLabelData(image)`), que siempre devuelve el mismo JSON. Si mañana cambiamos de proveedor, solo cambia ese módulo. La clave de la API va en el `.env` (por ejemplo, `AI_API_KEY`) y solo vive en el servidor, nunca en el frontend.

**Coste aproximado:** unos 2.000 tokens de entrada (imagen e instrucciones) y unos cientos de salida por foto. Con un modelo de gama alta sale del orden de **1-2 céntimos por paquete** (unos 15-25 € al mes con 50 paquetes al día); con un modelo ligero, bastante menos.

**Datos personales:** la foto lleva nombres y direcciones y se envía a un servicio externo. **No se guarda**: solo se usa para extraer los datos y se descarta.

## 5. Flujo del destinatario

1. El transportista le avisa de que el paquete se ha entregado en Marina de Empresas, normalmente con el número de seguimiento.
2. Entra en la web e introduce ese número.
3. La web le responde:
   - **Si está registrado:** "Tu paquete está en recepción desde el 3 de diciembre a las 10:42", y el código del paquete para agilizar la recogida.
   - **Si no aparece:** que pregunte en recepción, porque puede que aún no se haya registrado o que el número no coincida.
4. Va a recepción, se identifica, firma y se lo lleva.

La consulta solo muestra el estado, la fecha y el código. Nunca muestra el nombre del destinatario ni la estantería: la ubicación es interna, porque solo recepción entra al almacén, y así nadie puede ver quién tiene paquetes buscando números al azar.

Si se implementan los tickets de aviso previo ([sección 14](#14-extra-tickets-de-aviso-previo)), quien haya creado un ticket recibe además un aviso cuando llega su paquete, sin tener que consultar: un email automático o un WhatsApp que recepción envía con un clic.

## 6. Límites del número de seguimiento

La consulta depende del número de seguimiento, y hay casos en los que no sirve:

- **No existe o nadie avisa:** documentación y cartas, Correos ordinario, entregas en mano de proveedores o mensajeros locales, envíos internos de EDEM.
- **Avisa a otra persona:** el transportista avisa a quien hizo el pedido, que no siempre es el destinatario (pedidos de la empresa, muestras de un proveedor).
- **No coincide:** muchas etiquetas llevan varios códigos de barras y el escaneado no siempre es el que ve el cliente; además, al teclear un número largo es fácil equivocarse.

En todos estos casos el destinatario pregunta en recepción, que busca por nombre, y los paquetes que nadie reclama aparecen en el listado de olvidados. **Nunca es peor que la situación actual**, y el registro de recepción no depende del número de seguimiento: es opcional.

## 7. Código del paquete

- **Formato corto y legible**, con un alfabeto sin caracteres que se confunden (sin `0/O` ni `1/I/L`): por ejemplo, `MDE-7K4P`.
- **Único**, garantizado por la BBDD (`@unique` en Prisma) y no solo por ser aleatorio. Si al generarlo coincide con uno existente, se genera otro.
- **Impreso**, nunca copiado a mano: escribirlo a mano es lo que hoy provoca duplicidades y errores de identificación.
- **Fácil de teclear:** en la recogida basta con escribir los 4 caracteres (`7K4P`); el buscador acepta también `mde-7k4p` o `MDE7K4P` y lo normaliza.
- **Sirve para localizar el paquete, no para entregarlo.** El código está a la vista en el paquete y en la consulta, así que conocerlo no basta para llevárselo: en la recogida se identifica a la persona y se guarda su firma.

## 8. Etiqueta

**Contenido:** el código en grande, el mismo código como código de barras, el nombre del destinatario, la ubicación y la fecha de llegada.

**Código de barras sin librerías:** se escribe `*MDE-7K4P*` con la fuente **Libre Barcode 39**, que lo dibuja como un código de barras Code 39 (admite mayúsculas, números y guion, justo lo que usa nuestro código). Así la cámara del móvil puede leerlo en la recogida. El fichero de la fuente se guarda en `client/assets` en vez de cargarlo desde Google Fonts, para que funcione sin internet y no se envíen datos a terceros.

**Cómo se imprime:** sin librerías. Tras registrar el paquete, la pantalla muestra la etiqueta en un bloque HTML y el JS llama a `window.print()`. Los estilos de impresión ocultan el resto de la página y ajustan el tamaño al de la etiqueta:

```css
@page {
  size: 62mm 29mm; /* el tamaño real de la etiqueta */
  margin: 0;
}

@media print {
  body > *:not(.package-label) {
    display: none;
  }
}
```

La etiqueta se pega en el paquete sin tapar la del transportista.

**Impresora:**

- **Recomendación: impresora térmica de etiquetas** (Brother QL, Dymo o Zebra, desde unos 60-100 €). Imprime en rollo adhesivo, no gasta tinta y el navegador la usa como una impresora más; solo hay que ajustar `@page` al tamaño del rollo.
- **Para la demo, o si no hay presupuesto:** una impresora normal con hojas A4 de etiquetas adhesivas.

**Desde el móvil:** el móvil no puede imprimir en la impresora conectada al PC. Los paquetes registrados desde el móvil aparecen en el PC en una lista de **"etiquetas por imprimir"**, con un botón que las imprime todas. Encaja con cómo se trabaja en recepción: cuando el repartidor deja varios paquetes a la vez, se registran uno a uno y luego se imprimen todas las etiquetas de golpe.

**Sin diálogo de impresión:** si Chrome se arranca en el PC de recepción con la opción `--kiosk-printing`, imprime directamente en la impresora predeterminada sin preguntar. Es un clic menos por paquete y solo se configura en el acceso directo de Chrome, sin tocar el código.

## 9. Estados del paquete

```text
IN_STORAGE ──► DELIVERED
     │
     └───────► RETURNED
```

| Estado       | Significado                                     |
| ------------ | ----------------------------------------------- |
| `IN_STORAGE` | Está en recepción, con su ubicación.            |
| `DELIVERED`  | Recogido y firmado.                             |
| `RETURNED`   | Devuelto o retirado tras no recogerse en plazo. |

Los avisos **no son un estado sino eventos**, porque puede haber varios.

## 10. Trazabilidad

Toda acción relevante añade una fila a la tabla `PackageEvent`, en la que **solo se añaden filas, nunca se modifican ni se borran**:

- **Qué:** `RECEIVED`, `LOCATION_CHANGED`, `NOTIFIED`, `DELIVERED`, `RETURNED`.
- **Quién:** el empleado de recepción con sesión iniciada.
- **Cuándo:** fecha y hora generadas por el servidor.
- **Detalles:** los datos propios del evento (ubicación anterior y nueva, canal del aviso...).

La ficha de cada paquete muestra estos eventos como una línea de tiempo. Así se puede auditar cualquier paquete de principio a fin, que es justo lo que hoy no existe.

## 11. Modelo de datos (borrador)

| Modelo         | Campos principales                                                                                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Staff`        | `name`, `email`, `passwordHash`                                                                                                                                                                            |
| `Package`      | `code` (único), `status`, `recipientName`, `recipientCompany?`, `carrier`, `trackingNumber?`, `description?`, `location`, `labelPrintedAt?`, `pickedUpByName?`, `signature?`, `receivedAt`, `deliveredAt?` |
| `PackageEvent` | `packageId`, `type`, `staffId`, `createdAt`, `details` (JSON)                                                                                                                                              |

- No hay directorio de destinatarios: el nombre y la empresa se copian de la etiqueta del transportista en cada paquete.
- `trackingNumber` lleva un índice para que la consulta pública sea rápida.
- `labelPrintedAt` vacío indica que la etiqueta está pendiente de imprimir.

Es un borrador para el punto de control; el esquema definitivo se fija con la primera migración de Prisma.

## 12. Tecnologías

### Stack

| Capa            | Tecnología                                                |
| --------------- | --------------------------------------------------------- |
| Frontend        | HTML, CSS y JS nativo, con la marca de Marina de Empresas |
| Backend         | Express 5 sobre Node 24                                   |
| ORM             | Prisma                                                    |
| Base de datos   | PostgreSQL                                                |
| Infraestructura | Docker Compose: `db` (PostgreSQL) y `app` (Express)       |

### APIs del navegador para cada necesidad

| Necesidad                 | Solución                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Firma en la recogida      | `<canvas>` con Pointer Events; se envía como imagen PNG                                                      |
| Confirmaciones y fichas   | `<dialog>`                                                                                                   |
| Validación de formularios | Atributos HTML (`required`, `pattern`, `type`) y Constraint Validation API, y siempre también en el servidor |
| Fechas y horas            | `Intl.DateTimeFormat`                                                                                        |
| Listados de paquetes      | `<template>` y `cloneNode`                                                                                   |
| Etiqueta del paquete      | `window.print()` con `@page` y `@media print` (ver [sección 8](#8-etiqueta))                                 |
| Escaneo con la cámara     | `navigator.mediaDevices.getUserMedia` y `BarcodeDetector`, solo si el navegador lo admite                    |
| Foto de la etiqueta       | `<input type="file" accept="image/*" capture="environment">` y `<canvas>` para reducirla antes de enviarla   |
| Peticiones a la API       | `fetch` y `URLSearchParams`                                                                                  |

### Introducción de códigos

**Siempre se pueden teclear.** Es la vía base y funciona en cualquier dispositivo:

- **Número de seguimiento:** el servidor lo normaliza antes de guardarlo y al consultarlo (quita espacios y guiones y lo pasa a mayúsculas), así que da igual cómo se escriba.
- **Nuestro código:** basta con los 4 caracteres (ver [sección 7](#7-código-del-paquete)).

**Con la cámara del móvil, si el navegador lo permite:**

1. Junto a cada campo de código aparece un botón de cámara que abre la cámara trasera en un `<dialog>` (`getUserMedia` con `facingMode: 'environment'`).
2. Varias veces por segundo se pasa la imagen a `BarcodeDetector`.
3. En cuanto detecta un código, rellena el campo y cierra la cámara.

Lee tanto el código de barras del transportista como el nuestro (Code 39, ver [sección 8](#8-etiqueta)).

**Si el navegador no lo admite, se teclea y ya está.** El botón de cámara solo aparece si existe `BarcodeDetector`. No se añade ninguna librería para cubrir los navegadores que no lo tienen.

- **Funciona:** Chrome para Android.
- **No funciona:** Safari en iPhone y Chrome de escritorio en Windows.

**Requisito: HTTPS.** El navegador solo permite usar la cámara en páginas seguras (HTTPS) o en `localhost`.

- **En desarrollo, al abrir la app desde el móvil con la IP del PC:** se añade esa dirección en `chrome://flags/#unsafely-treat-insecure-origin-as-secure` en Chrome para Android.
- **En la defensa y en producción:** la app tiene que servirse por HTTPS.

### Servidor: lo nativo de Node antes que dependencias

- `--env-file` para el `.env` y `--watch` para desarrollo.
- `node:test` para los tests.

### Dependencias

Para el mínimo basta con Express, Prisma y `argon2`, para el hash de las contraseñas del personal (argon2id, la variante recomendada por OWASP y la que se vio en clase). Las que se plantean son **opcionales**:

| Dependencia                     | Motivo                                                                                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SDK del proveedor de IA elegido | Solo si se hace el registro por foto ([rellenar el formulario con una foto](#rellenar-el-formulario-con-una-foto)): ni el navegador ni Node pueden extraer los datos de una foto por sí mismos. |
| `nodemailer`                    | Solo si se hacen los tickets ([sección 14](#14-extra-tickets-de-aviso-previo)): Node no incluye un cliente SMTP. En la demo los emails los recoge un contenedor de Mailpit.                     |

## 13. Alcance y calendario

| Prioridad                    | Qué entra                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mínimo (defensa, 14 dic)** | Login de recepción, registro con ubicación, código y etiqueta con código de barras, consulta pública por número de seguimiento, recogida con firma, listado de olvidados e historial del paquete                                                                                                                                                                                                               |
| **Si sobra tiempo**          | Rellenar el formulario con una foto de la etiqueta ([ver](#rellenar-el-formulario-con-una-foto)), tickets de aviso previo con email o WhatsApp al llegar el paquete ([sección 14](#14-extra-tickets-de-aviso-previo)), escaneo con la cámara del móvil y lista de etiquetas por imprimir ([introducción de códigos](#introducción-de-códigos)), estadísticas (paquetes al día, tiempo medio hasta la recogida) |
| **Fuera de alcance**         | Envío **automático** por WhatsApp o SMS (requiere la API de WhatsApp Business o un proveedor de SMS de pago); avisar a quien no tenga ticket, porque no tenemos sus datos de contacto; integración con las APIs de los transportistas; app móvil nativa                                                                                                                                                        |

| Fecha  | Hito             | Qué llevamos                                                           |
| ------ | ---------------- | ---------------------------------------------------------------------- |
| 1 dic  | Punto de control | Esta propuesta e infraestructura base (Docker, esqueleto del servidor) |
| 11 dic | Punto de control | Flujo mínimo funcionando de principio a fin                            |
| 14 dic | Defensa          | Demo del flujo completo y extras que hayan dado tiempo                 |

## 14. Extra: tickets de aviso previo

Una capa opcional encima del flujo principal. No sustituye a nada: los paquetes sin ticket siguen funcionando igual que en las secciones 4 y 5.

**Qué aporta:** el usuario da él mismo su nombre y un email o un teléfono, así que se le puede avisar al llegar el paquete sin tener un directorio. Cubre justo el caso en que el transportista avisa a otra persona (pedidos de la empresa, muestras de un proveedor).

**Cómo funciona:**

1. **El usuario crea un ticket** en la web: nombre, email o teléfono (al menos uno de los dos), número de seguimiento, transportista y una descripción opcional.
2. **Llega el paquete.** Recepción lo registra como siempre. Si el número de seguimiento escaneado coincide con un ticket abierto, el paquete se vincula solo. Si no, recepción puede buscar tickets abiertos por nombre y vincularlo con un clic.
3. **Aviso.** Al vincularse, el usuario recibe el aviso con el código del paquete y el horario de recogida. Queda registrado un evento `TICKET_LINKED` y otro `NOTIFIED` con el canal usado.
   - **Con email:** se envía automáticamente.
   - **Con teléfono:** la ficha del paquete muestra un botón **Avisar por WhatsApp** que abre un enlace `https://wa.me/34600111222?text=...` con el mensaje ya escrito ("Tu paquete ha llegado a recepción, código MDE-7K4P…"). Recepción solo pulsa Enviar en su WhatsApp. No requiere API, cuenta de empresa ni coste: es un enlace. El teléfono se guarda normalizado a solo dígitos con el prefijo del país, que es lo que pide `wa.me`.
4. **Tickets sin paquete.** Si en 30 días no llega nada, el ticket se cierra solo.

**Modelo:** una tabla nueva, `Ticket` (`name`, `email?`, `phone?` (al menos uno de los dos), `trackingNumber?`, `carrier?`, `description?`, `createdAt`, `packageId?` único). Se separa de `Package` para que un paquete solo exista cuando ha llegado físicamente y sus estados no cambien.

**Qué cuesta:**

- Para el email, la dependencia `nodemailer` y un contenedor de Mailpit para la demo. El enlace de WhatsApp no necesita nada.
- El formulario del ticket, la búsqueda de tickets abiertos en el registro y el cierre de los caducados.
- Que los usuarios se acostumbren a crear el ticket: al principio muchos no lo harán, y por eso no puede ser la única vía.

**Riesgo:** cualquiera puede crear un ticket con cualquier número de seguimiento. Lo peor que consigue es un email o un WhatsApp con el código del paquete, y el código no sirve para llevárselo (ver [sección 7](#7-código-del-paquete)), así que no se pide verificar el email ni el teléfono.

**Por qué es un extra y no parte del mínimo:** depende de que el registro de recepción funcione, y no al revés. Si el mínimo está terminado para el punto de control del 11 de diciembre, es la mejora más vistosa para la defensa: "si te registras, te avisamos".

## 15. Decisiones pendientes del equipo

1. **Tickets de aviso previo.** Decidir tras el punto de control del 11 de diciembre si se implementan ([sección 14](#14-extra-tickets-de-aviso-previo)) y, con ellos, si se añade `nodemailer`.
2. **Plazo de los olvidados.** Cuántos días sin recoger antes de que un paquete aparezca en el listado (recomendación: 7) y cuántos antes de devolverlo. Conviene preguntarlo a recepción.
3. **Impresora.** Preguntar a recepción si ya tienen una impresora de etiquetas; si la tienen, solo cambian las medidas del CSS.
4. **Móvil y despliegue con HTTPS.** Preguntar a recepción qué móvil usarían (el escaneo por cámara solo funciona en Android) y decidir dónde se despliega la app con HTTPS para la defensa.
5. **Datos personales (RGPD).** Recomendación: guardar solo el nombre de quien recoge y su firma, sin DNI salvo que recepción lo exija, y fijar cuánto tiempo se conservan los paquetes entregados.
6. **Registro por foto.** Decidir si se implementa, qué proveedor y modelo de IA se usan (comparándolos con fotos reales) y quién crea y paga la cuenta de la API para la demo; en producción, el coste correría a cargo de EDEM. Con la foto, el escaneo con `BarcodeDetector` aporta poco (la foto ya da el número de seguimiento y funciona también en iPhone): si se hace el registro por foto, recomendación: quitar el escaneo con cámara y el código de barras de la etiqueta.
