# List

[Material Design 3 Lists](https://m3.material.io/components/lists/overview).

Lists are continuous, vertical indexes of text and images.

## Import

```js
import 'material/list/list.js'
import 'material/list/list-item.js'
```

## Usage

```html
<md-list>
  <!-- Basic item -->
  <md-list-item type="button">
    <div slot="headline">One-line item</div>
  </md-list-item>

  <!-- Item with leading icon -->
  <md-list-item type="button">
    <md-icon slot="start">star</md-icon>
    <div slot="headline">Item with start icon</div>
  </md-list-item>

  <!-- Two-line item with avatar and trailing icon -->
  <md-list-item type="button">
    <img slot="start" src="./avatar.png" alt="Avatar" style="width: 40px; height: 40px; border-radius: 50%;" />
    <div slot="headline">Two-line item</div>
    <div slot="supporting-text">Supporting text goes here</div>
    <md-icon slot="end">more_vert</md-icon>
  </md-list-item>

  <!-- Link item -->
  <md-list-item type="link" href="https://example.com" target="_blank">
    <md-icon slot="start">link</md-icon>
    <div slot="headline">Link item</div>
    <md-icon slot="end">open_in_new</md-icon>
  </md-list-item>

  <!-- Disabled item -->
  <md-list-item disabled>
    <md-icon slot="start">block</md-icon>
    <div slot="headline">Disabled item</div>
  </md-list-item>
</md-list>
```

## Selection Modes & Avatar Selection

Lists support Material Design 3 single-select (`selection="single"`), multi-select (`selection="multi"` or boolean `multiselect`), M3 Expressive segmented shape morphing (`segmented`), and leading/avatar selection shortcuts (`selection-trigger="leading"` or `"leading-mode"`):

### Primary Selection List (`selection="multi"` / `selection="single"`)

Applies `role="listbox"` on `<md-list>` and `role="option"` + `aria-selected` on each item. Slotted `<md-checkbox>`, `<md-radio>`, and `<md-switch>` controls stay synced automatically; slotted avatars morph to a circular checkmark badge when selected.

```html
<md-list selection="multi" segmented aria-label="Notification channels">
  <md-list-item value="email" selected>
    <md-checkbox slot="start"></md-checkbox>
    <div slot="headline">Email notifications</div>
  </md-list-item>
  <md-list-item value="push">
    <md-checkbox slot="start"></md-checkbox>
    <div slot="headline">Push alerts</div>
  </md-list-item>
</md-list>
```

### Avatar Click Selection (`selection-trigger="leading"` / `"leading-mode"`)

- **`selection-trigger="leading"`**: Clicking the leading avatar/slot toggles selection (morphing the avatar into a primary circular checkmark badge) while clicking the row body still performs the item's primary action or link navigation.
- **`selection-trigger="leading-mode"`**: Clicking an avatar enters selection mode (`selection-active`); while 1+ items are selected, clicking anywhere on any row toggles selection. Unselecting all items (or calling `list.clearSelection()`) exits selection mode.

```html
<md-list selection="multi" selection-trigger="leading" segmented>
  <md-list-item type="button" value="alice">
    <img slot="start" class="avatar" src="./avatar.png" alt="Alice" />
    <div slot="headline">Alice Chen</div>
    <div slot="supporting-text">Design review notes</div>
  </md-list-item>
</md-list>
```

## Properties & API

### `<md-list>`

| Property            | Attribute            | Type      | Default  | Description                                                                                       |
| :------------------ | :------------------- | :-------- | :------- | :------------------------------------------------------------------------------------------------ |
| `selection`         | `selection`          | `string`  | `''`     | Selection mode: `''` (none), `'single'`, or `'multi'` (`'multiple'`).                             |
| `multiselect`       | `multiselect`        | `boolean` | `false`  | Shorthand boolean for `selection="multi"`.                                                        |
| `selectionTrigger`  | `selection-trigger`  | `string`  | `'item'` | `'item'` (whole row), `'leading'` (avatar/start button only), or `'leading-mode'` (selection mode). |
| `selectionRequired` | `selection-required` | `boolean` | `false`  | Prevents deselecting the last selected item in multi-select mode.                                 |
| `segmented`         | `segmented`          | `boolean` | `false`  | Enables M3 Expressive segmented list with 2px gaps and 16px selected corner morphing.             |
| `noCheckmark`       | `no-checkmark`       | `boolean` | `false`  | Suppresses automatic fallback checkmark indicators.                                               |
| `selectionActive`   | `selection-active`   | `boolean` | `false`  | Reflected read-only state indicating one or more items are currently selected.                    |

- **Properties / Methods**: `list.value` (`string` in single mode, `string[]` in multi mode), `list.selectedItems`, `list.selectAll()`, `list.clearSelection()`.
- **Events**: `change` (`detail: { item, selected, selectedItems, value, selectionActive }`).

