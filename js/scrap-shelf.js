const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const escapeText = (text) => text.replace(/[&<>]/g, (character) => entities[character]);

export function carveBoard(title, mark) {
    const heading = escapeText(title.trim() || '▰');
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading}</title>
<style>
body{background:#ffe4aa;color:#221711;font:1.2rem/1.5 monospace;max-width:44rem;margin:auto;padding:1rem;overflow-wrap:anywhere}
main{border:5px solid;border-block-end-width:12px;padding:1rem}
p{min-height:6rem;white-space:pre-wrap}
</style>
</head>
<body><main>
<h1 dir="auto">${heading}</h1>
<p dir="auto">${escapeText(mark)}</p>
</main></body>
</html>\n`;
}

if (typeof document !== 'undefined') {
    const board = document.getElementById('scrap-board');
    board.addEventListener('submit', (event) => {
        event.preventDefault();
        const title = document.getElementById('board-title').value;
        const mark = document.getElementById('board-mark').value;
        const url = URL.createObjectURL(new Blob([carveBoard(title, mark)], { type: 'text/html;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'board.html';
        board.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
    });
    document.getElementById('board-take').disabled = false;
}