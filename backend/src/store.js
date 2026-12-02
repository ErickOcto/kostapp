// In-memory data store.
// Course rule (Assignment 9, Q2b-iii): no database. All data is hardcoded JSON
// (src/data/seed.json) loaded into memory when the server starts.
// Changes live in memory until the process restarts.
const seed = require('./data/seed.json');

let db;

function reset() {
  db = structuredClone(seed);
}

function nextId(collection) {
  return db[collection].reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

function data() {
  return db;
}

reset();

module.exports = { data, nextId, reset };
