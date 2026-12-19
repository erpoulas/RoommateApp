const { chai, newHousehold } = require('./support/household');
const { expect } = chai;
const { daysOfMonth } = require('../src/calendar');

describe('The calendar', () => {
  let ann;
  before(async () => { [ann] = await newHousehold('Ann'); });

  it('shows whole weeks, Monday to Sunday', () => {
    const days = daysOfMonth({ month: '2026-12', today: '2026-12-19', tasks: [], events: [] });
    expect(days).to.have.lengthOf(35);
    expect(days[0]).to.include({ number: 30, isOutside: true });
    expect(days.find(day => day.isToday).label).to.equal('Saturday, Dec 19');
  });

  it('shows a task on its due date and on the dates it repeats', async () => {
    await ann.post('/add-task').send({ taskName: 'Descale the kettle', frequency: 'monthly', dueDate: '2031-03-15' });
    expect((await ann.get('/calendar?month=2031-02')).text).to.include('Nothing is planned this month');
    expect((await ann.get('/calendar?month=2031-03')).text).to.include('March 2031').and.to.include('Descale the kettle');
    expect((await ann.get('/calendar?month=2031-04')).text).to.include('Descale the kettle');
  });

  it('opens this month if the address makes no sense', async () => {
    for (const month of ['2026-13', 'x', '']) {
      expect((await ann.get(`/calendar?month=${month}`)).text).to.include('day-today');
    }
  });
  it('shows a guest on every day of their stay', async () => {
    await ann.post('/events').type('form').send({ title: 'Sam', kind: 'guest', start: '2031-03-03', end: '2031-03-05', repeats: 'never' });
    const page = await ann.get('/calendar?month=2031-03');
    expect(page.text.match(/<li class="guest"><span>Sam</g)).to.have.lengthOf(3);
  });

  it('repeats a bill every month until it is removed', async () => {
    await ann.post('/events').type('form').send({ title: 'Internet', kind: 'bill', start: '2031-01-31', repeats: 'monthly' });
    const page = await ann.get('/calendar?month=2031-02');
    expect(page.text.match(/<li class="bill"><span>Internet</g)).to.have.lengthOf(1);
    const [, id] = page.text.match(/remove-event\/(\d+)/);

    const [stranger] = await newHousehold('Stranger');
    await stranger.post(`/remove-event/${id}`);
    expect((await ann.get('/calendar?month=2031-02')).text).to.include('Internet');
    await ann.post(`/remove-event/${id}`);
    expect((await ann.get('/calendar?month=2031-02')).text).to.not.include('Internet');
  });

  it('asks for a name and a real date', async () => {
    const event = { title: 'Party', kind: 'event', start: '2031-03-03', repeats: 'never' };
    expect(await ann.post('/events').type('form').send({ ...event, title: ' ' })).to.have.status(400);
    expect(await ann.post('/events').type('form').send({ ...event, start: '2031-02-31' })).to.have.status(400);
  });
});
