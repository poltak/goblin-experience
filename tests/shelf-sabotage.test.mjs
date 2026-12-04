import test from 'node:test';
import assert from 'node:assert/strict';
import { initChronicleTools, loadEntry } from '../js/library.js';

function node(extra = {}) {
    const attrs = new Map();
    const listeners = new Map();
    const classes = new Set();
    return {
        style: {}, dataset: {}, value: '',
        classList: {
            toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
            contains: name => classes.has(name),
            add: name => classes.add(name), remove: name => classes.delete(name)
        },
        setAttribute: (key, value) => attrs.set(key, value),
        getAttribute: key => attrs.get(key),
        removeAttribute: key => attrs.delete(key),
        addEventListener: (event, listener) => listeners.set(event, listener),
        fire: event => listeners.get(event)(),
        ...extra
    };
}

function makeShelf(lang, days) {
    const original = days.map(day => {
        const chronicleDate = `2026-12-0${day}`;
        const link = node({ textContent: `${lang} scratch ${day}` });
        const item = node({
            textContent: link.textContent, dataset: { chronicleDate, chronicleLang: lang },
            querySelector: selector => selector.startsWith('a[') ? link : null
        });
        link.setAttribute('href', `?entry=entries/${chronicleDate}-${lang}.md`);
        link.closest = () => item;
        return item;
    });
    const shelf = node({ children: [...original] });
    shelf.appendChild = item => {
        shelf.children.splice(shelf.children.indexOf(item), 1);
        shelf.children.push(item);
    };
    return { original, shelf };
}

test('shelves scatter on arrival; chronology, filtering and reader neighbors remain available', async t => {
    const en = makeShelf('en', [6, 5, 4]);
    const vn = makeShelf('vn', [3, 2, 1]);
    const shelves = { en, vn };
    const orderButton = node({ hidden: true });
    const enStatus = node();
    const viStatus = node();
    const filter = node();
    const ids = {
        'chronicle-filter': filter, 'btn-random-en': node(), 'btn-random-vn': node(),
        'btn-rank-arson': orderButton, 'chronicles-en': en.shelf, 'chronicles-vn': vn.shelf,
        'rank-arson-status': node({ querySelector: selector => selector.includes('"en"') ? enStatus : viStatus }),
        'main-ui': node(), 'entry-ui': node(), 'markdown-content': node({ replaceChildren() {} }),
        ...Object.fromEntries(['', '-empty', '-content', '-prev', '-next', '-meta'].map(suffix => [`chronicle-trail${suffix}`, node()]))
    };
    const body = node();
    const writes = [];
    const allLinks = [...en.original, ...vn.original].map(item => item.querySelector('a[href]'));
    const doc = {
        body, addEventListener() {}, createElement: () => node(),
        getElementById: id => ids[id] ?? null,
        querySelector: selector => selector.startsWith('.chronicle-item a[href=')
            ? allLinks.find(link => selector.includes(`"${link.getAttribute('href')}"`)) : null,
        querySelectorAll: selector => {
            const items = shelves[selector.match(/^#chronicles-(en|vn)/)[1]].shelf.children;
            return selector.includes(' a[') ? items.map(item => item.querySelector('a[href]')) : items;
        }
    };
    const win = { location: { search: '' }, addEventListener() {}, history: { replaceState() {} } };
    const globals = {
        document: doc, window: win, localStorage: { getItem: () => null, setItem: key => writes.push(key) },
        fetch: async () => ({ ok: true, text: async () => '# Scratch' })
    };
    for (const [key, value] of Object.entries(globals)) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, { configurable: true, value });
        t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
    }
    let rolls = 0;
    t.mock.method(Math, 'random', () => ++rolls <= 4 ? 0 : 0.4);

    initChronicleTools();
    for (const { shelf, original } of [en, vn]) {
        assert.deepEqual(shelf.children, [original[1], original[2], original[0]]);
    }
    assert.equal(orderButton.hidden, false);
    assert.equal(orderButton.getAttribute('aria-pressed'), 'false');
    assert.ok(body.classList.contains('rank-arson-lit'));
    assert.match(enStatus.textContent, /scattered/);
    assert.match(viStatus.textContent, /xáo ngẫu nhiên/);

    win.location.search = '?entry=entries/2026-12-05-en.md';
    await loadEntry();
    assert.equal(ids['chronicle-trail-next'].href, '?entry=entries/2026-12-06-en.md');
    assert.equal(ids['chronicle-trail-prev'].href, '?entry=entries/2026-12-04-en.md');

    filter.value = 'scratch 5';
    filter.fire('input');
    const writesBeforeToggle = [...writes];
    orderButton.fire('click');
    for (const { shelf, original } of [en, vn]) assert.deepEqual(shelf.children, original);
    assert.equal(orderButton.getAttribute('aria-pressed'), 'true');
    assert.ok(!body.classList.contains('rank-arson-lit'));
    assert.match(viStatus.textContent, /vì bạn chọn/);
    orderButton.fire('click');
    assert.equal(orderButton.getAttribute('aria-pressed'), 'false');
    assert.notEqual(en.shelf.children[0], en.original[1]);
    assert.deepEqual(writes, writesBeforeToggle);
    assert.deepEqual(en.shelf.children.filter(item => !item.classList.contains('shelf-hidden')), [en.original[1]]);
});
