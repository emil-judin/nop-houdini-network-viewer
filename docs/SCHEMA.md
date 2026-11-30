# Network File Format (JSON Schema)

This document defines the JSON contract produced by `exporter/nop_exporter.py` and consumed by `src/schema/types.ts`. A machine-readable version is [schema/nop-network-1.schema.json](../schema/nop-network-1.schema.json) (JSON Schema draft 2020-12, all 1.x fields); the tests check the demo exports against it.

---

## 1. Root Document Structure (`HoudiniNetworkDocument`)

```json
{
  "schemaVersion": "1.6.1",
  "houdiniVersion": "22.0.466",
  "exportedAt": "2026-10-23T15:00:00Z",
  "exportMode": "compact",
  "icons": {
    "opdef:/emjud::Sop/pebble_scatter::1.0?IconSVG": "<svg ...>...</svg>"
  },
  "customShapes": {},
  "root": {
    "path": "/obj/assets/scene/pebble_scatter1",
    "type": "emjud::pebble_scatter::1.0",
    "context": "Sop",
    "nodes": [],
    "dots": [],
    "boxes": [],
    "stickies": [],
    "wires": [],
    "subnetInputs": [],
    "wireStyle": "default",
    "pathNodes": [
      { "name": "obj", "type": "obj", "icon": "NETWORKS_obj" },
      { "name": "assets", "type": "geo", "icon": "OBJ_geo" },
      { "name": "scene", "type": "subnet", "icon": "SOP_subnet" },
      { "name": "pebble_scatter1", "type": "emjud::pebble_scatter::1.0", "icon": "opdef:/emjud::Sop/pebble_scatter::1.0?IconSVG" }
    ]
  }
}
```

`pathNodes` (schema 1.3.0, exported root only) lists every node from the top (`/obj`) down to the exported network itself, with its operator type and icon id (`node.type().icon()`), so the web path bar can show the same icons as Houdini's. Custom icons of user assets on the path are added to `icons` like node icons. The icon ids above are examples. The path bar starts at the exported network (nodes above it cannot be opened), so the viewer currently uses the last entry: the exported network's own icon. Older exports omit `pathNodes`; the viewer then picks the icon from the root `type` (a box for digital assets without an icon).

`icons` only ever holds custom SVG icons of assets outside the Houdini install and SideFX Labs (cleaned of editor metadata). Built-in SideFX icons are never embedded: nodes reference them by id (`SOP_box`) and the viewer draws its own original icons.

`customShapes` holds the custom node shapes the exported nodes use, keyed by the name in the node's `shape`. Each entry is the drawing data of a Houdini node shape file, in Houdini's shape space (x from 0 to 1, y from 0 to 0.3, +y up): `name`, `outline` (body polygon), `flags` (slots `"0"` to `"3"`, each an `outline` and an optional divider `edge`), `inputs` and `outputs` (`[x, y, angle]` connector slots) and `icon` (the icon box `[[minX, minY], [maxX, maxY]]`). Any other field of the file and the file's path are never exported. Exporters before schema 1.6.1 always wrote `{}`.

```json
"customShapes": {
  "studio_hexagon": {
    "name": "studio_hexagon",
    "outline": [[0, 0.15], [0.08, 0.3], [0.92, 0.3], [1, 0.15], [0.92, 0], [0.08, 0]],
    "flags": { "0": { "outline": [[0.08, 0], [0, 0.15], [0.08, 0.3], [0.15, 0.3], [0.12, 0]], "edge": [[0.15, 0.3], [0.12, 0]] } },
    "inputs": [[0.5, 0.385, 90]],
    "outputs": [[0.5, -0.085, 270]],
    "icon": [[0.4, 0.04], [0.6, 0.26]]
  }
}
```

Where the shapes come from (checked in Houdini 22.0.466 with `hou.NetworkEditor.reloadNodeShapes()`, which lists every file it loads): Houdini loads every `*.json` file in each `config/NodeShapes/` folder on `HOUDINI_PATH` (`$HFS/houdini`, the user preference folder such as `~/houdini22.0`, packages, `$HSITE`). A shape is named by the file's `"name"` field, not by its file name, and a file without one fails to load. The exporter finds those folders with `hou.findDirectories("config/NodeShapes")` (HOUDINI_PATH order; with two files of the same name it takes the first), skips folders inside `$HFS` and never exports the 36 shapes Houdini ships there, which the viewer draws itself. A shape that is not installed where the export runs is left out, and the viewer draws that node as `rect`.

