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
- [x] Botón «Entrar» retirado de la cabecera y del menú móvil. El diálogo de acceso y el código de Auth se conservan ocultos para cuando se active la trivia.

## 2. Trivia: qué falta

- [ ] **T-01 Aplicar las migraciones de Supabase.**
  - Archivos: `supabase/migrations/20261220000000_member_platform.sql` y `supabase/migrations/20261220000100_trivia_seed.sql`.
  - Estado: **bloqueado**. El token de Supabase actual puede leer, pero la base rechazó una prueba de escritura con «cannot execute CREATE TABLE in a read-only transaction».
  - El `service_role` del proyecto es accesible, pero es una clave de API de datos: la Management API rechazó su JWT (`JWT failed verification`) y no permite DDL. No hay contraseña de base disponible en local.
  - Necesito: que las ejecutes en Supabase → SQL Editor, o un PAT/credencial con permiso de escritura en la base. También puedo usar un PAT temporal guardado fuera del chat si se autoriza.
- [ ] **T-02 Configurar Auth.**
  - Site URL: `https://otace-ten.vercel.app`.
  - Redirect URLs: Vercel, GitHub Pages y localhost.
  - Google: falta Client ID y Client Secret de Google Cloud.
  - Alternativa: usar registro con email y confirmar la cuenta.
  - Estado: el token actual no tiene `auth_config_write`; el `service_role` tampoco sirve para la configuración de Auth. El CLI de Vercel local tiene un token inválido.
- [ ] **T-03 Probar el flujo completo.**
  - Crear cuenta/iniciar sesión.
  - Ver la opción Trivia.
  - Jugar una ronda de 6, 12 y 20 preguntas.
  - Verificar ranking, tiempo, visibilidad del nombre y fecha.
  - Verificar roles `user`, `admin`, `super_admin`.
- [ ] **T-04 Revisar el banco de preguntas con un especialista.**
  - Las 300 preguntas ya están en `supabase/seed/trivia/`; falta revisión de contenido.

## 3. Cursos: abrir en otra pestaña

Revisión actual: «Ver catálogo» abre `/catalogo.html` en la misma pestaña y las fichas de curso son acordeones, no páginas independientes. Hay que decidir el alcance.

- [x] **C-01A** Que «Ver catálogo» abra en una pestaña nueva solo en escritorio.
  - Hecho: «Ver catálogo» y el enlace «Catálogo» del footer abren nueva pestaña en escritorio y mantienen la misma pestaña en móvil.
- [ ] **C-01B** Que cada curso tenga un enlace al catálogo con su ancla (`#formacion-01`, `#charla-01`, `#formacion-ia`) y se abra en pestaña nueva en escritorio.
  - Implica enlazar los cursos del inicio y abrir la ficha destino al cargar.
- [ ] **C-01C** Crear una página independiente por curso.
  - Cambio mayor; útil si se busca más SEO y compartir fichas por URL propia.
- [ ] **C-02** Decidir si las fichas HTML deben incluir también los subpuntos de cada tema que hoy están en el PDF.
- [x] **C-03** Revisar en escritorio y móvil el comportamiento de la nueva pestaña.
  - Verificado: escritorio abre pestaña nueva y conserva la original; móvil navega en la misma pestaña.

## 4. Privacidad, seguridad y confianza

- [ ] **P-01** Crear la Política de Privacidad y enlazarla desde el footer y el formulario.
  - Necesito datos legales reales: razón social, correo, tratamiento, conservación y derechos.
- [ ] **S-01** Añadir cabeceras de seguridad en `vercel.json` y probar que no rompan Auth, Analytics ni Supabase.
- [ ] **S-02** Cargar `RESEND_API_KEY` para notificaciones por correo.
- [ ] **S-03** Verificar el plan de Vercel y el uso comercial.
- [ ] **S-04** Evaluar el dominio propio y su configuración SEO.

## 5. Contenido, accesibilidad y navegación

- [ ] **N-01** Quitar o traducir los textos decorativos en inglés de la brújula y marcarlos como aria-hidden.
- [ ] **N-02** Añadir Trivia y Privacidad al footer.
- [ ] **N-03** Revisar si la sección «Filosofía» debe llamarse «Modelo 360».
- [x] **N-04** Revisar los signos + / − en los demás acordeones para lectores de pantalla.
  - Verificado: los iconos + / − están dentro de contenedores `aria-hidden`; los títulos y el estado del `details` siguen siendo anunciados.
- [x] **N-05** Revisar el menú duplicado móvil/escritorio con aria-hidden.
  - Verificado: el menú móvil inactivo usa `hidden` y la navegación de escritorio está oculta en móvil; no se duplican enlaces accesibles.
- [ ] **N-06** Añadir la Política de Privacidad al registro de cuentas.
- [ ] **N-07** Evaluar testimoniales y ampliar bios; falta contenido real.

## 6. Otros pendientes

- [ ] **O-01** Vercel Web Analytics visible en el panel admin; falta `VERCEL_ANALYTICS_TOKEN` y `VERCEL_PROJECT_ID`.
- [ ] **O-02** Yahoo como proveedor de inicio de sesión.
- [ ] **O-03** Revisar rendimiento y Core Web Vitals.
- [ ] **O-04** Añadir preguntas frecuentes si se consolida el contenido.

## 7. Decisiones abiertas

- [ ] Trivia: ¿ejecutas tú las dos migraciones o me das un token con escritura?
- [ ] Trivia: ¿Google OAuth o registro con email como método principal?
- [x] Cursos: C-01A hecho. ¿Quieres también C-01B o C-01C?
- [ ] ¿Incluimos los subpuntos completos de cada ficha en HTML?
- [ ] ¿Aprobamos la Política de Privacidad y los datos legales?
- [ ] ¿Vercel Hobby o Vercel Pro/otro hosting?

## Recomendación de orden

1. T-01 y T-02 para activar la trivia (requiere acceso de escritura).
2. S-01: cabeceras de seguridad; no requiere datos externos.
3. P-01: Política de Privacidad; requiere datos legales reales.
4. C-01B/C solo si quieres enlaces por curso o páginas independientes.
5. Resto por prioridad.
