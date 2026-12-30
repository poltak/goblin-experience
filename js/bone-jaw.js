// Take the archive before the shelf filters it. No reader history, no reroll.
const jaw = document.querySelector('#bone-jaw');
const days = new Map();
for (const row of document.querySelectorAll('.chronicle-item[data-chronicle-date]')) {
    const { chronicleDate: date, chronicleLang: lang } = row.dataset;
    const link = row.querySelector('a[href^="?entry=entries/"]');
    if (!link || !['en', 'vn'].includes(lang)) continue;
    if (!days.has(date)) days.set(date, { date });
    days.get(date)[lang] = link;
}
const pairs = [...days.values()].filter(day => day.en && day.vn);
if (jaw && pairs.length) {
    const trigger = jaw.querySelector('button');
    const scrap = jaw.querySelector('div');
    trigger.addEventListener('click', () => {
        const day = pairs[Math.floor(Math.random() * pairs.length)];
        scrap.textContent = `╳ ${day.date} // NO NEXT BUTTON / KHÔNG CÓ NÚT TIẾP`;
        for (const [source, lang] of [[day.en, 'en'], [day.vn, 'vi']]) {
            const tooth = document.createElement('a');
            tooth.href = source.getAttribute('href').slice('?entry='.length);
            tooth.lang = lang;
            tooth.textContent = `▼ ${source.textContent} · .md`;
            scrap.append(tooth);
        }
        trigger.remove();
        scrap.focus();
    }, { once: true });
    jaw.hidden = false;
}