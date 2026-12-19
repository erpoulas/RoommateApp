const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;
const db = require('../src/database');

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

  it('locks an account for a while after ten wrong passwords', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    const login = account => chai.request.agent(app).post('/login').send(account);
    const guess = () => login({ ...ann.account, password: 'a wrong guess' });

    for (let i = 0; i < 10; i++) expect(await guess()).to.have.status(400);
    expect(await guess()).to.have.status(429);
    expect((await login(ann.account)).text).to.include('Too many tries');
    expect((await login(ben.account)).redirects.pop()).to.match(/\/home$/);

    // Sixteen minutes later
    await db.none(`UPDATE failed_logins SET first_try = first_try - INTERVAL '16 minutes' WHERE username = $1`, [ann.username]);
    expect((await login(ann.account)).redirects.pop()).to.match(/\/home$/);
  });

  it('forgets wrong passwords once you get in', async () => {
    const [ann] = await newHousehold('Ann');
    const login = password => chai.request.agent(app).post('/login').send({ ...ann.account, password });
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 9; i++) await login('a wrong guess');
      expect((await login(ann.account.password)).redirects.pop()).to.match(/\/home$/);
    }
  });
});

describe('Signing up', () => {
  it('needs a password of at least 8 characters', async () => {
    const signUp = password => chai.request(app).post('/register').send({ username: `new-${Date.now()}`, password });
    expect(await signUp('1234567')).to.have.status(400);
    expect((await signUp('1234567')).text).to.include('at least 8 characters');
    expect(await signUp('12345678')).to.have.status(200);
  });
});
