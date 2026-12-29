# tui.css

Add classes to HTML and get a screen drawn with text. The same page opens in a web browser and in a real terminal.

```text
╭─ Menu ───────────────╮ ╭─ Content ──────────────────────────╮
│ Home               1 │ │ Borders, tables and scrollbars are │
│ Projects          12 │ │ all characters.                    │
╰──────────────────────╯ ╰────────────────────────────────────╯
```

[Documentation](https://stevenahhh.github.io/tui.css/) | [Blog example](https://stevenahhh.github.io/tui.css/examples/blog/)

## Use it on the web

Save this as an HTML file and open it in a browser. There is no build step.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/stevenahhh/tui.css@v0.1.3/tui.css">
  <script src="https://cdn.jsdelivr.net/gh/stevenahhh/tui.css@v0.1.3/tui.js"></script>
</head>
<body class="tui">
  <section class="panel px-1" data-title="hello">Hello TUI</section>
</body>
</html>
```

## Open it in a terminal

You need [Bun](https://bun.sh) 1.4.4 or later.

```sh
bun install -g github:stevenahhh/tui.css
tui https://stevenahhh.github.io/tui.css/
```

Click links and scroll with the wheel. Terminals that support the Kitty graphics protocol show original images. JavaScript in the page does not run.

## Documentation

- [Install](https://stevenahhh.github.io/tui.css/install.html)
- [Cells and rows](https://stevenahhh.github.io/tui.css/grid.html)
- [Layout](https://stevenahhh.github.io/tui.css/layout.html)
- [Open in a terminal](https://stevenahhh.github.io/tui.css/terminal.html)
- [Support and limits](https://stevenahhh.github.io/tui.css/support.html)

## Development

```sh
bun install
bun run build   # build tui.js from src/
bun run docs    # build the documentation into _site/
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) before you change the code.

## License

The code uses the [MIT](LICENSE) license. The files in `fonts/` are subsets of D2Coding Nerd Font and use the [SIL Open Font License 1.1](fonts/OFL.txt).
