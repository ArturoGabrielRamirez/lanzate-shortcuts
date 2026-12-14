# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![estado: pre-release](https://img.shields.io/badge/estado-pre--release-orange)
![licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)
![hecho por Lanzate](https://img.shields.io/badge/hecho%20por-Lanzate-black)

Atajos de teclado para React, con un único registro detrás de todo. Registrás un atajo una sola vez y la barra
contextual, las ayudas inline y (más adelante) el diálogo de ayuda se generan desde ese registro. Las ayudas nunca
se desfasan de los handlers.

> **Estado: pre-release.** Todavía no se publicó nada en npm (el paquete es `0.0.0` y privado) y la API va a cambiar.
> Este repositorio tiene el core headless, el adaptador de React, ocho componentes visuales y el tema `industrial`
> por defecto. La hoja de ruta está en `agent-os/plan.md` (en inglés).

## Contenido

- [Instalación](#instalación)
- [Inicio rápido](#inicio-rápido)
- [Componentes](#componentes)
- [Controles de modo](#controles-de-modo)
- [Ubicación en `WithShortcut`](#ubicación-en-withshortcut)
- [Tooltip](#tooltip)
- [Barra contextual](#barra-contextual)
- [Accesibilidad](#accesibilidad)
- [Temas](#temas): [variables CSS](#variables-css), [modo oscuro](#modo-oscuro), [excepción de contraste de la marca](#excepción-de-contraste-de-la-marca), [íconos](#íconos)
- [Notas de comportamiento](#notas-de-comportamiento): [dispositivos táctiles](#dispositivos-táctiles), [texto e i18n](#texto-e-i18n), [salto de layout](#salto-de-layout), [hijos de bloque](#hijos-de-bloque)
- [Límites conocidos](#límites-conocidos)
- [Pendiente](#pendiente)
- [Tamaños del bundle](#tamaños-del-bundle)
- [API del core](#api-del-core)
- [Desarrollo](#desarrollo), [Cómo se construye](#cómo-se-construye), [Licencia](#licencia)

## Qué trae 0.1.0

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
- Accesible: `<kbd>` semántico, `aria-keyshortcuts`, y en modo `disabled` `WithShortcut` (ubicación por defecto) y la
  barra no dejan rastro en el DOM. El hint suelto, el badge, el tooltip y los tres controles de modo siempre se
  renderizan.

## Instalación

Todavía no está publicada. Cuando lo esté:

```bash
bun add lanzate-shortcuts
# o: npm install lanzate-shortcuts
# o: pnpm add lanzate-shortcuts
```

React 18 o 19 es una peer dependency opcional (el core en `lanzate-shortcuts` no la necesita). Importá las dos hojas
de estilo una sola vez, por ejemplo en el layout raíz o en el archivo de entrada:

```ts
import "lanzate-shortcuts/theme.css"; // las variables --ls-* (tema industrial, claro y oscuro)
import "lanzate-shortcuts/styles.css"; // las reglas de los componentes, que solo leen esas variables
```

Son dos archivos a propósito: podés reemplazar `theme.css` por tus propias variables, o no usarlo y definir vos las
variables `--ls-*`, sin tocar las reglas de los componentes. Todas las reglas de `styles.css` están dentro de
`:where()`, así que tienen especificidad cero y cualquier clase tuya gana sin `!important`. No hace falta Tailwind.

## Inicio rápido

```tsx
import "lanzate-shortcuts/theme.css";
import "lanzate-shortcuts/styles.css";
import {
  ShortcutBar,
  ShortcutModeToggle,
  WithShortcut,
  useShortcut,
} from "lanzate-shortcuts/react";

function App() {
  // El registro: un único registro alimenta el handler, la ayuda inline y la barra.
  useShortcut("mod+k", () => openSearch(), { label: "Open search" });

  return (
    <>
      {/* En modo `inline` las teclas aparecen junto al botón. */}
      <WithShortcut keys="mod+k">
        <button type="button" onClick={() => openSearch()}>
          Search
        </button>
      </WithShortcut>

      <ShortcutModeToggle aria-label="Shortcut hints" />
      {/* En modo `bar` (el de por defecto) acá se listan los atajos con label. */}
      <ShortcutBar label="Shortcuts" />
    </>
  );
}
```

Para empezar no hace falta un provider: sin él, los hooks usan el registro por defecto. Creá tu propio registro y
envolvé la app con `ShortcutProvider` cuando necesites `resolveLabel` u otras opciones (ver
[API del core](#api-del-core)).

`WithShortcut` solo describe un atajo, no lo registra. Registralo con `useShortcut`, con el mismo string `keys` en
los dos lugares.

## Componentes

Ocho componentes, todos exportados desde `lanzate-shortcuts/react`. Todo lo que sigue es API pública desde `0.1.0`
(y puede cambiar mientras el paquete esté en `0.x`): los exports, las props, los atributos `data-slot` y `data-*` y
las clases `ls-*`.

| Componente           | Qué es                                                    | ¿Sigue el modo de ayuda?          |
| -------------------- | --------------------------------------------------------- | --------------------------------- |
| `ShortcutHint`       | Las teclas de un atajo                                    | No, siempre se renderiza          |
| `ShortcutBadge`      | Un cuadradito con solo la tecla principal                 | No, siempre se renderiza          |
| `WithShortcut`       | Pone una ayuda junto a un elemento (o en una esquina)     | Sí, solo en `inline`              |
| `ShortcutTooltip`    | Tooltip de hover y foco con un título y un atajo opcional | No, se muestra en todos los modos |
| `ShortcutBar`        | Una barra flotante con los atajos activos                 | Sí, solo en `bar`                 |
| `ShortcutModeToggle` | Control segmentado para elegir el modo                    | No, siempre se renderiza          |
| `ShortcutModeCycle`  | Un botón que pasa al modo siguiente                       | No, siempre se renderiza          |
| `ShortcutModeSelect` | Un `<select>` nativo para elegir el modo                  | No, siempre se renderiza          |

Un string `keys` inválido lanza un error durante el render, así que lo ve el error boundary más cercano. Todo
componente que renderiza un elemento le reenvía las props extra y agrega tu `className` después de las clases `ls-*`
(las excepciones son `WithShortcut` y `ShortcutTooltip`; mirá sus secciones).

### ShortcutHint

```tsx
import { ShortcutHint } from "lanzate-shortcuts/react";

<ShortcutHint keys="mod+k" />
<ShortcutHint keys="mod+shift+p" label="Command palette" content="label-and-keys" size="sm" variant="outline" />
```

| Prop        | Valores                                                           | Por defecto |
| ----------- | ----------------------------------------------------------------- | ----------- |
| `keys`      | Un string de teclas como en `useShortcut`                         | obligatoria |
| `label`     | Texto plano antes de las teclas                                   | ninguno     |
| `content`   | `"keys"`, `"label-and-keys"` (el label solo se ve con este valor) | `"keys"`    |
| `size`      | `"sm"`, `"md"`                                                    | `"md"`      |
| `variant`   | `"solid"`, `"outline"`                                            | `"solid"`   |
| `hideBelow` | `"never"`, `"touch"`, `"sm"`, `"md"`, `"lg"`                      | `"never"`   |

Las teclas siguen la plataforma: `⌘K` en Mac, `Ctrl+K` en el resto. La raíz es un `<span>` (`data-slot="hint"`) con
`ref` y cualquier prop de span.

### ShortcutBadge

```tsx
import { ShortcutBadge } from "lanzate-shortcuts/react";

<ShortcutBadge keys="mod+k" />;
```

Un cuadrado compacto con solo la tecla principal (`K`). Su raíz tiene `role="img"` y un nombre accesible con la
combinación completa (`Ctrl + K`, `⌘ + K` en Mac), así que un lector de pantalla no lee solo "K". Tu propio
`aria-label` o `aria-labelledby` gana como nombre; un `title` tuyo solo reemplaza el texto del hover. Props: `keys`, `size`, `variant`, `hideBelow` (por defecto
`"never"`).

### WithShortcut

```tsx
import { WithShortcut } from "lanzate-shortcuts/react";

<WithShortcut keys="mod+k" label="Search" content="label-and-keys">
  <button type="button" onClick={() => openSearch()}>
    Search
  </button>
</WithShortcut>;
```

Tu elemento va primero y la ayuda lo sigue como hermano, solo en modo `inline`. En modo `bar` y `disabled` (y con
`visible={false}`) la salida es exactamente tu elemento, sin wrapper y sin atributos.

| Prop               | Valores                                                               | Por defecto       |
| ------------------ | --------------------------------------------------------------------- | ----------------- |
| `keys`             | Un string de teclas                                                   | obligatoria       |
| `children`         | El elemento descrito                                                  | obligatoria       |
| `placement`        | `"end"`, `"top-start"`, `"top-end"`, `"bottom-start"`, `"bottom-end"` | `"end"`           |
| `wrapperClassName` | Clase del wrapper (solo en esquinas)                                  | ninguna           |
| `appearance`       | `"hint"`, `"badge"` (solo con `"end"`)                                | `"hint"`          |
| `content`, `label` | Como en `ShortcutHint` (solo con `"end"` y `appearance="hint"`)       | `"keys"`          |
| `size`, `variant`  | Como en `ShortcutHint`                                                | `"md"`, `"solid"` |
| `visible`          | `false` quita la ayuda y los atributos inyectados                     | `true`            |
| `ariaKeyShortcuts` | `false` omite `aria-keyshortcuts` y `aria-describedby`                | `true`            |
| `hideBelow`        | Como en `ShortcutHint`                                                | `"touch"`         |

No acepta props extra ni un `ref` propio: el `ref` de tu elemento se queda en tu elemento.

### ShortcutTooltip

```tsx
import { ShortcutTooltip } from "lanzate-shortcuts/react";

<ShortcutTooltip label="Save draft" keys="mod+s">
  <button type="button" onClick={() => saveDraft()}>
    Save
  </button>
</ShortcutTooltip>;
```

Los detalles están en [Tooltip](#tooltip).

### ShortcutBar

```tsx
import { ShortcutBar } from "lanzate-shortcuts/react";

<ShortcutBar label="Shortcuts" position="bottom" layout="inline" />;
```

Lista los atajos activos que tienen label, en modo `bar`. Los detalles están en [Barra contextual](#barra-contextual).

### ShortcutModeToggle, ShortcutModeCycle y ShortcutModeSelect

```tsx
import { ShortcutModeCycle, ShortcutModeSelect, ShortcutModeToggle } from "lanzate-shortcuts/react";

<ShortcutModeToggle aria-label="Shortcut hints" />
<ShortcutModeCycle />
<ShortcutModeSelect aria-label="Shortcut hints" />
```

Los detalles están en [Controles de modo](#controles-de-modo).

## Controles de modo

Tres formas de dejar que la gente elija el modo de ayuda (`bar`, `inline` o `disabled`):

```tsx
const labels = { bar: "Bar", inline: "Inline", disabled: "Off" };

// Un control segmentado: un botón por modo.
<ShortcutModeToggle aria-label="Shortcut hints" labels={labels} />

// Un botón: muestra el ícono del modo actual y pasa al siguiente con cada click.
<ShortcutModeCycle labels={{ bar: "Hints: bar", inline: "Hints: inline", disabled: "Hints: off" }} />

// Un select nativo. Los textos de las opciones son strings.
<ShortcutModeSelect aria-label="Shortcut hints" labels={labels} />
```

| Prop       | Aplica a       | Notas                                                                                                                                                                     |
| ---------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`    | los tres       | Modo controlado. Sin ella, el control lee y escribe el modo de ayuda guardado (`useHintMode`)                                                                             |
| `onChange` | los tres       | Se llama con el modo nuevo (no con el evento), controlado o no. El botón cycle la llama con el modo siguiente                                                             |
| `modes`    | los tres       | Qué modos ofrecer, en orden. Por defecto `HINT_MODES` (`bar`, `inline`, `disabled`). Los ids inválidos y repetidos se descartan; una lista vacía no renderiza nada        |
| `labels`   | los tres       | Texto por modo. Si falta una entrada, se muestra el id del modo. Toggle y cycle aceptan nodos de React; select acepta strings (un `<option>` no puede contener elementos) |
| `icons`    | solo cycle     | Reemplaza el ícono dibujado de los modos listados, por ejemplo `icons={{ bar: <MyIcon /> }}`                                                                              |
| `size`     | toggle y cycle | `"sm"` o `"md"` (por defecto). El select no tiene `size`                                                                                                                  |

Los tres:

- **Siempre se renderizan, también en `disabled`**: son lo que trae las ayudas de vuelta. Los tres quedan
  sincronizados a través del mismo modo guardado, y `onChange` se llama tanto en uso controlado como no controlado.
- No traen texto propio. El toggle y el select necesitan un nombre tuyo (`aria-label`, `aria-labelledby` o, en el
  select, un `<label>` asociado).
- Reenvían sus props extra y el `ref` a la raíz: un `div` (`role="group"`) en el toggle, un `button` en el cycle y un
  `select` en el select.

El botón cycle se nombra por lo que es ahora: su nombre accesible es `labels[mode]` (o el id del modo), dentro de una
región live oculta visualmente, así que un lector de pantalla anuncia el nombre nuevo después de cada click. Pasá tu
propio `aria-label` para reemplazarlo. El ícono en sí es `aria-hidden`.

### Armá tu propio control

`useModeControl`, el hook detrás de los tres controles, es privado. Para hacer el tuyo, usá los públicos
`useHintMode` y `HINT_MODES`:

```tsx
import { HINT_MODES } from "lanzate-shortcuts";
import { useHintMode } from "lanzate-shortcuts/react";

function MyModePicker() {
  const [mode, setMode] = useHintMode();
  return (
    <div role="group" aria-label="Shortcut hints">
      {HINT_MODES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === mode}
          onClick={() => setMode(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
```

Un menú popover para elegir el modo está previsto para 0.2.

## Ubicación en `WithShortcut`

- **`placement="end"` (por defecto)**: la ayuda es un hermano que sigue a tu elemento en el flujo. No hay wrapper,
  así que en modo `bar` y `disabled` no queda nada de la librería en el DOM.
- **Una esquina** (`"top-start"`, `"top-end"`, `"bottom-start"`, `"bottom-end"`): un badge de una sola tecla se
  superpone a esa esquina de tu elemento (lógico: `start` y `end` se invierten en derecha a izquierda). `appearance`
  y `content` se ignoran. Una esquina necesita una caja posicionada, así que tu elemento y el badge quedan dentro de
  un `<span data-slot="with-shortcut" class="ls-with-shortcut">`.

```tsx
<WithShortcut keys="mod+k" placement="bottom-end" wrapperClassName="my-icon-button">
  <button type="button" aria-label="Search">
    <SearchIcon />
  </button>
</WithShortcut>
```

Lo que conviene saber de las esquinas:

- **El wrapper se queda en todos los modos** (`bar`, `inline`, `disabled`, y con `visible={false}`). Ahí está inerte
  (sin ayuda, sin ARIA, sin id, con estilos de especificidad cero), pero es un rastro: "sin rastro en `disabled`" vale
  solo para `placement="end"`. Mantener el wrapper es lo que conserva el nodo DOM, el estado y el foco de tu
  elemento cuando cambia el modo.
- `wrapperClassName` va en ese wrapper (es `display: inline-block` y `position: relative`). Su layout es cosa tuya.
- El badge sobresale de la esquina por `--ls-hint-corner-offset` (`-4px`), así que un ancestro con `overflow: hidden`
  lo recorta. No hay manejo de colisiones.
- Mantené `placement` estático en cada uso. Cambiar entre `end` y una esquina cambia el árbol y vuelve a montar tu
  elemento una vez.

## Tooltip

`ShortcutTooltip` es un tooltip de hover y foco de teclado para un elemento, con un título y, si pasás `keys`, el
atajo al lado.

| Prop        | Valores                                                                              | Por defecto |
| ----------- | ------------------------------------------------------------------------------------ | ----------- |
| `label`     | Texto del título (texto plano de tu app)                                             | obligatoria |
| `keys`      | String de teclas. Ausente o `""`: solo el label, sin ayuda y sin `aria-keyshortcuts` | ninguno     |
| `children`  | Un elemento de React que reenvíe sus props a su raíz                                 | obligatoria |
| `placement` | `"top"`, `"bottom"`                                                                  | `"top"`     |
| `delay`     | Milisegundos antes de abrir con el hover del puntero. Cerrar es inmediato            | `0`         |
| `size`      | `"sm"`, `"md"` (también el tamaño de la ayuda interna)                               | `"md"`      |
| `className` | Clase del span wrapper                                                               | ninguna     |

```tsx
<ShortcutTooltip label="Settings">
  <button type="button" aria-label="Settings">
    <GearIcon />
  </button>
</ShortcutTooltip>
```

Comportamiento:

- **Se muestra en todos los modos de ayuda** (`bar`, `inline` y `disabled`). Nunca lee el modo: si tu app no lo
  quiere, no lo renderices.
- Envuelve tu elemento en un `<span data-slot="tooltip">` posicionado, así que no acepta props extra ni `ref` (solo
  `className`).
- El hover del puntero lo abre después de `delay` ms (instantáneo por defecto). El foco de teclado
  (`:focus-visible`) lo abre al instante. Sigue abierto mientras el puntero está sobre el globo. Salir o perder el
  foco lo cierra. **Escape** lo cierra hasta el próximo hover o foco.
- Los punteros táctiles se ignoran: **en táctil solo se muestra con el foco**, y `hideBelow` no aplica.
- El globo es un elemento `role="tooltip"` y tu elemento recibe `aria-describedby`; con `keys` también recibe
  `aria-keyshortcuts`. Los valores de `aria-describedby` que ya tenía se conservan. El globo tiene el atributo
  `hidden` mientras está cerrado.
- Un globo coral con una flecha (un cuadrado de 10px girado 45 grados, del mismo color), radio de 4px y texto blanco.
  La entrada y la salida están animadas. Con `prefers-reduced-motion: reduce` queda solo un fundido.
- Es **solo CSS**: la ubicación es `top` o `bottom`, **sin manejo de colisiones y sin portal**. Cerca del borde del
  viewport puede desbordar, y dentro de un ancestro con `overflow: hidden` puede recortarse. Dejá espacio, o usá otra
  ubicación.
- **Si tu app ya tiene un tooltip completo**, quedate con ese y poné un `ShortcutHint` suelto dentro de su
  contenido. Un hint suelto funciona en todos los modos.

El aspecto y el movimiento son las 26 variables `--ls-tooltip-*` de [Variables CSS](#variables-css). Para apagar la
animación, poné las duraciones en `0ms` y el recorrido en `0px`:

```css
:root {
  --ls-tooltip-enter-duration: 0ms;
  --ls-tooltip-exit-duration: 0ms;
  --ls-tooltip-fade-in-duration: 0ms;
  --ls-tooltip-fade-out-duration: 0ms;
  --ls-tooltip-travel: 0px;
}
```

## Barra contextual

`ShortcutBar` lista los atajos activos que tienen `label` (las entradas sin label se omiten), con el scope más nuevo
primero. Se renderiza solo en modo `bar`, y no renderiza nada cuando no hay nada que listar. El encabezado sale de la
prop `label` (omitila: sin encabezado) y el texto de cada entrada de `registry.getLabel`, así que `resolveLabel`
aplica.

| Prop        | Valores                                                  | Por defecto              |
| ----------- | -------------------------------------------------------- | ------------------------ |
| `label`     | Encabezado (cualquier nodo de React)                     | ninguno                  |
| `scopes`    | Solo las entradas de estos scopes                        | todos los atajos activos |
| `position`  | `"bottom"`, `"bottom-start"`, `"bottom-end"`, `"static"` | `"bottom"`               |
| `layout`    | `"inline"`, `"stacked"`                                  | `"inline"`               |
| `tone`      | `"subtle"`, `"normal"`                                   | `"subtle"`               |
| `size`      | `"sm"`, `"md"`                                           | `"md"`                   |
| `hideBelow` | `"never"`, `"touch"`, `"sm"`, `"md"`, `"lg"`             | `"touch"`                |

Su raíz es un `div` con `role="group"` y tus props extra. Usá `aria-label` o `aria-labelledby` para nombrarlo (por
defecto lo nombra el encabezado `label`).

**Posición.** `bottom` es fija abajo y centrada, `bottom-start` y `bottom-end` son fijas en las esquinas de abajo
(lógicas: se invierten en derecha a izquierda), y `static` no aplica ningún posicionamiento (flujo normal, la ubicás
vos). La ubicación es CSS plano de especificidad cero, con `data-position` como selector, así que una clase tuya la
reemplaza sin `!important`:

```css
.my-bar {
  inset-block: 1rem auto; /* llevarla arriba */
}
```

O usá `position="static"` y tu propio layout. La distancia y la capa son `--ls-bar-offset` y `--ls-bar-z`.

**Layout.** `inline` pone label y teclas en una fila. `stacked` pone la tecla arriba de su label. La barra `stacked`
se parte en varias filas en anchos angostos, y el punto separador puede quedar al comienzo de una fila. Las teclas
de la barra `stacked` tienen su propio tamaño (`--ls-bar-key-height`), así que `size="sm"` no las cambia.

**Tono.** El valor por defecto, `tone="subtle"`, es el aspecto atenuado de la marca (el encabezado y, en la distribución
`stacked`, las teclas y los labels se dibujan con alfa reducido). Es una **excepción documentada a la regla de contraste de 4.5:1**, y
las relaciones contra la página son:

| Parte            | Claro  | Oscuro |
| ---------------- | ------ | ------ |
| Encabezado       | 2.22:1 | 3.28:1 |
| Teclas (stacked) | 1.91:1 | 2.63:1 |
| Labels apilados  | 1.56:1 | 1.88:1 |

`tone="normal"` los dibuja a todos con el color muted completo, sin atenuar, y cumple 4.5:1 (4.60:1 en claro, 7.19:1 en
oscuro). Usalo cuando el contraste importe más que el aspecto atenuado. Cualquier variable `--ls-bar-*` se puede
seguir reemplazando por separado.

`hideBelow` vale `"touch"` por defecto: la barra se oculta en dispositivos con puntero grueso y sin hover (ver
[dispositivos táctiles](#dispositivos-táctiles)).

## Accesibilidad

- Las teclas son elementos `<kbd>` semánticos. El separador de teclas es `aria-hidden`.
- `WithShortcut` y `ShortcutTooltip` ponen `aria-keyshortcuts` en tu elemento (`Control+K` en Windows y Linux,
  `Meta+K` en Mac) y un `aria-describedby` que apunta a la ayuda o al globo. Un valor de `aria-describedby` que ya
  existía se conserva y se le agrega el id; un `aria-keyshortcuts` existente nunca se pisa. El atajo nunca forma
  parte del nombre accesible, solo de la descripción.
- **Los componentes propios tienen que reenviar las props** para recibir esos atributos. El componente las recibe
  como props, así que tiene que pasar las props desconocidas (`...rest`) a su elemento raíz. Un componente propio que
  las descarta se queda solo con la ayuda visible. Un `<button>` o `<a>` común siempre funciona.
- Un `<select>` con foco cuenta como un campo de entrada, así que un atajo registrado sin `enableInInputs` no dispara
  mientras un `ShortcutModeSelect` tiene el foco (ver "Escritura y foco" en la API del core).
- Los efectos solo de hover usan `@media (hover: hover)`, y los estilos se adaptan a colores forzados,
  `prefers-contrast: more` y `prefers-reduced-motion`.

## Temas

Headless primero: cada componente define `data-slot` y clases `ls-*`, y el aspecto por defecto es un conjunto de
variables `--ls-*`. Reemplazá una variable en cualquier parte de la cascada, o escribí tus reglas contra `data-slot`.

### Variables CSS

`theme.css` está **generado** a partir de `tokens/tokens.json` (Style Dictionary), así que no lo edites a mano. Estas
son las 111 variables, agrupadas por componente, con el valor claro por defecto y el valor oscuro. Los valores
oscuros se aplican con las señales del [modo oscuro](#modo-oscuro); "igual" significa que la variable no cambia.

#### Base y color

| Variable             | Claro (por defecto)                                          | Oscuro                       |
| -------------------- | ------------------------------------------------------------ | ---------------------------- |
| `--ls-font-mono`     | `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace` | igual                        |
| `--ls-font-sans`     | `system-ui, sans-serif`                                      | igual                        |
| `--ls-font-size-sm`  | `0.625rem`                                                   | igual                        |
| `--ls-font-size-md`  | `0.6875rem`                                                  | igual                        |
| `--ls-radius`        | `0.25rem`                                                    | igual                        |
| `--ls-radius-sm`     | `0.125rem`                                                   | igual                        |
| `--ls-color-surface` | `oklch(1 0 0)`                                               | `oklch(0.20 0.006 56.043)`   |
| `--ls-color-text`    | `oklch(0.15 0.004 49.25)`                                    | `oklch(0.985 0.001 106.423)` |
| `--ls-color-muted`   | `oklch(0.54 0.013 58.071)`                                   | `oklch(0.70 0.01 56.259)`    |
| `--ls-color-border`  | `oklch(0.90 0.01 80)`                                        | `oklch(1 0 0 / 10%)`         |
| `--ls-color-accent`  | `oklch(0.68 0.18 35)`                                        | `oklch(0.70 0.18 35)`        |
| `--ls-color-focus`   | `oklch(0.68 0.18 35)`                                        | `oklch(0.70 0.18 35)`        |
| `--ls-color-danger`  | `oklch(0.577 0.245 27.325)`                                  | `oklch(0.704 0.191 22.216)`  |

#### Teclas (ShortcutHint, ShortcutBadge)

| Variable                  | Claro (por defecto)              | Oscuro                          |
| ------------------------- | -------------------------------- | ------------------------------- |
| `--ls-key-bg`             | `oklch(0.96 0.01 80)`            | `oklch(0.25 0.007 34.298)`      |
| `--ls-key-fg`             | `oklch(0.15 0.004 49.25)`        | `oklch(0.985 0.001 106.423)`    |
| `--ls-key-border`         | `oklch(0.90 0.01 80 / 50%)`      | `oklch(1 0 0 / 5%)`             |
| `--ls-key-outline-border` | `oklch(0.90 0.01 80 / 70%)`      | `oklch(1 0 0 / 7%)`             |
| `--ls-key-outline-bg`     | `transparent`                    | igual                           |
| `--ls-key-sep-color`      | `oklch(0.55 0.013 58.071 / 50%)` | `oklch(0.70 0.01 56.259 / 50%)` |
| `--ls-key-radius`         | `0.25rem`                        | igual                           |
| `--ls-key-gap`            | `0.125rem`                       | igual                           |
| `--ls-key-height-sm`      | `1.25rem`                        | igual                           |
| `--ls-key-height-md`      | `1.5rem`                         | igual                           |
| `--ls-key-padding-x-sm`   | `0.375rem`                       | igual                           |
| `--ls-key-padding-x-md`   | `0.5rem`                         | igual                           |
| `--ls-key-font-size-sm`   | `0.6875rem`                      | igual                           |
| `--ls-key-font-size-md`   | `0.75rem`                        | igual                           |

#### Hint y badge

| Variable                  | Claro (por defecto)                                               | Oscuro                          |
| ------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| `--ls-hint-gap`           | `0.375rem`                                                        | igual                           |
| `--ls-hint-offset`        | `0.5rem`                                                          | igual                           |
| `--ls-hint-corner-offset` | `-0.25rem`                                                        | igual                           |
| `--ls-badge-size`         | `1rem`                                                            | igual                           |
| `--ls-badge-radius`       | `0.375rem`                                                        | igual                           |
| `--ls-badge-shadow`       | `0 1px 3px oklch(0 0 0 / 10%), 0 1px 2px -1px oklch(0 0 0 / 10%)` | igual                           |
| `--ls-badge-bg`           | `oklch(95.162% 0.0244 83.39 / 90%)`                               | `oklch(0.15 0.004 49.25 / 90%)` |
| `--ls-badge-border`       | `oklch(0.90 0.01 80 / 60%)`                                       | `oklch(1 0 0 / 6%)`             |

#### ShortcutBar

| Variable                               | Claro (por defecto)                                                    | Oscuro                          |
| -------------------------------------- | ---------------------------------------------------------------------- | ------------------------------- |
| `--ls-bar-bg`                          | `oklch(95.162% 0.0244 83.39 / 70%)`                                    | `oklch(0.15 0.004 49.25 / 70%)` |
| `--ls-bar-fg`                          | `oklch(0.15 0.004 49.25)`                                              | `oklch(0.985 0.001 106.423)`    |
| `--ls-bar-border`                      | `oklch(0.90 0.01 80)`                                                  | `oklch(1 0 0 / 10%)`            |
| `--ls-bar-frame-border`                | `oklch(0.90 0.01 80 / 40%)`                                            | `oklch(1 0 0 / 4%)`             |
| `--ls-bar-label-fg`                    | `oklch(0.55 0.013 58.071 / 60%)`                                       | `oklch(0.70 0.01 56.259 / 60%)` |
| `--ls-bar-separator-color`             | `oklch(0.90 0.01 80 / 60%)`                                            | `oklch(1 0 0 / 6%)`             |
| `--ls-bar-inline-separator-color`      | `oklch(0.90 0.01 80 / 35%)`                                            | `oklch(1 0 0 / 3.5%)`           |
| `--ls-bar-key-fg`                      | `oklch(0.55 0.013 58.071 / 50%)`                                       | `oklch(0.70 0.01 56.259 / 50%)` |
| `--ls-bar-key-border`                  | `oklch(0.90 0.01 80 / 30%)`                                            | `oklch(1 0 0 / 3%)`             |
| `--ls-bar-key-sep-color`               | `oklch(0.55 0.013 58.071 / 30%)`                                       | `oklch(0.70 0.01 56.259 / 30%)` |
| `--ls-bar-blur`                        | `blur(12px)`                                                           | igual                           |
| `--ls-bar-shadow`                      | `0 4px 6px -1px oklch(0 0 0 / 10%), 0 2px 4px -2px oklch(0 0 0 / 10%)` | igual                           |
| `--ls-bar-separator`                   | `"\00b7"`                                                              | igual                           |
| `--ls-bar-padding`                     | `0.5rem 1rem`                                                          | igual                           |
| `--ls-bar-radius`                      | `9999px`                                                               | igual                           |
| `--ls-bar-offset`                      | `1rem`                                                                 | igual                           |
| `--ls-bar-label-gap`                   | `0.75rem`                                                              | igual                           |
| `--ls-bar-separator-gap`               | `0.625rem`                                                             | igual                           |
| `--ls-bar-entry-font-size`             | `0.75rem`                                                              | igual                           |
| `--ls-bar-stack-item-gap`              | `1.1875rem`                                                            | igual                           |
| `--ls-bar-stack-label-font-size`       | `0.5625rem`                                                            | igual                           |
| `--ls-bar-stack-label-max-inline-size` | `5rem`                                                                 | igual                           |
| `--ls-bar-key-height`                  | `1rem`                                                                 | igual                           |
| `--ls-bar-key-padding-x`               | `0.25rem`                                                              | igual                           |
| `--ls-bar-label-letter-spacing`        | `0.025em`                                                              | igual                           |
| `--ls-bar-stack-gap`                   | `0.125rem`                                                             | igual                           |
| `--ls-bar-label-opacity`               | `0.35`                                                                 | igual                           |
| `--ls-bar-z`                           | `50`                                                                   | igual                           |

#### Controles de modo (toggle, y el aspecto compartido de cycle y select)

| Variable                          | Claro (por defecto)   | Oscuro                     |
| --------------------------------- | --------------------- | -------------------------- |
| `--ls-toggle-bg`                  | `oklch(0.96 0.01 80)` | `oklch(0.25 0.007 34.298)` |
| `--ls-toggle-active-bg`           | `oklch(0.68 0.18 35)` | `oklch(0.70 0.18 35)`      |
| `--ls-toggle-active-fg`           | `oklch(1 0 0)`        | igual                      |
| `--ls-toggle-radius`              | `0`                   | igual                      |
| `--ls-toggle-option-radius`       | `0`                   | igual                      |
| `--ls-toggle-gap`                 | `0.25rem`             | igual                      |
| `--ls-toggle-padding`             | `0.25rem`             | igual                      |
| `--ls-toggle-border-width`        | `1px`                 | igual                      |
| `--ls-toggle-mark-size`           | `0.375rem`            | igual                      |
| `--ls-toggle-option-padding-x`    | `0.625rem`            | igual                      |
| `--ls-toggle-option-padding-y`    | `0.375rem`            | igual                      |
| `--ls-toggle-option-padding-x-sm` | `0.5rem`              | igual                      |
| `--ls-toggle-option-padding-y-sm` | `0.25rem`             | igual                      |
| `--ls-toggle-option-gap`          | `0.375rem`            | igual                      |
| `--ls-toggle-touch-size`          | `2.75rem`             | igual                      |
| `--ls-toggle-letter-spacing`      | `0.05em`              | igual                      |

#### ShortcutModeCycle e íconos

| Variable                 | Claro (por defecto)         | Oscuro                      |
| ------------------------ | --------------------------- | --------------------------- |
| `--ls-cycle-size`        | `2rem`                      | igual                       |
| `--ls-cycle-radius`      | `0.25rem`                   | igual                       |
| `--ls-cycle-disabled-fg` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--ls-icon-size-sm`      | `0.875rem`                  | igual                       |
| `--ls-icon-size-md`      | `1rem`                      | igual                       |
| `--ls-icon-stroke`       | `2px`                       | igual                       |

#### ShortcutTooltip

| Variable                           | Claro (por defecto)              | Oscuro                |
| ---------------------------------- | -------------------------------- | --------------------- |
| `--ls-tooltip-bg`                  | `oklch(0.68 0.18 35)`            | `oklch(0.70 0.18 35)` |
| `--ls-tooltip-fg`                  | `oklch(1 0 0)`                   | igual                 |
| `--ls-tooltip-radius`              | `0.25rem`                        | igual                 |
| `--ls-tooltip-padding-x`           | `0.75rem`                        | igual                 |
| `--ls-tooltip-padding-y`           | `0.375rem`                       | igual                 |
| `--ls-tooltip-font-size`           | `0.75rem`                        | igual                 |
| `--ls-tooltip-max-inline-size`     | `20rem`                          | igual                 |
| `--ls-tooltip-offset`              | `10px`                           | igual                 |
| `--ls-tooltip-arrow-size`          | `10px`                           | igual                 |
| `--ls-tooltip-arrow-inset`         | `2px`                            | igual                 |
| `--ls-tooltip-arrow-radius`        | `2px`                            | igual                 |
| `--ls-tooltip-z`                   | `150`                            | igual                 |
| `--ls-tooltip-gap`                 | `0.5rem`                         | igual                 |
| `--ls-tooltip-key-border`          | `oklch(1 0 0 / 60%)`             | igual                 |
| `--ls-tooltip-travel`              | `0.375rem`                       | igual                 |
| `--ls-tooltip-enter-duration`      | `340ms`                          | igual                 |
| `--ls-tooltip-enter-easing`        | `cubic-bezier(0.2, 0.9, 0.3, 1)` | igual                 |
| `--ls-tooltip-enter-scale-from`    | `0.92`                           | igual                 |
| `--ls-tooltip-enter-scale-peak`    | `1.03`                           | igual                 |
| `--ls-tooltip-enter-rotate-peak`   | `-3deg`                          | igual                 |
| `--ls-tooltip-enter-rotate-settle` | `2deg`                           | igual                 |
| `--ls-tooltip-enter-overshoot`     | `0.2`                            | igual                 |
| `--ls-tooltip-exit-duration`       | `130ms`                          | igual                 |
| `--ls-tooltip-exit-scale`          | `0.95`                           | igual                 |
| `--ls-tooltip-fade-in-duration`    | `120ms`                          | igual                 |
| `--ls-tooltip-fade-out-duration`   | `100ms`                          | igual                 |

El aspecto `--ls-toggle-*` (la bandeja y las opciones) lo comparten el botón cycle y el select.
`--ls-toggle-radius` y `--ls-toggle-option-radius` son un `0` pelado, válido solo en `border-radius`, así que no los
uses dentro de `calc()`. `--ls-tooltip-offset` necesita unidad (`0px`, no `0`).

### Modo oscuro

El modo claro es el de por defecto. El oscuro es explícito, así que nada cambia con el sistema operativo salvo que lo
pidas. Sin ninguna señal la página es clara, sin importar lo que prefiera el SO. Tres señales lo activan:

| Señal                                                                      | Efecto                                                                                  |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `class="dark"` en cualquier elemento                                       | Oscuro para ese elemento y todo lo que está debajo (la convención de Tailwind y shadcn) |
| `data-ls-color-scheme="dark"` en cualquier elemento                        | Lo mismo, explícito                                                                     |
| `data-ls-color-scheme="auto"` en cualquier elemento (normalmente `<html>`) | Sigue a `prefers-color-scheme`                                                          |

`data-ls-color-scheme="light"` devuelve los valores claros, así que una sección clara puede estar dentro de una
oscura. Todas se pueden anidar. En un mismo elemento la precedencia es: un `data-ls-color-scheme` explícito (`light` o
`dark`), después `.dark`, después `auto`. En elementos distintos gana el más cercano, como con cualquier propiedad
personalizada heredada. Cada bloque también define `color-scheme`.

```html
<html data-ls-color-scheme="auto"></html>
```

### Excepción de contraste de la marca

El texto blanco sobre el acento coral (el tooltip y la opción seleccionada del toggle) es una excepción de marca
documentada a la regla de 4.5:1: **3.11:1 en claro y 2.88:1 en oscuro**. Los pares son las variables
`--ls-tooltip-fg` / `--ls-tooltip-bg` y `--ls-toggle-active-fg` / `--ls-toggle-active-bg`, así que podés cambiar
cualquiera de los dos lados. El `tone="subtle"` atenuado de la barra es la otra excepción (ver
[Barra contextual](#barra-contextual)). Todos los demás pares de texto se prueban a 4.5:1 o más.

### Íconos

Los tres íconos del botón cycle (un teclado para `bar`, un ojo para `inline` y un teclado tachado para `disabled`)
son SVG inline chicos, dibujados para esta librería. Son `aria-hidden`; su tamaño y trazo son `--ls-icon-size-sm`,
`--ls-icon-size-md` y `--ls-icon-stroke`. Reemplazá cualquiera con la prop `icons`.

## Notas de comportamiento

### Dispositivos táctiles

`hideBelow="touch"` no es un ancho: coincide con `(hover: none) and (pointer: coarse)`, un dispositivo con puntero
grueso y sin hover, como un teléfono o una tablet. `"sm"`, `"md"` y `"lg"` ocultan por debajo de 640, 768 y 1024 px.
Es CSS puro (el elemento está en el DOM, con `display: none`), así que no hay diferencia de hidratación.

**Límite conocido:** una tablet con teclado Bluetooth y sin mouse puede seguir informando un puntero grueso, y las
ayudas quedan ocultas. Poné `hideBelow="never"` en `WithShortcut` y `ShortcutBar` para mostrarlas. Detectar la
primera pulsación física de tecla para mostrarlas automáticamente está previsto para 0.2.

### Texto e i18n

La librería no trae texto propio ni idioma propio. El texto entra por props:

- el `label` de la barra (el encabezado);
- `labels` en el toggle, el botón cycle y el select (cuando un modo no tiene entrada, se muestra el id del modo);
- `label` en `ShortcutTooltip`, `ShortcutHint` y `WithShortcut`;
- los labels de las entradas que lista la barra, que salen de la opción `label` de `useShortcut` y se leen con
  `registry.getLabel`, que aplica el `resolveLabel` opcional de tu registro:

```tsx
const registry = createShortcutRegistry({ resolveLabel: (label) => translate(label) });
```

### Salto de layout

Los modos de ayuda son seguros para SSR y para la hidratación: el primer render siempre usa el modo por defecto
(`bar`), y el modo guardado se lee después de montar. Entonces, para alguien cuyo modo guardado es `inline`, las
ayudas de `WithShortcut` aparecen después de hidratar y mueven a los vecinos de tu elemento. Para evitarlo, definí
como modo por defecto de tu registro el que usa la mayoría, así el primer render ya coincide (la elección guardada
igual lo reemplaza después de montar). Pasá ese registro a `ShortcutProvider`:

```tsx
const registry = createShortcutRegistry({ hintMode: { defaultMode: "inline" } });
```

### Hijos de bloque

`WithShortcut` con `placement="end"` pone la ayuda después de tu elemento, como hermano. Un elemento de bloque (un
botón de ancho completo) empuja la ayuda a la línea siguiente. Envolvé el par en tu propia fila flex para mantenerlos
lado a lado:

```tsx
<div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
  <WithShortcut keys="mod+k">
    <button type="button" style={{ flex: 1 }}>
      Search
    </button>
  </WithShortcut>
</div>
```

## Límites conocidos

- **La barra fija no usa portal.** Un ancestro con `transform`, `filter` o `perspective` pasa a ser el bloque
  contenedor de `position: fixed`, así que la barra se ancla a ese ancestro y no al viewport. Renderizá la barra
  fuera de un ancestro así, o usá `position="static"`.
- **El tooltip no maneja colisiones y no usa portal.** Puede desbordar cerca del borde del viewport y recortarse por
  un ancestro con `overflow: hidden`. Los badges de esquina de `WithShortcut` se pueden recortar de la misma forma.
- Una tablet con teclado Bluetooth y sin mouse puede quedar oculta con `hideBelow="touch"` (ver
  [dispositivos táctiles](#dispositivos-táctiles)).
- Las secuencias de teclas (`"g i"`) todavía no se soportan.

## Pendiente

No está en 0.1.0. La mayoría son candidatos aditivos para 0.2:

- Un diálogo de ayuda.
- Salidas de tokens para SCSS, Tailwind v4 `@theme` y TypeScript, y los temas `minimal` y `shadcn`.
- Un motor de tooltip completo: manejo de colisiones, flip, portal, una prop `open` controlada, contenido rico y una opción que respete el modo.
- Detectar la primera pulsación física de tecla para mostrar las ayudas en dispositivos táctiles.
- Un menú popover para elegir el modo (0.2), un `useModeControl` público y un `size` para `ShortcutModeSelect`.
- Una prop `platform` en los componentes.
- `max`, `filter` e `includeUnlabeled` en la barra, y `position="top"`.
- Más valores de `placement` (`top`, `start`), esquinas ancladas sin wrapper y un wrapper con props extra.
- Navegación con flechas (roving tabindex) en la barra y el toggle.
- El sitio de demo y los GIFs (fase 4), y adaptadores para Vue o Svelte.

## Tamaños del bundle

Medidos en un build de producción de esta rama (bytes, `gzip -9`). `dist/core/index.js` pesa lo mismo que antes de los
componentes visuales; la entrada de React creció por los ocho componentes, y las dos hojas de estilo son archivos
nuevos que importás solo si querés el aspecto por defecto.

| Archivo               | Crudo | Gzip  | Antes (crudo / gzip) |
| --------------------- | ----- | ----- | -------------------- |
| `dist/core/index.js`  | 30169 | 8100  | 30169 / 8100         |
| `dist/react/index.js` | 54532 | 13591 | 32160 / 8624         |
| `dist/theme.css`      | 9839  | 1565  | nuevo                |
| `dist/styles.css`     | 25196 | 5248  | nuevo                |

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
- `label` es texto plano opcional. La barra y los componentes de ayuda lo leen del registro (el diálogo de ayuda, más
  adelante, también); la librería no trae idioma propio. `resolveLabel` puede traducirlo (ver más abajo).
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

- Hooks y provider: `ShortcutProvider`, `useShortcutRegistry`, `useShortcut`, `useShortcutScope`, `useShortcuts`,
  `useHintMode`, `usePlatform`.
- Componentes: `ShortcutHint`, `ShortcutBadge`, `WithShortcut`, `ShortcutTooltip`, `ShortcutBar`,
  `ShortcutModeToggle`, `ShortcutModeCycle`, `ShortcutModeSelect`.
- Tipos: `ShortcutProviderProps`, `UseShortcutScopeOptions`, `UseShortcutsOptions`, `UseHintModeResult`,
  `ShortcutHintProps`, `ShortcutBadgeProps`, `WithShortcutProps`, `ShortcutTooltipProps`, `ShortcutBarProps`,
  `ShortcutModeToggleProps`, `ShortcutModeCycleProps`, `ShortcutModeSelectProps`, `HintContent`, `HintSize`,
  `HintVariant`, `HintHideBelow`, `WithShortcutPlacement`, `ShortcutTooltipPlacement`, `ShortcutBarPosition`,
  `ShortcutBarLayout`, `ShortcutBarTone`, `ShortcutModeIcons`.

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
