const { app, chai, newHousehold } = require('./support/household');
const { expect } = chai;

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
});