`exportWarnings` (schema 1.4.0, optional) counts parameters the exporter could not read and left out. It is missing when there were none.

`outsideWires` (schema 1.5.0, optional, exported root only) lists the wires between an exported selection and items outside it, one entry per wire, so the viewer can draw the start of each wire as a short stub toward the outside item. An input entry is `{ "to": "noise1", "toInput": 0, "pos": [-2, 3], "type": "grid" }`: that input is wired from the Grid node at `pos`. An output entry is `{ "from": "copy1", "fromOutput": 0, "pos": [1, -2], "type": "copytopoints::2.0", "input": 1 }`: that output feeds input 2 of the Copy to Points at `pos`. `pos` is in network units like the `pos` of nodes (lower left corner) and dots (center); `dot` is written only for dots, `type` (the operator type) only for nodes, and `input` (the input the wire enters outside) only on output entries. With them the viewer draws each stub solid or dotted like the real wire. It never names the item outside. Without `pos` the viewer draws a straight stub. Whole-network exports and older exports omit `outsideWires`, and the viewer then draws no stubs.

```json
"outsideWires": [
  { "to": "noise1", "toInput": 0, "pos": [-2, 3], "type": "grid" },
  { "from": "copy1", "fromOutput": 0, "pos": [-1, -2], "type": "merge", "input": 0 },
  { "from": "copy1", "fromOutput": 0, "pos": [1, -2], "type": "copytopoints::2.0", "input": 1 },
  { "from": "copy1", "fromOutput": 0, "pos": [3, -2], "dot": true, "input": 0 }
]
```

`wireStyle` is the Network Editor wire style of the network's node category (`hou.NodeTypeCategory.defaultWireStyle()`): `"default"` draws straight wires with short vertical stubs and rounded bends, `"rounded"` draws orthogonal wires (a short drop below the output, a horizontal run shared by all wires of that output, then a vertical drop into the input) with rounded corners. Older exports without the field render as `"default"`; the viewer's `wireStyle` prop and its settings menu can override it.

---

## 2. Key Schema Rules & Edge Cases (Verified in Houdini 22.0)

1. **Untrusted input and raw dumps:**
   - The viewer accepts both full `HoudiniNetworkDocument` objects and raw diagnostic dumps (where `icons` or `schemaVersion` may be omitted).
   - Every file is checked once on load (`normalizeNetworkDocument` in `src/schema/normalize.ts`): items without a name are dropped, missing or wrong values get the defaults documented here (for example `pos` `[0, 0]`, a scalar `val` becomes a one-item list), unknown extra fields are kept. Only files that are not networks at all, or that use a newer major schema, are refused with a message.
2. **Node Shape Normalization:**
   - In Houdini, nodes with the default rectangular shape report `"shape": ""`. The converter normalizes `""` to `"rect"`.
   - The viewer looks a shape up in the document's `customShapes` first (own entries with an outline of at least 3 points), then in its 36 built-in shapes, and draws `rect` for any other name.
3. **Connector counts (`maxInputs`, `maxOutputs`):**
   - Operators with variable inputs (such as `merge` and `switch`) report `"maxInputs": 9999`.
   - Any node with `maxInputs > 4` renders a single wide multi-input bar connector at the top of the node rather than discrete circular connectors.
   - `maxOutputs` is the number of outputs the node shows, one per entry of `outputLabels`: 0 for ROP Geometry Output, 1 for a plain subnet, up to 10 for an asset. Houdini's `outputConnectors()` reports the type's maximum instead (11 for every SOP subnet), which exports before 0.1.0-alpha.7 wrote here; for those the viewer counts the output labels. Every output is drawn as its own connector, smaller when they would overlap.
