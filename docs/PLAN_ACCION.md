# Plan de acción — OTACE CA

Actualizado: 2026-12-22

Este plan usa casillas para que vayamos marcando lo que aprobamos y lo que hacemos. No implica aprobación automática de ningún punto.

## 1. Completado

- [x] Formulario de contacto con validación, consentimiento y honeypot.
- [x] Guardado en Supabase (`contact_leads`).
- [x] Notificación por Telegram y preparación de correo con Resend.
- [x] Modo oscuro por defecto en web y móvil.
- [x] Catálogo 2026–2027: 10 charlas, 18 formaciones generales y 1 formación de IA.
- [x] Página HTML independiente `/catalogo.html` con fichas desplegables.
- [x] Descarga del PDF original.
- [x] Selección de cursos con checkboxes y listado en el mensaje del formulario.
- [x] Botones de solicitud del inicio conectados al listado seleccionado.
- [x] Canonical, meta, Open Graph, JSON-LD, `robots.txt`, `sitemap.xml` e imagen social.
- [x] Enlace `Admin` oculto para no administradores.
- [x] Pruebas de build, responsive 360/390/768/1366/1920, consola y axe.
- [x] Fichas de la portada del catálogo enlazadas a sus secciones: 19 formaciones, 10 charlas, 5 itinerarios y 60–90 minutos.
- [x] Botón «Entrar» restaurado tras configurar Auth. Acceso por email operativo; Google opcional.
- [x] Migraciones de trivia aplicadas; 300 preguntas y ranking backend verificados con un usuario temporal.
- [x] Site URL y redirect URLs configurados; botón Entrar restaurado; UI de login y enlace Trivia probados.
- [x] Trivia movida a una página independiente `/trivia.html`, con aviso de inicio de sesión, enlace desde el menú y protección `noindex`.
- [x] Cabeceras de seguridad y CSP publicadas y verificadas en producción.
- [x] Panel Admin y ronda de 20 en la interfaz verificados en producción; usuarios temporales eliminados.
- [x] Política de Privacidad publicada, con enlaces desde footer, formulario y registro.
- [x] Acceso de miembros reubicado: «Mi cuenta» solo para miembros en cabecera; tarjeta de comunidad después del formulario; enlace «Acceso a miembros» en footer; la tarjeta abre la pestaña de registro.
- [x] Catálogo: los CTA «Solicitar información» van directo a `index.html?presupuesto=1#formulario`; la selección de cursos se conserva y el TOC identifica la sección 07 como «Hablemos».
- [x] Administradores y superadministradores pueden crear usuarios desde el panel; alta vía `api/admin/create-user.js`, validación de rol y correo reservado, y contraseña temporal; con service_role queda confirmada y sin ella se envía invitación por correo.
- [x] Panel de administración movido a `/admin.html`, con aviso de acceso restringido, enlace desde cabecera/auth y `noindex`.

## 2. Trivia: qué falta

- [x] **T-01 Aplicar las migraciones de Supabase.**
  - Ejecutado por el propietario: 7 tablas, RLS activo en todas, 3 temas y 300 preguntas.
  - Backend probado con usuario temporal: login, perfil, ronda completa de 6, resultado y ranking. Usuario eliminado después.
- [x] **T-02 Configurar Auth.**
  - Site URL: `https://otace-ten.vercel.app`.
  - Redirect URLs: Vercel, GitHub Pages y localhost.
  - Hecho: Site URL y redirect URLs configurados por el propietario.
  - Hecho: email habilitado; botón «Entrar» restaurado.
  - Google: solicitado el 23/12/2026; botón, proveedor y credenciales configurados.
- [ ] **T-03 Probar el flujo completo.**
  - [x] Backend verificado con ronda de 6 y ranking.
  - [x] UI verificada con usuario temporal: login, enlace Trivia y comienzo de ronda.
  - [x] Cuenta real de superadmin `lornisdev@gmail.com` creada; rol `super_admin` verificado. Usuario temporal de prueba eliminado.
  - [x] Ronda de 12 en la interfaz y ronda de 20 en backend desde producción.
  - [x] Ronda de 20 en la interfaz verificada.
  - [x] Enlace Admin y panel verificados con la cuenta superadmin `lornisdev@gmail.com` mediante una sesión temporal de un solo uso; se cerró sesión.
  - [ ] Verificar rol `admin` con una cuenta de ese rol (`enriquerivero1974@gmail.com`).
