# tui.css

웹페이지를 터미널 앱처럼 보이게 만드는 스타일 시스템입니다. HTML에 클래스를 지정하면 테두리부터 스크롤 막대까지 글자로 출력하고 완성한 페이지는 웹 브라우저는 물론 실제 터미널에서도 열립니다.

```text
╭─ 메뉴 ───────────────╮ ╭─ 본문 ─────────────────────────────╮
│ 홈                 1 │ │ 한글과 English가 섞여도 칸이 맞는다 │
│ 프로젝트          12 │ │                                    │
╰──────────────────────╯ ╰────────────────────────────────────╯
```

[문서](https://stevenahhh.github.io/tui.css/) | [블로그 예제](https://stevenahhh.github.io/tui.css/examples/blog/)

## 웹에서 쓰기

설치할 프로그램이 없습니다. 다음 내용으로 HTML 파일을 만들어 브라우저에서 열면 됩니다.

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

`tui` 명령은 [Bun](https://bun.sh) 1.4.4 이상에서 실행됩니다.

```sh
bun install -g github:stevenahhh/tui.css
tui https://stevenahhh.github.io/tui.css/
```

조작 방법은 웹 브라우저와 같습니다. 마우스로 링크를 누르고 휠을 굴려 읽습니다. 터미널이 Kitty 그래픽 프로토콜을 지원하면 사진도 원본으로 표시합니다. 페이지에 포함된 JavaScript는 실행하지 않습니다.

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

수정한 내용을 PR로 보내려면 [CONTRIBUTING.md](CONTRIBUTING.md)에 정리한 작업 순서를 따라 주세요.

## 라이선스

소스 코드에는 [MIT](LICENSE) 라이선스를 적용합니다. 함께 배포하는 `fonts/`의 파일은 D2Coding Nerd Font에서 쓰는 글자만 골라 만든 것으로, [SIL Open Font License 1.1](fonts/OFL.txt)의 조건을 따릅니다.
