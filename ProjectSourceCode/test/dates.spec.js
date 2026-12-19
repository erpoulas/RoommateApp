const { expect } = require('chai');
const dates = require('../src/dates');

describe('Dates', () => {
  it('picks a due date when there is none', () => {
    expect(dates.defaultDueDate('daily', '2026-12-16')).to.equal('2026-12-16');
    expect(dates.defaultDueDate('weekly', '2026-12-16')).to.equal('2026-12-20'); // Sunday
    expect(dates.defaultDueDate('monthly', '2026-12-16')).to.equal('2026-12-31');
  });

  it('only accepts real dates', () => {
    expect(dates.isDay('2028-02-29')).to.equal(true);
    for (const text of ['2026-02-31', '2026-2-3', 'tomorrow', '', undefined]) {
      expect(dates.isDay(text)).to.equal(false);
    }
  });
});
