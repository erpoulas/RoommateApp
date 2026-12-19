// Picking what the loser of the week does for the winner

const { startOfWeek, todayFor } = require('../dates');
const { REWARDS, isReward, randomReward } = require('../rewards');
const inHousehold = require('./in-household');

function addRewardRoutes(app, { rewards }) {
  app.get('/rewards', inHousehold(async (req, res) => {
    const picked = await rewards.findForWeek(req.session.groupId, startOfWeek(todayFor(req)));
    res.render('pages/rewards', { rewards: REWARDS.map(reward => ({ ...reward, isPicked: reward.id === picked })) });
  }));

  // Only this week's reward can change, so nobody can rewrite a week that's over
  app.post('/rewards', inHousehold(async (req, res) => {
    const reward = req.body.reward === 'random' ? randomReward() : req.body.reward;
    if (!isReward(reward)) return res.status(400).send('Please pick a reward from the list.');
    await rewards.pick(req.session.groupId, startOfWeek(todayFor(req)), reward);
    res.redirect('/rewards');
  }));
}

module.exports = addRewardRoutes;
