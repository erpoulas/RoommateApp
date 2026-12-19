const { chai, newHousehold } = require('./support/household');
const { expect } = chai;

describe('Error pages', () => {
  let ann;
  before(async () => { [ann] = await newHousehold('Ann'); });

  it('show a way back when a page does not exist', async () => {
    const page = await ann.get('/no-such-page').set('Accept', 'text/html');
    expect(page).to.have.status(404);
    expect(page.text).to.include('find that page').and.to.include('href="/home"');
  });

  it('keep the details to themselves when something breaks', async () => {
    const page = await ann.post('/create-group').set('Accept', 'text/html').send({});
    expect(page).to.have.status(500);
    expect(page.text).to.include('Something went wrong').and.to.not.include('group_name');
  });
});
