const hosts = ['https://cybersecurity-magazine.com', 'https://ja.cybersecurity-magazine.com'];
const get = async (url) => {
    const r = await fetch(url);
    return { status: r.status, type: r.headers.get('content-type'), body: await r.text() };
};

const [en, ja] = await Promise.all(hosts.map((h) => get(h + '/gt-test')));
const tags = (html) => html.match(/<script\b[^>]*>[\s\S]*?<\/script>/g) || [];
const a = tags(en.body);
const b = tags(ja.body);
console.log('script tags:', a.length, b.length);

for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) console.log(`\nTAG ${i}\nEN: ${a[i]?.slice(0, 300)}\nJA: ${b[i]?.slice(0, 300)}`);
}

const files = [...new Set(en.body.match(/\/_next\/static\/[^"'\\ ]+?\.js/g) || [])];
for (const f of files) {
    const [x, y] = await Promise.all(hosts.map((h) => get(h + f)));
    if (x.body !== y.body) console.log('JS DIFFERS:', f, y.status, y.type, x.body.length, y.body.length);
}
console.log('checked JS files:', files.length);
