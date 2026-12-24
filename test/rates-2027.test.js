// The 2027 rate page and everything that hangs on lib/irs-2027.js, in the state that is live now.
// rates-2027-published.test.js runs the same site with test figures filled in.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');
const app = require('../server.js');
const R = require('../lib/rates.js');
const Calc = require('../public/calc.js');

let server, port;
const get = (p) => new Promise((resolve, reject) => {
  http.get({ port, path: p, headers: { host: 'www.mileagelogmaker.com' } }, (res) => {
    let body = '';
    res.on('data', (d) => { body += d; });
    res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
  }).on('error', reject);
});
test.before(() => new Promise((resolve) => { server = app.listen(0, () => { port = server.address().port; resolve(); }); }));
test.after(() => server.close());

const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');

test('the 2027 page answers, is in the sitemap, and its title and description fit a search result', async () => {
  const r = await get('/irs-mileage-rate-2027');
  assert.strictEqual(r.status, 200);
  const title = r.body.match(/<title>([^<]*)<\/title>/)[1];
  const desc = r.body.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(title.length <= 60, title);
  assert.ok(desc.length <= 160, desc);
  assert.ok(!/\bAI\b/.test(text(r.body)));
  const sm = (await get('/sitemap.xml')).body;
  assert.ok(sm.includes(`<loc>https://www.mileagelogmaker.com/irs-mileage-rate-2027</loc><lastmod>${R.UPDATED_2027}</lastmod>`));
  const graph = JSON.parse(r.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  assert.ok(faq.mainEntity.length >= 4 && faq.mainEntity.every((q) => !/</.test(q.acceptedAnswer.text)));
});

test('until the IRS publishes, the page gives the check date, the current rates and no 2027 figure of its own', { skip: R.RATES_2027 !== null }, async () => {
  const body = (await get('/irs-mileage-rate-2027')).body;
  assert.ok(body.includes(R.STATUS_CHECKED_TEXT));
  assert.match(body, /From January 1, 2027<\/strong><\/td><td class="num">Not announced/);
  assert.strictEqual(R.IRS['2027'], undefined);
  assert.deepStrictEqual(R.clientRates().pending.year, '2027');
});

test('the five announcement rows agree with the rate history', () => {
  const rate = (label) => R.IRS_HISTORY.find((r) => r[0].startsWith(label));
  for (const [year, date, ir, before, after] of R.IRS_ANNOUNCED) {
    assert.match(ir, /^IR-20\d\d-\d+$/);
    assert.strictEqual(date.slice(0, 4), String(year - 1));
    assert.ok(date.slice(5) >= '12-14' && date.slice(5) <= '12-29');
    const own = R.IRS_HISTORY.filter((r) => r[0].startsWith(year));
    assert.strictEqual(own[own.length - 1][1], after, year + ' January rate');
    assert.strictEqual(rate(String(year - 1))[1], before, year + ' rate the December before');
  }
});

test('"nine higher, five lower, one the same" is what the history table says', () => {
  const rows = R.IRS_HISTORY.filter((r) => !r[0].startsWith('2027')).slice().reverse();
  let up = 0, down = 0, same = 0;
  rows.forEach((r, i) => {
    if (!i || /Jul 1/.test(r[0])) return;
    const d = r[1] - rows[i - 1][1];
    if (d > 0) up++; else if (d < 0) down++; else same++;
  });
  assert.deepStrictEqual([up, down, same], [9, 5, 1]);
});

test('a trip outside the chosen tax year is counted, so the tool and the PDF can say so', () => {
  const rates = R.clientRates();
  const trips = [{ date: '2026-12-30', miles: 10, type: 'business' }, { date: '2027-01-04', miles: 10, type: 'business' }, { date: '2027-01-05', miles: 3, type: 'personal' }];
  assert.strictEqual(Calc.summarize({ region: 'us', year: '2026', trips }, rates).outsideYear, 1);
  assert.strictEqual(Calc.summarize({ region: 'ca', year: '2026', trips }, rates).outsideYear, 1);
  assert.strictEqual(Calc.summarize({ region: 'us', year: '2026', trips: trips.slice(0, 1) }, rates).outsideYear, 0);
});

test('the 2027 templates exist, are linked and price every row from one cell', async () => {
  const page = (await get('/free-mileage-log-template')).body;
  for (const f of ['mileage-log-template-2027.xlsx', 'mileage-log-template-2027.pdf']) {
    assert.ok(page.includes('/templates/' + f), f);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'templates', f)), f);
  }
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(__dirname, '..', 'public', 'templates', 'mileage-log-template-2027.xlsx'));
  const log = wb.getWorksheet('Mileage log'), rates = wb.getWorksheet('Rates 2027');
  assert.strictEqual(log.getCell('A1').value, 'Mileage Log 2027');
  assert.match(log.getCell('I7').value.formula, /'Rates 2027'!\$B\$4/);
  assert.match(log.getCell('I7').value.formula, /"Medical",IF\('Rates 2027'!\$B\$5/);
  assert.strictEqual(rates.getCell('A4').value, 'Business');
  assert.strictEqual(rates.getCell('A5').value, 'Medical (and military moving)');
  assert.strictEqual(rates.getCell('B4').value, R.RATES_2027 ? R.RATES_2027.business : null);
  assert.strictEqual(rates.getCell('B6').value, 0.14);
});

test('the template files name their page as canonical', async () => {
  for (const [f, page] of [['cra-vehicle-logbook-template.pdf', 'cra-mileage-log-template'], ['mileage-log-template-2027.pdf', 'free-mileage-log-template'], ['real-estate-mileage-log-template.xlsx', 'mileage-log-real-estate-agents']]) {
    const r = await get('/templates/' + f);
    assert.strictEqual(r.status, 200, f);
    assert.strictEqual(r.headers.link, `<https://www.mileagelogmaker.com/${page}>; rel="canonical"`, f);
  }
  assert.strictEqual((await get('/site.css')).headers.link, undefined);
});
