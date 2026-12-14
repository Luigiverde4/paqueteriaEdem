# Digitalización y trazabilidad de la gestión de paquetería

**EDEM · Marina de Empresas**

## Contexto

La recepción de Marina de Empresas es el punto central de entrada de paquetes para todo el ecosistema EDEM. Los destinatarios son:

- Personal interno
- Alumnos
- Emprendedores (generan el mayor volumen: mercancía, muestras, material promocional, equipamiento tecnológico y documentación)

La gestión actual es mayoritariamente manual, lo que supone carga operativa, riesgo de errores y trazabilidad incompleta.

## Situación actual

**Recepción del paquete**

1. Recepción recibe el paquete del repartidor.
2. Se pega una etiqueta física manual con un código.
3. Registro manual en Excel.
4. Almacenaje en estantería o almacén.
5. Aviso al destinatario por WhatsApp u otros canales.

**Recogida del paquete**

1. Búsqueda del paquete en el Excel.
2. Localización en el almacén.
3. Firma digital del destinatario en pantalla.
4. Registro manual posterior de la firma y la recogida en el Excel.

## Problemas identificados

| #   | Problema                  | Descripción                                                                                                |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | Procesos manuales         | Introducción manual que consume tiempo y genera errores.                                                   |
| 2   | Sin trazabilidad completa | No hay un sistema único que registre todo el ciclo del envío.                                              |
| 3   | Etiquetas ineficientes    | Duplicidades, errores de identificación y dificultad para localizar.                                       |
| 4   | Riesgo de extravío        | Difícil saber dónde está, quién es responsable y si fue entregado.                                         |
| 5   | Comunicación manual       | Hay que buscar los datos de contacto y avisar uno a uno.                                                   |
| 6   | Información dispersa      | Datos repartidos en varios canales (Excel, etiquetas, WhatsApp, firmas), difíciles de consultar y auditar. |

## Objetivo

Sustituir el flujo manual por una aplicación única que registre automáticamente todo el ciclo de vida del paquete. Hoy **no queda registrado**:

- Fecha y hora de recepción
- Persona que recibió el paquete
- Ubicación física en el almacén
- Notificaciones realizadas
- Fecha y hora de recogida
- Evidencia de la recogida (firma)

Cada uno de estos puntos debe quedar guardado de forma automática y consultable en un único sistema.

## Cómo funciona la aplicación

Resumen de los flujos que vamos a programar. El detalle y el porqué de cada decisión están en la [propuesta](docs/propuesta.md), y el reparto del trabajo, en el [plan de trabajo](PLAN_TRABAJO.md).

### Visión general

Una sola aplicación de Express sirve la API y el frontend, con dos zonas que comparten la misma BBDD:

```text
           ┌────────────────────────┐        ┌──────────────────────────┐
           │  Destinatario (móvil)  │        │  Personal de recepción   │
           │  "/"  consulta pública │        │  "/recepcion"  (PC/móvil)│
           │  sin cuenta            │        │  con login               │
           └───────────┬────────────┘        └────────────┬─────────────┘
                       │  fetch /api/v1/...                │
                       └──────────────┬────────────────────┘
                                      ▼
                    ┌──────────────────────────────────────┐
                    │  Express (contenedor "api")          │
                    │  Router → Controller → Service       │
                    │                    │                 │
                    │               Repository             │
                    │                    │                 │
                    │                  Prisma              │
                    └────────────────────┬─────────────────┘
                                         ▼
                    ┌──────────────────────────────────────┐
                    │  PostgreSQL (contenedor "db")        │
                    │  Staff · Package · PackageEvent      │
                    └──────────────────────────────────────┘
```

### Llegada del paquete

