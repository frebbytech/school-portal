# Design System Inspired by Uko Dashboard Template

> **How this project uses this document.** The school keeps its own teal (`#009fb7`) instead of the indigo (`#6950e8`) below; everything else (layout, type, radius, elevation, component styling) is followed. The tokens live in `shared/theme/tokens.js`.
> Differences from this text, all for contrast (small text needs 4.5:1; teal `#009fb7` is only 3.2:1 on white):
> filled buttons use `#007f92` (hover `#006d7e`, pressed `#005a69`); teal text on light surfaces uses `#007a8d`; secondary text is `#656c79` (not `#6b7280`) so it passes on the soft grey; success, warning and info text use darker shades (`#15803d`, `#b45309`, `#0369a1`).
> The dark mode is not in this document; its colours were read from the template's dark screenshots (page `#111827`, cards `#1f2937`, border `#323d4f`).

## 1. Visual Theme & Atmosphere

* **Design Philosophy:** Minimalist, utilitarian SaaS and admin workspace focused on scannability, high data clarity, and low visual fatigue. Instead of heavy gradients or ornate decorations, hierarchy is established through crisp neutral surfaces, subtle borders/elevation, and a decisive indigo accent (`#6950e8`) reserved for primary actions and active states.
* **Emotional Tone:** Calm, organized, modern, and trustworthy—built for extended daily operational work across analytics, sales, user management, and workflows.
* **Core Visual Metaphors:** Clean drafting sheets and modular index cards resting on a quiet drafting table (`#ffffff` canvas and `#eceff1` soft cool-gray surfaces), where active controls stand out cleanly without visual noise.

---

## 2. Color Palette & Roles

### Primary Surfaces
* **Canvas Background:** `#ffffff` (primary page and workspace background)
* **Secondary Surface:** `#eceff1` (soft cool-gray containers, subtle fills, and muted surface blocks)

### Accent & Interactive
* **Primary Brand & CTA Accent:** `#6950e8` (primary buttons, active navigation indicators, and high-emphasis interactive actions)
* **Primary Accent Hover / Pressed:** `#5840d4` (hover) / `#4731b8` (active/pressed)
* **Primary Accent Tint:** `#f2effe` (soft surface tint for selected rows, active pills, or focus halos)
* **Secondary / Muted Surface Accent:** `#eceff1` (secondary neutral buttons, subtle chips, and recessed surface controls)

### Text & Neutrals
* **Text Tier 1 (Primary Ink):** `#111827` (headings, primary labels, high-priority figures)
* **Text Tier 2 (Secondary Ink):** `#6b7280` (descriptions, subtitles, metadata, secondary labels)
* **Text Tier 3 (Muted / Placeholder Ink):** `#1118278a` (`rgba(17, 24, 39, 0.54)` — placeholders, helper text, subtle captions)
* **Text Tier 4 (Slate Ink):** `#373d3f` (dense body/table labels and secondary UI copy)
* **Border & Divider Neutral:** `#e5e7eb` (default `1px` card/input/table borders) and `#f3f4f6` (subtle internal row/section dividers)

### Semantic Status & Interactive States
* **Success:** `#16a34a` text/icon, `#dcfce7` subtle fill
* **Warning:** `#d97706` text/icon, `#fef3c7` subtle fill
* **Danger / Error:** `#dc2626` text/icon, `#fee2e2` subtle fill
* **Info:** `#0284c7` text/icon, `#e0f2fe` subtle fill
* **Disabled State:** `#9ca3af` text/icon on `#f3f4f6` background with `cursor: not-allowed`
* **Focus Ring:** `0 0 0 3px rgba(105, 80, 232, 0.25)` paired with a `#6950e8` border

---

## 3. Typography Rules

### Hierarchy & Roles

