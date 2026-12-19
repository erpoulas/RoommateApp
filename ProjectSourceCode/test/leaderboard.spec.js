const { chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('The leaderboard', () => {
  it('only lists your own household, ranked from 1', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    const page = await ann.get('/leaderboard');
    expect(page.text).to.include(ann.username).and.to.include(ben.username);
    expect(page.text).to.not.include('charlie'); // from the sample data
    const ranks = [...page.text.matchAll(/<tr>\s*<td[^>]*>(\d+)</g)].map(match => match[1]);
    expect(ranks).to.deep.equal(['1', '2']);
  });
});
