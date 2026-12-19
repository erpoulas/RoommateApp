const { expect } = require('chai');
const { colorsFor } = require('../src/avatars');

describe('Avatars', () => {
  it('give every roommate their own color', () => {
    expect(colorsFor(['Ann', 'Ben', 'Cas'])).to.deep.equal({ Ann: 'orange', Ben: 'blue', Cas: 'pink' });
  });

  it('reuse colors in a big household', () => {
    const colors = colorsFor(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(colors.F).to.equal(colors.A);
  });
});
