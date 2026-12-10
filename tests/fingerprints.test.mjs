import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { mountPrints, PRINTS } from '../js/fingerprints.js';

function node() {
    return {
        children: [], textContent: '',
        append(...children) { this.children.push(...children); },
        replaceChildren(...children) { this.children = children; },
        addEventListener(event, fn) { this[event] = fn; },
        focus() { this.focused = true; }
    };
}

function sheet() {
    const prints = node();
    const verdict = node();
    return { prints, verdict, doc: { getElementById: id => ({ prints, verdict })[id], createElement: node } };
}

test('fingerprint allowlist matches the cave’s current storage names', () => {
    const dir = new URL('../js/', import.meta.url);
    const sources = readdirSync(dir).filter(name => name.endsWith('.js') && name !== 'fingerprints.js');
    const keys = new Set(sources.flatMap(name => Array.from(
        readFileSync(new URL(name, dir), 'utf8').matchAll(/'(vort_[a-z_]+_v\d+)'/g), match => match[1]
    )));
    keys.add('vort_sigil_v1:img'); // labs.js derives this key from the base sigil key.
    assert.deepEqual([...PRINTS].sort(), [...keys].sort());
});

test('only present cave keys surface; confirmed wipe removes exactly one and refreshes the verdict', () => {
    const { doc, prints, verdict } = sheet();
    const data = new Map([
        ['vort_backpack_v1', '<private string>'], ['vort_sigil_v1:img', ''], ['vort_other_project_v1', 'untouched']
    ]);
    const removals = [];
    const local = {
        getItem: key => data.get(key) ?? null,
        removeItem(key) { removals.push(key); data.delete(key); }
    };
    let confirm = false;
    mountPrints(doc, () => local, prompt => {
        assert.match(prompt, /vort_backpack_v1.*No undo/);
        return confirm;
    });
    const names = () => prints.children.map(row => row.children[0].textContent);
    assert.deepEqual(names(), ['vort_backpack_v1', 'vort_sigil_v1:img']);
    assert.doesNotMatch(JSON.stringify(prints), /private string/);
    const wipe = prints.children[0].children[1];
    wipe.click();
    assert.deepEqual(removals, []);
    confirm = true;
    wipe.click();
    assert.deepEqual(removals, ['vort_backpack_v1']);
    assert.deepEqual(names(), ['vort_sigil_v1:img']);
    assert.equal(data.get('vort_other_project_v1'), 'untouched');
    assert.match(verdict.children[0], /Wiped vort_backpack_v1\. Marks left: 1/);
    assert.equal(verdict.focused, true);
});

test('denied storage and failed wipes do not masquerade as successful inspections or deletion', () => {
    const { doc, prints, verdict } = sheet();
    mountPrints(doc, () => { throw Error('denied'); }, () => true);
    assert.deepEqual(prints.children, []);
    assert.match(verdict.children[0], /could not be inspected/);
    mountPrints(doc, () => ({
        getItem: key => key === PRINTS[0] ? '' : null,
        removeItem() { throw Error('denied'); }
    }), () => true);
    prints.children[0].children[1].click();
    assert.match(verdict.children[0], /Could not wipe/);
    assert.equal(prints.children.length, 1);
});