```text
   Repartidor deja el paquete
              │
              ▼
   Recepción copia de la etiqueta del transportista:
   destinatario, empresa, transportista, nº de seguimiento (opcional)
   + ubicación en el almacén (estantería / zona)
              │
              ▼
   ┌─────────────────────────┐
   │ POST /packages          │
   │ · normaliza el nº       │
   │ · genera código único   │──► ¿código repetido? ──sí──► genera otro
   │   MDE-7K4P (sin 0/O/1/I)│            │no
   └────────────┬────────────┘            ▼
                │              guarda Package (IN_STORAGE)
                │              + evento RECEIVED (quién, cuándo)
                ▼
   Pantalla muestra la etiqueta ──► window.print()
   (código grande + código de barras + destinatario + ubicación + fecha)
                │
                ▼
   Se pega en el paquete y se guarda en su sitio
```

### Consulta del destinatario

```text
   El transportista le avisa: "entregado en Marina de Empresas"
              │
              ▼
   Entra en "/" e introduce el nº de seguimiento
              │
              ▼
   GET /tracking/:numero ──► ¿existe?
              │
      ┌───────┴─────────────────────┬──────────────────────┐
      ▼ IN_STORAGE                  ▼ DELIVERED/RETURNED   ▼ no existe
  "Está en recepción desde      "Ya se recogió" /     "Aún no está registrado,
   el 3 dic a las 10:42"         "Se devolvió"         pregunta en recepción"
   + código MDE-7K4P
      │
      ▼
   Va a recepción a recogerlo
```

La consulta nunca muestra el nombre del destinatario ni la ubicación: así nadie puede ver quién tiene paquetes probando números al azar.

### Recogida con firma

```text
   Llega alguien a recoger
              │
              ▼
   Recepción busca el paquete:
   4 caracteres (7K4P) · nº de seguimiento · nombre
              │
              ▼
   Ve la UBICACIÓN ──► va al almacén y lo trae
              │
              ▼
   Anota quién lo recoge (el destinatario u otra persona)
              │
              ▼
   La persona firma en pantalla (<canvas>)
              │
              ▼
   ┌──────────────────────────────────────────┐
   │ POST /packages/:code/pickup              │
   │ en una sola transacción:                 │
   │  · estado → DELIVERED + deliveredAt      │
   │  · firma (PNG) + pickedUpByName          │
   │  · evento DELIVERED                      │
   └──────────────────────────────────────────┘
   Si ya no estaba IN_STORAGE ──► 409, no se entrega dos veces
```

### Paquetes olvidados

```text
   Panel "Olvidados": IN_STORAGE con más de 7 días, los más antiguos primero
              │
              ▼
   Recepción avisa por el canal que tenga (WhatsApp, email, teléfono…)
   y lo registra con un clic ──► evento NOTIFIED con el canal
              │                  (se puede repetir: un evento por aviso)
              ▼
   ¿Lo recogen? ──sí──► flujo de recogida
              │no
              ▼
   Devolver (confirmación en <dialog>) ──► estado RETURNED + evento RETURNED
```

### Estados y trazabilidad

```text
                    ┌──────────► DELIVERED   (recogido y firmado)
   IN_STORAGE ──────┤
   (en almacén)     └──────────► RETURNED    (no se recogió a tiempo)
```

Los avisos no son un estado sino eventos, porque puede haber varios. Cada acción añade una fila a `PackageEvent`, que **nunca se modifica ni se borra**:

```text
  Package MDE-7K4P
   ├─ RECEIVED          3 dic 10:42  Ana     { location: "A-3" }
   ├─ LOCATION_CHANGED  4 dic 09:10  Luis    { from: "A-3", to: "B-1" }
   ├─ NOTIFIED         11 dic 12:00  Ana     { channel: "whatsapp" }
   └─ DELIVERED        12 dic 17:25  Luis    { pickedUpByName: "Marta" }
        qué               cuándo     quién     detalles
```

Es justo lo que hoy no queda registrado: quién lo recibió, dónde está, a quién se avisó y quién lo recogió.

### Alcance