## 3. Cursos: abrir en otra pestaña

Revisión actual: «Ver catálogo» abre `/catalogo.html` en la misma pestaña y las fichas de curso son acordeones, no páginas independientes. Hay que decidir el alcance.

- [x] **C-01A** Que «Ver catálogo» abra en una pestaña nueva solo en escritorio.
  - Hecho: «Ver catálogo» y el enlace «Catálogo» del footer abren nueva pestaña en escritorio y mantienen la misma pestaña en móvil.
- [x] **C-01B** Que cada curso tenga un enlace al catálogo con su ancla (`#formacion-01`, `#charla-01`, `#formacion-ia`) y se abra en pestaña nueva en escritorio.
  - Hecho: 29 títulos del inicio enlazados a su ficha; el catálogo abre el detalle al llegar por ancla; nueva pestaña solo en escritorio.
- [x] **C-01C** Páginas independientes por curso (retirado).
  - Se implementaron 29 páginas estáticas, pero se confirmó que el contenido era idéntico al de la ficha y que el único beneficio posible era SEO/URL compartible. El propietario decidió retirarlas.
  - Hecho: eliminadas las páginas generadas, los enlaces «Ver página del curso», el generador, los estilos, la entrada del sitemap y el `postbuild`.
- [x] **C-02** Incluir en las fichas HTML los subpuntos de cada tema que están en el PDF.
  - Hecho: los 18 programas de formación incorporan los subtemas del PDF; el programa 12 se separó en sus 5 temas reales. El programa de IA ya tenía sus bloques detallados.
- [x] **C-03** Revisar en escritorio y móvil el comportamiento de la nueva pestaña.
  - Verificado: escritorio abre pestaña nueva y conserva la original; móvil navega en la misma pestaña.

## 4. Privacidad, seguridad y confianza

- [x] **P-01** Crear la Política de Privacidad y enlazarla desde el footer y el formulario.
  - La revisión legal externa queda diferida para la versión definitiva, según indicación del 27/12/2026.
  - Publicada en `/privacidad.html` y enlazada desde footer, formulario, registro y la propia página.
  - Datos: OTACE, C.A.; RIF J-31719336-9; domicilio fiscal de la factura (Barcelona, Estado Anzoátegui); fecha 22/12/2026.
  - Plazos: consultas 2 años; cuenta activa y 30 días de respaldo; trivia mientras la cuenta esté activa; registros 12 meses.
  - Pendiente externo: revisión por un abogado venezolano y confirmar los plazos definitivos.
- [x] **S-01** Añadir cabeceras de seguridad en `vercel.json` y probar que no rompan Auth, Analytics ni Supabase.
  - Hecho: CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy y X-Permitted-Cross-Domain-Policies.
  - Verificado en producción: login, cambio de tema, catálogo, trivia, PDF y Analytics (script 200) sin violaciones CSP.
- [ ] **S-02** Cargar `RESEND_API_KEY` para notificaciones por correo.
- [ ] **S-03** Verificar el plan de Vercel y el uso comercial.
  - Diferido: el prototipo se evaluará antes de decidir plan/ hosting definitivo.
- [ ] **S-04** Evaluar el dominio propio y su configuración SEO.

## 5. Contenido, accesibilidad y navegación

- [x] **N-01** Quitar o traducir los textos decorativos en inglés de la brújula y marcarlos como aria-hidden.
  - Hecho: HUD traducido (DIR. SISTEMA, RUMBO, OBJETIVO, REF. CUADRÍCULA, ESTADO), EXCELENCIA y grupo HUD con `aria-hidden`; descripción accesible en español.
- [x] **N-02** Añadir Trivia y Privacidad al footer.
  - Hecho: Trivia añadida a los pies de inicio, trivia, admin, catálogo y privacidad; Privacidad ya estaba.
- [x] **N-03** Revisar si la sección «Filosofía» debe llamarse «Modelo 360».
  - Hecho: ahora se llama «Nuestra filosofía» y el subtítulo es «Excelencia 360»; se conservan ambos conceptos.
- [x] **N-04** Revisar los signos + / − en los demás acordeones para lectores de pantalla.
  - Verificado: los iconos + / − están dentro de contenedores `aria-hidden`; los títulos y el estado del `details` siguen siendo anunciados.
