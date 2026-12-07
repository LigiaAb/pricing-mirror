# Diseño UI (Next.js + Tailwind CSS v4 + shadcn/ui)

Movido tal cual desde `CLAUDE.md` (versión del 02/12/2026, #433). Leer solo al diseñar o construir interfaces.


Al diseñar o construir interfaces en las carpetas del espejo, seguir estos estándares. El skill
`modern-web-guidance:modern-web-guidance` (plugin instalado) sirve de consulta para CSS/JS moderno, pero estas reglas
mandan: no reemplazar componentes de shadcn/ui por APIs nativas.

1. **Sistema de componentes (shadcn/ui, en `@/shared/components/ui`)**
   - Priorizar siempre los componentes existentes (`Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Accordion`, `Tabs`,
     `Select`, `Combobox`) antes de crear elementos desde cero.
   - No reemplazarlos con APIs nativas (`<dialog>`, `popover` o `<details>`), para mantener consistencia visual, temas
     y accesibilidad.
   - Componer interfaces limpias combinando bloques de shadcn; `cn()` (`clsx` + `tailwind-merge`) para clases dinámicas.
2. **Estilos y layout con Tailwind CSS v4**
   - Sintaxis nativa de v4: no crear ni sugerir `tailwind.config.js`; tokens y variables de tema en CSS con `@theme`
     o `@theme inline`.
   - Solo utilidades de Tailwind y tokens semánticos del tema (`bg-background`, `text-foreground`, `bg-card`,
     `text-muted-foreground`, `border-border`, `bg-primary`). Sin colores fijos (`#hex`, `rgb`), para respetar el
     modo claro/oscuro.
   - Utilidades actualizadas de v4: `shadow-xs`, `ring-3`, `outline-hidden`, `bg-linear-to-*` (no `bg-gradient-to-*`)
     y valores dinámicos sin corchetes innecesarios (`w-17`, `grid-cols-15`).
   - CSS Grid, Subgrid (`grid-cols-subgrid`), propiedades lógicas (`ms-*`, `me-*`, `ps-*`, `pe-*`) y Container Queries
     nativas de v4 (`@container`, `@md:grid-cols-2`, sin plugins).
   - Variantes modernas: `has-[...]` (`has-checked:bg-accent`), `not-[...]` y `starting:` (`@starting-style`, para
     animar entradas sin JS).
3. **Arquitectura Next.js (App Router)**
   - Páginas y contenedores de layout como **Server Components** por defecto.
   - `"use client"` solo en los componentes hoja más pequeños que necesiten interactividad, formularios o hooks.
   - `next/image` (con `priority` en imágenes principales) y `next/link` para navegar.
4. **Formularios y accesibilidad**
   - Formularios con los componentes de shadcn/ui (`Field` / `Form`, `Label`, `Input`), validación accesible y
     mensajes de error claros (ver `docs/FORMULARIOS.md`).
   - HTML semántico (`<header>`, `<main>`, `<nav>`, `<section>`, `<article>`) y estados visibles `focus-visible:` y
     `hover:` en todo elemento interactivo.
