// The site with 2027 rates filled in. The figures below are test values only, chosen to be easy to spot; the real ones go into
// lib/irs-2027.js when the IRS publishes them. Everything (page, history, log tool, calculators, PDF note) has to follow.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const file = require.resolve('../lib/irs-2027.js');
const real = require('../lib/irs-2027.js');
const TEST_RATES = { business: 0.915, medical: 0.315, announced: '2026-12-30', ir: 'IR-2026-999', irUrl: 'https://www.irs.gov/newsroom/test', notice: 'Notice 2027-99', noticeUrl: 'https://www.irs.gov/pub/irs-drop/test.pdf' };
require.cache[file].exports = { ...real, RATES_2027: TEST_RATES };

const app = require('../server.js');
const R = require('../lib/rates.js');
const Calc = require('../public/calc.js');
const Reimburse = require('../public/reimburse.js');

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

test('the 2027 page shows the published rates and drops the "not announced" wording', async () => {
  const r = await get('/irs-mileage-rate-2027');
  assert.strictEqual(r.status, 200);
  const title = r.body.match(/<title>([^<]*)<\/title>/)[1];
  const desc = r.body.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.match(title, /91\.5¢/);
  assert.ok(title.length <= 60 && desc.length <= 165, `${title.length} / ${desc.length}`);
  assert.match(r.body, /IR-2026-999, December 30, 2026/);
  assert.ok(r.body.includes('Notice 2027-99'));
  assert.ok(r.body.includes('up 15.5¢ from the 76¢'));
  assert.ok(!/not announced|Not announced|not been announced|Not Out Yet|has not (set|published)/.test(r.body));
  assert.match(r.body, /<time datetime="2026-12-30">December 30, 2026<\/time>/);
});

test('history, tool, calculators and the other pages pick the 2027 rates up', async () => {
  assert.ok((await get('/irs-mileage-rate-history')).body.includes('<tr><td>2027</td><td class="num">91.5</td><td class="num">31.5</td><td class="num">14</td></tr>'));
  const home = (await get('/')).body;
  assert.ok(home.includes('<option value="2027">2027 (91.5¢ per mile)</option>'));
  assert.ok(home.includes('<option value="2026" selected>2026 (72.5¢ Jan to Jun, 76¢ from Jul 1)</option>'));
  for (const p of ['/mileage-reimbursement-form', '/mileage-reimbursement-calculator', '/medical-mileage-deduction', '/mileage-log-2026-irs-rate', '/irs-mileage-rate-history', '/free-mileage-log-template']) {
    const body = (await get(p)).body;
    assert.ok(!/2027[^.<]{0,80}(not announced|not been published|not been announced|not published)|(not published|not announced|not been published|not been announced)[^.<]{0,60}2027/i.test(body), p);
    assert.ok(body.includes('href="/irs-mileage-rate-2027"'), p + ' links the 2027 page');
  }
  const rates = R.clientRates();
  assert.strictEqual(rates.pending, null);
  const s = Calc.summarize({ region: 'us', year: '2027', trips: [{ date: '2027-01-04', miles: 100, type: 'business' }] }, rates);
  assert.strictEqual(s.total, 91.5);
  assert.strictEqual(s.outsideYear, 0);
  const c = Reimburse.compute({ rates, employerCents: null, trips: [{ date: '2026-12-30', miles: 10, type: 'business' }, { date: '2027-01-04', miles: 10, type: 'business' }] });
  assert.strictEqual(c.total, 16.75);
  assert.strictEqual(c.problems.length, 0);
});
