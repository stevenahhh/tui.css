export const REPO = 'https://github.com/stevenahhh/tui.css'

/* [file name, title, description] */
export const SECTIONS = [
  { title: 'Getting started', pages: [
    ['index', 'tui.css', 'Add classes to HTML and get a screen drawn with text. The same page opens in a web browser and in a terminal.'],
    ['install', 'Install', 'Add two lines from a CDN, or host the files yourself.'],
    ['terminal', 'Open in a terminal', 'Read and click through web pages in your terminal with the tui command.'],
  ] },
  { title: 'Concepts', pages: [
    ['grid', 'Cells and rows', 'Width is measured in cells and height in rows.'],
    ['page', 'Page structure', 'Build a document that scrolls, or an app that fills the window.'],
    ['responsive', 'Responsive design', 'Apply different classes depending on how many cells fit on the screen.'],
    ['theme', 'Colors and themes', 'Use named colors, switch between light and dark, or set your own.'],
  ] },
  { title: 'Utilities', pages: [
    ['spacing', 'Spacing', 'Set padding and margins in cells and rows.'],
    ['sizing', 'Sizing', 'Set width and height in cells, rows or fractions.'],
    ['layout', 'Layout', 'Place elements side by side and share the remaining space.'],
    ['text', 'Text', 'Change color, weight and alignment, and add icons.'],
  ] },
  { title: 'Components', pages: [
    ['panel', 'Panel', 'A bordered box with an optional title.'],
    ['item', 'List item', 'A menu entry that is clickable across the whole row.'],
    ['button', 'Buttons and badges', 'Buttons, badges and keyboard keys.'],
    ['form', 'Forms', 'Text fields, selects, checkboxes and radio buttons.'],
    ['table', 'Table', 'HTML tables drawn with characters.'],
    ['content', 'Content', 'Headings, lists, quotes and code blocks.'],
    ['scroll', 'Scroll', 'Scroll long content row by row in a fixed height.'],
    ['progress', 'Progress and details', 'Progress bars and collapsible sections.'],
    ['media', 'Images and embeds', 'Images, videos and iframes are shown as they are.'],
  ] },
  { title: 'Advanced', pages: [
    ['javascript', 'JavaScript', 'Events, DOM changes and the TUI object.'],
    ['static', 'Pages for terminals', 'Make a page built with JavaScript readable in a terminal.'],
    ['support', 'Support and limits', 'Tested environments, known limits and troubleshooting.'],
  ] },
]