- [x] **N-05** Revisar el menú duplicado móvil/escritorio con aria-hidden.
  - Verificado: el menú móvil inactivo usa `hidden` y la navegación de escritorio está oculta en móvil; no se duplican enlaces accesibles.
- [x] **N-06** Añadir la Política de Privacidad al registro de cuentas.
- [x] **N-07** Evaluar testimoniales y ampliar bios; falta contenido real.
  - Hecho: sección de testimonios de ejemplo en el inicio, con asterisco y aviso visible. Contenido editable en `src/testimonials.js`; las bios ampliadas siguen pendientes de contenido real.
- [x] **N-08** Capa de humanidad y calidez visual.
  - Hecho: retratos más cercanos y panel cálido, cita editorial con Newsreader, presentación menos repetida, microcopy del formulario más conversacional, movimiento sutil en retratos y aviso honesto en los testimonios.

## 6. Otros pendientes

- [x] **O-01** Vercel Web Analytics visible en el panel admin.
  - Hecho: variables cargadas, Web Analytics activado y API del panel respondiendo 200. Script `/_vercel/insights/script.js` cargando en producción.
- [ ] **O-02** Yahoo como proveedor de inicio de sesión.
- [x] **O-03** Revisar rendimiento y Core Web Vitals.
  - Hecho: imágenes de equipo con `loading="lazy"`; admin y trivia fuera del bundle principal (main 286 KB → 240 KB) y cargados solo en sus páginas.
  - Lighthouse no pudo ejecutarse en este entorno por el caché de npm de solo lectura; revisar CWV en Vercel o con Lighthouse cuando se pueda.
- [x] **O-04** Añadir preguntas frecuentes si se consolida el contenido.
  - Hecho: página `/preguntas-frecuentes.html` con 11 preguntas, JSON-LD FAQPage, enlace en footers y sitemap.
- [ ] **O-05** Cargar `SUPABASE_SERVICE_ROLE_KEY` en Vercel para que los administradores creen usuarios confirmados de inmediato.

## 7. Decisiones abiertas

- [x] Trivia: migraciones ejecutadas por el propietario y backend verificado.
- [x] Trivia: acceso con email como método principal; Google opcional posterior.
- [x] Cursos: C-01A, C-01B y C-02 hechos; C-01C retirado.
- [x] No eliminar las cuentas adicionales de prueba; `lornis.dev@gmail.com` y `lornisdev@gmail.com` se consideran la misma persona de Google. No aplicar la transferencia de T-05.
- [ ] ¿Aprobamos la Política de Privacidad y los datos legales?
- [ ] ¿Vercel Hobby o Vercel Pro/otro hosting?

## 8. Observaciones del 2026-12-23

- [x] **A-01** Permitir registro e ingreso con Google.
  - Hecho: botón «Continuar con Google», proveedor habilitado en Supabase con Client ID y Client Secret cargados.
  - Verificado en Supabase: proveedor activo y credenciales presentes; pendiente prueba de inicio de sesión con una cuenta Google.
- [x] **A-02** Mostrar/ocultar la contraseña en los formularios de acceso y registro.
  - Hecho: botón Mostrar/Ocultar en acceso, registro, recuperación y alta de usuarios del panel.
- [x] **A-03** Historial de participantes de la trivia.
  - Hecho: pestaña «Historial» en Admin con todos los intentos y sección «Historial de trivia» en Mi cuenta con los últimos 10.
  - Diagnóstico inicial: la base registraba intentos pero no había pantalla de historial; ambos perfiles tenían `ranking_visible=false`. El historial ya está en Admin y Mi cuenta; la visibilidad por defecto y el control para ocultarse se gestionan en A-09.
  - Decidir si se agrega en Admin, en Mi cuenta o en ambos.
- [x] **A-04** Ranking con top 10 de todos los tiempos, del año y del mes.
  - Hecho: migración aplicada y función `get_trivia_leaderboard_period` confirmada en Supabase; selector de periodo en la interfaz.
- [x] **A-05** Botón rápido para solicitar información después de seleccionar cursos.
  - Hecho: barra fija con el contador y botón «Solicitar información» al seleccionar cursos.
- [x] **A-06** Popup de beneficios al registrarse, con opción de no volver a mostrarlo.
  - Hecho: modal de beneficios y preferencia guardada en los datos de la cuenta.
