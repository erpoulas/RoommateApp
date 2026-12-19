// Works out who won the week: whoever finished the most tasks. A tie has several winners.
function winnersOf(people) {
  const most = Math.max(...people.map(person => person.tasks.length));
  return most === 0 ? [] : people.filter(person => person.tasks.length === most).map(person => person.username);
}

// Whoever finished the fewest tasks. Nobody loses if everyone did the same.
function losersOf(people) {
  const counts = people.map(person => person.tasks.length);
  const fewest = Math.min(...counts);
  return fewest === Math.max(...counts) ? [] : people.filter(person => person.tasks.length === fewest).map(person => person.username);
}

module.exports = { losersOf, winnersOf };
