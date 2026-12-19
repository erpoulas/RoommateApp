const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;
const db = require('../src/database');

describe('The account page', () => {
  it('changes your avatar color for everyone', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    expect((await ben.get('/home')).text).to.not.include('avatar-pink');
    await ann.post('/account/color').type('form').send({ color: 'pink' });
    expect((await ben.get('/home')).text).to.include('avatar-pink');
  });

  it('only accepts colors from the list', async () => {
    const [ann] = await newHousehold('Ann');
    expect(await ann.post('/account/color').type('form').send({ color: 'x" onclick="' })).to.have.status(400);
  });

  it('changes your password if you know the current one', async () => {
    const [ann] = await newHousehold('Ann');
    const { username, password } = ann.account;
    const change = fields => ann.post('/account/password').type('form').send(fields);
    expect(await change({ current: 'wrong', next: 'a newer password' })).to.have.status(400);
    expect(await change({ current: password, next: 'short' })).to.have.status(400);
    expect(await change({ current: password, next: 'a newer password' })).to.have.status(200);

    const login = attempt => chai.request.agent(app).post('/login').send({ username, password: attempt });
    expect(await login(password)).to.have.status(400);
    expect((await login('a newer password')).redirects.pop()).to.match(/\/home$/);
  });

  it('hides the password form in the demo', async () => {
    const visitor = chai.request.agent(app);
    await visitor.post('/demo');
    expect((await visitor.get('/account')).text).to.include('Your color').and.to.not.include('Change password');
  });

  it('deletes your account, if you enter your password', async () => {
    const [ann, ben] = await newHousehold('Ann', 'Ben');
    const remove = password => ann.post('/account/delete').type('form').send({ password });
    expect(await remove('wrong')).to.have.status(400);
    expect((await ben.get('/leaderboard')).text).to.include(ann.username);

    const onAnotherDevice = chai.request.agent(app);
    await onAnotherDevice.post('/login').send(ann.account);
    expect((await remove(ann.account.password)).text).to.include('Your account is deleted');

    expect((await ben.get('/leaderboard')).text).to.not.include(ann.username);
    expect((await onAnotherDevice.get('/home')).redirects.pop()).to.match(/\/login$/);
    expect(await chai.request(app).post('/login').send(ann.account)).to.have.status(400);
  });

  it('deletes the household along with the last person in it', async () => {
    const [ann] = await newHousehold('Ann');
    const { group_id } = await db.one('SELECT group_id FROM users WHERE username = $1', [ann.username]);
    await ann.post('/account/delete').type('form').send({ password: ann.account.password });
    expect(await db.any('SELECT id FROM groups WHERE id = $1', [group_id])).to.deep.equal([]);
  });
});
