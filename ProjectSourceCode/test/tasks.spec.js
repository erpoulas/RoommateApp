const { chai, newHousehold, taskIds } = require('./support/household');
const { expect } = chai;

describe('Tasks', () => {
  let ann;
  let ben;
  let stranger;

  beforeEach(async () => {
    [ann, ben] = await newHousehold('Ann', 'Ben');
    [stranger] = await newHousehold('Stranger');
  });

  const addTask = async task => {
    await ann.post('/add-task').send({ taskName: 'Mop', frequency: 'daily', ...task });
    await ann.post('/random-assign-tasks');
  };

  it('can only be ticked off by the same household', async () => {
    await addTask();
    const [id] = taskIds(await ann.get('/tasks'));
    expect(await stranger.post(`/complete-task/${id}`)).to.have.status(404);
  });

  it('only give karma once', async () => {
    await addTask();
    const [id] = taskIds(await ann.get('/tasks'));
    expect(await ben.post(`/complete-task/${id}`)).to.have.status(200);
    expect(await ben.post(`/complete-task/${id}`)).to.have.status(404);
  });
});
