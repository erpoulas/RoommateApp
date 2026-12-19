const { chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('Reminders', () => {
  let ann;
  let ben;
  let bensTask;
  const bannerOf = async person => (await person.get('/home')).text.includes('reminded you');

  before(async () => {
    [ann, ben] = await newHousehold('Ann', 'Ben');
    // Tasks are handed out at random, so keep adding until Ben has one
    for (let i = 0; i < 30 && !bensTask; i++) {
      await ann.post('/add-task').send({ taskName: 'Mop', frequency: 'daily' });
      await ann.post('/random-assign-tasks');
      bensTask = (await ann.get('/remind')).text.match(/action="\/remind\/(\d+)"/)?.[1];
    }
  });

  it('cannot be sent to yourself or by another household', async () => {
    const [stranger] = await newHousehold('Stranger');
    await ben.post(`/remind/${bensTask}`);
    await stranger.post(`/remind/${bensTask}`);
    expect(await bannerOf(ben)).to.equal(false);
  });

  it('show up for the roommate until they dismiss it', async () => {
    const sent = await ann.post(`/remind/${bensTask}`);
    expect(sent.text).to.include('Reminded').and.to.not.include(`action="/remind/${bensTask}"`);
    expect(await bannerOf(ben)).to.equal(true);
    expect(await bannerOf(ann)).to.equal(false);

    await ann.post(`/dismiss-reminder/${bensTask}`);
    expect(await bannerOf(ben)).to.equal(true);
    await ben.post(`/dismiss-reminder/${bensTask}`);
    expect(await bannerOf(ben)).to.equal(false);
  });
});
