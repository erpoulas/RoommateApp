const { app, chai, newHousehold, taskIds } = require('./support/household');
const { expect } = chai;

describe('The demo', () => {
  let visitor;
  let tasksPage;
  before(async () => {
    visitor = chai.request.agent(app);
    tasksPage = await visitor.post('/demo');
  });

  it('opens a sample household without signing up', () => {
    expect(tasksPage).to.have.status(200);
    expect(tasksPage.text).to.include("You're trying the demo").and.to.include('Maya');
    expect(tasksPage.text).to.not.include('#demo-');
  });

  it('fills every page with something to look at', async () => {
    expect((await visitor.get('/calendar')).text).to.include('Rent');
    expect((await visitor.get('/roundup')).text).to.match(/[1-9]\d* tasks? done/);
    expect((await visitor.get('/roundup')).text).to.include('Theo buys drinks for Maya');
    expect((await visitor.get('/home')).text).to.include('reminded you');
  });

  it('keeps each visitor in their own household', async () => {
    const other = chai.request.agent(app);
    await other.post('/demo');
    expect(await other.post(`/complete-task/${taskIds(tasksPage)[0]}`)).to.have.status(404);
    expect((await other.post('/create-group').send({ groupName: 'Real' })).redirects.pop()).to.match(/\/home$/);
  });

  it('leaves real accounts alone', async () => {
    const [ann] = await newHousehold('Ann');
    expect((await ann.post('/demo')).redirects.pop()).to.match(/\/home$/);
  });

  it('is really over after leaving', async () => {
    expect((await visitor.get('/logout')).text).to.not.include('trying the demo');
    expect((await visitor.get('/tasks')).redirects.pop()).to.match(/\/login$/);
  });
});
