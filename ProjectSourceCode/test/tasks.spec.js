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
  it('are due on the day you pick', async () => {
    await addTask({ dueDate: '2031-03-15' });
    expect((await ann.get('/tasks')).text).to.include('due Mar 15');
  });

  it('are due today if a daily task has no date', async () => {
    await addTask();
    expect((await ann.get('/tasks')).text).to.include('due today');
  });
  it('come back after they are done, but not right away', async () => {
    await addTask();
    const [id] = taskIds(await ann.get('/tasks'));
    await ann.post(`/complete-task/${id}`);

    const page = await ann.get('/tasks');
    expect(page.text).to.include('Coming up again').and.to.include('Mop').and.to.include('back on');
    expect(taskIds(page)).to.have.lengthOf(0);
  });
  it('can be removed, but only by the same household', async () => {
    await addTask();
    const [, id] = (await ann.get('/tasks')).text.match(/remove-task\/(\d+)/);
    await stranger.post(`/remove-task/${id}`);
    expect((await ann.get('/tasks')).text).to.include('Mop');
    await ann.post(`/remove-task/${id}`);
    expect((await ann.get('/tasks')).text).to.not.include('Mop');
  });
});
