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
  it('works out when a task is due again', () => {
    const { nextDueDate } = dates;
    expect(nextDueDate('daily', '2026-12-19', '2026-12-19')).to.equal('2026-12-20');
    expect(nextDueDate('daily', '2026-12-10', '2026-12-19')).to.equal('2026-12-20');
    expect(nextDueDate('weekly', '2026-12-20', '2026-12-16')).to.equal('2026-12-27');
    expect(nextDueDate('weekly', '2026-11-29', '2026-12-16')).to.equal('2026-12-20');
    expect(nextDueDate('monthly', '2026-12-31', '2026-12-16')).to.equal('2027-01-31');
    expect(nextDueDate('monthly', '2027-01-31', '2027-01-31')).to.equal('2027-02-28');
    expect(nextDueDate('monthly', '2027-02-28', '2027-02-28')).to.equal('2027-03-31');
  });
  it('moves a monthly bill to the last day of a shorter month', () => {
    const bill = { start: '2026-01-31', end: '2026-01-31', repeats: 'monthly' };
    expect(dates.isOnDay(bill, '2026-02-28')).to.equal(true);
    expect(dates.isOnDay(bill, '2026-03-31')).to.equal(true);
    expect(dates.isOnDay(bill, '2026-03-28')).to.equal(false);
  });
});
