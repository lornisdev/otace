# OTACE CA — Sitio web

Sitio web de **OTACE CA**, empresa venezolana de formación y desarrollo de capacidades. Presenta el Modelo Excelencia 360, el catálogo de charlas y formaciones y los canales de contacto.

![Vista previa del sitio de OTACE CA](docs/preview-light.png)

![Brújula HUD en Filosofía de trabajo](docs/compass-integrated.png)

![Camaleón reactivo en el catálogo de formaciones](docs/chameleon-formaciones.png)

![Formulario de contacto](docs/contact-form-light.png)

## Vista pública

- GitHub Pages: <https://lornisdev.github.io/otace/> (despliegue automático al hacer push a `main`).
- Vercel: <https://otace-ten.vercel.app/> (despliegue automático desde `main`).

## Stack

- [Vite](https://vite.dev/) 8
- [Tailwind CSS](https://tailwindcss.com/) 3.4
- JavaScript vanilla
- Supabase para persistir consultas (tabla `contact_leads` con RLS)
- Notificaciones de Telegram mediante una Vercel Function (Bot API)
- Envío de consultas por email con Resend (API HTTP) a `otace.ca@gmail.com`
- Supabase Auth con Google y email/contraseña; roles `user`, `admin` y `super_admin`
- Vercel Web Analytics y API de insights para el panel administrativo
- Trivia con banco de 300 preguntas, ranking y editor administrativo
- Fuentes **Manrope** e **Inter** autoalojadas con Fontsource
- Formulario con triple canal: Supabase, notificación a Telegram y email

## Desarrollo

```bash
npm install
npm run dev
```

Luego abre <http://127.0.0.1:5173>.

Para compilar:

```bash
npm run build
npm run preview
```

El resultado queda en `dist/` y está listo para publicarse en Vercel con:

- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

## Estructura

```text
.
├── index.html                 # Página principal
├── catalogo.html              # Catálogo completo en HTML
├── trivia.html                # Trivia independiente con control de acceso
├── privacidad.html            # Política de Privacidad
├── admin.html                 # Panel de administración independiente
├── preguntas-frecuentes.html  # Preguntas frecuentes
├── nosotros.html              # Quiénes somos y Modelo 360
├── api/
│   ├── notify.js              # Vercel Function: consulta → Telegram/email
│   ├── admin/analytics.js     # Vercel Function: Web Analytics para admin
│   └── admin/create-user.js   # Vercel Function: alta de usuarios desde el panel
├── public/
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── favicon.png
│   └── assets/
│       ├── brand/             # Marca OTACE CA y otace-og.png
│       ├── catalogo/          # Catálogo PDF 2026–2027
│       ├── formaciones/       # Imagen del camaleón
│       └── team/              # Retratos del equipo
├── src/
│   ├── main.js                # Tema, menú, acordeón, navegación y radar
│   ├── compass.js             # Aguja de la brújula reactiva al scroll
│   ├── chameleon.js           # Efecto de color del camaleón
│   ├── contact-form.js        # Envío de consultas a Supabase/Telegram/email
│   ├── supabase.js            # Cliente de Supabase
│   ├── auth.js                # Sesión, registro, Google y perfil
│   ├── catalog.js             # Selección de cursos y presupuesto
│   ├── catalogo-page.js       # Tema, fichas y selección del catálogo HTML
│   ├── trivia.js              # Juego, temporizador y ranking
│   ├── privacidad-page.js     # Tema, analítica y soporte de la política
│   ├── admin.js               # Usuarios, leads, accesos y editor de trivia
│   └── style.css              # Tailwind, fuentes y estilos propios
├── supabase/migrations/       # Perfiles, roles, trivia, ranking y contacto
├── supabase/seed/trivia/      # Bancos JSON de preguntas (300)
├── docs/                      # Capturas, diagnóstico y plan de acción
├── DESIGN_SYSTEM.md           # Lenguaje visual del export de Stitch
├── tailwind.config.js
└── vite.config.js
```

## Secciones

- **Inicio:** propuesta de valor, radar Excelencia 360 interactivo y CTAs.
- **Enfoque:** tres pilares de trabajo: Diagnóstico, Formación modular y Acompañamiento.
- **Quiénes somos:** presentación de OTACE CA y perfiles de Ing. Lornis Hervilla e Ing. Enrique Rivero.
- **Filosofía de trabajo:** banda oscura con el Modelo Excelencia 360, brújula HUD en SVG inline y seis acordeones.
- **Catálogo:** 10 charlas, 19 formaciones y 5 itinerarios de IA (4, 8, 16, 16 dividido y 24 h), agrupados por temas. El catálogo completo está en la página HTML `/catalogo.html`, con fichas desplegables, checkboxes de interés, formulario con listado precargado y descarga del PDF 2026–2027.
- **Contáctanos:** formulario de contacto persistido en Supabase con notificación a Telegram y teléfonos directos para llamar.
- **Testimonios:** bloque editable en `src/testimonials.js`; los de ejemplo muestran asterisco y aviso.
- **Trivia:** página independiente `/trivia.html` para miembros, con control de acceso, tres temas, modalidades de 6/12/20 preguntas, temporizador configurable y ranking. La página no se indexa y conserva la sesión del usuario.
- **Administración:** página independiente `/admin.html` con aviso de acceso restringido; solo se muestra el panel a cuentas con rol `admin` o `super_admin`.
- **Administración:** usuarios, leads, accesos y editor del banco de preguntas.

## Área de miembros

- Autenticación con **Supabase Auth**: Google y email/contraseña con confirmación.
- Roles: `user` por defecto, `admin` para `enriquerivero1974@gmail.com` y `super_admin` para `lornisdev@gmail.com` y `lhervi@yahoo.com`.
- El rol se asigna automáticamente por correo desde el trigger `handle_new_user`; no existe un selector de rol para iniciar sesión.
- Testimonios de ejemplo en el inicio, editables en `src/testimonials.js`; los placeholders muestran asterisco y aviso.
- Perfil: nombre visible y visibilidad en el ranking. La visibilidad está activada por defecto; el usuario puede ocultar su nombre y aparecer como Anónimo desde el ranking o desde Mi cuenta.
- Yahoo OAuth queda para una fase posterior; la cuenta de respaldo puede usar email/contraseña.

### Trivia

- Tres temas: Liderazgo, Gestión de proyectos y Calidad.
- 300 preguntas: 100 por tema, con 20 fáciles, 30 intermedias y 50 difíciles.
- Selección aleatoria con distribución: 6 → 1/2/3; 12 → 2/4/6; 20 → 4/6/10.
- 4 alternativas, una correcta, y 10 segundos por defecto (configurable de 3 a 120).
- Ranking por tema y cantidad de preguntas, mejor intento por usuario, ordenado por aciertos y mejor tiempo total.
- El nombre se muestra por defecto; el dueño de la cuenta puede ocultarlo con un ojo junto a su nombre o desde Mi cuenta, y aparece como Anónimo.
- La validación de respuestas, puntaje y tiempo se realizan en funciones de Supabase; las respuestas correctas no se envían al navegador.

### Panel de administración

- Administradores: usuarios, leads, trivia y accesos.
- Administradores y superadministradores pueden añadir usuarios desde el panel; los administradores crean usuarios y el superadministrador puede asignar cualquier rol.
- Superadministradores: además pueden cambiar roles.
- Accesos: últimos 30 días desde Vercel Web Analytics.
- Edición de trivia: filtros, edición individual, alta, exportación e importación JSON.

## Comportamiento

- **Radar interactivo:** la barra permite hacer crecer y decrecer la gráfica; al usarla, el control pasa a modo manual y se puede volver al recorrido con «Volver al recorrido».
- **Scroll:** en escritorio y tablet el hero se mantiene fijo durante un recorrido ampliado (190vh, el doble del tramo anterior) mientras la gráfica crece; en móvil crece a medida que la tarjeta del radar sube en la pantalla.
- **Brújula HUD:** SVG inline con aguja de 95° a 10° accionada por el scroll; el bloque visual queda fijo en escritorio y la lectura `AZIMUTH` se actualiza con la aguja. Respeta `prefers-reduced-motion`.
- **Camaleón:** reproduce el efecto de cambio de color por oleadas del demo adjunto; la intensidad recorre toda la sección con el scroll (empieza al entrar, sube al bajar y retrocede al subir), con suavizado. No tiene botones ni deslizador. La imagen está recortada sobre fondo transparente: solo se ven el camaleón y la rama. Respeta `prefers-reduced-motion`.
- **Modo oscuro:** inicia activado por defecto en web y móvil; la preferencia elegida por el usuario se guarda en `localStorage` y se puede alternar sin recargar.
- **Acordeón exclusivo:** al abrir un ítem se cierran los demás, incluidos los de Filosofía y Catálogo.
- **Signos `+` / `−`:** controlados por CSS, sin chevrones.
- **Navegación:** enlace activo según la sección visible, menú móvil accesible y enlace para saltar al contenido.
- **Responsive:** una columna en móvil, dos columnas en perfiles desde `md`, y layout completo desde `lg`.
- **Accesibilidad:** foco visible, contraste alto, textos alternativos, ARIA en el radar, la brújula, el camaleón y el menú, y respeto a `prefers-reduced-motion`.
- **Formulario:** valida en cliente, envía la consulta al endpoint de Telegram y la guarda en `contact_leads`; no permite lecturas públicas. Si falla un canal, el otro puede completar la recepción. Al confirmarse el envío muestra un toast accesible, descartable y con cierre automático. El catálogo puede añadir al mensaje del formulario el listado de cursos seleccionados y preseleccionar «Presupuesto de formación», tanto desde la página del catálogo como desde los botones del inicio.
- **Rendimiento:** Tailwind compilado, fuentes locales y sin dependencias de CDN.

## Notificaciones

El formulario hace `POST` a `api/notify.js`, que envía la consulta al grupo **OTACE** y por email a `otace.ca@gmail.com`. Los secretos nunca se exponen al navegador.

Variables necesarias en Vercel:

```text
TELEGRAM_BOT_TOKEN=<token de BotFather>
TELEGRAM_CHAT_ID=-5507254509
RESEND_API_KEY=<API key de Resend>
CONTACT_TO_EMAIL=otace.ca@gmail.com
CONTACT_FROM_EMAIL=OTACE CA <onboarding@resend.dev>
```

Resend se usa mediante su API HTTP porque Vercel recomienda evitar SMTP directo desde funciones. Mientras no se verifique un dominio, el remitente de pruebas `onboarding@resend.dev` solo puede enviar a la cuenta que creó la cuenta de Resend; por eso la cuenta debe registrarse con `otace.ca@gmail.com`. Para usar un remitente propio o enviar a otros destinatarios hay que verificar un dominio.

La función intenta los canales configurados; si uno falla, el otro puede completar la entrega. El bot debe estar en el grupo y tener permiso para enviar mensajes. El endpoint acepta peticiones del dominio de Vercel y de GitHub Pages.

## Supabase

### Activación de Auth y Google

1. En **Authentication → URL Configuration**, define como Site URL `https://otace-ten.vercel.app` y agrega los redirects `https://otace-ten.vercel.app/**`, `https://lornisdev.github.io/otace/**` y `http://127.0.0.1:5173/**`.
2. En **Authentication → Providers → Google**, activa Google con Client ID y Client Secret de Google Cloud. El callback de Supabase es `https://pclntvdmqotqjhiwjpnm.supabase.co/auth/v1/callback`.
3. Mantén activada la confirmación de correo para los registros con contraseña.
4. Para notificaciones de Supabase Auth en producción, configura un SMTP propio; la API key de Resend del formulario no configura automáticamente el correo de Auth.

El formulario de contacto inserta consultas en `public.contact_leads`. La tabla y sus políticas están en `supabase/migrations/20261219000000_contact_leads.sql`.

- RLS habilitado.
- La clave pública solo tiene permiso de inserción sobre las columnas del formulario.
- No hay permiso público de lectura, actualización ni borrado.
- Para revisar las consultas, usa el **Table Editor** o el **SQL Editor** de Supabase con una cuenta administradora.

### Activación

1. Ejecuta en orden las migraciones en el SQL Editor del proyecto `pclntvdmqotqjhiwjpnm`:
   - `supabase/migrations/20261219000000_contact_leads.sql`
   - `supabase/migrations/20261220000000_member_platform.sql`
   - `supabase/migrations/20261220000100_trivia_seed.sql`
2. En local, crea `.env.local` a partir de `.env.example` y completa la publishable key (`sb_publishable_…`).
3. En Vercel, define estas variables de entorno para Production y Preview:

```text
VITE_SUPABASE_URL=https://pclntvdmqotqjhiwjpnm.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable key del proyecto>
SUPABASE_SERVICE_ROLE_KEY=<service_role / secret key del proyecto>
SUPABASE_URL=https://pclntvdmqotqjhiwjpnm.supabase.co
SUPABASE_ANON_KEY=<publishable key del proyecto>
```

Nunca uses la `service_role` / secret key en variables `VITE_*` ni en el navegador. La `SUPABASE_SERVICE_ROLE_KEY` solo la lee `api/admin/create-user.js` en el servidor. Es opcional: con ella el alta queda confirmada de inmediato; sin ella se envía una invitación por correo mediante el flujo normal de Auth.

El cliente incluye la URL y la publishable key del proyecto como fallback público para que el sitio no quede sin autenticación si falta la variable en Vercel. Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` las sobrescriben cuando están presentes. La publishable key no es un secreto; la seguridad depende de RLS.

### Vercel Web Analytics

1. Activa **Web Analytics** en el proyecto de Vercel.
2. Crea un token de lectura y define `VERCEL_ANALYTICS_TOKEN`, `VERCEL_PROJECT_ID` y, si aplica, `VERCEL_TEAM_ID`.
3. El panel de admin consulta los últimos 30 días a través de `api/admin/analytics.js`.

## Datos pendientes antes de publicar

### Email del formulario

Falta cargar `RESEND_API_KEY` en Vercel. Sin esa clave el formulario sigue notificando por Telegram, pero no enviará correo. La cuenta de Resend debe crearse con `otace.ca@gmail.com` para usar el remitente de pruebas.

### Google y correos de Auth

Falta configurar el proveedor Google en Supabase y, si se quiere un remitente propio para las verificaciones, un SMTP en Supabase Auth. La configuración de URLs está descrita arriba. El botón "Continuar con Google" muestra un aviso si el proveedor está deshabilitado.

El botón «Entrar» está activo. El acceso por email y las URLs de Auth están configurados; Google está configurado. La trivia ya tiene tablas, 300 preguntas y ranking backend verificado.

### Estadísticas de Vercel

Falta activar Web Analytics en el proyecto, crear el token de lectura y cargar `VERCEL_ANALYTICS_TOKEN` y `VERCEL_PROJECT_ID` en Vercel.

### Biblioteca de contenidos, eventos y encuestas

Quedan pendientes los archivos y contenidos reales (libros, artículos, audios), el calendario de eventos y las encuestas. La infraestructura de roles y acceso ya está lista para incorporarlos en una fase posterior.

### Fotografía de Enrique Rivero

La foto se tomó del equipo público de ELANTAR Tech y es de baja resolución. Si existe una versión de mayor calidad, reemplaza `public/assets/team/enrique-rivero.webp` conservando el recorte cuadrado.

## Contenido y fuentes

- **Modelo y filosofía:** `excelencia360.pdf` e informe ejecutivo consolidado del proyecto.
- **Catálogo de charlas y formaciones:** `Catalogo_Formaciones_OTACE_CA_2026-2027.pdf` y versiones anteriores en `Downloads`. La versión HTML completa está en `catalogo.html`.
- **Perfil de Lornis:** documento curricular `Lornis Hervilla_IT_Manager_022025.docx` y catálogo.
- **Perfil de Enrique:** perfil público de LinkedIn y equipo de ELANTAR Tech.
- **Brújula:** versión digitalizada en SVG de `gemini-svg.svg`; se inserta inline para animar `#compass-needle` y `#azimuth-label`.
- **Camaleón:** efecto adaptado de `El camaleón que se enciende.html`; la foto se guarda optimizada en `public/assets/formaciones/chameleon.webp`.

Las listas de ejemplo que trajo el export de Stitch fueron sustituidas por los títulos y descripciones reales. No se inventaron clientes, testimonios, precios, cifras ni certificaciones.

## Plan de acción

El seguimiento de pendientes y decisiones está en [docs/PLAN_ACCION.md](docs/PLAN_ACCION.md). Cada punto usa casillas para aprobar o marcar lo que se va haciendo.

## Paleta y tipografía

| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `#FFFFFF` / `#F7F8FC` | `#0B1021` / `#111730` |
| Primario | `#3C3B6E` | `#E8ECF2` |
| Acento | `#B22234` | `#FF6B78` |
| Texto | `#161A30` | `#F3F4F6` |

Titulares en **Manrope**, textos y etiquetas en **Inter**. El rojo se reserva para acciones principales y señales de estado.
