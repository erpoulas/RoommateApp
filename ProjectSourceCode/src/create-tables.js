// Creates the tables that don't exist yet. Docker does this by itself, but online
// it runs before the server starts (see "online" in package.json).

const fs = require('fs');
const path = require('path');
const db = require('./database');

const createTables = () => db.none(fs.readFileSync(path.join(__dirname, 'init_data/create.sql'), 'utf8'));

// Only when started on its own: "node src/create-tables.js"
if (require.main === module) {
  createTables()
    .then(() => console.log('The tables are ready'))
    .catch(err => {
      console.error('Could not create the tables:', err.message);
      process.exitCode = 1;
    })
    .finally(() => db.$pool.end());
}

module.exports = createTables;
