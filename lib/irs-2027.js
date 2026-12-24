// The IRS standard mileage rates for 2027, in one place.
//
// null = not announced yet (checked on irs.gov on STATUS_CHECKED). When the IRS news release is out, replace null with the object
// below, using the figures from the release. The trip log, both calculators, the printable form, the rate history and the
// 2027 page then switch by themselves. Run `npm test` after the change (test/rates-2027.test.js covers both states).
//
//   { business: 0.00, medical: 0.00, announced: '2026-12-00', ir: 'IR-2026-000', irUrl: 'https://www.irs.gov/newsroom/...',
//     notice: 'Notice 2027-0', noticeUrl: 'https://www.irs.gov/pub/irs-drop/n-27-00.pdf' }
//
// business and medical are dollars per mile. The moving rate equals the medical rate; the charity rate is 14 cents by law.
module.exports = {
  RATES_2027: null,
  STATUS_CHECKED: '2026-12-24'
};