4. **Subnetwork Indirect Inputs (`subnetInputs`):**
   - Inside a Subnet or HDA, parent inputs are represented in `subnetInputs` with `"name": "1"`, `"name": "2"`, etc.
   - Wires originating from a subnet input reference `"from": "1"`. During conversion, these are mapped to synthetic node IDs (`input:1`) to prevent ID collisions and ensure clean wire routing. Boxes, sticky notes and dots get the same kind of prefix (`box:`, `sticky:`, `dot:`).
   - Optional `"inputName"` holds the name of the node wired into the matching input of the parent subnetwork (e.g. `"transform1"`). Houdini shows it as a second label line under `Sub-Network Input #1`. It is `""` (or missing in older exports) when the input is unconnected.
5. **Parameter Tuples (`parms`):**
   - Parameters are exported as grouped `ParmTuple` entries (`val: (string | number)[]` and `expr: (string | null)[]`) so multi-component parameters like `Translate` (`tx, ty, tz`) render on a single row in the inspector.
   - Optional fields added in schema `1.1.0` (older exports simply omit them):
     - `folders: string[]`: folder (tab) labels that contain the parameter, outermost first (`hou.Parm.containingFolders()`). The inspector groups rows under these headings.
     - `menuLabel: string`: label of the selected item of a `Menu` parameter (`val` keeps the token, e.g. `primitive` with label `Primitives`).
     - `keyframed: boolean[]`: per component, `true` when animated with keyframes. Houdini stores an expression as a single keyframe, so a component counts as keyframed only with more than one key, or one key holding just a segment function such as `bezier()`. The exporter writes `null` into `expr` for keyframed components, because the "expression" of an animated channel is only its interpolation function.
   - Example: `{ "name": "t", "label": "Translate", "type": "Float", "val": [1, 0, 2.5], "expr": [null, null, "$F/10"], "keyframed": [true, false, false], "folders": ["Transform"] }`.
   - Layout fields added in schema `1.2.0`, read from `node.parmTemplateGroup()` so the inspector can mirror the Houdini Parameter Pane:
     - `folderTypes: ("tabs" | "radio" | "simple" | "collapsible" | "multiparm" | "import")[]`: how each entry of `folders` is drawn (tab bar, titled section band, section with an expand arrow, multiparm block, frameless import). Older exports draw every folder as a `simple` section.
     - `disabled: true`: a disable-when rule greys the parameter out. The exporter evaluates hide-when and disable-when rules (`{ usetol3d == 0 } { snaptype != near }`: brace groups OR'ed, conditions AND'ed) against the node's current values; folders pass their state on to their contents. **Parameters hidden by a hide-when rule are not exported at all**, matching what Houdini shows.
     - `joinNext: string`: the parameter drawn on the same row to the right ("join with next", e.g. `Snap To [menu] Using [menu]`). The viewer only joins when that parameter directly follows.
     - `labelHidden: true`: no label. A label-less toggle joined to the next parameter is drawn in the left gutter, in front of that parameter's label (the "enable" checkbox of `Snap Distance`).
     - `range: [min, max]`: slider range of single-component `Float` / `Int` parameters (the slider knob position).
     - `hasMenu: true`: string parameter with a menu button on the right (group and attribute name fields).
     - `changed: boolean[]`: per component, `true` when the value differs from the parameter default (Houdini draws it in bold).
     - `ramp: { color, keys, values, basis }`: points of a `Ramp` parameter from `hou.Parm.evalAsRamp()` (`values` are numbers for float ramps, `[r, g, b]` for color ramps; `basis[i]` is the interpolation from point `i` to the next). The inspector draws a curve or a gradient; without it only the point count (`val`) is shown. The per-point parameters (`ramp1pos`, `ramp1value`, `ramp1c`, `ramp1interp`, ...) are not exported; the inspector hides them in older exports.
   - Multiparms (schema `1.6.0`): Houdini lists a multiparm's own parameter among the node's parameters as type `Folder`, with the number of entries as its value (`{ "name": "numattr", "label": "Number of Attributes", "type": "Folder", "val": [3] }`). The exporter writes its `folders` and `folderTypes` (those that contain the multiparm) and, in compact mode, keeps it even at its default when one of its entries is exported. Each entry's parameters list the multiparm in `folders` (type `multiparm`) and carry:
     - `multiparmIndex: number[]`: the entry numbers of the multiparms that contain the parameter, outermost first, as in its name (`[3]` for `type3`, `[2, 4]` for `pt2_4` in a nested multiparm). The inspector shows the count row, read-only, then one numbered block per entry. Older exports have no numbers and show their entries in one block.
     - Hide-when and disable-when rules of entries refer to the entry's own parameters with `#` (`{ type# == index }`); the exporter evaluates them per entry with its number, so a parameter hidden in one entry is left out of that entry only.
   - `parms` follows `hou.Node.parmTuples()` order, which lists spare parameters (for example a wrangle's generated channel parameters) last; the viewer places every parameter inside its folder or tab regardless of where it appears in the list.
6. **Digital asset state (`hdaState`, schema 1.2.0):** `"locked"` (grey padlock under the node name), `"unlocked"` (red open padlock: the asset is being edited), or `null` for nodes that are not assets. Older exports omit it.
7. **Path scrubbing:** exports are meant to be as safe to share as a screenshot. In parameter values, expressions, menu labels, node comments, sticky notes, custom icon ids and embedded custom icons:
   - folders inside the project and Houdini folders become `$HIP`, `$JOB`, `$HOUDINI_USER_PREF_DIR`, `$HSITE` or `$HFS` (`$HIP/geo/a.bgeo` keeps its structure);
   - every other absolute path keeps only its file name: drive paths (`D:/Clients/Acme/rock.exr`), home folders (`C:/Users/<name>/...`, `~/...`), server shares (`\\studio-nas\acme\...`, both server and share names are removed) and POSIX mounts (`/mnt/...`, `/Volumes/...`) all become `<path>/rock.exr`;
   - absolute Houdini node paths (`/obj/geo1/OUT`) and URLs are kept.
   - Network box comments are exported as the user wrote them, and so are file names: rename a file if its name is confidential.
8. **Locked assets:** the insides of locked digital assets that are not from SideFX or SideFX Labs (purchased, studio or colleagues' assets) are not exported unless the user confirms in the export dialog. Such a node is exported closed (`isSubnetwork: false`, no `children`, `hdaState: "locked"`), with its parameters and its icon.
9. **Node size:** `size` is informational. The viewer always draws operator nodes in Houdini's 10:3 shape box (100 x 30 px).
10. **Minimized Network Boxes:**
   - When `minimized: true`, Houdini reports `size[1]: 0.0`. The exporter includes `items: string[]` (names of nodes/dots inside the box) so the viewer can hide internal items when a box is minimized and render the collapsed header bar accurately.


---

## 3. Versioning Policy

`schemaVersion` follows semantic versioning (`MAJOR.MINOR.PATCH`). The exporter always writes the newest version (`SCHEMA_VERSION` in `exporter/nop_exporter.py`); the viewer declares the major version it reads (`SUPPORTED_SCHEMA_MAJOR` in `src/schema/normalize.ts`). Every new field also goes into `schema/nop-network-1.schema.json`.

- **PATCH** (`1.3.0` to `1.3.1`): the exporter fills existing fields more correctly. The shape and meaning of every field stay the same.
- **MINOR** (`1.3.0` to `1.4.0`): adds optional fields. Old viewers ignore fields they do not know, and new viewers fall back to the old behavior when a field is missing. Every new field is marked with the version that added it ("schema 1.4.0") in this document.
- **MAJOR** (`1.x` to `2.0.0`): anything that would make an old file render wrong: a removed or renamed field, a changed meaning or unit, a changed coordinate convention.

Guarantees:

1. **Every viewer reads every export of its major version.** A file exported years ago with schema `1.0.0` keeps working in the newest `1.x` viewer. Files people host on their own sites never need a re-export because of a viewer update.
2. **A newer major is refused with a clear message**, never misread: the viewer shows "made by a newer NOP exporter, update the NOP viewer" instead of a broken network.
3. **A schema `2.0.0` ships with a viewer that still reads `1.x`** (by converting old files on load), so embeds keep working during the change. Dropping `1.x` support would itself be a major release of the package.
4. Every schema change is listed in this document and in `CHANGELOG.md` (until its release, in the pull request's fragment in `changes/`). The pull request that changes the schema bumps `SCHEMA_VERSION`.

While NOP is in `0.x` alpha these rules already apply to the schema; the React component API may still change between alpha releases.
