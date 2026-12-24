// The 2027 IRS mileage rate page. It has two states: "not announced" while lib/irs-2027.js holds null, and the published
// figures as soon as that file is filled in. Every number comes from lib/rates.js; test/rates-2027.test.js renders both states.
const R = require('../lib/rates.js');

const P = R.RATES_2027;
const now = R.IRS_CURRENT; // in force July 1 to December 31, 2026
const first = R.IRS['2026'][0];
const c = R.cents;
const checked = R.STATUS_CHECKED_TEXT;

const updated = P ? P.announced : R.STATUS_CHECKED;
const biz = P && c(P.business);
const med = P && c(P.medical);
const diff = P ? Math.round((P.business - now.business) * 1000) / 10 : 0;
const change = diff === 0 ? 'the same as the rate for July to December 2026' : `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)}¢ from the ${c(now.business)} in force since July 1, 2026`;

const announcedRows = (P ? [['2027', P.announced, P.ir, Math.round(now.business * 1000) / 10, Math.round(P.business * 1000) / 10]] : []).concat(R.IRS_ANNOUNCED)
  .map(([year, date, ir, before, after]) => {
    const d = Math.round((after - before) * 10) / 10;
    return `<tr><td>${year}</td><td>${R.longDate(date)}</td><td>${ir}</td><td class="num">${after}¢</td><td class="num">${d > 0 ? '+' : d < 0 ? '-' : ''}${Math.abs(d)}¢</td></tr>`;
  }).join('');

