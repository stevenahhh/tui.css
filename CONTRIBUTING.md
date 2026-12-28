# Contributing

All changes go through a pull request; you cannot push to `main` directly. Merging a pull request updates the documentation on GitHub Pages.

## Structure

| Path | Contents |
| --- | --- |
| `src/cells.js` | Counts cells and wraps lines |
| `src/style.js` | Turns class names into layout values |
| `src/inline.js` | Handles elements inside a line of text |
| `src/layout.js` | Computes the position and size of boxes. Reads the DOM but does not draw |
| `src/web.js` | Draws the result in a Shadow DOM |
| `src/term/` | The `tui` command, which draws the same result in a terminal |
| `tui.css` | Colors, fonts and states. The terminal reads its colors from here |
| `tui.js` | Generated from `src/`. Do not edit |
| `docs/` | Menu and content of the documentation |
| `examples/blog/` | Blog example |

Keep layout rules in `src/layout.js` so that the web and the terminal always match.

## Workflow

1. Create a branch and run `bun install`.
2. If you change `src/`, run `bun run build` and commit the updated `tui.js`. CI fails if the two do not match.
3. If a class or its behavior changes, update the page in `docs/pages/`.
4. Run `bun run docs`. Open `_site/index.html` in a web browser, then with `bun run tui _site/index.html`.
5. In the pull request, say what changed, why, and which browsers and terminals you tested.

To update the static pages of the blog example, run `bun run blog` on macOS. It reads posts from the original blog, so it needs an internet connection.

## Release

1. Update the version in `package.json` and in the CDN URLs in `README.md`, then run `bun run build`.
2. Merge the change through a pull request.
3. Create a GitHub release with a tag such as `v0.1.1`. The CDN serves files by this tag.
