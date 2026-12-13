# Plan de trabajo

**Grupo 2** · Raúl, Ricardo y Nacho

Plan para pasar del esqueleto actual (esquema de Prisma migrado y `/api/v1/health`) al **mínimo de la [propuesta](docs/propuesta.md#13-alcance-y-calendario)** y llegar a la defensa del 14 de diciembre con los extras que dé tiempo.

La idea es **construir primero un MVP**, el ciclo más corto de un paquete (recibir, consultar y entregar), e **ir iterando** sobre él. Cada iteración termina con algo que se puede enseñar, y cada hito es **una PR** con criterios de aceptación comprobables: un hito está hecho cuando su PR está aprobada y mergeada en `main`, no antes.

## Estado

Este plan es también nuestro registro de avance: lo que está hecho se marca con una `x` (`- [x]`).

- Cada tarea tiene un identificador (`H0-3`, `REG-5`…) para referirse a ella en el grupo y en la descripción de la PR.
- Cada PR marca, **en la misma PR**, las tareas y los criterios de su hito y su línea en este resumen, añadiendo el número de la PR: `- [x] Registro del paquete y etiqueta (#12)`. Si una PR deja tareas sin hacer, se quedan sin marcar y se explica en la PR.
- Lo que no es de un hito concreto (cierres de iteración, punto de control, congelación) lo marca quien abra la siguiente PR, o una PR pequeña `docs(plan): marcar …`.
- Lo que se descarta no se borra: se tacha con `~~texto~~` y se explica el motivo en una línea, para que quede constancia.

**H0 · Base compartida**

- [x] `H0-A` Utilidades del backend (#10)
- [x] `H0-B` Datos de demo y `make db-seed` (#9)
- [x] `H0-C` `apiRequest`, panel de recepción y estilos que faltan (la marca y los estilos base ya están en #7) (#11)
- [x] `H0-D` Capa de repositorio (se nos olvidó al planificar; se añade después) (#12)

**Iteración 1 · MVP**

- [x] `REG` Registro del paquete y etiqueta (#15)
- [x] `CON` Consulta pública por número de seguimiento (#27)
- [x] `REC` Recogida con firma (#13)
- [x] `I1` Cierre de la iteración: ciclo probado sobre `main`

**Iteración 2 · Control del almacén**

- [x] `BUS` Búsqueda y listado (#28)
- [x] `FIC` Ficha e historial del paquete (#20)
- [x] `OLV` Paquetes olvidados, avisos y devolución (#16)
- [x] `PC` Punto de control del 11 de diciembre superado

**Iteración 3 · Acceso de recepción y extras**

- [x] `LOG` Login y sesión (#21, #22)
- [x] `EXT` Extras (se marcan en el [backlog de extras](#backlog-de-extras))
- [x] Congelación de código (sáb 12, 22:00)

**Defensa**

- [ ] `DEF` Presentación y demo preparadas (dom 13)
- [ ] Defensa (lun 14)

## 1. Fechas clave

| Fecha             | Qué pasa                                                              |
| ----------------- | --------------------------------------------------------------------- |
| Lun 7 dic         | H0: base compartida mergeada                                          |
| Mar 8 – mié 9 dic | Iteración 1: MVP                                                      |
| Mié 9 – jue 10    | Iteración 2: control del almacén. PRs mergeadas el jueves a las 22:00 |
| Vie 11 dic        | **Punto de control** online, tras repasar el guion en 30 minutos      |
| Vie 11 – sáb 12   | Iteración 3: acceso de recepción (login) y extras                     |
| Sáb 12 dic, 22:00 | **Congelación de código**: a partir de aquí solo se mergean arreglos  |
| Dom 13 dic        | Preparación de la defensa: presentación, guion de la demo y ensayo    |
| Lun 14 dic        | **Defensa**, 15:00 h a 15:30 h                                        |

## 2. Cómo trabajamos

### Coordinación

Es un proyecto de clase **asíncrono**: cada uno trabaja cuando puede, no hay reuniones fijas y nos coordinamos por el **grupo de WhatsApp**. Este plan hace de tablero: lo hecho se marca aquí (ver [Estado](#estado)).

### Iteraciones e incrementos

- Iteraciones de uno o dos días. Cada una cierra con un **incremento que funciona** sobre `main`.
- Cada iteración tiene **tres hitos independientes**, para que podamos trabajar los tres a la vez sin esperarnos.
- Al cerrar cada iteración, quien mergee la última PR lo avisa por el grupo, y ahí comentamos qué ha fallado, qué cambiamos y qué entra en la siguiente. Los cambios de plan se reflejan en este fichero.

### Reparto

- **No hay reparto fijo.** Para coger un hito libre de la iteración en curso, se dice por el grupo («cojo REG») y se abre la PR como _Draft_ desde el primer commit, para que los demás vean que está cogido y por dónde vas. Si alguien termina antes, revisa o coge un hito del backlog.
- **Un hito en curso por persona.** La PR se pasa a _Ready for review_ al cumplir la definición de hecho, y se avisa por el grupo para que alguien la revise.
- La revisa **cualquier otro miembro** del equipo, en menos de 12 horas.
- **Si te bloqueas** (te falta algo de otro hito, no sabes cómo hacer algo o no llegas a la fecha), dilo por el grupo en cuanto lo veas, no al final del día.

### Definición de hecho (para todas las PRs)

Se cumple en cada PR, así que aquí no se marca: se comprueba al revisar, junto con el checklist de la plantilla de la PR.

- Cumple todos los criterios de aceptación del hito, y están marcados en este plan.
- Probado en local con `make up` sobre una BBDD cargada con `make db-seed`.
- Toda acción sobre un paquete guarda su evento (quién, cuándo y qué) en la misma transacción que el cambio.
- Las consultas a la BBDD están en un repositorio: ningún service, controller ni middleware importa `prisma`, abre transacciones, llama a `recordEvent` ni trata errores de Prisma. Los services tampoco conocen Express: reciben datos planos, no importan `httpError.js` y lanzan errores de dominio.
- Los datos de entrada se validan en el servidor y los errores devuelven el código HTTP correcto.
- Textos visibles en español y HTML semántico y accesible (`<label>`, `<button>`, foco visible).
- `make format-check` pasa.
- Plantilla de la PR rellenada, con los pasos para probarlo.
- Si cambia el contrato de la API (sección 3), la PR actualiza también este plan.

### Reglas para no pisarnos

- **Cada hito tiene sus propios ficheros.** En el backend, un router, un controller, un service y un repositorio por hito (`Router → Controller → Service → Repository → Prisma`), con el router montado con una línea en `server/src/routes/index.js`. En el frontend, una página y su JS por pantalla. Los conflictos se quedan en esa línea de `routes/index.js`.
- **Las consultas van en el repositorio.** Aunque una tarea diga «el service busca…» o «en una transacción, `updateMany`…», el service decide qué hacer (validar, elegir el error de dominio) y la consulta de Prisma va en una función del repositorio. El service no usa nada del ORM: ni transacciones, ni clientes de Prisma, ni sus códigos de error. Cada escritura que lleva evento es una única función del repositorio que abre su propio `prisma.$transaction`, cambia el paquete y llama a `recordEvent`; devuelve el paquete actualizado o `null` si su estado no lo permite, y el service, ante `null`, usa `findPackageByCode` para lanzar `NotFoundError` o `ConflictError`. Los errores de Prisma (como `P2002` en `REG-3`) se traducen dentro del repositorio. Lo que necesitan varios hitos (`findPackageByCode`) está en `packages.repository.js` (`H0-20`); lo propio de un hito, en su repositorio.
- **El service no conoce Express.** El controller saca los datos de `request` (`params`, `body`, `request.staff.id`), llama al service con valores planos y construye la respuesta (código de estado y `toPackageResponse`); el service no recibe ni `request` ni `response`. Cuando una tarea diga «lanza un `400`/`404`/`409`», el service lanza `ValidationError`/`NotFoundError`/`ConflictError` de `domain/errors.js` y `errorHandler` lo traduce al código HTTP (`H0-22`).
- **El esquema de Prisma no se toca** salvo acuerdo en el grupo. Si hace falta un cambio, va en una PR pequeña aparte que se mergea primero; después todos hacen `git pull` y `make db-migrate`. Dos migraciones en ramas distintas acaban en conflicto.
- Si tienes que cambiar un fichero compartido (los de H0), avisa en el grupo y hazlo en un commit pequeño y separado.
- **Estilos:** todo usa `client/css/styles.css` con clases BEM (`bloque__elemento--modificador`, como `.header__nav-link--active`). Los estilos propios de una pantalla van en su propio CSS (por ejemplo, `label.css`) y lo común, en `styles.css`.
- Antes de pasar la PR a revisión, trae `main` a tu rama (`git pull origin main`) y comprueba que sigue funcionando.

## 3. Contrato de la API

Se fija **antes de programar**, para que el frontend de un hito pueda avanzar contra un endpoint de otro aunque aún no esté mergeado. Todo cuelga de `/api/v1`. Los errores siguen el formato que ya devuelve `errorHandler`: `{ "error": "mensaje" }`.

| Método | Ruta                                         | Iteración | Sesión | Qué hace                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------ | -------------------------------------------- | --------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/packages`                                  | 1         | Sí     | Registra un paquete y su evento `RECEIVED`. `201` con el paquete (incluye `code`). `400` si los datos no son válidos                                                                                                                                                                                                                                                                                                                 |
| POST   | `/packages/:code/label-printed`              | 1         | Sí     | Marca `labelPrintedAt`. `204`. `404` si no existe                                                                                                                                                                                                                                                                                                                                                                                    |
| GET    | `/tracking/:trackingNumber`                  | 1         | No     | `200` con un array `[{ code, status, receivedAt }]` de los paquetes con ese número, los más recientes primero (máximo en constante). `code` es `null` si el paquete no está `IN_STORAGE`. `400` si el número no es válido, `404` si no hay ninguno                                                                                                                                                                                   |
| GET    | `/packages/:code`                            | 1         | Sí     | `200` con el paquete y `events: [{ id, type, createdAt, staffName, details }]`, del más antiguo al más reciente. `404` si no existe                                                                                                                                                                                                                                                                                                  |
| POST   | `/packages/:code/pickup`                     | 1         | Sí     | `{ pickedUpByName, signature }` (PNG en base64) → `DELIVERED` y evento. `200` con el paquete. `400` datos o firma no válidos, `404` no existe, `409` si no está `IN_STORAGE`, `413` cuerpo demasiado grande                                                                                                                                                                                                                          |
| GET    | `/packages/:code/signature`                  | 1         | Sí     | Imagen PNG de la firma (`Content-Type: image/png`). `404` si no existe o no tiene firma                                                                                                                                                                                                                                                                                                                                              |
| GET    | `/packages?query=&status=&page=&pageSize=`   | 2         | Sí     | `200` con una página de paquetes (ver «Listados paginados»). Busca por código (completo o sus 4 caracteres), número de seguimiento o nombre. Más recientes primero. `400` si `status` o la paginación no son válidos                                                                                                                                                                                                                 |
| PATCH  | `/packages/:code/location`                   | 2         | Sí     | `{ location }` → cambia la ubicación y guarda `LOCATION_CHANGED` con la anterior y la nueva. `200` con el paquete. `400`, `404`, `409` si no está `IN_STORAGE`                                                                                                                                                                                                                                                                       |
| GET    | `/forgotten-packages?days=7&page=&pageSize=` | 2         | Sí     | `200` con una página (ver «Listados paginados») de paquetes `IN_STORAGE` con más de `days` días, los más antiguos primero, cada uno con `daysInStorage`, `lastNotifiedAt` y `lastNotifiedChannel` (o `null`). `400` si `days` o la paginación no son válidos                                                                                                                                                                         |
| POST   | `/packages/:code/notifications`              | 2         | Sí     | `{ channel }` → guarda un evento `NOTIFIED` con el canal. `201` con el evento (`{ id, type, createdAt, staffName, details }`). `400`, `404`, `409` si no está `IN_STORAGE`                                                                                                                                                                                                                                                           |
| POST   | `/packages/:code/return`                     | 2         | Sí     | `{ reason }` (opcional) → `RETURNED` y evento. `200` con el paquete. `404` si no existe, `409` si no está `IN_STORAGE`                                                                                                                                                                                                                                                                                                               |
| GET    | `/pending-labels`                            | 3         | Sí     | `200` con un array de paquetes `IN_STORAGE` con `labelPrintedAt` vacío, los más antiguos primero. Para imprimirlos se usa `POST /packages/:code/label-printed` con cada uno                                                                                                                                                                                                                                                          |
| GET    | `/stats?from=&to=`                           | 3         | Sí     | `200` con `{ from, to, inStorageCount, receivedCount, averagePickupMinutes, receivedPerDay: [{ date, count }] }`. Fechas `AAAA-MM-DD` en hora de Madrid, ambas incluidas; sin ellas, los últimos 30 días. `receivedPerDay` trae todos los días del intervalo; `averagePickupMinutes` es la media de las entregas del intervalo o `null`. `400` si una fecha no es válida, `from` es posterior a `to` o el intervalo pasa de 366 días |
| POST   | `/auth/login`                                | 3         | No     | `{ email, password }` → `200 { id, name, email }` y cookie de sesión. `401` si no coincide                                                                                                                                                                                                                                                                                                                                           |
| POST   | `/auth/logout`                               | 3         | No     | Borra la cookie. `204`                                                                                                                                                                                                                                                                                                                                                                                                               |
| GET    | `/auth/me`                                   | 3         | Sí     | Empleado con la sesión iniciada. `401` si no hay sesión                                                                                                                                                                                                                                                                                                                                                                              |

Notas:

- **"Sesión: Sí"** significa que el endpoint pasa por el middleware `requireStaff`. Hasta la Iteración 3 ese middleware es **provisional** y usa siempre el empleado de demo, así que todo funciona sin login y los eventos ya guardan un `staffId` válido.
- **Hasta `LOG-7`, la API está abierta.** Con el `code` que devuelve `/tracking` cualquiera podría leer la ficha (nombre, empresa y ubicación) y la firma, y el código, de solo 4 caracteres, se puede adivinar probando. Por eso, hasta que el login esté en `main`, la aplicación **solo se ejecuta en local** y no se publica en ninguna URL accesible desde fuera.
- **Paquete en las respuestas:** los campos del modelo `Package` en `camelCase`, sin `signature` (en su lugar, `hasSignature`).
- **Evento en las respuestas:** `{ id, type, createdAt, staffName, details }`, con `staffName` sacado de la relación con `Staff`.
- **Fechas:** siempre en ISO 8601 en UTC (lo que da `JSON.stringify` con un `Date`). El frontend las formatea con `Intl.DateTimeFormat` y la zona `Europe/Madrid`.
- **`:code` acepta cualquier formato** (`7K4P`, `mde-7k4p`, `MDE7K4P` o `MDE-7K4P`) y se normaliza con `normalizePackageCode`; las respuestas devuelven siempre `MDE-XXXX`.
- **`/tracking` no devuelve nunca** el nombre del destinatario ni la ubicación ([propuesta, sección 5](docs/propuesta.md#5-flujo-del-destinatario)), y solo devuelve el código mientras el paquete está en almacén. Devuelve un array porque los envíos de varios bultos comparten número de seguimiento.
- **Listados paginados** (`/packages` y `/forgotten-packages`): `page` (de 1 a 1.000.000) y `pageSize` (20 por defecto, máximo 50) en la query; responden `{ items, total, page, pageSize }`. Una página más allá de la última devuelve `items` vacío con el `total`, y el panel salta a la última. El orden se desempata por `id`, para que ningún paquete salga en dos páginas. `/pending-labels` no se pagina: se imprimen todas de una vez.
- **Olvidados en su propia ruta** (`/forgotten-packages`) y no en `/packages/forgotten`, para que no la capture `/packages/:code` según el orden en que se monten los routers.
- **Códigos de estado:** `201` al crear, `204` sin cuerpo, `400` datos no válidos (o JSON mal formado), `401` sin sesión, `404` no existe, `409` el estado del paquete no permite la acción, `413` el cuerpo supera el límite de `express.json` (100 KB, y 1 MB solo en la recogida, por la firma), `429` demasiados intentos. Todos los mensajes, en español.

## 4. Hitos

### H0 · Base compartida (lun 7)

Es el único hito del que dependen todos. Para hacerlo en paralelo se divide en **tres bloques, cada uno con su rama y su PR**, que tocan ficheros distintos:

| Bloque                        | Tareas              | Rama                    | PR                                                         |
| ----------------------------- | ------------------- | ----------------------- | ---------------------------------------------------------- |
| **A** · Utilidades de backend | H0-1 a H0-6 y H0-8  | `feat/api-base`         | `feat(api): añadir las utilidades compartidas del backend` |
| **B** · Datos de demo         | H0-7 y H0-9 a H0-12 | `feat/datos-demo`       | `feat(db): añadir datos de demo y make db-seed`            |
| **C** · Frontend              | H0-15 a H0-17       | `feat/base-recepcion`   | `feat(front): añadir apiRequest y el panel de recepción`   |
| **D** · Capa de repositorio   | H0-18 a H0-22       | `refactor/repositorios` | `refactor(api): añadir la capa de repositorio`             |

- **Única dependencia:** el seed de B importa el cliente de Prisma de A (`H0-1`). A lo sube lo primero; mientras tanto, B empieza por `H0-7` y `H0-11`, que no lo necesitan. Para probar `requireStaff` (`H0-8`) antes de que esté el seed, se puede crear un empleado a mano con `make db-studio`.
- **Orden de merge:** A, después B; C cuando esté lista, porque no depende de nadie.
- **Bloque D, añadido después.** La capa de repositorio se nos olvidó al planificar y entra con A, B y C ya en `main`. Es corta y conviene mergearla antes que las PRs de la Iteración 1. Para no bloquear a nadie mientras tanto, cada hito puede crear ya su repositorio importando `prisma` de `lib/prisma.js`; cuando D esté en `main`, la transacción y la llamada a `recordEvent` pasan del service a la función de su repositorio.

Tareas del backend:

- [x] **H0-1 · Cliente de Prisma compartido.** `server/src/lib/prisma.js` crea y exporta una única instancia de `PrismaClient` con el adaptador `@prisma/adapter-pg` (ya está en las dependencias) y la `DATABASE_URL` del entorno. Todos los repositorios la importan de aquí (`H0-18`): crear un cliente por fichero abre conexiones de más.
- [x] **H0-2 · Errores HTTP.** `server/src/utils/httpError.js` exporta `createHttpError(status, message)`, que devuelve un `Error` con la propiedad `status`. `errorHandler` ya lo traduce a `{ "error": mensaje }`. Las constantes de estado (`HTTP_BAD_REQUEST`, `HTTP_NOT_FOUND`, `HTTP_CONFLICT`, `HTTP_PAYLOAD_TOO_LARGE`…) van en el mismo fichero. Además, en `errorHandler`, traducir los errores de `express.json` que hoy salen en inglés: JSON mal formado (`400`, «El cuerpo de la petición no es un JSON válido») y cuerpo demasiado grande (`413`, «La petición es demasiado grande»). Desde `H0-22` los services ya no lo usan (lanzan errores de dominio): queda para controllers y middlewares.
- [x] **H0-3 · Normalizar el número de seguimiento.** `server/src/utils/normalize.js` exporta `normalizeTrackingNumber(value)`: quita espacios y guiones, pasa a mayúsculas y devuelve `null` si queda vacío. Se usa al guardar y al consultar, para que `1z 999-aa1` y `1Z999AA1` sean el mismo.
- [x] **H0-4 · Normalizar el código del paquete.** `server/src/utils/packageCode.js` define las constantes `PACKAGE_CODE_PREFIX = 'MDE'` y `PACKAGE_CODE_ALPHABET` (dígitos y letras sin `0`, `O`, `1`, `I` ni `L`) y exporta `normalizePackageCode(value)`: acepta `7K4P`, `mde-7k4p`, `MDE7K4P` o `MDE-7K4P` y devuelve `MDE-7K4P`, o `null` si no tiene un formato válido. El generador lo añade el hito de registro en este mismo fichero.
- [x] **H0-5 · Respuesta del paquete.** `server/src/utils/packageResponse.js` exporta `toPackageResponse(packageRecord)`, que quita `signature` y añade `hasSignature`. Todos los endpoints devuelven el paquete con esta función, para que la firma nunca viaje en un JSON por descuido.
- [x] **H0-6 · Guardar eventos.** `server/src/repositories/events.repository.js` (antes `services/events.service.js`, se movió en `H0-19`) exporta `recordEvent({ transaction, packageId, staffId, type, details })`, que crea la fila en `PackageEvent` usando el cliente de la transacción que recibe. Así el cambio del paquete y su evento se guardan juntos o no se guarda ninguno.
- [x] **H0-7 · Hash de contraseñas.** `server/src/utils/password.js` exporta `hashPassword(password)` y `verifyPassword(password, storedHash)` con la librería `argon2` (variante argon2id, la recomendada por OWASP y la que se vio en clase). La sal y los parámetros van dentro del propio hash (`$argon2id$…`), que se guarda tal cual en `passwordHash`. Si el hash guardado no tiene un formato válido, `verifyPassword` devuelve `false` en vez de lanzar un error.
- [x] **H0-8 · Middleware `requireStaff` provisional.** `server/src/middlewares/requireStaff.js` busca el primer `Staff` activo y lo deja en `request.staff`. Si no hay ninguno, responde `500` con un mensaje que pide ejecutar `make db-seed`. Lleva un comentario que explica que es temporal hasta el hito de login, que lo sustituye sin cambiar su interfaz.

Tareas de datos de demo:

- [x] **H0-9 · Seed: empleado de demo.** `server/prisma/seed.js` crea con `upsert` por email un empleado de demo (por ejemplo, `recepcion@edem.es`) con la contraseña hasheada con `hashPassword`. El `upsert` permite ejecutar el seed varias veces sin duplicar.
- [x] **H0-10 · Seed: paquetes y eventos.** El mismo seed crea unos 8 paquetes con código fijo (`upsert` por `code`) y sus eventos: 4 `IN_STORAGE` (2 de ellos con más de 7 días, uno con un aviso `NOTIFIED`), 2 `DELIVERED` y 1 `RETURNED`, con transportistas y ubicaciones variados y al menos dos con número de seguimiento conocido para probar la consulta pública.
- [x] **H0-11 · Comando `make db-seed`.** Añadir `migrations.seed: 'node prisma/seed.js'` en `server/prisma.config.js`, el script `"db:seed": "prisma db seed"` en `server/package.json` y el objetivo `db-seed` en el `Makefile` (una simple llamada a `npm --prefix server run db:seed`). Probarlo en PowerShell además de en Git Bash.
- [x] **H0-12 · Documentar el seed.** Añadir `make db-seed` a la tabla de comandos del README y una línea en «Base de datos» con cuándo ejecutarlo y las credenciales de demo.

Tareas del frontend:

- [x] **H0-13 · Colores y tipografía de la marca.** Variables CSS con los colores y la tipografía de Marina de Empresas (`--color-primary`, `--color-navy`, `--font-base`…) al principio de `client/css/styles.css` (#7).
- [x] **H0-14 · Estilos base.** En `client/css/styles.css`, con clases BEM: cabecera y pie comunes, `.container`, `.button` y `.button--secondary`, `.form__field`, `.form__label` e `.input`, `.card`, avisos `.alert--success`, `--warning` y `--error`, y `.visually-hidden` (#7).
- [x] **H0-15 · `apiRequest`.** `client/js/api.js` exporta `apiRequest(path, { method, body })`: antepone `/api/v1`, envía y recibe JSON, devuelve `null` en un `204` y, si la respuesta no es correcta, lanza un `Error` con el mensaje del servidor y la propiedad `status`.
- [x] **H0-16 · Panel de recepción.** Ahora `client/recepcion/index.html` es la maqueta del login (#7). Mover el formulario a `client/recepcion/login.html`, que usará `LOG-8`, y convertir `index.html` en el panel: la cabecera común, un `<nav>` con enlaces a Registrar paquete (`registro.html`), Entregar paquete (`recogida.html`) y Paquetes olvidados (`olvidados.html`), y un `<main>` vacío, donde irán la búsqueda y el listado en la Iteración 2. Mientras no haya login, `/recepcion/` lleva directamente al panel.
- [x] **H0-17 · Completar los estilos base.** Lo que falta en `styles.css` para las pantallas de recepción: tablas (`.table`), foco visible con `:focus-visible` en botones y enlaces (ahora solo lo tiene `.input`) y el estado desactivado de `.button`.

Tareas de la capa de repositorio:

- [x] **H0-18 · Carpeta de repositorios y transacciones.** `server/src/repositories/` es la única carpeta que importa `prisma` de `lib/prisma.js` (el seed, que es un script aparte, también puede). Las transacciones también viven aquí: cada escritura que lleva evento abre su propio `prisma.$transaction` dentro del repositorio, así que ningún service recibe ni pasa un cliente de Prisma.
- [x] **H0-19 · Mover `recordEvent`.** Pasarlo tal cual, con la misma firma, de `services/events.service.js` a `repositories/events.repository.js` y borrar el service, que no tiene lógica propia. Sigue exigiendo el cliente de la transacción, porque un evento nunca se guarda suelto, y por eso solo lo importan otros repositorios, nunca un service.
- [x] **H0-20 · Repositorios compartidos.** `repositories/packages.repository.js` con `findPackageByCode(code)`, que usan el registro, la recogida, la ficha y los olvidados para responder `404` o `409`. `repositories/staff.repository.js` con `findFirstActiveStaff()`, y `requireStaff` lo usa en vez de llamar a Prisma; el login añadirá aquí sus búsquedas.
- [x] **H0-21 · Documentar la capa.** En el README, el diagrama de la arquitectura, la estructura de carpetas (`repositories/`, «Consultas a la BBDD con Prisma») y la frase de las capas pasan a `Router → Controller → Service → Repository → Prisma`.
- [x] **H0-22 · Errores de dominio.** `server/src/domain/errors.js` exporta `ValidationError`, `NotFoundError` y `ConflictError` (sin códigos HTTP), y `errorHandler` los traduce a `400`, `404` y `409` con un mapa en constante. Así los services lanzan errores de dominio y no conocen Express.

Criterios de aceptación:

- [x] `make db-seed` deja la BBDD con los datos de demo, y repetirlo no duplica nada.
- [x] `make up` sigue arrancando y `/api/v1/health` responde.
- [x] `/recepcion/` muestra el panel con los estilos de la marca.
- [x] El README documenta `make db-seed` y las credenciales de demo.
- [x] Fuera de `repositories/` y del seed, ningún fichero importa `lib/prisma.js`.
- [x] Ningún service abre transacciones, importa `recordEvent` ni conoce Express (`request`, `response`, `httpError.js`).

### Iteración 1 · MVP (mar 8 – mié 9)

**Objetivo:** el ciclo mínimo de un paquete funcionando de principio a fin: recepción lo registra e imprime su etiqueta, el destinatario lo consulta en la web y recepción se lo entrega con firma.

#### Registro del paquete y etiqueta

- **Rama:** `feat/registro-recepcion` · **PR:** `feat(recepcion): registrar paquetes e imprimir su etiqueta`

Ficheros propios: `packages.routes.js`, `packages.controller.js`, `packages.service.js`, `packages.repository.js`, `client/recepcion/registro.html`, `client/js/register.js`, `client/js/label.js`, `client/css/label.css`.

Tareas del backend:

- [x] **REG-1 · Generar el código.** En `server/src/utils/packageCode.js`, `generatePackageCode()` devuelve `MDE-` más 4 caracteres de `PACKAGE_CODE_ALPHABET` elegidos con `crypto.randomInt`, no con `Math.random`.
- [x] **REG-2 · Validar los datos del registro.** En el service, una función que recibe el cuerpo de la petición, recorta espacios y comprueba: `recipientName`, `carrier` y `location` obligatorios; `recipientCompany`, `trackingNumber` y `description` opcionales; longitudes máximas en constantes. Si algo falla, lanza un `400` que dice qué campo está mal.
- [x] **REG-3 · Crear el paquete.** `createPackage(data, staffId)`, en el service, normaliza el número de seguimiento, genera el código y llama al repositorio. La función del repositorio abre la transacción y crea el `Package` y su evento `RECEIVED` (con `details: { location }`) con `recordEvent`. Si Prisma devuelve `P2002` porque el código ya existe, el repositorio devuelve `null`; el service genera otro código y reintenta hasta un máximo en constante.
- [x] **REG-4 · Endpoint `POST /packages`.** Router y controller nuevos, montados en `routes/index.js` bajo `/packages` con `requireStaff`. Responde `201` con `toPackageResponse(package)`.
- [x] **REG-5 · Endpoint `POST /packages/:code/label-printed`.** Normaliza el código, responde `404` si no existe y, si existe, guarda `labelPrintedAt` con la hora actual y responde `204`.

Tareas del frontend:

- [x] **REG-6 · Formulario de registro.** `client/recepcion/registro.html` con un `<form>` y sus `<label>`: destinatario (obligatorio), empresa, transportista (obligatorio, con un `<datalist>` de los habituales: SEUR, MRW, GLS, Correos Express, DHL, UPS, Amazon…), número de seguimiento, ubicación (obligatoria) y descripción. `required` y `maxlength` iguales a los del servidor.
- [x] **REG-7 · Enviar el registro.** `client/js/register.js` envía el formulario con `apiRequest`, desactiva el botón mientras espera y, si falla, muestra el mensaje del servidor en una zona con `aria-live`. Si sale bien, muestra la etiqueta y vacía el formulario para el siguiente paquete, dejando el transportista y la ubicación por si llegan varios juntos.
- [x] **REG-8 · Fuente del código de barras.** Descargar Libre Barcode 39 en `woff2`, guardarla en `client/assets/fonts/` junto con su licencia (OFL) y declararla con `@font-face` en `client/css/label.css`. No se carga desde Google Fonts, para que funcione sin internet.
- [x] **REG-9 · Componente de etiqueta.** `client/js/label.js` exporta `renderLabel(package)`, que devuelve el bloque `.package-label` con el código en grande, el código de barras (`*MDE-7K4P*` con la fuente de código de barras), el destinatario, la ubicación y la fecha de llegada con `Intl.DateTimeFormat`. Va en un módulo aparte porque la ficha del paquete lo reutiliza para reimprimir.
- [x] **REG-10 · Estilos de impresión.** En `client/css/label.css`: `@page` con el tamaño de la etiqueta (62 × 29 mm) y `@media print` que oculta todo menos `.package-label`.
- [x] **REG-11 · Imprimir y marcar como impresa.** El botón **Imprimir etiqueta** llama a `window.print()` y, en el evento `afterprint`, llama a `POST /packages/:code/label-printed`.

Criterios de aceptación:

- [x] Al registrar se guardan `receivedAt`, el evento `RECEIVED` con el empleado y el número de seguimiento normalizado (comprobado en `make db-studio`).
- [x] Sin los campos obligatorios no se envía el formulario y, si se fuerza la petición, el servidor responde `400` con un mensaje útil.
- [x] Dos registros seguidos nunca reciben el mismo código.
- [x] La vista de impresión solo saca la etiqueta, y el código de barras se ve como barras, no como texto.
- [x] Después de imprimir, el paquete tiene `labelPrintedAt`.

#### Consulta pública por número de seguimiento

- **Rama:** `feat/consulta-publica` · **PR:** `feat(front): consultar un paquete por número de seguimiento`

Ficheros propios: `tracking.routes.js`, `tracking.controller.js`, `tracking.service.js`, `tracking.repository.js`, `client/index.html`, `client/js/track.js`. La página y sus estilos ya están hechos (#7); falta el backend y conectar `track.js`, que de momento usa datos de prueba.

Tareas del backend:

- [x] **CON-1 · Buscar por número de seguimiento.** `findPackagesByTrackingNumber(trackingNumber)` en `tracking.service.js` normaliza el número y busca todos los paquetes con ese número, los más recientes primero (`orderBy: { receivedAt: 'desc' }`), hasta un máximo en constante: los envíos de varios bultos comparten número. Usa `select` con solo `code`, `status` y `receivedAt`, para que el nombre y la ubicación no puedan salir aunque alguien toque el controller, y deja `code` a `null` en los paquetes que no están `IN_STORAGE`.
- [x] **CON-2 · Endpoint `GET /tracking/:trackingNumber`.** Router montado en `routes/index.js` bajo `/tracking`, **sin** `requireStaff`. Responde `400` si, normalizado, el número está vacío o supera la longitud máxima, `404` si no hay ningún paquete y `200` con el array `[{ code, status, receivedAt }]` si hay alguno.

Tareas del frontend:

- [x] **CON-3 · Página de consulta.** `client/index.html` con la cabecera de la marca, la explicación, el `<form>` con su `<label>` y el botón **Buscar**, los avisos de resultado con `role="status"` y la sección «¿Cómo funciona?» (#7).
- [x] **CON-4 · Conectar con el backend.** En `client/js/track.js`, sustituir `MOCK_PACKAGES` y `findPackage` por la llamada a `GET /tracking/:trackingNumber` (con `apiRequest` si `H0-15` ya está en `main`). El contrato devuelve un array (uno por bulto) y el campo `code`, no un único paquete con `pickupCode` como los datos de prueba; si hay varios, se muestra un aviso por paquete. Mostrar un aviso con un mensaje de error si la petición falla por algo distinto de un `404`.
- [x] **CON-5 · Mensajes de entregado y devuelto.** Ahora solo hay dos avisos, encontrado (`#result-found`) y no encontrado (`#result-not-found`). Añadir uno para `DELIVERED` («Este paquete ya se recogió») y otro para `RETURNED` («Este paquete se devolvió; pregunta en recepción»), En esos casos la API ya devuelve `code: null`, así que no hay código que enseñar.
- [x] **CON-6 · Formato de fecha.** `track.js` usa `dateStyle: 'short'` y la zona horaria del navegador. Cambiarlo a `Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' })`, para que se lea «28 de noviembre de 2026, 10:15» y salga la hora de recepción aunque el servidor esté en UTC.
- [x] **CON-7 · Estilos de la página pública.** En `client/css/styles.css`, con un `@media` para pantallas estrechas, porque el destinatario lo abrirá desde el móvil (#7).

Criterios de aceptación:

- [x] Con un número del seed se ve «en recepción desde…» y el código del paquete; con uno entregado o devuelto, su mensaje y sin código.
- [x] Si varios paquetes comparten número de seguimiento, salen todos.
- [x] Da igual escribir el número con espacios, guiones o en minúsculas.
- [x] Con un número que no existe se pide preguntar en recepción.
- [x] En la pestaña _Red_ del navegador, la respuesta no incluye nunca el nombre ni la ubicación.
- [x] Funciona sin sesión y se lee bien en la pantalla de un móvil.

#### Recogida con firma

- **Rama:** `feat/recogida-firma` · **PR:** `feat(recogida): registrar la recogida con la firma del destinatario`

Ficheros propios: `pickup.routes.js`, `pickup.controller.js`, `pickup.service.js`, `pickup.repository.js`, `client/recepcion/recogida.html`, `client/js/pickup.js`, `client/js/signaturePad.js`.

Tareas del backend:

- [x] **REC-1 · Leer un paquete con su historial.** `getPackageByCode(code)` normaliza el código con `normalizePackageCode` (`404` si no es válido o no existe) y devuelve el paquete con `toPackageResponse` y sus eventos ordenados por fecha, cada uno con el nombre del empleado (`include: { staff: { select: { name: true } } }`).
- [x] **REC-2 · Endpoint `GET /packages/:code`.** En el router de este hito, montado bajo `/packages` con `requireStaff`. Es el endpoint que luego usa también la ficha del paquete.
- [x] **REC-3 · Límite del cuerpo de las peticiones.** En `server/src/app.js`, pasar a `express.json` un `limit` en constante (por ejemplo, `1mb`). El límite por defecto (100 KB) se queda corto para una firma en PNG.
- [x] **REC-4 · Validar la recogida.** `pickedUpByName` obligatorio y con longitud máxima. `signature` tiene que empezar por `data:image/png;base64,`; se decodifica a `Buffer`, se comprueba que empieza por la firma de PNG (`89 50 4E 47`) y que no supera el tamaño máximo en constante. Si algo falla, `400`.
- [x] **REC-5 · Registrar la recogida.** `pickUpPackage(code, data, staffId)` en el service llama a una función del repositorio que, en una transacción, hace un `updateMany` con `where: { code, status: 'IN_STORAGE' }` para pasar a `DELIVERED` con `deliveredAt`, `pickedUpByName` y `signature`, y después `recordEvent` con `DELIVERED` y `details: { pickedUpByName }`. Si no actualiza ninguna fila, devuelve `null` y el service lanza `ConflictError` (o `NotFoundError` si el paquete no existe). Filtrar por estado en el propio `update` evita que dos personas entreguen el mismo paquete a la vez.
- [x] **REC-6 · Endpoint `POST /packages/:code/pickup`.** Responde `200` con el paquete actualizado.
- [x] **REC-7 · Endpoint `GET /packages/:code/signature`.** Responde la firma con `Content-Type: image/png`, o `404` si el paquete no existe o no tiene firma.

Tareas del frontend:

- [x] **REC-8 · Buscar el paquete a entregar.** `client/recepcion/recogida.html` empieza con un campo «Código del paquete» (bastan los 4 caracteres) y el botón **Buscar**. Si la URL trae `?code=` (lo leerá la ficha con `URLSearchParams`), lo rellena y busca solo.
- [x] **REC-9 · Resumen del paquete.** Tras encontrarlo, se muestra destacada la **ubicación** (es lo que recepción necesita para ir a buscarlo), y además el destinatario, la empresa, el transportista y la fecha de llegada. Si no está `IN_STORAGE`, se explica por qué no se puede entregar y no se enseña el formulario.
- [x] **REC-10 · Componente de firma.** `client/js/signaturePad.js` exporta una clase sobre `<canvas>` con Pointer Events (`pointerdown`, `pointermove`, `pointerup` y `setPointerCapture`), `touch-action: none` para que el dedo no haga scroll, escala según `devicePixelRatio` para que no salga pixelada y los métodos `clear()`, `isEmpty()` y `toDataURL()`.
- [x] **REC-11 · Formulario de entrega.** Campo «Recoge» (con un botón para rellenar el nombre del destinatario), el canvas de la firma, **Borrar firma** y **Confirmar entrega**. No se envía sin nombre o con la firma vacía. Al confirmar, llama a `POST /packages/:code/pickup` y muestra la hora de la entrega; si responde `409`, explica que el paquete ya no está en almacén.

Criterios de aceptación:

- [x] Se encuentra el paquete tecleando `7K4P`, `mde-7k4p` o `MDE-7K4P`.
- [x] Se puede firmar con ratón, con el dedo en un móvil y con lápiz, y **Borrar firma** la limpia.
- [x] No se puede confirmar sin nombre ni con la firma vacía.
- [x] Una firma que no es PNG o que supera el tamaño máximo da `400`.
- [x] Tras la entrega, el paquete tiene `DELIVERED`, `deliveredAt`, la firma y el evento; si algo falla, no queda nada a medias.
- [x] Entregar dos veces el mismo paquete da `409` y la pantalla lo explica.

#### Cierre de la Iteración 1

- [x] **I1-1 · Demo del ciclo.** Sobre `main`, con `make db-seed`: registrar un paquete con número de seguimiento, imprimir su etiqueta, consultarlo en la web pública y entregarlo con firma.
- [x] **I1-2 · Balance por el grupo.** Avisar de que el ciclo funciona (o de qué falla) y apuntar en este plan los ajustes que salgan.

### Iteración 2 · Control del almacén (mié 9 – jue 10)

**Objetivo:** que recepción tenga el almacén bajo control: encontrar cualquier paquete, ver su historia completa y no olvidarse de ninguno. Con esto queda cubierto todo el mínimo salvo el login.

#### Búsqueda y listado

- **Rama:** `feat/busqueda-paquetes` · **PR:** `feat(recepcion): buscar paquetes en el panel`

Ficheros propios: `search.routes.js`, `search.controller.js`, `search.service.js`, `search.repository.js`, el `<main>` de `client/recepcion/index.html`, `client/js/search.js`.

Tareas del backend:

- [x] **BUS-1 · Validar los filtros.** `query` opcional con longitud máxima; `status` opcional, uno de `IN_STORAGE`, `DELIVERED`, `RETURNED` o `ALL`, y `IN_STORAGE` si no viene. Valores fuera de la lista dan `400`.
- [x] **BUS-2 · Buscar paquetes.** `searchPackages({ query, status })` construye un `where` con `OR`: código igual a `normalizePackageCode(query)` si es un código válido, `trackingNumber` igual al número normalizado, y `recipientName` o `recipientCompany` que contengan el texto (`mode: 'insensitive'`). Máximo 50 resultados, los más recientes primero, sin la firma (`toPackageResponse`).
- [x] **BUS-3 · Endpoint `GET /packages`.** En el router de este hito, montado bajo `/packages` con `requireStaff`.

Tareas del frontend:

- [x] **BUS-4 · Buscador del panel.** En el `<main>` de `client/recepcion/index.html`: un `<input type="search">` con su `<label>` («Código, número de seguimiento o nombre»), un `<select>` de estado (En almacén, Entregados, Devueltos, Todos) y el botón **Buscar**.
- [x] **BUS-5 · Listado con `<template>`.** `client/js/search.js` pinta una tabla con código, destinatario, empresa, ubicación, fecha de llegada y estado, clonando un `<template>` por fila. El código enlaza a `paquete.html?code=…`. Los estados se muestran en español con un mapa en constante (`IN_STORAGE` → «En almacén»…).
- [x] **BUS-6 · Búsqueda en la URL.** Al buscar, la consulta y el estado se guardan en la URL con `URLSearchParams` y `history.replaceState`, para que al volver de una ficha o recargar se mantenga la búsqueda.
- [x] **BUS-7 · Estados de la pantalla.** Al abrir el panel se cargan los paquetes en almacén; mientras carga, un aviso de «Cargando…»; sin resultados, «No hay paquetes que coincidan»; si falla la petición, el mensaje de error.

Criterios de aceptación:

- [x] Se encuentra un paquete por sus 4 caracteres, por el código completo, por el número de seguimiento y por parte del nombre o de la empresa, sin distinguir mayúsculas.
- [x] Al abrir el panel se ven los paquetes en almacén, los más recientes primero.
- [x] El filtro de estado funciona, y un estado inventado en la URL da `400`.
- [x] Al volver atrás desde una ficha se mantiene la búsqueda.

#### Ficha e historial del paquete

- **Rama:** `feat/ficha-paquete` · **PR:** `feat(recepcion): ver la ficha y el historial de un paquete`
- **Usa:** `GET /packages/:code` de la Iteración 1.

Ficheros propios: `location.routes.js`, `location.controller.js`, `location.service.js`, `location.repository.js`, `client/recepcion/paquete.html`, `client/js/packageDetail.js`.

Tareas del backend:

- [x] **FIC-1 · Cambiar la ubicación.** `changeLocation(code, location, staffId)`, en el service, valida la nueva ubicación (obligatoria, longitud máxima) y llama al repositorio. La función del repositorio, en una transacción, lee el paquete solo si está `IN_STORAGE` (si no, devuelve `null`); si la ubicación es la misma, lo devuelve sin cambiar nada ni guardar evento, y si no, actualiza `location` y guarda `LOCATION_CHANGED` con `details: { from, to }`. Ante `null`, el service usa `findPackageByCode` para lanzar `NotFoundError` o `ConflictError`.
- [x] **FIC-2 · Endpoint `PATCH /packages/:code/location`.** En el router de este hito, montado bajo `/packages` con `requireStaff`. Responde `200` con el paquete actualizado.

Tareas del frontend:

- [x] **FIC-3 · Cargar la ficha.** `client/recepcion/paquete.html` lee `?code=` con `URLSearchParams` y llama a `GET /packages/:code`. Si no existe, muestra «No existe ningún paquete con ese código» y un enlace al buscador.
- [x] **FIC-4 · Datos del paquete.** Un `<dl>` con código, estado, destinatario, empresa, transportista, número de seguimiento, descripción, ubicación, fecha de llegada y, si se entregó, quién lo recogió y cuándo.
- [x] **FIC-5 · Línea de tiempo.** Una `<ol>` con un `<template>` por evento: tipo en español (Recibido, Cambio de ubicación, Aviso, Entregado, Devuelto), fecha y hora, empleado y los detalles legibles («De A-3 a B-1», «Aviso por WhatsApp», «Recogido por Ana Pérez»).
- [x] **FIC-6 · Cambio de ubicación.** Solo si está `IN_STORAGE`: un formulario con la ubicación actual rellena y el botón **Guardar ubicación**. Al guardar, se recarga la ficha para que aparezca el evento nuevo.
- [x] **FIC-7 · Firma.** Si `hasSignature`, se muestra con `<img src="/api/v1/packages/:code/signature">` y un `alt` con el nombre de quien recogió.
- [x] **FIC-8 · Reimprimir la etiqueta.** El botón **Reimprimir etiqueta** reutiliza `renderLabel` y los estilos de impresión del hito de registro y, al imprimir, llama a `label-printed`.
- [x] **FIC-9 · Entregar desde la ficha.** El botón **Entregar** lleva a `recogida.html?code=…` y solo aparece si el paquete está `IN_STORAGE`.

Criterios de aceptación:

- [x] La ficha de cualquier paquete del seed muestra sus datos y todos sus eventos en orden, con quién y cuándo.
- [x] Cambiar la ubicación guarda `LOCATION_CHANGED` con la anterior y la nueva, y aparece en la línea de tiempo.
- [x] Un paquete entregado muestra su firma y no deja cambiar la ubicación ni entregarlo.
- [x] La etiqueta reimpresa es igual que la del registro.

#### Paquetes olvidados, avisos y devolución

- **Rama:** `feat/paquetes-olvidados` · **PR:** `feat(notificaciones): listar paquetes olvidados y registrar avisos`

Ficheros propios: `followUp.routes.js`, `followUp.controller.js`, `followUp.service.js`, `followUp.repository.js`, `client/recepcion/olvidados.html`, `client/js/forgotten.js`.

Tareas del backend:

- [x] **OLV-1 · Plazo y canales en constantes.** `FORGOTTEN_AFTER_DAYS = 7`, a la espera de lo que diga recepción ([propuesta, sección 15](docs/propuesta.md#15-decisiones-pendientes-del-equipo)), y la lista de canales de aviso válidos (`whatsapp`, `email`, `phone`, `in_person`, `other`).
- [x] **OLV-2 · Listar los olvidados.** `listForgottenPackages(days)` valida que `days` sea un entero entre 1 y 365 y devuelve los paquetes `IN_STORAGE` con `receivedAt` anterior a hoy menos `days`, los más antiguos primero, cada uno con los días que lleva en almacén y la fecha de su último evento `NOTIFIED` (o `null`).
- [x] **OLV-3 · Endpoint `GET /forgotten-packages`.** Router montado en `routes/index.js` bajo `/forgotten-packages` con `requireStaff`.
- [x] **OLV-4 · Registrar un aviso.** `notifyRecipient(code, channel, staffId)`, en el service, valida el canal y llama al repositorio. La función del repositorio, en una transacción, comprueba que el paquete está `IN_STORAGE` y guarda un evento `NOTIFIED` con `details: { channel }`, o devuelve `null`; ante `null`, el service lanza `NotFoundError` o `ConflictError` con `findPackageByCode`. Endpoint `POST /packages/:code/notifications`, que responde `201` con el evento.
- [x] **OLV-5 · Devolver un paquete.** `returnPackage(code, reason, staffId)` en el service llama a una función del repositorio que, en una transacción, hace un `updateMany` con `where: { code, status: 'IN_STORAGE' }` para pasar a `RETURNED` y guarda el evento `RETURNED` con `details: { reason }` (motivo opcional). Si no actualiza nada, devuelve `null` y el service lanza `ConflictError` (o `NotFoundError` si no existe). Endpoint `POST /packages/:code/return`, que responde `200` con el paquete.

Tareas del frontend:

- [x] **OLV-6 · Listado de olvidados.** `client/recepcion/olvidados.html` con una tabla hecha con `<template>`: código (enlace a la ficha), destinatario, empresa, días en almacén y último aviso («Nunca» si no hay), con un `<input type="number">` para cambiar el plazo (7 por defecto).
- [x] **OLV-7 · Registrar un aviso.** El botón **Avisar** de cada fila abre un `<dialog>` para elegir el canal (radios con los textos en español) y, al confirmar, llama al endpoint y actualiza el último aviso de esa fila.
- [x] **OLV-8 · Devolver.** El botón **Devolver** abre un `<dialog>` de confirmación con un campo de motivo opcional y, al confirmar, llama al endpoint y quita la fila del listado.

Criterios de aceptación:

- [x] Con el seed salen solo los paquetes en almacén con más de 7 días, los más antiguos primero, y cambiar el plazo cambia el listado.
- [x] Cada aviso guarda un evento `NOTIFIED` con su canal, y la columna «Último aviso» se actualiza.
- [x] Devolver pide confirmación, cambia el estado a `RETURNED` y guarda el evento.
- [x] Avisar o devolver un paquete entregado da `409`.

### Punto de control (vie 11)

- **Rama:** `fix/flujo-minimo` · **PR:** `fix: ajustar el flujo mínimo de principio a fin` (solo si salen arreglos)

Antes del punto de control, quien vaya a enseñar la demo recorre el guion en su máquina (unos 30 minutos) y cuenta el resultado por el grupo. Los 5 pasos tienen que funcionar sin tocar la BBDD a mano.

- [x] **PC-1 · Arranque desde cero.** `docker compose down -v` (borra la BBDD), `make up` y `make db-seed` sobre `main` actualizado.
- [x] **PC-2 · Registrar.** Registrar un paquete con número de seguimiento e imprimir su etiqueta.
- [x] **PC-3 · Consultar.** Consultarlo desde la web pública con su número de seguimiento.
- [x] **PC-4 · Localizar.** Buscarlo en el panel por sus 4 caracteres, abrir su ficha y cambiar su ubicación.
- [x] **PC-5 · Entregar.** Entregarlo con firma desde la ficha y ver el historial completo.
- [x] **PC-6 · Olvidados.** Avisar y devolver un paquete olvidado del seed.
- [x] **PC-7 · Apuntar fallos.** Lo que falle y no sea grave se apunta como tarea nueva en este plan (en el hito al que afecte) y se arregla en la Iteración 3, sin parar a nadie.
- [x] **PC-8 · Siguiente iteración.** Después del punto de control, por el grupo: qué cambiamos tras el feedback, qué extras entran y quién coge el login.

### Iteración 3 · Acceso de recepción y extras (vie 11 – sáb 12)

**Objetivo:** que solo el personal de recepción pueda usar el panel y que cada evento quede a nombre de quien lo hizo de verdad, y añadir los extras que dé tiempo. Es la última iteración con código: termina con la congelación del sábado a las 22:00.

#### Login y sesión

- ~~**Rama:** `feat/login-recepcion` · **PR:** `feat(auth): iniciar sesión en el panel de recepción`~~ Se divide en PRs más pequeñas, para revisarlas mejor:
  - `feat/login-api` · `feat(auth): iniciar sesión con un jwt en una cookie` (LOG-1 a LOG-7 y LOG-11). Va la primera.
  - `feat/login-panel` · `feat(auth): añadir la página de login y la sesión en el panel` (LOG-8 a LOG-10). Sale de `feat/login-api`.
  - `feat/limite-login` · `feat(auth): limitar los intentos de login` (extra de seguridad). Sale de `feat/login-api`.
  - `feat/cabeceras-seguridad` · `feat(api): añadir las cabeceras de seguridad con helmet` (extra de seguridad). Independiente.

Ficheros propios: `auth.routes.js`, `auth.controller.js`, `auth.service.js`, las búsquedas nuevas de `staff.repository.js`, `server/src/config.js`, `server/src/utils/session.js`, `client/recepcion/login.html`, `client/js/login.js`, y el cambio de `requireStaff.js`.

Tareas del backend:

- [x] **LOG-1 · Secreto de sesión.** Añadir `SESSION_SECRET` a `.env.example` con un comentario que explique para qué sirve y cómo generar uno largo y aleatorio. Si falta al arrancar, o tiene menos de 32 caracteres, el servidor no arranca y lo dice (`server/src/config.js`).
- [x] **LOG-2 · Token de sesión.** ~~`createSessionToken(staffId)` devuelve `staffId.caducidad.firma` con la firma HMAC-SHA256 de `SESSION_SECRET`, y `verifySessionToken(token)` comprueba la firma con `crypto.timingSafeEqual`~~: usamos un JWT con `jsonwebtoken`, como en la asignatura, en vez de un formato de token propio. `server/src/utils/session.js` exporta `createSessionToken(staffId)`, que firma un JWT HS256 con `sub` = `staffId` (como texto) y caducidad de 12 horas (en constante), y `verifySessionToken(token)`, que lo verifica fijando `algorithms: ['HS256']` y devuelve el `staffId` o `null`. El JWT viaja en la cookie `HttpOnly` de `LOG-5`, nunca en `localStorage`.
- [x] **LOG-3 · Leer la cookie.** Una función que saca la cookie `paqueteria_session` (no `session`, que podría ser de otra app de localhost) de `request.headers.cookie`, sin añadir `cookie-parser`.
- [x] **LOG-4 · Comprobar las credenciales.** `login(email, password)` busca el empleado por email en minúsculas, comprueba que está activo y verifica la contraseña con `verifyPassword`. Cualquier fallo da el mismo `401` («Email o contraseña incorrectos»), para no revelar qué emails existen. Si el email no existe se verifica igualmente contra un hash falso, para que la respuesta tarde lo mismo.
- [x] **LOG-5 · Endpoint `POST /auth/login`.** Si las credenciales son buenas, pone la cookie `paqueteria_session` con `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age` igual a la caducidad y `Secure` en producción, y responde `{ id, name, email }`.
- [x] **LOG-6 · Endpoints `POST /auth/logout` y `GET /auth/me`.** `logout` borra la cookie y responde `204`; `me` devuelve el empleado de la sesión o `401`.
- [x] **LOG-7 · `requireStaff` real.** Sustituye al provisional: lee la cookie, verifica el token, carga el empleado y comprueba que sigue activo. Si algo falla, `401`. Deja `request.staff` igual que antes, así que los demás endpoints no cambian.

Tareas del frontend:

- [x] **LOG-8 · Página de login.** Partir de la maqueta que `H0-16` mueve a `client/recepcion/login.html` (#7). Cambiar el campo «Usuario» por «Email» (`type="email"`, `name="email"`), porque el contrato inicia sesión con el email; añadir un aviso de error con `aria-live` y `client/js/login.js`, que llama a `POST /auth/login` y, al entrar, vuelve a la página de `?next=` o al panel.
- [x] **LOG-9 · Redirigir sin sesión.** En `client/js/api.js`, ante un `401` fuera de la página de login, redirige a `/recepcion/login?next=` con la página actual. `login.js` solo vuelve a páginas de esta web, para que un enlace con `next` no pueda llevar a otra.
- [x] **LOG-10 · Sesión en el panel.** En la cabecera del panel, el nombre del empleado (de `GET /auth/me`) y el botón **Cerrar sesión**. Va en todas las páginas de recepción con `client/js/session.js`, que además lleva al login las páginas que no llaman a la API al cargar. Al cerrar sesión, «Atrás» no vuelve a enseñar los datos: la página comprueba otra vez la sesión.
- [x] **LOG-11 · Segundo empleado en el seed.** Añadir otro empleado de demo, para enseñar en la defensa que cada evento queda a nombre de quien lo hizo, y documentar sus credenciales en el README.

Criterios de aceptación:

- [x] Con las credenciales de demo se entra al panel; con otras aparece un error que no dice si falla el email o la contraseña.
- [x] Sin sesión, los endpoints de recepción responden `401` y las páginas de `/recepcion/` llevan al login; tras entrar, se vuelve a la página en la que estabas.
- [x] La consulta pública sigue funcionando sin sesión.
- [x] Con dos empleados, los eventos nuevos se guardan a nombre del que tiene la sesión iniciada.
- [x] Una cookie modificada a mano o caducada da `401`.
- [x] La contraseña nunca se guarda ni aparece en los logs en claro.

#### Backlog de extras

Mientras uno hace el login, los otros dos cogen extras de este backlog, por orden de prioridad. El viernes, tras el punto de control, se decide por el grupo qué entra según el tiempo que quede; cada extra es su propio hito y su propia PR, con el mismo flujo que el resto. Un extra que no esté mergeado el sábado a las 22:00 se queda fuera de la defensa.

Cada endpoint nuevo de un extra se añade al contrato de la API (sección 3) en la misma PR. Ninguno usa una ruta del tipo `/packages/algo` con `GET`, porque la capturaría `GET /packages/:code`.

Los extras 3 y 4 casi se excluyen entre sí ([propuesta, sección 15, punto 6](docs/propuesta.md#15-decisiones-pendientes-del-equipo)): si se hace la foto, mejor no hacer el escaneo.

**Extra 1 · Etiquetas por imprimir** (rama `feat/etiquetas-pendientes`). No necesita nada antes.

- [x] **EXT1-1 · Endpoint `GET /pending-labels`.** Paquetes `IN_STORAGE` con `labelPrintedAt` vacío, los más antiguos primero.
- [x] **EXT1-2 · Pantalla de pendientes.** `client/recepcion/etiquetas.html` con la lista de etiquetas pendientes y una casilla por paquete (todas marcadas por defecto), y su enlace en el panel.
- [x] **EXT1-3 · Imprimir todas.** **Imprimir seleccionadas** pinta una `.package-label` por paquete con `renderLabel` y un salto de página entre ellas, llama a `window.print()` y, en `afterprint`, pregunta si salieron bien: solo si se contesta que sí marca cada una con `label-printed`, porque el navegador no dice si se canceló la impresión.

**Extra 2 · Estadísticas** (rama `feat/estadisticas`). No necesita nada antes.

- [x] **EXT2-1 · Endpoint `GET /stats?from=&to=`.** Calcula en el service, sin SQL a mano, los paquetes recibidos por día del intervalo (30 días por defecto), el tiempo medio entre `receivedAt` y `deliveredAt` y cuántos hay ahora en almacén.
- [x] **EXT2-2 · Pantalla de estadísticas.** `client/recepcion/estadisticas.html` con tres cifras destacadas (en almacén, recibidos en el intervalo y tiempo medio hasta la recogida) y un gráfico de barras de paquetes por día hecho con CSS o SVG, sin librerías.

~~**Extra 3 · Escaneo con la cámara** (rama `feat/escaneo-camara`). Necesita decidir si se enseña desde el móvil, porque entonces hace falta HTTPS.~~ Se descarta: no da tiempo a hacerlo antes de la defensa.

- [ ] ~~**EXT3-1 · Detectar el soporte.** El botón de cámara solo aparece si existe `BarcodeDetector` y `navigator.mediaDevices.getUserMedia`; si no, se teclea y ya está.~~
- [ ] ~~**EXT3-2 · Lector en un `<dialog>`.** `client/js/barcodeScanner.js` abre la cámara trasera (`facingMode: 'environment'`) en un `<dialog>`, pasa la imagen a `BarcodeDetector` varias veces por segundo y, al leer un código, rellena el campo, apaga la cámara (`track.stop()`) y cierra el diálogo.~~
- [ ] ~~**EXT3-3 · Botones de cámara.** Junto al número de seguimiento del registro y al código de la recogida.~~

~~**Extra 4 · Rellenar el formulario con una foto** (rama `feat/registro-por-foto`). Necesita decidir el proveedor de IA y quién paga la clave de la API.~~ Se descarta: no da tiempo a hacerlo antes de la defensa.

- [ ] ~~**EXT4-1 · Configuración.** `AI_API_KEY` (y el modelo, si hace falta) en `.env.example`, y el SDK del proveedor como dependencia, justificado en la PR.~~
- [ ] ~~**EXT4-2 · Módulo de extracción.** `extractLabelData(image)` en un único fichero del servidor: envía la imagen al modelo con salida estructurada y devuelve siempre `{ recipientName, recipientCompany, carrier, trackingNumber }`, con `null` en lo que no encuentre, y un tiempo máximo en constante.~~
- [ ] ~~**EXT4-3 · Endpoint `POST /label-extractions`.** Recibe la imagen en base64, valida tipo y tamaño, llama a `extractLabelData` y no guarda la imagen.~~
- [ ] ~~**EXT4-4 · Botón «Foto de la etiqueta».** En el registro, `<input type="file" accept="image/*" capture="environment">`; el navegador reduce la foto con `<canvas>` a unos 1.500 px antes de enviarla.~~
- [ ] ~~**EXT4-5 · Revisión antes de guardar.** Los datos extraídos rellenan el formulario sin enviarlo; si la llamada falla o tarda demasiado, se avisa y se sigue a mano.~~

~~**Extra 5 · Tickets de aviso previo** (rama `feat/tickets`). Necesita la decisión del equipo ([propuesta, sección 14](docs/propuesta.md#14-extra-tickets-de-aviso-previo)). Es el extra más grande y cambia el esquema.~~ Se descarta: no da tiempo a hacerlo antes de la defensa.

- [ ] ~~**EXT5-1 · Esquema.** PR aparte, mergeada antes que el resto: modelo `Ticket` y el tipo de evento `TICKET_LINKED`, con su migración.~~
- [ ] ~~**EXT5-2 · Crear un ticket.** Endpoint público `POST /tickets` y formulario en la web pública: nombre, email o teléfono (al menos uno), número de seguimiento, transportista y descripción.~~
- [ ] ~~**EXT5-3 · Vincular al registrar.** Al registrar un paquete, si su número de seguimiento coincide con un ticket abierto, se vincula solo y se guarda `TICKET_LINKED`.~~
- [ ] ~~**EXT5-4 · Aviso por email.** `nodemailer` y un contenedor de Mailpit en `compose.yml` para la demo; el email lleva el código del paquete y se guarda un evento `NOTIFIED` con canal `email`.~~
- [ ] ~~**EXT5-5 · Aviso por WhatsApp.** En la ficha, si el ticket tiene teléfono, un botón que abre `https://wa.me/…` con el mensaje ya escrito y guarda un `NOTIFIED` con canal `whatsapp`.~~
- [ ] ~~**EXT5-6 · Caducidad.** Los tickets sin paquete se dan por cerrados a los 30 días.~~

**Extra 6 · Mejoras no previstas.** No estaban en el backlog: salieron durante la iteración 3, al revisar las PRs y probar el panel.

- [x] **EXT6-1 · Límite de intentos de login.** 5 contraseñas malas cada 15 minutos por IP y email, y 20 por IP, sea cual sea el email (#23).
- [x] **EXT6-2 · Cabeceras de seguridad.** `helmet` en todas las respuestas de la API (#24).
- [x] **EXT6-3 · Límite del cuerpo de las peticiones.** Solo la recogida, que lleva la firma, acepta cuerpos de 1 MB (#30).
- [x] **EXT6-4 · Versión móvil.** La cabecera y las tablas del panel, también la de estadísticas, se leen bien en el móvil (#31, #33).
- [x] **EXT6-5 · Paginación.** El buscador y los paquetes olvidados se cargan por páginas (#32).

### Defensa (dom 13)

- **Rama:** `docs/defensa` · **PR:** `docs: preparar la defensa`
- El domingo no se programa nada nuevo: solo se mergean arreglos de errores que rompan la demo.

Antes de la congelación (sábado):

- [x] **DEF-1 · Datos de demo creíbles.** Ajustar el seed con nombres, empresas, transportistas y ubicaciones realistas, para que la demo no enseñe «Test 1» o «asdf».
- [ ] **DEF-2 · README al día.** Puesta en marcha desde cero, credenciales de demo, todos los comandos de `make` y una captura de cada pantalla.

Domingo:

- [ ] **DEF-3 · Guion de la presentación.** Problema (Excel, etiquetas a mano, WhatsApp), solución, demo, cómo queda la trazabilidad, decisiones técnicas (nativo antes que librerías) y siguientes pasos. Quién cuenta cada parte.
- [ ] **DEF-4 · Diapositivas.** Con la marca de Marina de Empresas, pocas y visuales, para que el peso lo lleve la demo.
- [ ] **DEF-5 · Guion de la demo.** Paso a paso: qué paquete del seed se usa, qué se teclea y qué se enseña en cada pantalla (el del punto de control, más el login y los extras que hayan entrado).
- [ ] **DEF-6 · Plan B.** Capturas o un vídeo corto de la demo completa, por si falla la red, Docker o el proyector.
- [ ] **DEF-7 · Preguntas probables.** Respuestas cortas a lo que es fácil que pregunten: datos personales y firmas (RGPD), coste, por qué no se avisa por WhatsApp automáticamente, qué pasa si no hay número de seguimiento, cómo se desplegaría.
- [ ] **DEF-8 · Ensayo cronometrado.** Presentación y demo completas en menos de 7 minutos, con `make up` en una máquina limpia.
- [ ] **DEF-9 · Material a Campus.** La persona de contacto sube la presentación y lo que se pida.

## 5. Dependencias entre hitos

```text
                ┌─► Registro y etiqueta ─┐     ┌─► Búsqueda y listado ─┐
H0 (base) ──────┼─► Consulta pública ────┼─────┼─► Ficha e historial ──┼─► Punto de control ─► Login + extras ─► Defensa
                └─► Recogida con firma ──┘     └─► Olvidados ──────────┘
                      Iteración 1                    Iteración 2
```

Dentro de cada iteración los tres hitos son independientes. Lo que lo hace posible:

- **Contrato de la API fijado** (sección 3): el frontend puede programarse contra un endpoint de otro hito antes de que esté mergeado.
- **Datos del seed:** nadie necesita el formulario de registro para tener paquetes con los que probar.
- **`requireStaff` provisional:** todos los endpoints de recepción funcionan desde el primer día, y el login llega después sin cambiar nada en ellos.
- **Los únicos cruces** son de la ficha (Iteración 2), que usa `GET /packages/:code` de la recogida (`REC-2`) y `renderLabel` del registro (`REG-9`), ambos de la Iteración 1 y ya mergeados para entonces.

## 6. Riesgos

| Riesgo                                                   | Qué hacemos                                                                                                                                                          |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H0 se retrasa y bloquea a todos                          | Se limita a lo listado. Si el lunes no está, se mergea el martes a primera hora con lo que haya                                                                      |
| Una PR se queda sin revisar                              | Revisión en menos de 12 horas. Si no llega, se aplica la regla de _bypass_ del README                                                                                |
| Conflictos en `routes/index.js` o en el esquema          | Un router por hito montado con una línea; el esquema solo cambia en PRs aparte y acordadas                                                                           |
| El MVP no está terminado el 11                           | La Iteración 3 se dedica entera a terminarlo: los extras son opcionales                                                                                              |
| El login llega tarde                                     | La app ya funciona con el empleado de demo, pero la API queda abierta: se enseña solo en local y en la defensa se explica como riesgo conocido y siguiente iteración |
| La demo falla en directo (red, Docker, cámara sin HTTPS) | Ensayo en una máquina limpia, seed con datos de demo y plan B con capturas o vídeo                                                                                   |

## 7. Decisiones pendientes

Las de la [sección 15 de la propuesta](docs/propuesta.md#15-decisiones-pendientes-del-equipo). Las que afectan a este plan:

- **Plazo de los olvidados:** se usan 7 días mientras recepción no diga otra cosa.
- **Corregir un registro mal hecho:** fuera de alcance para la defensa. No hay endpoint para editar los datos de un paquete ni un tipo de evento que lo registre en `EventType`; si se añade, irá con su evento y su migración, para no perder la trazabilidad.
- **Tickets y registro por foto:** ~~se deciden por el grupo tras el punto de control del 11 de diciembre~~ se descartan para la defensa por falta de tiempo.
- **HTTPS para la defensa:** ~~solo hace falta si enseñamos la cámara desde el móvil; se decide por el grupo el viernes~~ no hace falta, porque el escaneo con la cámara se descarta.
