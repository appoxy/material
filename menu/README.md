# Menu

Menus display a list of choices on a temporary surface. They appear when users interact with a button, action, or other control.

Supports both the Material 3 **Baseline Menu** specification and the updated **Material 3 Expressive Vertical Menu** specification.

## Import

```js
import 'material/menu/menu.js'
import 'material/menu/menu-item.js'
import 'material/menu/sub-menu.js'
```

## Basic Usage

Place any button or control inside `<md-menu>` with `slot="trigger"` for declarative, accessible menus with zero JavaScript, zero IDs, and zero wrapper elements. `<md-menu>` automatically anchors to the trigger (including across shadow roots), toggles on click, manages `aria-haspopup="menu"` and `aria-expanded`, and supports `ArrowDown`, `ArrowUp`, and `Escape` keyboard interactions.

```html
<md-menu>
  <md-button slot="trigger">Open Menu</md-button>

  <md-menu-item href="/profile">
    <div slot="headline">Profile</div>
    <md-icon slot="start">person</md-icon>
  </md-menu-item>
  <md-menu-item href="/orgs" selected>
    <div slot="headline">My Organizations</div>
    <md-icon slot="start">storefront</md-icon>
  </md-menu-item>
  <md-divider></md-divider>
  <md-menu-item disabled>
    <div slot="headline">Sign out</div>
    <md-icon slot="start">logout</md-icon>
  </md-menu-item>
</md-menu>
```

### External Anchor (`anchor` / `.anchorElement`)

When the trigger lives outside `<md-menu>`, link them by ID with `anchor` (in the same root node) or set `.anchorElement` programmatically:

```html
<div style="position: relative;">
  <md-button id="anchor" onclick="document.getElementById('menu').show()">Open Menu</md-button>

  <md-menu id="menu" anchor="anchor">
    <md-menu-item href="/profile">
      <div slot="headline">Profile</div>
      <md-icon slot="start">person</md-icon>
    </md-menu-item>
    <md-menu-item href="/orgs" selected>
      <div slot="headline">My Organizations</div>
      <md-icon slot="start">storefront</md-icon>
    </md-menu-item>
  </md-menu>
</div>
```

```javascript
// Programmatic control:
const menu = document.querySelector('md-menu')
menu.show()
menu.close()
```

---

## Variants

### Expressive Vertical Menu (Default)

The modern Material 3 Expressive vertical menu is enabled by default:

- **Item height**: 48px
- **Horizontal padding**: 12px
- **Element gap**: 8px
- **Container corner radius**: 16px (`md.sys.shape.corner.large`)
- **Item corner radius**: Inset pill with 12px outer corners (`md.sys.shape.corner.medium`) and 4px inner corners
- **Icon size**: 20px (`md.comp.menus.item.leading/trailing-icon-size`)
- **Selection style**: Inset 12px rounded pill
- **Shape morphing**: Smooth corner radius and background transitions on hover and focus

```html
<!-- Standard style (surface-container-low, default) -->
<md-menu>
  <md-button slot="trigger">Standard Menu</md-button>
  <md-menu-item>
    <div slot="headline">Dashboard</div>
    <md-icon slot="start">dashboard</md-icon>
  </md-menu-item>
  <md-menu-item selected>
    <div slot="headline">Analytics</div>
    <md-icon slot="start">analytics</md-icon>
  </md-menu-item>
</md-menu>

<!-- Vibrant style (tertiary-container with tertiary highlight) -->
<md-menu color-style="vibrant">
  <md-button slot="trigger">Vibrant Menu</md-button>
  <md-menu-item selected>
    <div slot="headline">Favorites</div>
    <md-icon slot="start">favorite</md-icon>
  </md-menu-item>
  <md-menu-item>
    <div slot="headline">Recents</div>
    <md-icon slot="start">schedule</md-icon>
  </md-menu-item>
</md-menu>
```

### Baseline Menu (`variant="baseline"` or `baseline`)

The classic Material 3 baseline menu variant:

- **Item height**: 48px
- **Horizontal padding**: 12px
- **Element gap**: 12px
- **Container corner radius**: 4px (`md.sys.shape.corner.extra-small`)
- **Typography**: `md.sys.typescale.label-large` (14px, 500 weight, 20px line-height)
- **Selection style**: Full-width edge-to-edge container highlight

```html
<md-menu anchor="anchor-id" variant="baseline">
  <md-menu-item>
    <div slot="headline">Option 1</div>
  </md-menu-item>
  <md-menu-item selected>
    <div slot="headline">Option 2</div>
  </md-menu-item>
</md-menu>
```

---

