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
function tooth(source, lang) {
    const link = document.createElement('a');
    link.href = source.getAttribute('href').slice('?entry='.length);
    link.lang = lang;
    link.textContent = `▼ ${source.textContent} · .md`;
    return link;
}

// Show the exact complement of the draw, not a second curated shortlist.
const castoffs = document.querySelector('#castoffs');
if (castoffs && days.size > pairs.length) {
    castoffs.querySelector('output').value = days.size - pairs.length;
    for (const day of days.values()) {
        if (day.en && day.vn) continue;
        const row = document.createElement('div');
        row.className = 'socket';
        const gap = document.createElement('span');
        gap.textContent = `${day.date} ╳ ${day.en ? 'VI' : 'EN'}`;
        row.append(day.en ? tooth(day.en, 'en') : gap, day.vn ? tooth(day.vn, 'vi') : gap);
        castoffs.append(row);
    }
    castoffs.hidden = false;
}
if (jaw && pairs.length) {
    const trigger = jaw.querySelector('button');
    const scrap = jaw.querySelector('div');
    trigger.addEventListener('click', () => {
        const day = pairs[Math.floor(Math.random() * pairs.length)];
        scrap.textContent = `╳ ${day.date} // NO NEXT BUTTON / KHÔNG CÓ NÚT TIẾP`;
        scrap.append(tooth(day.en, 'en'), tooth(day.vn, 'vi'));
        trigger.remove();
        scrap.focus();
    }, { once: true });
    jaw.hidden = false;
}