- [x] **A-07** Hacer el acceso a la trivia más visible.
  - Hecho: Trivia visible en la navegación principal de inicio, catálogo, privacidad, preguntas frecuentes, nosotros, trivia y admin.
- [x] **A-08** Inicio orientado a la venta y «Quiénes somos» en una página aparte.
  - Hecho: `#quienes-somos` y `#filosofia` movidos a `/nosotros.html`; el inicio queda con hero, enfoque, catálogo, contacto y comunidad. Navegación actualizada a «Nosotros».
- [x] **A-09** Mostrar los nombres en el ranking por defecto y permitir ocultarlos desde la propia fila.
  - Hecho: migración aplicada; visibilidad por defecto y control en la fila del dueño. El control se refinó en A-10.
- [x] **A-10** Reemplazar el texto por un icono de ojo y mostrar «Anónimo» al ocultar.
  - Hecho: migración aplicada y verificada; la función ya incluye a todos y devuelve «Anónimo» para los nombres ocultos.
- [x] **A-11** Mostrar un ojo en cada fila del ranking y avisar cuando la cuenta actual no tiene intentos.
  - Hecho: ojo visible en todas las filas; solo se activa en la fila de la cuenta conectada. Las demás quedan bloqueadas por privacidad.
  - Hecho: aviso con el correo de la cuenta actual cuando no hay un intento suyo en el filtro.
- [x] **A-12** Paginar el ranking desde 10 participantes, con wizard de 10/25/50.
  - Hecho: la consulta carga hasta 100 participantes; el wizard aparece al superar 10 y permite elegir 10, 25 o 50 por página; se añaden Anterior/Siguiente, resumen de rango y persistencia de la preferencia.
  - Probado con 13 participantes simulados: wizard inicial, 25 por página, 10 por página y página 2.
- [x] **N-09** Mover «Ver catálogo» y «Descargar PDF» debajo de «Inteligencia artificial para profesionales» y antes de «Solicitar información».
  - Hecho y verificado en escritorio y móvil; el orden es IA → botones → Solicitar información.
- [x] **N-10** Añadir «Ver página del curso» debajo de «Ver ficha» y abrirla en otra pestaña.
  - Revertido por decisión del propietario: los enlaces y las páginas se eliminaron; solo queda la ficha del catálogo.
- [x] **T-05** (cerrado por indicación del propietario) No eliminar cuentas adicionales.
  - Decisión: `lornis.dev@gmail.com` y `lornisdev@gmail.com` se usan para pruebas y se consideran la misma persona de Google, aunque Supabase las trate como usuarios distintos. `lornis.dev` es superadmin y `lornisdev` conserva sus 2 intentos.
  - Aviso: `lhervi@gmail.com` y `lornishervilla@gmail.com` se eliminaron antes de esta indicación; no hay datos de intentos perdidos y se pueden recrear iniciando sesión con Google. No se elimina ninguna cuenta más.
  - La migración de transferencia `20261227000000_unify_lornis_accounts.sql` se retiró del repositorio para no aplicarla por error.


## 9. Recursos para miembros (2026-12-27)

- [x] **J-01** Reunir la trivia y los juegos en un área común.
  - Hecho: `/recursos.html` con el título «Recursos para miembros»; la navegación principal y los pies de página apuntan a «Recursos».
- [x] **J-02** Integrar El Cañón Caza-Mitos.
  - Hecho: `/juego.html` con el HTML, CSS y JavaScript del juego; enlazado desde el hub. Control de teclado, táctil, audio, vidas, modos, insignias y bitácora conservados.
- [x] **J-03** Adaptar el juego al estilo de OTACE.
  - Hecho: paleta azul/rojo/blanco, tipografías Manrope e Inter, modo oscuro, bordes y radios del sitio. Se retiraron Google Fonts y Lucide remoto; se carga Lucide local y las fuentes del proyecto.
- [x] **J-04** Adaptar la persistencia del juego al sitio.
  - Hecho: el adaptador de `notebookAppApi` guarda récord, partidas, insignias, sonido, modo y tema en `localStorage`. La exportación CSV usa descarga local.
- [x] **J-05** Ideas del juego para mejorar la trivia.
  - Hecho: respuestas con teclado 1–4, récord personal por tema y cantidad, y «Compartir resultado» con Web Share o portapapeles.
  - No se incorporaron aún la retroalimentación inmediata ni el modo práctica; requieren cambiar el flujo del backend y, en el caso de la retroalimentación, añadir explicaciones al banco de preguntas.
