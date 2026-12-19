// What the loser of the week does for the winner.

const REWARDS = [
  { id: 'drinks', label: 'Buy drinks', one: 'buys drinks', many: 'buy drinks' },
  { id: 'laundry', label: 'Do laundry', one: 'does laundry', many: 'do laundry' },
  { id: 'dinner', label: 'Buy dinner', one: 'buys dinner', many: 'buy dinner' },
  { id: 'cook', label: 'Serve dinner', one: 'serves dinner', many: 'serve dinner' },
  { id: 'gift', label: 'Small gift', one: 'gets a small gift', many: 'get a small gift' },
  { id: 'treat', label: 'Sweet treat', one: 'gets a sweet treat', many: 'get a sweet treat' }
];

const isReward = id => REWARDS.some(reward => reward.id === id);
const randomReward = () => REWARDS[Math.floor(Math.random() * REWARDS.length)].id;

// "Theo buys drinks for Maya"
function rewardSentence(id, losers, winners) {
  const reward = REWARDS.find(option => option.id === id);
  return `${losers.join(' and ')} ${losers.length === 1 ? reward.one : reward.many} for ${winners.join(' and ')}`;
}

class Rewards {
  constructor(db) {
    this.db = db;
  }

  // The reward for the week that starts on this Monday. It stays the same until someone picks another one.
  async findForWeek(groupId, monday) {
    const row = await this.db.oneOrNone(
      `SELECT reward FROM rewards WHERE group_id = $1 AND week_start <= $2 ORDER BY week_start DESC LIMIT 1`,
      [groupId, monday]
    );
    return row && row.reward;
  }

  pick(groupId, monday, reward) {
    return this.db.none(
      `INSERT INTO rewards (group_id, week_start, reward) VALUES ($1, $2, $3)
       ON CONFLICT (group_id, week_start) DO UPDATE SET reward = $3`,
      [groupId, monday, reward]
    );
  }
}

module.exports = { REWARDS, Rewards, isReward, randomReward, rewardSentence };