| Role | Font | Size | Weight | Line Height | Usage Notes |
|---|---|---|---|---|---|
| Page / Section Title | `'Public Sans'` | `24px` | `600` | `32px` | Top-level view titles (`1.33x` line-height) |
| Card Title (Tight) | `'Public Sans'` | `20px` | `600` | `24px` | Single-line widget/card headers (`1.2x` leading; prevents collision if wrapped) |
| Card Title (Relaxed) | `'Public Sans'` | `20px` | `500` | `30px` | Multi-line or spacious card headings (`1.5x` leading) |
| Body Strong | `'Public Sans'` | `14px` | `600` | `20.02px` | Bold inline labels, active table cells, form labels |
| Body Medium | `'Public Sans'` | `14px` | `500` | `20.02px` | Standard UI copy, buttons/controls, list items |
| Body Regular | `'Public Sans'` | `14px` | `400` | `20.02px` | Default paragraph and supporting body text |
| Link / Action Text | `'Public Sans'` | `14px` | `500` (`400` inline) | `24.5px` (`21px` inline) | Standalone navigation links (`24.5px`) and inline links (`21px`) |

### Scale, Letter-Spacing, Casing & Numerics
* **Font Scale:** Compact UI scale anchored at `14px` body (`1.0x`), `20px` card titles (`~1.43x`), and `24px` headings (`~1.71x`) for high information density without oversized display type.
* **Letter-Spacing:** Use `-0.015em` to `-0.01em` on `20px–24px` headings, `0em` on `14px` body copy, and `+0.02em` on small uppercase badges/labels (`11px–12px`).
* **Casing Rules:** Use **Sentence case** across all headings, card titles, buttons, and body copy. Reserve **ALL CAPS** strictly for compact status pills, micro-labels, or table column headers when `11px–12px` with tracking.
* **Tabular Figures:** Apply `font-variant-numeric: tabular-nums` to KPIs, balances, timestamps, and table columns so numbers align vertically across rows.

---

## 4. Component Stylings

### Buttons
* **Primary Button (`#6950e8`):** Background `#6950e8`, text `#ffffff`, weight `500–600`, `14px`, radius `8px`, height `36px–40px`, horizontal padding `14px–16px`. Hover `#5840d4`; focus ring `0 0 0 3px rgba(105, 80, 232, 0.25)`.
* **Secondary / Soft Button (`#eceff1`):** Background `#eceff1`, text `#111827`, radius `8px`, height `36px–40px`, horizontal padding `14px–16px`. Hover `#e2e7ea`.
* **Attached / Segmented Sub-Button Variant:** When a control is docked to the bottom edge of a container, use `0px 0px 6px 6px` (or `0px 0px 5px 5px` only where matching a `5px` parent edge), rather than using bottom-only radius on standalone buttons.

### Shape, Radius & Container Rules
* **Reconciled Radius Scale:**
  * `2px` — micro bars and progress tracks
  * `4px` — badges, tags, and checkboxes
  * `6px` — inputs, dropdowns, and compact controls
  * `8px` — standard buttons and action pills
  * `12px` — cards, panels, and modals
  * `50%` — avatars, circular status dots, and icon buttons
* **Cards & Containers:** Default cards use `#ffffff` fill, `12px` border radius, `16px–24px` internal padding (`16px` compact/mobile, `20px–24px` desktop), and a `1px solid #e5e7eb` border paired with flat or Level 1 elevation. Muted summary boxes use `#eceff1` fill with `8px–12px` radius and `12px–16px` padding.

---

## 5. Layout Principles

* **Max-Width & Shell:** Use a responsive app shell with a fixed/collapsible navigation sidebar (`240px–260px` on desktop) and a fluid max-bounded main content container (`max-width: 1440px` for wide analytical dashboards; `1200px` for focused forms/settings).
* **Column Grid Patterns:** Use a 12-column responsive CSS grid with `16px–24px` gutters. KPI summary rows typically use 4 equal columns on desktop (`repeat(4, minmax(0, 1fr))`), 2 columns on tablet, and 1 column on mobile; analytical charts and tables split into `8 / 4` or `6 / 6` layouts.
* **Whitespace Philosophy:** Balanced, structured operational whitespace—generous enough (`16px–24px` gaps and card padding) to separate distinct metrics and cards cleanly, while tight enough inside tables and stat blocks to keep multiple KPIs visible above the fold.

---

## 6. Depth & Elevation

