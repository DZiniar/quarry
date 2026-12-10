# Brand

## Name

A quarry is where raw stone is cut into usable blocks. Quarry does the same to a
codebase: it breaks source into symbol-sized pieces, indexes them and makes them
findable. The name is short, concrete and has no overlap with the note-taking
and chat products this space is full of.

**Tagline:** Ask your codebase.
**Descriptor:** Retrieval-augmented code intelligence.

## Mark

The mark is a cut stone seen from above: three shaded facets around a copper
cap, with a single bright point at the centre — the vector that anchors a chunk.

| Asset | Path |
| --- | --- |
| Mark | [`quarry-mark.svg`](brand/quarry-mark.svg) |
| Banner | [`quarry-banner.svg`](brand/quarry-banner.svg) |
| App icon | [`apps/web/app/icon.svg`](../apps/web/app/icon.svg) |

Keep clear space of at least half the mark's width. Do not rotate, outline or
recolor the facets; the copper cap is the only gradient.

## Palette

| Token | Hex | Use |
| --- | --- | --- |
| Obsidian | `#0B0C0E` | Background |
| Slate | `#15181C` | Panels |
| Stone | `#8A8F98` | Secondary text |
| Copper | `#D98A5F` | Primary accent |
| Ember | `#F2B27E` | Highlights, gradient start |
| Rust | `#C97848` | Gradient end, pressed states |
| Danger | `#F87171` | Errors |
| Warning | `#FBBF24` | Degraded state |

The interface is dark-first. Copper is used for state and action, never for
large fills.

## Typography

System sans for prose (`ui-sans-serif`, `system-ui`) and system mono for code,
paths, scores and status labels. No webfonts: the product should render
identically offline and in CI screenshots.

## Voice

Direct, technical, no exclamation marks. Prefer concrete nouns — *chunk*,
*vector*, *collection*, *citation* — over marketing abstractions. Say what is
implemented and what is not; the status table is part of the brand.
