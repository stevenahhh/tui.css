# tui.css

HTML에 클래스를 쓰면 글자로 그린 TUI 화면이 나옵니다. 같은 HTML을 웹 브라우저와 터미널에서 모두 엽니다.

```text
╭─ 메뉴 ───────────────╮ ╭─ 본문 ─────────────────────────────╮
│ 홈                 1 │ │ 한글과 English가 섞여도 칸이 맞는다 │
│ 프로젝트          12 │ │                                    │
╰──────────────────────╯ ╰────────────────────────────────────╯
```

[문서](https://stevenahhh.github.io/tui.css/) | [블로그 예제](https://stevenahhh.github.io/tui.css/examples/blog/)

## 웹에서 쓰기

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/stevenahhh/tui.css@v0.1.0/tui.css">
  <script src="https://cdn.jsdelivr.net/gh/stevenahhh/tui.css@v0.1.0/tui.js"></script>
</head>
<body class="tui">
  <section class="panel px-1" data-title="hello">안녕 TUI</section>
</body>
</html>
```

## 터미널에서 열기

[Bun](https://bun.sh) 1.4.4 이상이 필요합니다.

```sh
bun install -g github:stevenahhh/tui.css
tui https://stevenahhh.github.io/tui.css/
```

링크를 클릭하고 휠로 스크롤합니다. Kitty 그래픽 프로토콜을 지원하는 터미널에서는 원본 이미지가 나옵니다. 페이지의 JavaScript는 실행하지 않습니다.

## 문서

- [설치](https://stevenahhh.github.io/tui.css/install.html)
- [칸과 줄](https://stevenahhh.github.io/tui.css/grid.html)
- [배치](https://stevenahhh.github.io/tui.css/layout.html)
- [터미널에서 열기](https://stevenahhh.github.io/tui.css/terminal.html)
- [지원 환경과 제한](https://stevenahhh.github.io/tui.css/support.html)

## 개발

```sh
bun install
bun run build   # src/에서 tui.js를 만든다
bun run docs    # 문서를 _site/에 만든다
```

코드를 고치기 전에 [CONTRIBUTING.md](CONTRIBUTING.md)를 읽어 주세요.

## 라이선스

코드는 [MIT](LICENSE) 라이선스입니다. `fonts/`의 폰트는 D2Coding Nerd Font에서 필요한 글자를 추린 파일이고 [SIL Open Font License 1.1](fonts/OFL.txt)을 따릅니다.