* **Shadows vs. Flat Contrast:** The system relies primarily on **flat color contrast (`#ffffff` vs. `#eceff1`) and `1px` neutral borders (`#e5e7eb`)** for everyday cards and tables, using soft multi-layered shadows (`Level 1` and `Level 2`) selectively for floating overlays so flat surfaces stay calm.

| Level | Treatment | Suggested Use |
|---|---|---|
| Level 0 | Flat canvas (`#ffffff`) or `#eceff1` with `1px solid #e5e7eb` | Base workspace, static dashboard cards, data tables |
| Level 1 | `rgba(107, 114, 128, 0.03) 0px 2px 1px -1px, rgba(107, 114, 128, 0.04) 0px 1px 1px 0px, rgba(107, 114, 128, 0.08) 0px 1px 3px 0px` | Popovers, action menus, compact dropdowns |
| Level 2 | `rgba(107, 114, 128, 0.03) 0px 3px 3px -2px, rgba(107, 114, 128, 0.04) 0px 2px 6px 0px, rgba(107, 114, 128, 0.08) 0px 1px 12px 0px` | Modals, drawers, floating tooltips, date/filter pickers |

---

## 7. Do's and Don'ts

* **Do** use `#6950e8` for primary calls to action and active selection states, keeping `#eceff1` for secondary/muted surfaces and neutral controls.
* **Do** apply `tabular-nums` to all numeric KPIs, currency amounts, counts, and table columns so columns align cleanly across updates.
* **Do** enforce at least `24px` line-height on `20px` card titles (or `30px` for multi-line/relaxed headers) to prevent vertical crowding.
* **Don't** use heavy drop gradients or neon accents on cards, buttons, or backgrounds—stick to solid tokens and subtle surface tints.
* **Don't** mix arbitrary radii or unstyled `<outline>` focus states—use tokens from the radius scale (`2px`, `4px`, `6px`, `8px`, `12px`, `50%`) and always provide a visible keyboard focus ring.

---

## 8. Responsive Behavior

* **Breakpoints:**
  * **Mobile (`< 768px`):** Single-column stack; left navigation collapses into a slide-over drawer triggered by a top-bar menu button; horizontal scrolling only on wide data tables (`overflow-x: auto`).
  * **Tablet (`768px – 1279px`):** Collapsible or compact rail navigation (`72px` icon rail or drawer); 2-column card grids; `16px–20px` outer padding.
  * **Desktop (`>= 1280px`):** Full persistent sidebar + top header bar; multi-column KPI and widget grids (`24px` gutters and outer padding).
* **Touch Targets:** Ensure all interactive buttons, links, checkboxes, and icon controls have a minimum hit area of `40px x 40px` (or `44px x 44px` on touch/mobile viewports) even if the visual icon or pill is smaller.

---

## 9. Agent Prompt Guide

### Reference Tokens
* **Primary CTA & Accent:** `#6950e8` (`#ffffff` text)
* **Secondary Surface & Muted Control:** `#eceff1` (`#111827` text)
* **Canvas & Card Surface:** `#ffffff` (`1px solid #e5e7eb`, `12px` radius)
* **Primary / Secondary / Muted Text:** `#111827` / `#6b7280` / `#1118278a` (`'Public Sans'`, `tabular-nums` for numbers)

### Example Prompts for UI Generation
1. **KPI Summary Row:** *"Build a 4-card KPI summary row using `'Public Sans'` on a `#ffffff` canvas with `#eceff1` icon badges (`12px` card radius, `8px` button/badge radius, `#6950e8` active filter pill, `#111827` primary figures with `tabular-nums`, and `#6b7280` captions)."*
2. **Data Table & Action Bar:** *"Create a dashboard data table card (`12px` radius, `1px solid #e5e7eb`) with a search input, a `#eceff1` secondary filter button, a `#6950e8` primary 'Add record' button (`8px` radius), `#111827` row titles, `#6b7280` secondary metadata, and status badges."*
3. **Settings / Form Panel:** *"Design a clean settings form inside a `#ffffff` card (`12px` radius, `24px` padding) using `'Public Sans'` (`14px` labels in `#111827`, `#1118278a` placeholders, `6px` input radius, `#6950e8` focus rings, and a `#6950e8` primary 'Save changes' button paired with an `#eceff1` 'Cancel' button)."*
