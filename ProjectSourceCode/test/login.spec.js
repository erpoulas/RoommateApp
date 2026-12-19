const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('Logging in', () => {
  it('goes straight home when you already have a household', async () => {
    const [ann] = await newHousehold('Ann');
    const browser = chai.request.agent(app);
    const page = await browser.post('/login').send(ann.account);
    expect(page.redirects.pop()).to.match(/\/home$/);
  });
});
