# Module and Style Best Practices

Rules every module, component and style change must follow. Adapted from the Journey Builder conventions to this project: pages are YAML in `src/content/pages/`, modules are validated with Zod and rendered by Minga (see [arquitectura.md](arquitectura.md)).

## 1. Folder structure and file names

Each module lives in its own PascalCase folder in `src/modules/`, and every file repeats the module name so editor tabs stay recognizable:

```
src/modules/<ModuleName>/
├── <ModuleName>.astro       Markup and scoped styles
├── <ModuleName>.schema.ts   Zod schema: the fields the YAML may use
├── <ModuleName>.ts          Client-side script, only if needed
├── <ModuleName>.types.ts    Types shared by the module's components, only if needed
└── <ModuleName>.global.css  Styles for markup rendered by a library, only if needed
```

- Shared UI pieces go in `src/components/<ComponentName>/<ComponentName>.astro`.
- Logic without UI goes in `src/services/` (kebab-case, with a colocated `*.test.ts`).
- No generic names like `Module.astro`, `script.ts` or `styles.css`.
- No abbreviations: `Navigation`, not `Nav`.

## 2. Content and types

- Texts live in `src/content/pages/*.yaml`, data in `src/data/*.json`. Never hardcode visible copy in a module.
- Interface strings live in `src/i18n/ui/en.json` and `es.json`. Add every key to both files.
- The `<ModuleName>.schema.ts` is the module's type. Change the schema, then the YAML; never type module props by hand.
- Express optional parts as optional fields in the schema, not as extra flags in code.

## 3. Calls to action

Every link that looks like a button or a call to action goes through `ActionLink` (`src/components/ActionLink.astro`). It resolves the link (`donate`, `page`, `place`, `anchor`, `url`), adds the icon, marks external links and tracks the primary donate button for `StickyDonate`.

```astro
<ActionLink action={module.primary} lang={lang} large primary />
<ActionLink action={module.secondary} lang={lang} variant="text-contrast" />
```

| Prop              | Values                                                           | Use                                                 |
| :---------------- | :--------------------------------------------------------------- | :-------------------------------------------------- |
| `variant`         | `donate` (default for donate links), `solid` (default otherwise) | Main action                                         |
|                   | `ghost`                                                          | Secondary action next to a main one                 |
|                   | `light`                                                          | Action on a coloured (coral) card                   |
|                   | `text`                                                           | Inline link in the section's accent colour          |
|                   | `text-contrast`                                                  | Inline link in the text colour with a sun underline |
| `large` / `small` | boolean                                                          | Size. `small` is for the header and the sticky bar  |
| `block`           | boolean                                                          | Full width                                          |
| `primary`         | boolean                                                          | The page's main donate button                       |

Rules:

- Do not write `<a class="btn ...">` or a hand-made styled link inside a module. If `ActionLink` cannot express it, add a variant to `ActionLink` and `global.css`.
- For an action built in code, pass an `Action` object: `{ label: { en, es }, to: { place: place.id } }`.
- `<button>` elements (open a dialog, copy, load more) use the `.btn` classes from `global.css` directly.
- A parent may set **layout** on a CTA (`width`, `flex`, `margin`, `justify-self`). It must never restyle its **colour, size or typography** with `:global(.btn...)` or `:global(.text-link)`. That is a missing variant.

## 4. Styling

### Colours

- `src/styles/tokens.css` is the only place where colour values are written. No hex, `rgb()` or `rgba()` in modules or components.
- Prefer the theme variables, which change with `data-theme` (`paper`, `sand`, `ink`, `ocean`):
  `--bg`, `--fg`, `--fg-muted`, `--card`, `--line`, `--accent`, `--number`.
- Use palette tokens (`--ink`, `--coral`, `--sun`, `--white`...) only when the colour must not follow the theme.
- Severity always uses `--severity-critical`, `--severity-high`, `--severity-moderate` (plus their `-text` versions for text on light backgrounds). There is one colour per severity: derive tints with `color-mix()` instead of adding a new shade. Map colours use the `--map-*` tokens.
- Transparency is a mix of a token, never a new value:
  `color-mix(in srgb, var(--white) 10%, transparent)`.
- An element outside its section's theme (a `<dialog>`, a floating panel) sets its own `data-theme` so the theme variables resolve.
- A colour that does not exist yet is added to `tokens.css` with a semantic name, then used.
- Colours that JavaScript would set (e.g. Leaflet paths) get a `className` and are styled in CSS with tokens.