```text
 MÍNIMO (defensa)                 SI SOBRA TIEMPO                FUERA DE ALCANCE
 ───────────────                  ───────────────                ────────────────
 · Login de recepción             · Etiquetas por imprimir       · WhatsApp/SMS automático
 · Registro + ubicación           · Estadísticas                 · Avisar a quien no tenga
 · Código + etiqueta              · Escaneo con la cámara          ticket
 · Consulta pública               · Rellenar el registro con     · APIs de transportistas
 · Recogida con firma               una foto (IA)                · App móvil nativa
 · Olvidados + avisos             · Tickets de aviso previo
 · Historial del paquete            (email / enlace wa.me)
```

### Limitaciones que hay que tener en cuenta

- **La consulta depende del número de seguimiento.** No sirve si no hay número (cartas, mensajeros locales, envíos internos) ni si el transportista avisa a otra persona. En esos casos el destinatario pregunta en recepción, que busca por nombre.
- **No hay directorio de destinatarios.** El nombre se copia de la etiqueta en cada paquete, así que no se puede avisar automáticamente a nadie (solo con los tickets de aviso previo, si se hacen).
- **El código sirve para localizar el paquete, no para llevárselo.** Está a la vista en la etiqueta y en la consulta, por eso en la recogida se identifica a la persona y se guarda su firma.

## Stack tecnológico

| Capa            | Tecnología                                                       |
| --------------- | ---------------------------------------------------------------- |
| Frontend        | HTML, CSS y JS nativo (siguiendo la marca de Marina de Empresas) |
| Backend         | Express                                                          |
| ORM             | Prisma                                                           |
| Base de datos   | PostgreSQL                                                       |
| Infraestructura | Docker                                                           |

## Puesta en marcha

Requisitos: Node 24+, Docker y `make`.

```bash
git clone https://github.com/Luigiverde4/paqueteriaEdem.git
cd paqueteriaEdem
make install   # instala las dependencias (raíz y server/)
```

Copia `.env.example` como `.env` y ajusta los valores si hace falta. `SESSION_SECRET` viene vacío a propósito: genera uno con el comando que hay encima de esa línea, porque sin él el servidor no arranca. Después, arranca el servidor de una de estas dos formas:

- **En local:** `make dev`. Se reinicia solo al guardar cambios.
- **En Docker:** `make up` (reconstruye la imagen con tus últimos cambios) y `make down` para pararlo.

La app queda en `http://localhost:8000` (el puerto es `BACKEND_PORT`) y `http://localhost:8000/api/v1/health` responde `{"status":"ok"}`. No uses las dos formas a la vez, porque ocupan el mismo puerto.

### Base de datos

PostgreSQL corre en Docker (servicio `db`) y el esquema está en `server/prisma/schema.prisma`.

- **En Docker:** `make up` levanta la BBDD y la API, que aplica las migraciones pendientes al arrancar.
- **En local:** levanta solo la BBDD con `docker compose up -d db` y aplica las migraciones con `make db-migrate`. Después, `make dev`.

Para cambiar el esquema, edita `schema.prisma` y ejecuta `make db-migrate`: Prisma pide un nombre y crea la migración en `server/prisma/migrations/`, que se sube al repo.

**Datos de demo:** con las migraciones aplicadas, ejecuta `make db-seed` (desde Prisma 7 no se lanza solo después de `make db-migrate`). Crea dos empleados y 12 paquetes en distintos estados (en almacén, olvidados, entregados y devuelto), entre ellos un envío de dos bultos con el mismo número de seguimiento (`NX0045127893`), todos con la etiqueta ya impresa salvo dos recientes (`MDE-T5KR` y `MDE-9H3T`), para que se vea la lista de etiquetas por imprimir, y con fechas relativas al momento de ejecutarlo. Se puede repetir sin duplicar nada, pero no refresca lo que ya existe: para empezar de cero, ejecuta `make db-reset` (borra todos los datos, reaplica las migraciones y vuelve a cargar el seed). Las credenciales de demo, solo para desarrollo, son `recepcion@edem.es` / `recepcion2026` y `tarde@edem.es` / `tarde2026`; con dos se puede comprobar que cada evento queda a nombre de quien ha iniciado sesión.

