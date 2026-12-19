const { chai, newHousehold, taskIds } = require('./support/household');
const { expect } = chai;

describe('The weekly roundup', () => {
  it('counts what got done this week and what is left', async () => {
    const [ann] = await newHousehold('Ann');
    await ann.post('/add-task').send({ taskName: 'Mop', frequency: 'daily' });
    await ann.post('/random-assign-tasks');

    const before = (await ann.get('/roundup')).text;
    expect(before).to.include('0 tasks done').and.to.include('due today');

    await ann.post(`/complete-task/${taskIds(await ann.get('/tasks'))[0]}`);
    expect((await ann.get('/roundup')).text).to.include('1 task done').and.to.include('All done!');
    expect((await ann.get('/roundup?ago=1')).text).to.include('Last week').and.to.include('0 tasks done');
  });
});
