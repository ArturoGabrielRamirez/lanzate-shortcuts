# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![estado: pre-release](https://img.shields.io/badge/estado-pre--release-orange)
![licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)
![hecho por Lanzate](https://img.shields.io/badge/hecho%20por-Lanzate-black)

Atajos de teclado para React, con un único registro detrás de todo. Registrás un atajo una sola vez y la barra
contextual, las ayudas inline y (más adelante) el diálogo de ayuda se generan desde ese registro. Las ayudas nunca
se desfasan de los handlers.

> **Estado: pre-release.** Todavía no se publicó nada en npm y la API va a cambiar. Hoy este repositorio tiene el
> esqueleto del proyecto y el plan. La hoja de ruta está en `agent-os/plan.md` (en inglés).

## Previsto para 0.1.0

- `useShortcut(keys, handler, { label, scope, enabled })`: registra el atajo y lo publica en el registro.
- Scopes con prioridades y detección de conflictos (por ejemplo, un modal abierto gana sobre la página).
- Tres modos de ayuda, persistidos: `bar` (barra contextual), `inline` (junto al elemento) y `disabled`.
- React plano (18 y 19), sin Next.js ni librería de i18n. El texto entra por props o por un `resolveLabel`
  opcional.
- Un core agnóstico del framework (`lanzate-shortcuts`) y un adaptador de React (`lanzate-shortcuts/react`).
- Headless por defecto. Los componentes exponen `data-slot` y clases `ls-*`, y el tema `industrial` por defecto es
  un único `theme.css` controlado por variables CSS `--ls-*`. No requiere Tailwind.
- Accesible: `<kbd>` semántico, `aria-keyshortcuts`, y el modo `disabled` no deja rastro en el DOM.

## Instalación

Todavía no está publicada. Cuando lo esté:

```bash
bun add lanzate-shortcuts
```

## Desarrollo

Requisitos: [Bun](https://bun.sh) y Node 22 o más nuevo.

```bash
bun install
bun run setup:hooks   # activa el hook commit-msg de .githooks
bun test              # tests (happy-dom)
bun run typecheck
bun run lint
bun run build         # ESM + CJS + tipos en dist/
```

Las ramas siguen `feature|fix|refactor|docs|chore/<descripción>` y abren pull requests hacia `dev`. Los commits
siguen [Conventional Commits](https://www.conventionalcommits.org). Las reglas completas están en `AGENTS.md`.

## Cómo se construye

Diseñado y decidido por el autor. Implementado y revisado con asistencia de IA (Claude Code), y cada cambio lo
revisa una persona antes de mergearse. Las decisiones, el plan y las revisiones son públicos en `agent-os/`.

## Licencia

[MIT](LICENSE).

Hecho por Lanzate.
