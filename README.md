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
- Fuentes **Manrope** e **Inter** autoalojadas con Fontsource
- Formulario con triple canal: Supabase, notificación a Telegram y email; los canales directos siguen siendo enlaces sin intermediarios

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
├── index.html                 # Página única y contenido
├── api/
│   └── notify.js              # Vercel Function: consulta → Telegram
├── public/
│   ├── favicon.png
│   └── assets/
│       ├── brand/             # Marca OTACE CA
│       ├── formaciones/       # Imagen del camaleón
│       └── team/              # Retratos del equipo
├── src/
│   ├── main.js                # Tema, menú, acordeón, navegación y radar
│   ├── compass.js             # Aguja de la brújula reactiva al scroll
│   ├── chameleon.js           # Efecto de color del camaleón
│   ├── contact-form.js        # Envío de consultas a Supabase
│   ├── supabase.js            # Cliente de Supabase
│   └── style.css              # Tailwind, fuentes y estilos propios
├── supabase/migrations/       # Esquema y políticas RLS de contact_leads
├── docs/                      # Capturas de referencia
├── DESIGN_SYSTEM.md           # Lenguaje visual del export de Stitch
├── tailwind.config.js
└── vite.config.js
```

## Secciones

- **Inicio:** propuesta de valor, radar Excelencia 360 interactivo y CTAs.
- **Enfoque:** tres pilares de trabajo: Diagnóstico, Formación modular y Acompañamiento.
- **Quiénes somos:** presentación de OTACE CA y perfiles de Ing. Lornis Hervilla e Ing. Enrique Rivero.
- **Filosofía de trabajo:** banda oscura con el Modelo Excelencia 360, brújula HUD en SVG inline y seis acordeones.
- **Catálogo:** 10 charlas y 18 formaciones, agrupadas en tres categorías, con un camaleón que se enciende al bajar el scroll y refuerza la idea de adaptación.
- **Contáctanos:** WhatsApp, Telegram, correo, llamadas directas y formulario de contacto persistido en Supabase con notificación a Telegram.

## Comportamiento

- **Radar interactivo:** la barra permite hacer crecer y decrecer la gráfica; al usarla, el control pasa a modo manual y se puede volver al recorrido con «Volver al recorrido».
- **Scroll:** en escritorio y tablet el hero se mantiene fijo durante un recorrido ampliado (190vh, el doble del tramo anterior) mientras la gráfica crece; en móvil crece a medida que la tarjeta del radar sube en la pantalla.
- **Brújula HUD:** SVG inline con aguja de 95° a 10° accionada por el scroll; el bloque visual queda fijo en escritorio y la lectura `AZIMUTH` se actualiza con la aguja. Respeta `prefers-reduced-motion`.
- **Camaleón:** reproduce el efecto de cambio de color por oleadas del demo adjunto; la intensidad recorre toda la sección con el scroll (empieza al entrar, sube al bajar y retrocede al subir), con suavizado. No tiene botones ni deslizador. La imagen está recortada sobre fondo transparente: solo se ven el camaleón y la rama. Respeta `prefers-reduced-motion`.
- **Modo oscuro:** sigue la preferencia del sistema, se guarda en `localStorage` y se puede alternar sin recargar.
- **Acordeón exclusivo:** al abrir un ítem se cierran los demás, incluidos los de Filosofía y Catálogo.
- **Signos `+` / `−`:** controlados por CSS, sin chevrones.
- **Navegación:** enlace activo según la sección visible, menú móvil accesible y enlace para saltar al contenido.
- **Responsive:** una columna en móvil, dos columnas en perfiles desde `md`, y layout completo desde `lg`.
- **Accesibilidad:** foco visible, contraste alto, textos alternativos, ARIA en el radar, la brújula, el camaleón y el menú, y respeto a `prefers-reduced-motion`.
- **Formulario:** valida en cliente, envía la consulta al endpoint de Telegram y la guarda en `contact_leads`; no permite lecturas públicas. Si falla un canal, el otro puede completar la recepción. Al confirmarse el envío muestra un toast accesible, descartable y con cierre automático.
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

El formulario de contacto inserta consultas en `public.contact_leads`. La tabla y sus políticas están en `supabase/migrations/20261219000000_contact_leads.sql`.

- RLS habilitado.
- La clave pública solo tiene permiso de inserción sobre las columnas del formulario.
- No hay permiso público de lectura, actualización ni borrado.
- Para revisar las consultas, usa el **Table Editor** o el **SQL Editor** de Supabase con una cuenta administradora.

### Activación

1. Ejecuta el contenido de `supabase/migrations/20261219000000_contact_leads.sql` en el SQL Editor del proyecto `pclntvdmqotqjhiwjpnm`.
2. En local, crea `.env.local` a partir de `.env.example` y completa la publishable key (`sb_publishable_…`).
3. En Vercel, define estas variables de entorno para Production y Preview:

```text
VITE_SUPABASE_URL=https://pclntvdmqotqjhiwjpnm.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable key del proyecto>
```

Nunca uses la `service_role` / secret key en variables `VITE_*` ni en el navegador.

## Datos pendientes antes de publicar

### Enlace público de Telegram

El correo institucional y el destino del formulario ya están configurados en `otace.ca@gmail.com`. Sigue pendiente el usuario público de Telegram para la tarjeta de contacto:

- `[USUARIO_DE_TELEGRAM]` → reemplazar por el usuario real y actualizar el enlace `https://t.me/…`.
- También actualizar el enlace de la tarjeta de **Telegram**.
- El `TODO` está junto a esa tarjeta.

WhatsApp y llamadas ya están operativos:

- WhatsApp: +58 416 611 6629
- Llamadas: +58 416 611 6629 y +58 424 854 8527

Los enlaces usan el formato internacional sin espacios: `tel:+584166116629`, `tel:+584248548527` y `wa.me/584166116629`.

### Fotografía de Enrique Rivero

La foto se tomó del equipo público de ELANTAR Tech y es de baja resolución. Si existe una versión de mayor calidad, reemplaza `public/assets/team/enrique-rivero.webp` conservando el recorte cuadrado.

## Contenido y fuentes

- **Modelo y filosofía:** `excelencia360.pdf` e informe ejecutivo consolidado del proyecto.
- **Catálogo de charlas y formaciones:** `Catalogo_formaciones_Lornis_Hervilla.pdf`.
- **Perfil de Lornis:** documento curricular `Lornis Hervilla_IT_Manager_022025.docx` y catálogo.
- **Perfil de Enrique:** perfil público de LinkedIn y equipo de ELANTAR Tech.
- **Brújula:** versión digitalizada en SVG de `gemini-svg.svg`; se inserta inline para animar `#compass-needle` y `#azimuth-label`.
- **Camaleón:** efecto adaptado de `El camaleón que se enciende.html`; la foto se guarda optimizada en `public/assets/formaciones/chameleon.webp`.

Las listas de ejemplo que trajo el export de Stitch fueron sustituidas por los títulos y descripciones reales. No se inventaron clientes, testimonios, precios, cifras ni certificaciones.

## Paleta y tipografía

| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `#FFFFFF` / `#F7F8FC` | `#0B1021` / `#111730` |
| Primario | `#3C3B6E` | `#E8ECF2` |
| Acento | `#B22234` | `#FF6B78` |
| Texto | `#161A30` | `#F3F4F6` |

Titulares en **Manrope**, textos y etiquetas en **Inter**. El rojo se reserva para acciones principales y señales de estado.
