const { chai, newHousehold, taskIds } = require('./support/household');
const { expect } = chai;
const { addDays, addMonths, todayFor } = require('../src/dates');
const { losersOf } = require('../src/roundup');

const today = todayFor({ headers: {} });
// The 1st of a month that hasn't started yet, so every date in it can be picked
const future = `${addMonths(today.slice(0, 7), 2)}-01`;
const heart = (agent, start, end = '', reason = 'trip') => agent.post('/hearts').type('form').send({ start, end, reason });
const karma = async agent => Number((await agent.get('/home')).text.match(/(-?\d+) karma/)[1]);

describe('Hearts', () => {
  it('put your time off on the calendar', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    await heart(ann, future, addDays(future, 3), 'exam');
    const page = (await ben.get(`/calendar?month=${future.slice(0, 7)}`)).text;
    expect(page.match(/<li class="away"><span>Away: Ann[^<]*\(exam\)</g)).to.have.lengthOf(4);
  });

  it('run out after three a month, and the last one costs karma', async () => {
    const [ann] = await newHousehold('Ann');
    await heart(ann, future);
    await heart(ann, addDays(future, 1));
    expect(await karma(ann)).to.equal(0);
    expect(await heart(ann, addDays(future, 2))).to.have.status(200);
    expect(await karma(ann)).to.equal(-100);
    expect(await heart(ann, addDays(future, 3))).to.have.status(400);
    expect(await heart(ann, `${addMonths(future.slice(0, 7), 1)}-01`)).to.have.status(200);
  });

  it('come back, with the karma, if you cancel before your time off', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    for (const day of [0, 1, 2]) await heart(ann, addDays(future, day));
    const [, id] = (await ann.get('/account')).text.match(/cancel-heart\/(\d+)/);
    await ben.post(`/cancel-heart/${id}`);
    expect(await karma(ann)).to.equal(-100);
    await ann.post(`/cancel-heart/${id}`);
    expect(await karma(ann)).to.equal(0);
    expect(await heart(ann, future)).to.have.status(200);
  });

  it("can't be cancelled once your time off has started", async () => {
    const [ann] = await newHousehold('Ann');
    await heart(ann, today);
    expect((await ann.get('/account')).text).to.include('2 hearts left').and.to.not.include('cancel-heart');
  });

  it('need real dates: not in the past, a week at most, and not twice', async () => {
    const [ann] = await newHousehold('Ann');
    expect(await heart(ann, 'soon')).to.have.status(400);
    expect(await heart(ann, addDays(today, -1))).to.have.status(400);
    expect(await heart(ann, addDays(future, 1), future)).to.have.status(400);
    expect(await heart(ann, future, addDays(future, 7))).to.have.status(400);
    expect(await heart(ann, future, addDays(future, 6))).to.have.status(200);
    expect(await heart(ann, addDays(future, 6))).to.have.status(400);
  });

  it('keep Randomize from giving you tasks while you are away', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    await heart(ann, today);
    for (let i = 0; i < 8; i++) await ben.post('/add-task').send({ taskName: 'Mop', frequency: 'daily' });
    await ben.post('/random-assign-tasks');
    const ids = taskIds(await ben.get('/tasks'));
    for (const id of ids) {
      expect((await ben.post(`/complete-task/${id}`)).text).to.include(ben.username);
    }
    expect(ids).to.have.lengthOf(8);
  });

  it('keep you from losing the week', async () => {
    const ann = { username: 'Ann', tasks: ['Mop', 'Dust'] };
    const ben = { username: 'Ben', tasks: ['Mop'] };
    const cas = { username: 'Cas', tasks: [], isAway: true };
    expect(losersOf([ann, ben, cas])).to.deep.equal(['Ben']);
    expect(losersOf([ann, cas])).to.deep.equal([]);
    expect(losersOf([cas])).to.deep.equal([]);

    const [dee] = await newHousehold('Dee');
    await heart(dee, today);
    expect((await dee.get('/roundup')).text).to.include('Took time off');
  });
});
