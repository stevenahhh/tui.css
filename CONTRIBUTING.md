# 기여 안내

모든 변경은 PR로 받습니다. `main`에 병합하면 문서가 GitHub Pages에 배포됩니다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `src/cells.js` | 글자가 차지하는 칸 수와 줄바꿈 |
| `src/style.js` | 클래스 해석 |
| `src/inline.js` | 문장 안의 요소 |
| `src/layout.js` | 상자 배치. DOM을 읽기만 하고 그리지 않는다 |
| `src/web.js` | 배치 결과를 Shadow DOM에 그린다 |
| `src/term/` | 배치 결과를 터미널에 그리는 `tui` 명령 |
| `tui.css` | 색, 폰트, 상태. 터미널도 이 파일에서 색을 읽는다 |
| `tui.js` | `src/`에서 생성한 파일 |
| `docs/` | 문서의 메뉴와 본문 |
| `examples/blog/` | 블로그 예제 |

배치 규칙은 `src/layout.js` 한 곳에 둡니다. 웹과 터미널 중 한쪽만 고치지 않습니다.

## 작업 순서

1. 브랜치를 만들고 `bun install`을 실행합니다.
2. `src/`를 고쳤으면 `bun run build`로 `tui.js`를 다시 만들어 함께 커밋합니다. CI가 두 내용이 같은지 확인합니다.
3. 클래스나 동작이 바뀌면 `docs/pages/`의 문서도 고칩니다.
4. `bun run docs`를 실행하고 `_site/index.html`을 웹 브라우저와 `bun run tui _site/index.html`로 열어 확인합니다.
5. PR에 무엇을 왜 바꿨는지, 어떤 브라우저와 터미널에서 확인했는지 기록합니다.

블로그 예제의 정적 페이지는 macOS에서 `bun run blog`로 다시 만듭니다. 원래 블로그의 글을 읽어 오므로 인터넷 연결이 필요합니다.

## 배포

1. `package.json`의 버전과 `README.md`의 CDN 주소를 바꾸고 `bun run build`를 실행합니다.
2. PR을 병합합니다.
3. `v0.1.0` 형식의 태그로 GitHub 릴리스를 만듭니다. CDN은 이 태그를 읽습니다.
