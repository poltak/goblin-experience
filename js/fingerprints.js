// Explicit allowlist: GitHub Pages may share this origin with other projects.
export const PRINTS = Object.freeze([
    'vort_last_read_v1', 'vort_backpack_v1', 'vort_pinned_loot_v1',
    'vort_shelf_state_v1', 'vort_twin_lantern_v1', 'vort_fortune_v1',
    'vort_atmo_v1', 'vort_misread_v1', 'vort_theme_v1', 'vort_rune_v1',
    'vort_sigil_v1', 'vort_sigil_v1:img', 'vort_inkblot_v1', 'vort_lichen_v1',
    'vort_constellations_v1', 'vort_geode_v1', 'vort_topo_v1', 'vort_compass_v1', 'vort_lab_v1'
]);

export function mountPrints(doc, storage, ask) {
    const list = doc.getElementById('prints');
    const status = doc.getElementById('verdict');
    const element = (tag, text) => {
        const node = doc.createElement(tag);
        node.textContent = text;
        return node;
    };
    const tell = (en, vi) => {
        const other = element('span', vi);
        other.lang = 'vi';
        status.replaceChildren(`${en} / `, other);
    };
    function render(removed = '') {
        let found;
        try {
            const local = storage();
            found = PRINTS.filter(key => local.getItem(key) !== null);
        } catch {
            list.replaceChildren();
            tell('Storage could not be inspected.', 'Không kiểm tra được bộ nhớ.');
            return;
        }
        list.replaceChildren(...found.map(key => {
            const row = element('li', '');
            const button = element('button', 'Wipe ' + key + ' / ');
            const vi = element('span', 'Xóa dấu này');
            vi.lang = 'vi';
            button.append(vi);
            button.type = 'button';
            button.addEventListener('click', () => {
                if (!ask(`Erase ${key} from this browser? No undo.\nXóa ${key} khỏi trình duyệt này? Không hoàn tác được.`)) return;
                try {
                    storage().removeItem(key);
                } catch {
                    tell('Could not wipe ' + key + '.', 'Không xóa được ' + key + '.');
                    return;
                }
                render(key);
                status.focus();
            });
            row.append(element('code', key), button);
            return row;
        }));
        if (removed && !found.includes(removed)) {
            tell(`Wiped ${removed}. Marks left: ${found.length}.`, `Đã xóa ${removed}. Số dấu còn lại: ${found.length}.`);
        } else if (removed) {
            tell(`${removed} is still present.`, `${removed} vẫn còn.`);
        } else {
            tell(`Cave marks found: ${found.length}.`, `Số dấu của hang tìm thấy: ${found.length}.`);
        }
    }
    render();
}

if (typeof window !== 'undefined') {
    mountPrints(document, () => window.localStorage, message => window.confirm(message));
}