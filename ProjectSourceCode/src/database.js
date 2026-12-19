// Connects to the Postgres database.

const { attachDatabasePool } = require('@vercel/functions');
const pgp = require('pg-promise')();

// Online, the host gives one address with everything in it. Docker uses separate settings from .env.
const db = pgp(process.env.DATABASE_URL || {
  host: process.env.POSTGRES_HOST, // the database server
  port: process.env.POSTGRES_PORT, // the database port
  database: process.env.POSTGRES_DB, // the database name
  user: process.env.POSTGRES_USER, // the user account to connect with
  password: process.env.POSTGRES_PASSWORD, // the password of the user account
});

// Vercel pauses the app when nobody uses it. This closes unused connections first.
attachDatabasePool(db.$pool);

module.exports = db;
