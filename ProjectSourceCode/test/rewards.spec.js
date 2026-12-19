const { chai, newHousehold } = require('./support/household');
const { expect } = chai;
const { rewardSentence } = require('../src/rewards');

describe('Rewards', () => {
  it('say who owes whom', () => {
    expect(rewardSentence('drinks', ['Theo'], ['Maya'])).to.equal('Theo buys drinks for Maya');
    expect(rewardSentence('laundry', ['Theo', 'Priya'], ['Maya', 'Ann'])).to.equal('Theo and Priya do laundry for Maya and Ann');
  });

  it('are picked for the whole household', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    await ann.post('/rewards').type('form').send({ reward: 'dinner' });
    expect((await ben.get('/rewards')).text).to.match(/value="dinner"\s+checked/);
  });

  it('can be picked at random', async () => {
    const [ann] = await newHousehold('Ann');
    expect((await ann.get('/rewards')).text).to.not.include('checked');
    await ann.post('/rewards').type('form').send({ reward: 'random' });
    expect((await ann.get('/rewards')).text).to.include('checked');
  });

  it('have to be on the list', async () => {
    const [ann] = await newHousehold('Ann');
    expect(await ann.post('/rewards').type('form').send({ reward: 'a car' })).to.have.status(400);
  });
});