### Comandos (`make`)

| Comando             | Qué hace                                          |
| ------------------- | ------------------------------------------------- |
| `make install`      | Instala las dependencias                          |
| `make format`       | Formatea todo el repo con Prettier                |
| `make format-check` | Comprueba el formato sin modificar (igual que CI) |
| `make up` / `down`  | Levanta / para los contenedores                   |
| `make logs`         | Sigue los logs de los contenedores                |
| `make dev`          | Arranca el backend en modo desarrollo             |
| `make db-migrate`   | Aplica las migraciones de Prisma                  |
| `make db-seed`      | Carga los datos de demo (empleado y paquetes)     |
| `make db-reset`     | Borra la BBDD local y vuelve a cargar el seed     |
| `make db-generate`  | Genera el cliente de Prisma a partir del esquema  |
| `make db-studio`    | Abre Prisma Studio                                |

Si en Windows no tienes `make`, instálalo con `winget install ezwinports.make`. Los comandos del `Makefile` no usan herramientas de Unix (`grep`, `awk`...), así que funcionan también en PowerShell y `cmd`. Al añadir comandos nuevos, mantén esa regla.

## Formato del código (Prettier)

Para no pisarnos unos a otros con configuraciones distintas, **la configuración vive en el repo** y es la misma para todos:

| Fichero                              | Para qué sirve                                               |
| ------------------------------------ | ------------------------------------------------------------ |
| `.prettierrc.json`                   | Reglas de Prettier (comillas simples, `;`, `arrowParens`...) |
| `.prettierignore`                    | Qué no se formatea (`node_modules`, migraciones, lockfile)   |
| `.editorconfig`                      | Indentación, saltos de línea y codificación en cualquier IDE |
| `.gitattributes`                     | Fuerza saltos de línea `LF` aunque trabajes en Windows       |
| `.vscode/settings.json`              | Formatear al guardar con Prettier en VS Code                 |
| `package.json` + `package-lock.json` | Fijan la versión exacta de Prettier para todo el equipo      |

Reglas:

- Instala las extensiones recomendadas de VS Code cuando te lo proponga (Prettier y EditorConfig).
- Usa **la versión del repo** (`make format`), no un Prettier global ni otra configuración tuya.
- Antes de abrir una PR, ejecuta `make format-check`. El CI hace lo mismo y bloquea la PR si falla.
- No cambies `.prettierrc.json` ni `.editorconfig` dentro de una PR de funcionalidad: si queréis cambiar una regla, PR aparte y avisando al equipo.
- Si formateas ficheros que no has tocado, mételo en un commit aparte (`style: ...`) para que el diff de la PR siga siendo legible.

## Estructura del proyecto

```text
paqueteriaEdem/
├── client/              # Frontend: HTML, CSS y JS nativo (lo sirve Express)
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── index.html
├── server/              # Backend: API con Express y Prisma
│   ├── prisma/
│   ├── src/
│   │   ├── controllers/ # Leen la petición, llaman al service y construyen la respuesta
│   │   ├── domain/      # Errores, límites y constantes de dominio (sin HTTP ni Prisma)
│   │   ├── middlewares/ # Validación del cuerpo, 404 y traducción de errores a JSON
│   │   ├── repositories/ # Consultas a la BBDD con Prisma
│   │   ├── routes/      # URL + verbo → controller
│   │   ├── schemas/     # Schemas de Zod que validan y normalizan la entrada
│   │   ├── services/    # Lógica de negocio
│   │   ├── app.js       # La app de Express, sin arrancar (la usan los tests)
│   │   └── server.js    # Arranca el servidor
│   ├── tests/
│   └── Dockerfile
├── docs/                # Enunciado y documentación
├── compose.yml          # Servicios de Docker (PostgreSQL y API)
├── Makefile
└── .env.example
```

