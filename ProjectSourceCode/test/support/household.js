// Makes real accounts in a new household for a test, through the same pages people use.

const chai = require('chai');
chai.use(require('chai-http'));
const app = require('../../src/index').listen(0); // any free port

// All browsers share one server, so it's only closed once every test is done
after(() => app.close());

let count = 0;

// newHousehold('Ann', 'Ben') gives back one browser ("agent") per person, already logged in
async function newHousehold(...names) {
  const household = `${Date.now()}${count++}`;
  const agents = [];
  let code;
  for (const name of names) {
    const agent = chai.request.agent(app);
    const account = { username: `${name}-${household}`, password: 'a test password' };
    await agent.post('/register').send(account);
    await agent.post('/login').send(account);
    if (code) {
      await agent.post('/join-group').send({ groupCode: code });
    } else {
      await agent.post('/create-group').send({ groupName: 'Test house' });
      code = (await agent.get('/settings')).text.match(/>\s*(\d{6})\s*</)[1];
    }
    agent.username = account.username;
    agent.account = account;
    agents.push(agent);
  }
  return agents;
}

const taskIds = page => [...page.text.matchAll(/completeTask\((\d+)\)/g)].map(match => match[1]);

module.exports = { app, chai, newHousehold, taskIds };
