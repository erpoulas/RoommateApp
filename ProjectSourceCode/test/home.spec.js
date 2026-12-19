const { chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('The home page', () => {
  it('works for a name with an apostrophe', async () => {
    const [liam] = await newHousehold("O'Brien");
    expect(await liam.get('/home')).to.have.status(200);
  });
});