El backend va por capas: `Router → Controller → Service → Repository → Prisma`. El service solo trabaja con dominio: no conoce Express (recibe datos planos y lanza los errores de `domain/`, que `errorHandler` traduce a HTTP) ni Prisma (las consultas y las transacciones van en el repositorio). Cada recurso tiene un fichero por capa (por ejemplo, `packages.routes.js`, `packages.controller.js`, `packages.service.js` y `packages.repository.js`) y su router se monta en `routes/index.js`, que cuelga de `/api/v1`.

La entrada se valida antes de llegar al service, con los schemas de Zod de `schemas/`: el cuerpo, con el middleware `validateBody` en la ruta; la query y los params, con `schema.parse()` en el controller (en Express 5 `request.query` es de solo lectura). Un schema comprueba tipos y longitudes, normaliza (recorta espacios, pasa el email a minúsculas, convierte la firma en `Buffer`) y descarta los campos que no declara; si falla, `errorHandler` responde `400` con el mensaje del primer error. El service recibe los datos ya limpios y se queda con las reglas que dependen del estado, como que el paquete exista o siga en almacén.

## Metodología de trabajo

**Al empezar a trabajar:**

```bash
git pull
```

**Flujo de ramas**

- Trabajar siempre en ramas propias, nunca directamente sobre `main`.
- **Excepción temporal:** mientras montamos la infraestructura base (estructura de carpetas, Docker, esqueleto del servidor) se trabaja directamente en `main`. Al terminar esa fase, todo pasa por PR.
- Nombre de rama: `tipo/descripcion-corta`, por ejemplo `feat/registro-recepcion` o `fix/etiqueta-duplicada`.
- Mergear a `main` mediante Pull Request.
- Cada PR se pide a revisión a un compañero como mínimo y se espera su aprobación antes de mergear. Nadie aprueba su propia PR (GitHub no lo permite).
- Las conversaciones abiertas de la revisión se resuelven antes de mergear.
- Se mergea con **Create a merge commit**: en `main` queda un commit de merge con el título de la PR y, dentro, los commits de la rama. Por eso **tanto el título de la PR como cada commit de la rama deben seguir el formato de commits**. Antes de abrir la PR, limpia los commits tipo `wip` o `arreglos` (por ejemplo, con `git rebase -i`).
- _Squash and merge_ queda disponible para las ramas cuyos commits no merezca la pena conservar.
- Abre la PR como _Draft_ mientras trabajas y pásala a _Ready for review_ cuando esté lista.
- Borra la rama después de mergear.

**Pull Requests**

Al crear una PR se rellena automáticamente la plantilla de [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md): qué cambia, por qué, cómo probarlo y un checklist. No la borres: rellénala, que es lo que permite a tu compañero revisar sin tener que preguntarte. Mantén las PRs pequeñas (una idea por PR) para que se puedan revisar de verdad.

**Regla de equipo sobre las revisiones**

El ruleset de `main` permite a los tres miembros del equipo saltarse la aprobación obligatoria (_bypass_) para que nadie se quede bloqueado. Es un **acuerdo entre nosotros, no una forma habitual de trabajar**:

- Pide siempre la revisión y espera a tu compañero. El bypass sirve para desbloquear, no para evitar revisiones.
- Úsalo solo si nadie puede revisar a tiempo y el cambio es pequeño o urgente (una errata, documentación, un ajuste de formato).
- Los cambios grandes, o que toquen el esquema de la BBDD, la autenticación o los secretos, se revisan siempre.
- El bypass también se salta el check `Formato (Prettier)`: no mergees hasta que esté en verde.
- Si lo usas, deja un comentario en la PR explicando por qué.

