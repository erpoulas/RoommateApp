const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('Logging in', () => {
  it('goes straight home when you already have a household', async () => {
    const [ann] = await newHousehold('Ann');
    const browser = chai.request.agent(app);
    const page = await browser.post('/login').send(ann.account);
    expect(page.redirects.pop()).to.match(/\/home$/);
  });

  it('lets you try again if the username is wrong', async () => {
    const page = await chai.request(app).post('/login').send({ username: 'nobody at all', password: 'x' });
    expect(page).to.have.status(400);
    expect(page.text).to.include('Wrong Password or Username').and.to.include('action="/login"');
  });
});
