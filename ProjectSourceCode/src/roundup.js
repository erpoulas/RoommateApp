// Works out who won the week: whoever finished the most tasks. A tie has several winners.
function winnersOf(people) {
  const most = Math.max(...people.map(person => person.tasks.length));
  return most === 0 ? [] : people.filter(person => person.tasks.length === most).map(person => person.username);
}

module.exports = { winnersOf };