**Commits**

Se usa el formato `tipo(ámbito): descripción`.

| Tipo       | Cuándo se usa                                        | Ejemplo                                                |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------ |
| `feat`     | Nueva funcionalidad                                  | `feat(recepcion): registrar fecha y hora de recepción` |
| `fix`      | Corrección de un error                               | `fix(etiquetas): evitar códigos duplicados`            |
| `docs`     | Solo documentación                                   | `docs(readme): añadir guía de commits`                 |
| `refactor` | Cambia el código sin cambiar el comportamiento       | `refactor(api): extraer validación a un middleware`    |
| `style`    | Formato, espacios, comas (sin cambios de lógica)     | `style: aplicar prettier a todo el repo`               |
| `chore`    | Tareas de mantenimiento, dependencias, configuración | `chore(deps): fijar versión de prettier`               |
| `build`    | Docker, Makefile, scripts de arranque                | `build(docker): añadir healthcheck a postgres`         |
| `ci`       | GitHub Actions                                       | `ci: comprobar formato en las PRs`                     |
| `test`     | Añadir o corregir tests                              | `test(api): cubrir la recogida con firma`              |

Ámbitos habituales: `front`, `api`, `db`, `docker`, `auth`, `recepcion`, `recogida`, `etiquetas`, `notificaciones`. El ámbito es opcional, pero si lo usas, que sea uno de estos (o añádelo aquí).

Reglas:

- Solo se usan los tipos de la tabla (nada de `feature`, `fixes`, `refactoring`...). Así el historial se puede leer y filtrar.
- Descripción en español, en minúscula, en imperativo (`añadir`, `corregir`) y sin punto final.
- Máximo ~72 caracteres en la primera línea. Si hace falta explicar el porqué, se deja una línea en blanco y se añade un cuerpo.
- Un commit = un cambio con sentido. No mezcles formato y lógica en el mismo commit.

Ejemplo con cuerpo:

```text
fix(recogida): guardar la firma antes de marcar el paquete como entregado

Si la firma fallaba, el paquete quedaba como entregado sin evidencia.
Ahora se guarda en una transacción.
```

**Configuración del repo en GitHub** (solo la hace quien administre el repo)

En _Settings → Rules → Rulesets_ (o _Branches → Branch protection rules_) sobre `main`:

- Require a pull request before merging
- Required approvals: **1**
- Dismiss stale pull request approvals when new commits are pushed
- Require conversation resolution before merging
- Require status checks to pass: `Formato (Prettier)`
- Block force pushes y restringir el borrado de la rama
- Allowed merge methods: **Merge** y **Squash**
- Bypass list: el rol **Write**.
  - **Ahora**, en modo _Always_, porque durante la fase de infraestructura base trabajamos directamente en `main`.
  - **Al terminar esa fase**, en modo _For pull requests only_. Así cualquiera del equipo puede desbloquear una PR (ver la regla de equipo de arriba), pero nadie puede hacer push directo a `main`, forzarlo ni borrarlo.

En _Settings → General → Pull Requests_:

- Permitir **merge commits**, con _Default commit message_ en **Pull request title**.
- Permitir **squash merging**.
- Desactivar **rebase merging**.
- Activar _Automatically delete head branches_.

## Organización del proyecto

- **Grupos:** 3 grupos de 3 personas.
- **Defensa:** 10 minutos (5-7 min de presentación y 3-5 min de feedback y preguntas).
- **UPC (única persona de contacto):** se encarga de comunicarse con el tutor y con coordinación, y de subir el material a Campus.

### Equipo (Grupo 2)

- Raúl
- Ricardo
- Nacho

### Calendario

| Fecha  | Hito             | Notas             |
| ------ | ---------------- | ----------------- |
| 1 dic  | Punto de control |                   |
| 11 dic | Punto de control | Online            |
| 14 dic | Defensa          | 15:00 h a 15:30 h |
