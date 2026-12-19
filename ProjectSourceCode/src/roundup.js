// Works out who won the week: whoever finished the most tasks. A tie has several winners.
function winnersOf(people) {
  const most = Math.max(...people.map(person => person.tasks.length));
  return most === 0 ? [] : people.filter(person => person.tasks.length === most).map(person => person.username);
}

// Whoever finished the fewest tasks. Nobody loses if everyone did the same, and
// people who used a heart that week can't lose.
function losersOf(people) {
  const most = Math.max(...people.map(person => person.tasks.length));
  const here = people.filter(person => !person.isAway);
  const fewest = Math.min(...here.map(person => person.tasks.length));
  return fewest === most ? [] : here.filter(person => person.tasks.length === fewest).map(person => person.username);
}

module.exports = { losersOf, winnersOf };
