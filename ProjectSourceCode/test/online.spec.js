// What changes once the app is on the internet instead of on your own computer
const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;
const createTables = require('../src/create-tables');

const overHttps = request => request.redirects(0).set('X-Forwarded-Proto', 'https');
const cookieOf = response => (response.headers['set-cookie'] || []).join();

describe('Online', () => {
  it('only sends the login cookie over https, and not from other sites', async () => {
    const cookie = cookieOf(await overHttps(chai.request(app).post('/demo')));
    expect(cookie).to.include('Secure').and.to.include('SameSite=Lax');
  });

  it('lets the demo run inside the portfolio site', async () => {
    const response = await overHttps(chai.request(app).post('/demo').set('Sec-Fetch-Dest', 'iframe'));
    expect(cookieOf(response)).to.include('SameSite=None').and.to.include('Partitioned');
    expect(response).to.have.header('content-security-policy', "frame-ancestors 'self' https://erpoulas.com");
  });

  it('asks you to log in before you make or join a household', async () => {
    for (const path of ['/create-group', '/join-group']) {
      const response = await chai.request(app).post(path).send({ groupName: 'X', groupCode: '1' });
      expect(response.redirects.pop()).to.match(/\/login$/);
    }
  });

  it('keeps running when a form is missing something', async () => {
    expect(await chai.request(app).post('/register').send({ username: 'nobody' })).to.have.status(400);
    const [ann] = await newHousehold('Ann');
    expect(await ann.post('/create-group').send({})).to.have.status(500);
    expect(await ann.get('/home')).to.have.status(200);
  });

  it('can set up its tables again without losing anything', async () => {
    const [ann] = await newHousehold('Ann');
    await createTables();
    expect(await ann.get('/home')).to.have.status(200);
  });
});