const PAGE = {
  updated,
  updatedText: R.longDate(updated),
  updatedNote: P ? `The rates come from IRS news release ${P.ir}` : 'The IRS rate table and the IRS news releases were checked that day',
  layout: 'article',
  hideDefaultChecked: true,
  checkedNote: P
    ? `The 2027 figures were taken from ${P.ir}; the 2026 figures and the announcement dates were read on irs.gov.`
    : `The IRS rate table (page updated July 28, 2026) and the IRS news releases were read on ${checked}: no 2027 rate had been published. Announcement dates and rates come from the releases named in the table.`,
  badge: P ? `2027 IRS rate: ${biz} a mile for business` : `2027 rate not announced (checked ${checked})`,
  title: P ? `2027 IRS Mileage Rate: ${biz} a Mile From January 1` : '2027 IRS Mileage Rate: Not Out Yet, Date and Rates Now',
  h1: '2027 IRS Mileage Rate',
  cardTitle: '2027 IRS mileage rate',
  blurb: P ? `${biz} business, ${med} medical, 14¢ charity` : 'Announcement date, and what to use until then',
  description: P
    ? `The IRS mileage rate for 2027 is ${biz} per business mile from January 1, ${med} medical and moving, 14¢ charity. Which rate goes on December and January trips.`
    : `The IRS has not announced the 2027 mileage rate (checked ${checked}). When it usually comes out, and why December trips stay at ${c(now.business)} when paid in January.`,
  keyword: '2027 irs mileage rate',
  leadHtml: P
    ? `For miles driven from January 1, 2027 the IRS standard mileage rate is <strong>${biz} a mile</strong> for business, ${change}. Trips up to December 31, 2026 keep the 2026 rates. The log below applies the right rate by date.`
    : `The IRS has not set the 2027 rate yet (checked ${checked}). Trips up to December 31, 2026 use the 2026 rates: <strong>${c(now.business)} a business mile</strong> since July 1 and ${c(first.business)} before. Here is when the new rate normally comes out, and what to write in your log until it does.`,
  answerHtml: P
    ? `<p><strong>2027 IRS standard mileage rates:</strong> ${biz} a mile for business, ${med} for medical care and for moving by active-duty military, and 14¢ for charity. They apply to miles driven on or after January 1, 2027 and were announced on ${R.longDate(P.announced)} (${P.ir}).</p>`
    : `<p><strong>Short answer:</strong> there is no 2027 IRS mileage rate yet. For the last five years the IRS announced the next year's rate between December 14 and December 29, to apply from January 1. In force until December 31, 2026: ${c(now.business)} business, ${c(now.medical)} medical and moving, 14¢ charity.</p>`,
  sources: (P ? ['irsNews2027', 'irsNotice2027'] : []).concat(['irsRates', 'irsMidyear', 'irsNotice', 'pub463', 'irsStatute']),
  extraSources: [],
  related: ['mileage-log-2026-irs-rate', 'irs-mileage-rate-history', 'irs-mileage-log-requirements', 'free-mileage-log-template', 'forgot-to-track-mileage', 'mileage-log-self-employed'],
  sectionsBefore: [
    {
      h: 'Which rate goes on which trip',
      id: 'which-rate',
      p: ['The date you drove decides the rate, not the date you are paid or the date you file. A trip on December 30, 2026 that your employer pays in January 2027 is still a 2026 trip.'],
      html: '<div class="table-wrap"><table class="data"><thead><tr><th>You drove</th><th class="num">Business</th><th class="num">Medical or moving</th><th class="num">Charity</th></tr></thead><tbody>' +
        `<tr><td>January 1 to June 30, 2026</td><td class="num">${c(first.business)}</td><td class="num">${c(first.medical)}</td><td class="num">14¢</td></tr>` +
        `<tr><td>July 1 to December 31, 2026</td><td class="num">${c(now.business)}</td><td class="num">${c(now.medical)}</td><td class="num">14¢</td></tr>` +
        (P ? `<tr><td><strong>From January 1, 2027</strong></td><td class="num"><strong>${biz}</strong></td><td class="num"><strong>${med}</strong></td><td class="num"><strong>14¢</strong></td></tr>`
          : '<tr><td><strong>From January 1, 2027</strong></td><td class="num">Not announced</td><td class="num">Not announced</td><td class="num">14¢</td></tr>') +
        '</tbody><caption>Cents per mile. The moving rate is only for active-duty military and certain intelligence community members. The charity rate is written into section 170(i) of the tax code, so the yearly announcement does not change it.</caption></table></div>'
    },
    {
      h: P ? 'When the IRS announced it, and the years before' : 'When will the IRS announce the 2027 mileage rate?',
      id: 'announcement',
      p: P ? [] : ['The IRS does not publish a date in advance. These are the last five announcements:'],
      html: '<div class="table-wrap"><table class="data"><thead><tr><th>Rate year</th><th>Announced</th><th>IRS release</th><th class="num">Business rate</th><th class="num">Change</th></tr></thead><tbody>' + announcedRows +
        '</tbody><caption>Change is measured against the rate in force that December. All rates back to 2011 are in the <a href="/irs-mileage-rate-history">IRS mileage rate history</a>.</caption></table></div>'
    }
  ],
  tips: [
    'Read the odometer on December 31 or January 1 and write it in both logs: the end of 2026 and the start of 2027',
    `Close the 2026 log with two business totals, January to June (${c(first.business)}) and July to December (${c(now.business)})`,
    P ? `Start a new log for 2027 and price its trips at ${biz}` : 'Start a new log for 2027 with date, destination, purpose and miles, and leave the rate open until the IRS publishes it',
    'First business year for the car? Decide on the standard rate now: for a car you own you have to choose it in that first year, and for a leased car you then keep it for the whole lease',
    'Keep parking and toll receipts for business trips; they are deducted on top of the mileage rate'
  ],
  tipsHeading: 'January 1 checklist for your mileage log',
  sections: [
    P ? {
      h: `Is ${biz} high or low?`,
      id: 'compare',
      p: [`The 2027 business rate is ${change}. January rates since 2012 have gone up in some years and down in others; the mid-year increases of July 2011, July 2022 and July 2026 were the exceptions. The <a href="/irs-mileage-rate-history">rate history</a> lists every change.`]
    } : {
      h: `Will the 2027 rate be higher than ${c(now.business)}?`,
      id: 'direction',
      p: [
        'Nobody outside the IRS knows, and a figure you read before the announcement is a guess. The business rate comes from a yearly study of what it costs to own and run a car, so it can move either way: of the 15 January rates since 2012, nine were higher than the rate in force the December before, five were lower and one was the same.',
        `2026 had a mid-year increase, like 2011 and 2022. After July 2011 the rate stayed at 55.5¢ in January 2012; after July 2022 it rose again, from 62.5¢ to 65.5¢ in January 2023.`
      ]
    },
    {
      h: 'If you pay or claim reimbursement',
      id: 'reimbursement',
      p: [
        `Split a claim that crosses New Year at January 1. The <a href="/mileage-reimbursement-form">mileage reimbursement form</a> and the <a href="/mileage-reimbursement-calculator">reimbursement calculator</a> price each 2026 trip at the rate for its date${P ? ` and 2027 trips at ${biz}` : '; for a 2027 trip they use the rate you enter as the employer rate until the IRS figure is out'}. Medical trips are covered on the <a href="/medical-mileage-deduction">medical mileage</a> page.`
      ]
    }
  ],
  faq: P ? [
    { q: 'What is the IRS mileage rate for 2027?', a: `${biz.replace('¢', ' cents')} a mile for business driving from January 1, 2027, ${med.replace('¢', ' cents')} for medical and moving miles and 14 cents for charity (${P.ir}).` },
    { q: 'When does the 2027 mileage rate start?', a: 'With trips driven on or after January 1, 2027. Trips up to December 31, 2026 use the 2026 rates, even if they are paid or claimed later.' },
    { q: 'Which rate do I use for my 2026 tax return?', a: `The 2026 rates: ${c(first.business)} a business mile for January 1 to June 30, 2026 and ${c(now.business)} from July 1 to December 31.` },
    { q: 'What is the 2027 charity mileage rate?', a: '14 cents a mile. It is set by section 170(i) of the tax code, not by the yearly announcement.' }
  ] : [
    { q: 'What is the IRS mileage rate for 2027?', a: `It had not been announced on ${checked}. Until December 31, 2026 the business rate is ${c(now.business)} a mile, the medical and moving rate ${c(now.medical)} and the charity rate 14¢.` },
    { q: 'When will the IRS announce the 2027 mileage rate?', a: 'The IRS gives no date in advance. The last five announcements came on December 17, 2021, December 29, 2022, December 14, 2023, December 19, 2024 and December 29, 2025.' },
    { q: `Can I use ${c(now.business)} for trips in January 2027?`, a: `Not as the IRS rate: ${c(now.business)} covers miles driven from July 1 to December 31, 2026. Log the January miles now and apply the 2027 rate when it is published. An employer may pay any rate it chooses in the meantime.` },
    { q: 'My December trip is paid in January. Which rate applies?', a: `The rate for the day you drove. A trip on or before December 31, 2026 uses the 2026 rate, ${c(now.business)} a business mile since July 1.` },
    { q: 'What will the 2027 charity mileage rate be?', a: '14 cents a mile, unless Congress changes the law. It is set by section 170(i) of the tax code, not by the yearly IRS announcement.' }
  ]
};

module.exports = { 'irs-mileage-rate-2027': PAGE };