- [x] **J-06** Conectar el ranking público del juego con Supabase.
  - Hecho: migración aplicada por el propietario; verificadas la tabla `arcade_scores`, RLS y la función `get_arcade_leaderboard`. El RPC responde correctamente con la clave anónima.
  - Hecho: envío del puntaje al terminar el modo desafío, ranking en el hub y estado de sesión. El modo práctica no entra al ranking.
  - Sin puntajes aún; el juego conserva también su récord local.
- [x] **J-07** Implementar en la trivia la retroalimentación inmediata, el modo práctica y las insignias.
  - Hecho: al responder se muestra si fue correcta y cuál era la respuesta correcta antes de pasar a la siguiente.
  - Hecho: modo práctica sin límite de tiempo; el intento queda con estado `practice` y no entra en los rankings.
  - Hecho: insignias locales por primera trivia, 85 %+, trivia perfecta, racha ×5, diez aciertos, constancia y práctica.
  - Nota: no se añadieron explicaciones al banco de preguntas; el feedback muestra la respuesta correcta.

## Recomendación de orden

1. C-01C retirado; C-02 terminado. Recursos para miembros y Caza-Mitos integrados. Revisar las cuentas de prueba; no eliminar ninguna.
2. Después O-05, T-03, S-02, S-04 y O-02.
3. Testimonios reales y revisión legal (P-01) cuando corresponda.
- [x] **J-08** Rediseñar la interfaz de Caza-Mitos para hacerla menos densa y más legible.
  - Hecho: pestañas Jugar / Bitácora / Récords / Guía; la retroalimentación sigue en el panel lateral. El engranaje de configuración pausa la partida y agrupa tema, sonido y velocidad.
  - Hecho: botón de tema claro/oscuro, texto de los retos a 18 px con tarjetas más anchas y velocidad de caída reducida por defecto al 55 %.
  - Hecho: al cambiar de pestaña o abrir configuración durante una misión, la partida se pausa para no perderla.
- [x] **J-09** Activar el control de velocidad por superadmin.
  - Hecho: migración aplicada por el propietario; verificados `get_arcade_config` y `set_arcade_fall_speed`.
  - Verificado: anónimo recibe `can_edit:false`; superadmin recibe `can_edit:true` y el control aparece en Configuración. La velocidad actual es 0.55×.

- [x] **J-10** Caza-Mitos: seleccionar la tarjeta con clic o toque.
  - Hecho: al pulsar o tocar una tarjeta, el cañón apunta a ella y la bala queda dirigida a esa tarjeta aunque haya solapamiento. Si se pulsa fuera de una tarjeta, se conserva el disparo por puntería.
  - Probado: al hacer pointerdown sobre una tarjeta, la bala recibe esa tarjeta como objetivo.
- [x] **J-11** Llevar el registro a Recursos.
  - Hecho: el registro con correo redirige a `/recursos.html`; el enlace de confirmación y el acceso con Google también aterrizan en Recursos. El mensaje de bienvenida posterior se omite en Recursos para dejar paso a la invitación.
- [x] **J-12** Mostrar ambos rankings y la invitación en Recursos.
  - Hecho: el hub muestra el ranking de la Trivia (con tema y cantidad de preguntas) y el de Caza-Mitos.
  - Hecho: si el miembro no tiene intentos ni puntajes, aparece un popup de bienvenida con X y botones para elegir trivia o Caza-Mitos.
- [x] **J-13** Activar la detección de participación en Caza-Mitos.
  - Hecho: migración aplicada; políticas `arcade_scores_insert_own` y `arcade_scores_select_own` verificadas.
  - Verificado en producción: `lornis.dev` (sin actividades) recibe la invitación; `lornisdev` (con 2 intentos de trivia) no la recibe. Ambos rankings cargan.

- [x] **J-14** Aplicar la migración de J-07.
  - Hecho: migración aplicada; verificados `mark_trivia_practice`, `begin_trivia_question` y `submit_trivia_answer_feedback`.
  - Verificado: una práctica real se guarda con estado `practice`, puntaje 6/6 y no aparece en el ranking; el ranking conserva su máximo anterior de 5.
  - Nota: la verificación dejó un intento de práctica 6/6 en la cuenta `lornisdev`; no afecta el ranking.
