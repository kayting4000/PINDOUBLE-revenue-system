const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

// SQLite database lives in /database/erp_revenue.db (zero external DB setup).
// NOTE: better-sqlite3 has no prebuilt binary for Node 26 on this machine and
// there is no C++ toolchain to build it from source, so we use sql.js
// (pure-JS SQLite via WASM) which installs and runs immediately on Node 26.
const dbPath = process.env.PINDOUBLE_DB_PATH
  ? path.resolve(process.env.PINDOUBLE_DB_PATH)
  : path.join(__dirname, '..', 'database', 'erp_revenue.db');
const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');
const authMigrationPath = path.join(__dirname, 'migrations', '001_auth_audit.sql');

let dbPromise = null;

async function initDatabase() {
  const SQL = await initSqlJs();
  const existed = fs.existsSync(dbPath);
  let db;
  if (existed) {
    try {
      db = new SQL.Database(fs.readFileSync(dbPath));
    } catch (e) {
      console.warn('[ERP DB] Could not load existing database, reseeding:', e.message);
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }
  db.exec('PRAGMA foreign_keys = ON');
  if (!existed) {
    db.exec(fs.readFileSync(schemaPath, 'utf8'));
    db.exec(fs.readFileSync(seedPath, 'utf8'));
    console.log(`[ERP DB] Initialized ${dbPath} (schema + seed)`);
  } else {
    console.log(`[ERP DB] Loaded existing database ${dbPath}`);
  }
  db.exec(fs.readFileSync(authMigrationPath, 'utf8'));
  fs.writeFileSync(dbPath, db.export());
  return db;
}

function getDbPromise() {
  if (!dbPromise) dbPromise = initDatabase();
  return dbPromise;
}

function mapRow(vals, columns) {
  const row = {};
  for (let i = 0; i < columns.length; i++) row[columns[i]] = vals[i];
  return row;
}

async function all(sql, params = [], columns = []) {
  const db = await getDbPromise();
  const stmt = db.prepare(sql);
  stmt.bind(params || []);
  const rows = [];
  while (stmt.step()) {
    rows.push(mapRow(stmt.get(), columns));
  }
  stmt.reset();
  stmt.free();
  return rows;
}

async function get(sql, params = [], columns = []) {
  const rows = await all(sql, params, columns);
  return rows[0] || undefined;
}

async function run(sql, params = []) {
  const db = await getDbPromise();
  return db.run(sql, params || []);
}

async function exec(sql) {
  const db = await getDbPromise();
  return db.exec(sql);
}

async function exportDb() {
  const db = await getDbPromise();
  return db.export();
}

async function persist() {
  const buf = await exportDb();
  fs.writeFileSync(dbPath, buf);
}

module.exports = { all, get, run, exec, exportDb, persist };