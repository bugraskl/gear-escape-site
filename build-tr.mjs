// Builds tr/index.html and the JSON-LD of both home pages from index.html. usage: node build-tr.mjs
// index.html holds both languages; the Turkish page is the same markup with the Turkish head and class="tr".
import fs from 'node:fs';

const BASE = 'https://gearescape.bugra.work/';
const APPLE = 'https://apps.apple.com/app/gear-escape-machine-puzzle/id6842415312';
const T = {
  en: { url: BASE, title: 'Gear Escape: Machine Puzzle – turn the crank, free the core', og: 'Gear Escape: Machine Puzzle',
    desc: 'Gear Escape is a calm mechanical puzzle for iPhone and Android. Turn the crank, lift each gear when its notch meets the arrow and free the glowing Mechanical Core. 2000 solvable levels.',
    ogDesc: 'Turn the crank, lift the gears in order and free the glowing Mechanical Core. 2000 solvable levels.', locale: 'en_US' },
  tr: { url: BASE + 'tr/', title: 'Gear Escape: Dişli Bulmaca – krankı çevir, çekirdeği kurtar', og: 'Gear Escape: Dişli Bulmaca',
    desc: 'Gear Escape, iPhone ve Android için sakin bir mekanik bulmaca oyunu. Krankı çevir, çentik okla hizalanınca dişliyi çıkar ve parlayan Mekanik Çekirdeği kurtar. Çözülebilir 2000 bölüm.',
    ogDesc: 'Krankı çevir, dişlileri sırayla çıkar ve parlayan Mekanik Çekirdeği kurtar. Çözülebilir 2000 bölüm.', locale: 'tr_TR' },
};
const src = fs.readFileSync('index.html', 'utf8');
const strip = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();

// FAQ straight from the visible <details> blocks, so the structured data can never drift from the page
function faq(lang) {
  const pick = s => strip(s.match(new RegExp(`<span class="${lang}">(.*?)</span>(?=<span class="tr">|</summary>|</p>)`, 's'))[1]);
  return [...src.matchAll(/<summary>(.*?)<\/summary>\s*<p>(.*?)<\/p>/gs)].map(m => ({
    '@type': 'Question', name: pick(m[1] + '</summary>'), acceptedAnswer: { '@type': 'Answer', text: pick(m[2] + '</p>') } }));
}
function ld(lang) {
  const t = T[lang], person = { '@type': 'Person', name: 'Buğra Şıkel', url: 'https://bugra.work' };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': ['VideoGame', 'MobileApplication'], '@id': BASE + '#game', name: t.og, alternateName: 'Gear Escape', url: t.url, description: t.desc,
      inLanguage: lang, genre: ['Puzzle', 'Casual'], gamePlatform: ['iOS', 'Android'], operatingSystem: 'iOS, Android', applicationCategory: 'GameApplication',
      playMode: 'SinglePlayer', image: BASE + 'assets/img/icon-512.webp', screenshot: [1, 2, 3, 4, 5, 6].map(i => `${BASE}assets/img/shots/${lang}-${i}.webp`),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, installUrl: APPLE, sameAs: [APPLE], author: person, publisher: person },
    { '@type': 'FAQPage', '@id': t.url + '#faq', inLanguage: lang, mainEntity: faq(lang) },
  ] });
}
const setLd = (html, lang) => {
  const out = html.replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}\n${ld(lang)}\n${b}`);
  if (out === html && !html.includes(ld(lang))) throw new Error('ld+json block not found');
  return out;
};

const en = setLd(src, 'en');
fs.writeFileSync('index.html', en);

let tr = setLd(en, 'tr');
const swap = (a, b) => { if (!tr.includes(a)) throw new Error('missing in index.html: ' + a); tr = tr.split(a).join(b); };
swap('<html lang="en"', '<html lang="tr" class="tr"');
swap('data-url-tr="tr/"', 'data-url-en="../"');
swap(`<title>${T.en.title}</title>`, `<title>${T.tr.title}</title>`);
swap(`name="description" content="${T.en.desc}"`, `name="description" content="${T.tr.desc}"`);
swap(`rel="canonical" href="${T.en.url}"`, `rel="canonical" href="${T.tr.url}"`);
swap(`property="og:url" content="${T.en.url}"`, `property="og:url" content="${T.tr.url}"`);
swap(`content="${T.en.og}"`, `content="${T.tr.og}"`);
swap(`content="${T.en.ogDesc}"`, `content="${T.tr.ogDesc}"`);
swap('property="og:locale" content="en_US"', 'property="og:locale" content="tr_TR"');
swap('property="og:locale:alternate" content="tr_TR"', 'property="og:locale:alternate" content="en_US"');
// relative links one level up; href="." (home) stays on the Turkish page
tr = tr.replace(/\b(href|src|poster)="(?!https?:|#|\/|mailto:|\.")([^"]+)"/g, '$1="../$2"');
fs.mkdirSync('tr', { recursive: true });
fs.writeFileSync('tr/index.html', tr);

// self-check: both pages carry their own canonical and 3 FAQ entries
for (const [f, lang] of [['index.html', 'en'], ['tr/index.html', 'tr']]) {
  const h = fs.readFileSync(f, 'utf8'), j = JSON.parse(h.match(/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
  console.assert(h.includes(`rel="canonical" href="${T[lang].url}"`), f + ' canonical');
  console.assert(j['@graph'][1].mainEntity.length === 3 && j['@graph'][1].mainEntity.every(q => q.name && q.acceptedAnswer.text), f + ' faq');
}
console.log('index.html + tr/index.html');