## Submenus (`<md-sub-menu>`)

Submenus open next to their parent item without overlapping it. Submenus automatically inherit the parent menu's variant (vertical or baseline) and color style. Add `has-overflow` to the parent `<md-menu>` when embedding submenus:

```html
<md-menu id="parent-menu" anchor="anchor-btn" has-overflow>
  <md-menu-item>
    <div slot="headline">Copy</div>
    <md-icon slot="start">content_copy</md-icon>
  </md-menu-item>
  <md-sub-menu>
    <md-menu-item slot="item">
      <div slot="headline">Share</div>
      <md-icon slot="start">share</md-icon>
      <md-icon slot="end">arrow_right</md-icon>
    </md-menu-item>
    <md-menu slot="menu">
      <md-menu-item>
        <div slot="headline">Email</div>
        <md-icon slot="start">mail</md-icon>
      </md-menu-item>
      <md-menu-item selected>
        <div slot="headline">Link</div>
        <md-icon slot="start">link</md-icon>
      </md-menu-item>
    </md-menu>
  </md-sub-menu>
</md-menu>
```

---

## Single-Select & Multi-Select Menus

Menus support built-in single-select (`selection="single"`) and multi-select (`selection="multi"` or boolean `multiselect`) modes following [Material Design 3 Menu Guidelines](https://m3.material.io/components/menus/guidelines):

- **`selection="single"`**: Exclusive radio selection (`role="menuitemradio"`, `aria-checked`). Selecting an item deselects siblings and closes the menu.
- **`selection="multi"` / `multiselect`**: Multi-select (`role="menuitemcheckbox"`, `aria-checked`). Stays open while toggling items via click, Space, or Enter until dismissed via Escape or outside click.
- **Visual cues**: Automatically renders an aligned leading checkmark (or trailing checkmark when a leading icon is slotted), or synchronizes slotted `<md-checkbox>` / `<md-radio>` controls. Set `no-checkmark` to suppress the automatic checkmark.
- **API**: Read/write `.value` (`string` in single mode, `string[]` in multi mode), inspect `.selectedItems`, call `.selectAll()` / `.clearSelection()`, and listen to the `change` event (`detail: { item, selected, selectedItems, value }`).

```html
<!-- Multi-select menu -->
<md-menu id="filter-menu" anchor="filter-btn" selection="multi">
  <md-menu-item value="vegan" selected>
    <div slot="headline">Vegan</div>
  </md-menu-item>
  <md-menu-item value="gf">
    <div slot="headline">Gluten-free</div>
  </md-menu-item>
  <md-menu-item value="nut-free">
    <div slot="headline">Nut-free</div>
  </md-menu-item>
</md-menu>

<!-- Single-select menu -->
<md-menu id="sort-menu" anchor="sort-btn" selection="single">
  <md-menu-item value="newest" selected>
    <div slot="headline">Newest</div>
  </md-menu-item>
  <md-menu-item value="popular">
    <div slot="headline">Most popular</div>
  </md-menu-item>
</md-menu>
```

---

## Properties

### `<md-menu>`

| Property            | Attribute            | Type      | Default         | Description                                                                                |
| :------------------ | :------------------- | :-------- | :-------------- | :----------------------------------------------------------------------------------------- |
| `anchor`            | `anchor`             | `string`  | `''`            | ID of the element in the same root node to align to. Optional when using `slot="trigger"`. |
| `open`              | `open`               | `boolean` | `false`         | Whether the menu is currently visible.                                                     |
| `quick`             | `quick`              | `boolean` | `false`         | Skips open and close transitions when `true`.                                              |
| `hasOverflow`       | `has-overflow`       | `boolean` | `false`         | Allows submenu content to overflow the menu container.                                     |
| `positioning`       | `positioning`        | `string`  | `'popover'`     | Positioning strategy (`'popover'`, `'absolute'`, `'fixed'`, `'document'`).                 |
| `variant`           | `variant`            | `string`  | `'vertical'`    | Design variant: `'vertical'` (default, Expressive) or `'baseline'`.                        |
| `vertical`          | `vertical`           | `boolean` | `false`         | Shorthand boolean attribute for `variant="vertical"`.                                      |
| `baseline`          | `baseline`           | `boolean` | `false`         | Shorthand boolean attribute for `variant="baseline"`.                                      |
| `colorStyle`        | `color-style`        | `string`  | `'standard'`    | Vertical color mapping: `'standard'` or `'vibrant'`.                                       |
| `vibrant`           | `vibrant`            | `boolean` | `false`         | Shorthand boolean attribute for `color-style="vibrant"`.                                   |
| `selection`         | `selection`          | `string`  | `''`            | Selection mode: `''` (action menu), `'single'`, or `'multi'` (`'multiple'`).               |
| `multiselect`       | `multiselect`        | `boolean` | `false`         | Shorthand boolean attribute for `selection="multi"`.                                       |
| `selectionRequired` | `selection-required` | `boolean` | `false`         | Prevents deselecting the last remaining selected item in multi-select mode.                |
| `noCheckmark`       | `no-checkmark`       | `boolean` | `false`         | Suppresses automatic checkmark indicators on selectable items.                             |
| `anchorCorner`      | `anchor-corner`      | `string`  | `'end-start'`   | Corner of the anchor element to align to.                                                  |
| `menuCorner`        | `menu-corner`        | `string`  | `'start-start'` | Corner of the menu surface to align with anchor corner.                                    |
| `xOffset`           | `x-offset`           | `number`  | `0`             | Horizontal pixel offset from anchor corner.                                                |
| `yOffset`           | `y-offset`           | `number`  | `0`             | Vertical pixel offset from anchor corner.                                                  |

### `<md-menu-item>`

| Property      | Attribute      | Type      | Default      | Description                                                                                            |
| :------------ | :------------- | :-------- | :----------- | :----------------------------------------------------------------------------------------------------- |
| `disabled`    | `disabled`     | `boolean` | `false`      | Disables interaction and dims opacity.                                                                 |
| `selected`    | `selected`     | `boolean` | `false`      | Highlights the item as active/selected.                                                                |
| `value`       | `value`        | `string`  | `''`         | Machine value used by `<md-menu>` `.value` getter/setter.                                              |
| `href`        | `href`         | `string`  | `''`         | URL link when acting as an anchor.                                                                     |
| `target`      | `target`       | `string`  | `''`         | Target window/frame for anchor navigation.                                                             |
| `keepOpen`    | `keep-open`    | `boolean` | `false`      | Prevents closing the parent menu on item selection.                                                    |
| `noCheckmark` | `no-checkmark` | `boolean` | `false`      | Suppresses the automatic checkmark indicator when checkable.                                           |
| `type`        | `type`         | `string`  | `'menuitem'` | ARIA role: `'menuitem'`, `'menuitemcheckbox'`, `'menuitemradio'`, `'option'`, `'button'`, or `'link'`. |

---

## Slots

### `<md-menu>`

| Slot        | Description                                                                                                       |
| :---------- | :---------------------------------------------------------------------------------------------------------------- |
| `trigger`   | Trigger control (e.g. `<md-button>` or `<md-icon-button>`) that anchors and toggles the menu with automatic ARIA. |
| `(default)` | Menu items (`<md-menu-item>`), submenus (`<md-sub-menu>`), and dividers (`<md-divider>`).                         |

### `<md-menu-item>`

| Slot                       | Description                                                          |
| :------------------------- | :------------------------------------------------------------------- |
| `headline`                 | Primary label text.                                                  |
| `supporting-text`          | Secondary supporting text underneath the headline.                   |
| `trailing-supporting-text` | Shortcut or status indicator text placed at the end.                 |
| `start`                    | Leading element, typically an `<md-icon>`, avatar, or checkbox.      |
| `end`                      | Trailing element, typically an `<md-icon>` (e.g. submenu indicator). |

---

## CSS Custom Properties

| Custom Property                            | Default                                                             | Description                                  |
| :----------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------- |
| `--md-menu-container-shape`                | `4px` (baseline) / `16px` (vertical)                                | Menu surface corner radius                   |
| `--md-menu-container-color`                | `surface-container` (baseline) / `surface-container-low` (vertical) | Background color of menu container           |
| `--md-menu-container-max-width`            | `280px`                                                             | Maximum container width                      |
| `--md-menu-item-one-line-container-height` | `48px`                                                              | Height of a single-line menu item            |
| `--md-menu-item-leading-space`             | `12px`                                                              | Left/leading padding inside menu item        |
| `--md-menu-item-trailing-space`            | `12px`                                                              | Right/trailing padding inside menu item      |
| `--md-menu-item-between-space`             | `8px`                                                               | Spacing between icons and text inside item   |
| `--md-menu-item-icon-size`                 | `20px`                                                              | Sizing of slotted leading and trailing icons |
| `--md-menu-item-selected-container-color`  | `secondary-container` (baseline/standard) / `tertiary` (vibrant)    | Background color of selected item            |
| `--md-menu-item-selected-label-text-color` | `on-secondary-container` / `on-tertiary` (vibrant)                  | Label color of selected item                 |
