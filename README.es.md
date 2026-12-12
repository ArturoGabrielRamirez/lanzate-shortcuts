# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![estado: pre-release](https://img.shields.io/badge/estado-pre--release-orange)
![licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)
![hecho por Lanzate](https://img.shields.io/badge/hecho%20por-Lanzate-black)

Atajos de teclado para React, con un único registro detrás de todo. Registrás un atajo una sola vez y la barra
contextual, las ayudas inline y (más adelante) el diálogo de ayuda se generan desde ese registro. Las ayudas nunca
se desfasan de los handlers.

> **Estado: pre-release.** Todavía no se publicó nada en npm y la API va a cambiar. Hoy este repositorio tiene el
> core headless y el adaptador de React (todavía sin componentes visuales ni temas). La hoja de ruta está en
> `agent-os/plan.md` (en inglés).

## Previsto para 0.1.0

- `useShortcut(keys, handler, { label, scope, enabled })`: registra el atajo y lo publica en el registro.
- Scopes con prioridades y detección de conflictos (por ejemplo, un modal abierto gana sobre la página).
- Tres modos de ayuda, persistidos: `bar` (barra contextual), `inline` (junto al elemento) y `disabled`.
- `ShortcutTooltip`: un tooltip de hover y foco con un título y un atajo opcional; funciona en todos los modos de
  ayuda; se posiciona solo con CSS (sin manejo de colisiones ni portal).
- `ShortcutBar`: una barra contextual flotante con los atajos activos en modo `bar` (nada en los otros modos); cuatro
  posiciones, distribución `inline` o `stacked` y una opción `tone` para texto de contraste completo.
- `ShortcutModeToggle`: un control segmentado para cambiar el modo de ayuda; sigue visible en `disabled`, funciona
  controlado o no, y no trae texto propio (prop `labels`).
- `ShortcutModeCycle` y `ShortcutModeSelect`: el mismo control de modo como un botón (íconos de teclado, ojo y teclado
  tachado dibujados para esta librería, `icons` para reemplazarlos) y como un select nativo; los tres quedan
  sincronizados.
- React plano (18 y 19), sin Next.js ni librería de i18n. El texto entra por props o por un `resolveLabel`
  opcional.
- Un core agnóstico del framework (`lanzate-shortcuts`) y un adaptador de React (`lanzate-shortcuts/react`).
- Headless por defecto. Los componentes exponen `data-slot` y clases `ls-*`, y el tema `industrial` por defecto es
  un único `theme.css` controlado por variables CSS `--ls-*`. No requiere Tailwind.
- Accesible: `<kbd>` semántico, `aria-keyshortcuts`, y el modo `disabled` no deja rastro en el DOM.

## API del core

El core (`lanzate-shortcuts`) no usa React y no toca el DOM al importarse. El adaptador de React
(`lanzate-shortcuts/react`) es una capa fina encima. Todo lo que sigue es API pública desde `0.1.0` y puede
cambiar mientras el paquete esté en `0.x`.

### Registrar atajos

```tsx
import { useShortcut } from "lanzate-shortcuts/react";

function Toolbar() {
  useShortcut("mod+k", () => openSearch(), { label: "Open search" });
  useShortcut("mod+s", () => saveDraft(), { label: "Save draft", enableInInputs: true });
  return null;
}
```

- `mod` es Cmd en macOS y Ctrl en el resto. Se resuelve recién al comparar o al mostrar.
- `label` es texto plano opcional. Los componentes de ayuda y el diálogo de ayuda, previstos para la fase 3, lo
  leerán del registro; la librería no trae idioma propio. `resolveLabel` puede traducirlo (ver más abajo).
- Un atajo se registra en un efecto, así que en el servidor no se registra nada durante el render.
- Un `keys` inválido lanza el error desde el efecto, y lo ve el error boundary más cercano. Las secuencias de
  teclas (`"g i"`) todavía no se soportan.
- Fuera de React, usá `createShortcutRegistry()` y `registry.register(keys, handler, options)`.

### Scopes y modales

```tsx
import { useShortcut, useShortcutScope } from "lanzate-shortcuts/react";

function ConfirmDialog() {
  useShortcutScope("dialog", { exclusive: true });
  useShortcut("escape", () => closeDialog(), { scope: "dialog", label: "Close" });
  return null;
}
```

Un atajo solo dispara mientras su scope es alcanzable. Se revisa primero el scope apilado más recientemente, y una
tecla que no coincide con nada cae al scope de abajo. Un scope `exclusive` corta esa caída: mientras el diálogo
está abierto, los atajos de la página (el global incluido) no disparan y no se listan. Dentro de un scope, gana el
último atajo registrado cuando dos usan la misma combinación (en desarrollo se imprime una advertencia).

### Modos de ayuda

`useHintMode()` devuelve `[mode, setMode]`, con `mode` igual a `"bar"`, `"inline"` o `"disabled"`. La elección se
persiste en `localStorage` (clave `lanzate-shortcuts:hint-mode`). `disabled` está pensado solo para ocultar las ayudas;
no apaga los atajos. `useShortcuts()` lista los atajos que pueden disparar ahora (`{ activeOnly: false }` los lista todos) y
`usePlatform()` devuelve `"mac"` u `"other"` para mostrar.

### Renderizado en el servidor

Todos los hooks de estado son seguros para SSR y para la hidratación. En el servidor y en el render de hidratación,
`useHintMode` devuelve el modo por defecto (`bar`), `usePlatform` devuelve `"other"` y `useShortcuts` devuelve un
único array vacío estable. El modo guardado se lee después de montar y, si es distinto, el componente se vuelve a
renderizar. Nada lee `window`, `document` ni `localStorage` durante el render. Una raíz solo de cliente (sin markup del servidor) no tiene nada con qué
coincidir, así que `usePlatform` muestra la plataforma del registro desde el primer render; solo la hidratación
parte de `"other"`.

### Configuración y el registro por defecto

Sin provider, los hooks usan un registro por defecto global del proceso. **El registro por defecto no se puede
configurar.** Para usar `resolveLabel`, `hintMode.storageKey`, `hintMode.storage`, `warnings` o `platform`, creá un
registro y pasalo al provider:

```tsx
import { createShortcutRegistry } from "lanzate-shortcuts";
import { ShortcutProvider } from "lanzate-shortcuts/react";

const registry = createShortcutRegistry({
  resolveLabel: (label) => translate(label),
  warnings: false,
});

<ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
```

En un servidor, el registro por defecto se comparte entre requests. Queda vacío porque los atajos se registran en
efectos, que nunca corren en el servidor.

Las advertencias de conflicto usan `warnings: "auto"` por defecto: están activas salvo que `process.env.NODE_ENV`
sea `"production"`, y también están apagadas cuando `process` no existe. Bundlers como Next y webpack reemplazan esa
expresión. En Vite, donde `process` puede no existir, pasá `warnings: true` (o `false`) de forma explícita.

### Cómo se comparan las teclas

Por defecto un atajo compara `event.key` (lo que produce la tecla), no la posición física.

- Escribí el símbolo que ve la persona: `"?"`, no `"shift+/"`. `"shift+/"` solo dispara donde `/` se escribe con
  Shift. En un teclado US, escribí `"!"` en lugar de `"shift+1"`.
- `+` se escribe `plus` y `,` se escribe `comma` (`"mod+comma"`).
- Para atajos por posición, usá `matchBy: "code"`. En macOS, Option cambia `event.key`, así que `"alt+k"` no
  coincide por tecla: usá `matchBy: "code"` para atajos con Alt y letras o dígitos. Los símbolos fuera de una tabla
  chica de posiciones US no se pueden usar con `matchBy: "code"`; `register` lanza un error.
- La composición IME nunca dispara un atajo, y AltGr (que en Windows se reporta como Ctrl+Alt) no cuenta como
  Ctrl+Alt.

### Escritura y foco

Los atajos no disparan mientras el foco está en un campo de texto: un `textarea`, un `select`, un elemento
`contenteditable`, o un `input` que no sea button, checkbox, radio, range, color, file, image, submit ni reset. Los
checkbox, radio, botones y range conservan sus atajos. Usá `enableInInputs: true` para activarlos ahí, e
`ignoreWhenFocusWithin` (un selector CSS o una lista) para saltear un contenedor.

Las comprobaciones de foco se detienen en un shadow root: un host editable fuera del árbol shadow no se ve desde
adentro. `composedPath()[0]` cubre el caso común de retargeting, así que un campo dentro de un árbol shadow sí se
detecta.

### Orden de efectos y timing

- Los efectos corren primero en los hijos. Dentro de un scope, un padre que registra la misma combinación que su
  hijo gana, porque se registra después. Cambiar `keys`, `scope` o `matchBy` vuelve a registrar el atajo con un
  orden nuevo y más alto, lo que puede invertir al ganador entre dos componentes montados. Cuando dos componentes
  necesitan la misma combinación, ponelos en scopes distintos.
- Un `handler` nuevo en cada render no vuelve a registrar: la función registrada llama al último. El último handler
  se guarda en un efecto pasivo, así que un `keydown` que llega entre un commit y sus efectos pasivos todavía ve el
  handler anterior.
- Una tecla mantenida de un atajo que coincide llama a `preventDefault` pero ejecuta el handler una sola vez, salvo
  que `allowRepeat` sea true.

### Exports públicos

`lanzate-shortcuts`

- Valores: `parseKeys`, `isShortcutParseError`, `detectPlatform`, `formatShortcut`, `getKeyParts`,
  `getAriaKeyShortcuts`, `GLOBAL_SCOPE`, `createShortcutRegistry`, `getDefaultShortcutRegistry`, `HINT_MODES`,
  `isHintMode`, `createLocalStorageAdapter`, `createMemoryStorage`, `createHintModeStore`.
- Tipos: `Platform`, `KeyCombo`, `ParsedShortcut`, `ShortcutParseError`, `FormatOptions`, `ShortcutKeyEvent`,
  `ShortcutOptions`, `ShortcutHandler`, `ShortcutEntry`, `ShortcutHandle`, `ShortcutPatch`, `PushScopeOptions`,
  `ShortcutWarning`, `ShortcutRegistryOptions`, `ShortcutRegistry`, `HintMode`, `HintModeStorage`,
  `HintModeStoreOptions`, `HintModeStore`.

`lanzate-shortcuts/react`

- `ShortcutProvider`, `useShortcutRegistry`, `useShortcut`, `useShortcutScope`, `useShortcuts`, `useHintMode`,
  `usePlatform`.
- Tipos: `ShortcutProviderProps`, `UseShortcutScopeOptions`, `UseShortcutsOptions`, `UseHintModeResult`.

## Instalación

Todavía no está publicada. Cuando lo esté:

```bash
bun add lanzate-shortcuts
```

## Desarrollo

Requisitos: [Bun](https://bun.sh) y Node 22 o más nuevo.

```bash
bun install   # también activa el hook commit-msg (.githooks)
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
