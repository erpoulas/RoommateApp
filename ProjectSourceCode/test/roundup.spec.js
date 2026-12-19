const { chai, newHousehold, taskIds } = require('./support/household');
const { expect } = chai;
const { losersOf, winnersOf } = require('../src/roundup');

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

  it('names the winner of the week, and shares a tie', async () => {
    expect(winnersOf([{ username: 'Ann', tasks: ['Mop'] }, { username: 'Ben', tasks: [] }])).to.deep.equal(['Ann']);
    expect(winnersOf([{ username: 'Ann', tasks: ['Mop'] }, { username: 'Ben', tasks: ['Dust'] }])).to.deep.equal(['Ann', 'Ben']);
    expect(winnersOf([{ username: 'Ann', tasks: [] }])).to.deep.equal([]);
  });

  it('shows the winner with their karma for the week', async () => {
    const [ann] = await newHousehold('Ann');
    expect((await ann.get('/roundup')).text).to.not.include('class="winner"');
    await ann.post('/add-task').send({ taskName: 'Mop', frequency: 'daily' });
    await ann.post('/random-assign-tasks');
    await ann.post(`/complete-task/${taskIds(await ann.get('/tasks'))[0]}`);
    expect((await ann.get('/roundup')).text).to.include('class="winner"').and.to.include('+100</strong>gained');
  });

  it('names the loser of the week, unless everyone did the same', () => {
    const ann = { username: 'Ann', tasks: ['Mop', 'Dust'] };
    const ben = { username: 'Ben', tasks: ['Mop'] };
    const cas = { username: 'Cas', tasks: [] };
    expect(losersOf([ann, ben, cas])).to.deep.equal(['Cas']);
    expect(losersOf([ann, ben])).to.deep.equal(['Ben']);
    expect(losersOf([ann])).to.deep.equal([]);
    expect(losersOf([ann, ann])).to.deep.equal([]);
  });

  it('shows what the loser owes the winner', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    await ann.post('/add-task').send({ taskName: 'Mop', frequency: 'daily' });
    await ann.post('/random-assign-tasks');
    await ann.post(`/complete-task/${taskIds(await ann.get('/tasks'))[0]}`);
    expect((await ben.get('/roundup')).text).to.include('Pick a reward');

    await ben.post('/rewards').type('form').send({ reward: 'drinks' });
    const names = `(${ann.username}|${ben.username})`;
    expect((await ben.get('/roundup')).text).to.match(new RegExp(`${names} buys drinks for ${names}`));
  });
});