### Typography and spacing

- Font sizes use the scale `--step--1` … `--step-4`. Fonts use `--font-display` and `--font-body`.
- Layout uses `--wrap`, `--wrap-narrow`, `--gutter`, `--section`, `--radius`, `--radius-small`, `--shadow`.

### Global classes first

Before writing CSS, use what `src/styles/global.css` already offers: `.wrap`, `.block`, `.eyebrow`, `.section-head` (via `SectionHead`), `.prose`, `.btn`, `.text-link`, `.actions`, `.card`, `.chip`, `.severity-dot` (with `--critical`, `--high` or `--moderate`), `.fine-print`, `.visually-hidden`. Wrap modules in `<Block>` to inherit theme, anchor and width.

### Scoped CSS

- Keep custom CSS small and inside the module's `<style>`. Use BEM-like names prefixed with the module: `.hero__lead`, `.place-row--critical`.
- Global styles are only for markup that the module does not render itself (Leaflet markers). Put them in `<ModuleName>.global.css` and import it from the module's frontmatter.
- Mobile first where possible; the main breakpoint is `47.99rem` / `48rem`.
- Every animation has a `prefers-reduced-motion: reduce` fallback.
- Split a module into components when its file grows past ~400 lines or repeats markup (e.g. the same list rendered twice). Components used only by one module live in its folder, with the types they share in `<ModuleName>.types.ts`; see `src/modules/CrisisMap/` (`PlaceRow`, `PlaceDrawer`, `CrisisAlerts`, `CrisisAlertList`).

## 5. Client-side scripts

- Browser code goes in `<ModuleName>.ts`, exporting a `mount<ModuleName>()` function that the `.astro` calls from a `<script>`.
- Find elements with `data-*` attributes, not with style classes.
- Imports go at the top of the file, using `@` aliases. No `await import(...)`.

## 6. Accessibility

- Semantic HTML: `section`, `header`, `ol`/`ul role="list"`, `dialog`, `figure`.
- Icon-only buttons have a `.visually-hidden` label. External links announce that they open a new tab (`ActionLink` does it).
- Touch targets are at least `2.75rem` high.

## 7. Testing

- Unit tests (Vitest) for every function in `src/services/` and `src/utils/`, colocated as `*.test.ts`.
- Test behaviour, not implementation: names follow `should <do something> when <condition>`; avoid `toHaveBeenCalled`.
- Modules are checked by the build (`astro check`) and by reviewing the page on mobile and desktop, in both languages.

## 8. Linting with Biome

Biome lints and formats TypeScript, JavaScript, JSON and CSS, and lints `.astro` files including their `<style>` blocks. `npm run build` runs it first, so a violation stops the build.

```sh
npm run lint        # check only
npm run lint:write  # apply safe fixes: formatting and import order
```

The base rules live in `dev-tools/biome-linter.style.jsonc` (same as the Journey Builder). These project rules are enforced as errors:

| Rule                     | Where                       | What it stops                                                              |
| :----------------------- | :-------------------------- | :------------------------------------------------------------------------- |
| `style/noHexColors`      | all CSS except `tokens.css` | `#fff` and other hex colours                                               |
| `no-color-literals.grit` | `src/` except `tokens.css`  | `rgb()`, `rgba()`, `hsl()`, `hsla()`                                       |
| `no-cta-restyle.grit`    | `src/`                      | Non-layout properties on `:global(.btn…)` or `:global(.text-link)`         |
| `explicit-names.grit`    | JS, TS, Astro               | Single-letter names other than `i` (imports such as zod's `z` are allowed) |
| `no-dynamic-import.grit` | JS, TS, Astro               | `await import()`                                                           |

The formatter skips `.astro` (like the Journey Builder) and `.yaml` and `.md` (hand-written content). `src/data/` is formatted: `sync:official` runs `biome format --write src/data` after writing the JSON, so the automatic sync in CI does not fail the build. After pasting data by hand, run `npm run lint:write`.

The plugins are GritQL files in `dev-tools/biome-plugins/`. Named colours (`red`, `white`) are not detected: use tokens anyway.

Do not silence a rule with `biome-ignore` to get a change through. If a rule is wrong for a case, change the rule and explain why in the config.

## 9. Before calling a change done

1. `npm test` passes.
2. `npm run build` passes with 0 errors (it runs `npm run lint` first).
3. Page reviewed on mobile and desktop, in Spanish and English.
4. The matching document in `docs/` is updated.
