---
name: "OTACE CA — Sistema Editorial Ejecutivo"
description: "Sistema de diseño sobrio, editorial y técnico para OTACE CA, consultora de ingeniería y escuela de formación ejecutiva."
---

## Overview

OTACE CA proyecta la autoridad serena de una firma de ingeniería y una escuela de formación ejecutiva. El lenguaje visual prioriza la claridad tipográfica, el aire generoso (60% blanco y neutros limpios), una estructura firme en azul Old Glory (30%) y acentos puntuales en rojo Old Glory (10%) reservados exclusivamente para decisiones clave, acciones principales y señales de estado. Se evita por completo cualquier estética de plantilla genérica, neón, glassmorphism, brutalismo o degradados multicolores.

## Colors

La paleta clara se inspira en los colores de la bandera de los EEUU: blanco `#FFFFFF` (60%) para fondos y aire editorial, azul Old Glory `#3C3B6E` (30%) para estructura, títulos y navegación, y rojo Old Glory `#B22234` (10%) para resaltar acciones clave. La versión oscura adapta esta misma proporción: azul oscuro y azul casi negro (`#0B1021` / `#070A16`) al 60% para fondos y superficies elevadas, gris muy claro y gris oscuro (`#F3F4F6` / `#B8C0CC` / `#2D354C`) al 30% para textos, jerarquía y bordes, y rojo (`#C42B3D` / `#FF6B78`) al 10% para acentos y llamadas a la acción.

- **Primary (`#3C3B6E` en claro / `#E8ECF2` en oscuro):** Estructura, títulos, navegación y jerarquía principal.
- **Secondary (`#B22234` en claro / `#C42B3D` en oscuro):** Acentos clave, llamadas a la acción ("Hablemos"), signo `+` de acordeones y la sigla "CA" del logotipo.
- **Surface (`#FFFFFF` en claro / `#0B1021` en oscuro):** Fondos limpios con amplia respiración editorial y tarjetas con bordes sutiles de `1px`.

```yaml
colors:
  old-glory-blue: "#3C3B6E"
  old-glory-red: "#B22234"
  pure-white: "#FFFFFF"
  philosophy-band: "#1D2047"
  on-philosophy-band: "#F4F5FF"
  philosophy-band-muted: "#C8CBE8"
  philosophy-band-border: "#363A6E"
  light:
    primary: "#3C3B6E"
    on-primary: "#FFFFFF"
    primary-container: "#ECECFF"
    on-primary-container: "#161447"
    secondary: "#B22234"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFEDEC"
    on-secondary-container: "#680014"
    surface: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7F8FC"
    surface-container: "#EFF1F8"
    surface-container-high: "#E4E7F2"
    on-surface: "#161A30"
    on-surface-variant: "#42455D"
    outline: "#727690"
    outline-variant: "#D5D8E6"
  dark:
    primary: "#E8ECF2"
    on-primary: "#0B1021"
    primary-container: "#171F3D"
    on-primary-container: "#F3F4F6"
    secondary: "#C42B3D"
    on-secondary: "#FFFFFF"
    secondary-accent: "#FF6B78"
    secondary-container: "#7A1624"
    on-secondary-container: "#FFDAD9"
    surface: "#0B1021"
    surface-container-lowest: "#070A16"
    surface-container-low: "#111730"
    surface-container: "#171F3D"
    surface-container-high: "#202A4E"
    on-surface: "#F3F4F6"
    on-surface-variant: "#B8C0CC"
    outline: "#8B95A5"
    outline-variant: "#2D354C"
```

## Typography

Se utiliza **Manrope** para titulares de gran escala y **Inter** para cuerpo de texto, etiquetas y navegación. El cuerpo base nunca baja de `16px` y los párrafos se restringen a 60–70 caracteres (`max-w-prose`). Todos los íconos son SVG lineales en línea con trazo uniforme de `1.5px` (sin fuentes de íconos externas).

Icons: Inline SVG (1.5px stroke)

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
```

## Layout & Spacing

Sistema de cuadrícula fija centrada con ancho máximo de `1200px` para escritorio (`1440px`), adaptable fluidamente a tableta (`768px`) y móvil (`375px`) sin desplazamiento horizontal. Ritmo de espaciado estricto basado en múltiplos de `4px` y `8px`, con generoso aire entre secciones (`80px`–`96px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Jerarquía editorial mediante contraste de superficie, aire negativo y bordes finos de `1px` en `outline-variant`. Las sombras son sumamente sutiles (baja opacidad, sin brillos ni desenfoques de vidrio esmerilado). El encabezado fijo usa fondo sólido para mantener la legibilidad al hacer scroll.

## Shapes

Geometría limpia y precisa con radios contenidos entre `12px` y `14px` para tarjetas, botones y contenedores interactivos, reforzando la sobriedad técnica de la marca.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones sobrias y rápidas (`150ms`–`220ms`) únicamente en `transform`, `opacity` y `color`. Se respeta estrictamente `prefers-reduced-motion: reduce`, desactivando desplazamientos y transiciones cuando el usuario lo solicita.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Español de Venezuela claro, directo, profesional y sin jerga innecesaria ni exageraciones comerciales. Títulos en formato oración (*sentence case*). Verbos concretos en botones ("Explorar formaciones", "Hablemos de tu equipo", "Solicitar información"). Sin cifras inventadas, sin testimonios ficticios y sin truncar etiquetas.

## Components

Este documento se conserva del export original de Stitch como referencia de
lenguaje visual. En esta implementación los componentes viven directamente en
`index.html`, con utilidades de Tailwind y clases propias en `src/style.css`.

- **Encabezado y navegación** → barra fija, menú móvil, enlace activo y selector de tema.
- **Acordeón** → `<details name="otace-exclusive">` con signo `+` / `−` y comportamiento exclusivo.
- **Botones** → primario (rojo), secundario (borde azul) y enlaces de contacto.
- **Tarjetas** → pilares del modelo, perfiles del equipo y canales de contacto.
- **Tipografía** → escala de display, headline, title, body y label.
