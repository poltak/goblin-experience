import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadEntry } from '../js/library.js';

const path = 'entries/2026-12-01-hai-duong-mot-soi-xich.md';
const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const raw = `?entry=${path}`;
const typeset = `${raw}&ink=html`;

test('the bilingual wire panel does not pre-load the CDN', () => {
    assert.doesNotMatch(index, /<(?:script|link)\b[^>]*cdn\.jsdelivr\.net/);
    assert.match(index, /DÂY ĐỨT, CHỮ CÒN/);
});

test('bare text, explicit typesetting, and CDN-failure fallback all leave a way to the file', async t => {
    const ids = ['main-ui', 'entry-ui', 'markdown-content', 'reader-wire', 'reader-wire-on', 'reader-wire-off',
        'reader-wire-cut', 'reader-wire-file', 'reader-wire-failed'];
    const nodes = Object.fromEntries(ids.map(id => [id, { style: {} }]));
    const content = nodes['markdown-content'];
    content.replaceChildren = child => { content.child = child; };
    content.querySelector = () => null;
    const requests = [];
    const scripts = [];
    let blocked = true;
    const window = { location: { search: '' } };
    t.mock.method(globalThis, 'fetch', async url => {
        requests.push(url);
        return { ok: true, text: async () => source };
    });
    for (const [name, value] of Object.entries({ window, marked: undefined, document: {
        getElementById: id => nodes[id],
        querySelectorAll: () => [],
        createElement: tag => ({ tag }),
        head: { append(script) {
            scripts.push(script);
            if (blocked) script.onerror();
            else {
                globalThis.marked = { parse(text) { assert.equal(text, source); return '<h1>Typeset</h1>'; } };
                script.onload();
            }
        } }
    } })) {
        const prior = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
        t.after(() => prior ? Object.defineProperty(globalThis, name, prior) : delete globalThis[name]);
    }

    await loadEntry();
    assert.deepEqual(requests, []);
    window.location.search = raw;
    await loadEntry();
    assert.deepEqual(scripts, []);
    assert.equal(requests[0].split('?')[0], path);
    assert.deepEqual(content.child, { tag: 'pre', className: 'raw-scratch', textContent: source });
    assert.equal(nodes['reader-wire-on'].href, typeset);
    assert.equal(nodes['reader-wire-off'].hidden, true);
    assert.equal(nodes['reader-wire-file'].href, path);

    window.location.search = typeset;
    await loadEntry();
    assert.equal(scripts.length, 1);
    assert.match(scripts[0].src, /^https:\/\/cdn\.jsdelivr\.net\/npm\/marked@15\.0\.12\//);
    assert.equal(scripts[0].referrerPolicy, 'no-referrer');
    assert.equal(nodes['reader-wire-failed'].hidden, false);
    assert.equal(nodes['reader-wire-cut'].href, raw);
    assert.equal(content.child.textContent, source);

    blocked = false;
    await loadEntry();
    assert.equal(content.innerHTML, '<h1>Typeset</h1>');
    assert.equal(nodes['reader-wire-failed'].hidden, true);
    assert.equal(nodes['reader-wire-on'].hidden, true);
    assert.equal(nodes['reader-wire-off'].hidden, false);
});
