const { chai, newHousehold } = require('./support/household');
const { expect } = chai;
const { colorsFor } = require('../src/avatars');

describe('Avatars', () => {
  const members = (...names) => names.map(username => ({ username, color: null }));

  it('give every roommate their own color', () => {
    expect(colorsFor(members('Ann', 'Ben', 'Cas'))).to.deep.equal({ Ann: 'orange', Ben: 'blue', Cas: 'pink' });
  });

  it('use the color someone picked, and give the others what is left', () => {
    expect(colorsFor([{ username: 'Ann', color: null }, { username: 'Ben', color: 'orange' }])).to.deep.equal({ Ann: 'blue', Ben: 'orange' });
  });

  it('reuse colors in a big household', () => {
    const colors = colorsFor(members(...'ABCDEFGHI'));
    expect(colors.I).to.equal(colors.A);
  });

  it('show the whole household on the home page', async () => {
    const [ann] = await newHousehold('Ann', 'Ben');
    const page = (await ann.get('/home')).text;
    expect(page).to.include('avatar-orange').and.to.include('avatar-blue');
  });
});
