import * as SQLite from 'expo-sqlite';
let db;
function open(){if(!db){db=SQLite.openDatabaseAsync('bac-express-mobile-05.db').then(async d=>{await d.execAsync('CREATE TABLE IF NOT EXISTS local_state (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);');return d});db.catch(()=>{db=null})}return db}
export async function load(){const d=await open();const row=await d.getFirstAsync('SELECT body FROM local_state WHERE id=1');return row?JSON.parse(row.body):null}
export async function save(state){const d=await open();await d.runAsync('INSERT INTO local_state(id,body) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',JSON.stringify(state))}

async function auditDB(){const d=await open();await d.execAsync("CREATE TABLE IF NOT EXISTS calibration_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, body TEXT NOT NULL);");return d}
export async function appendCalibrationAudit(record){const d=await auditDB();await d.runAsync("DELETE FROM calibration_audit WHERE at < ?",Date.now()-7*86400000);await d.runAsync("INSERT INTO calibration_audit(at,body) VALUES(?,?)",Date.now(),JSON.stringify(record))}
export async function readCalibrationAudits(){const d=await auditDB();await d.runAsync("DELETE FROM calibration_audit WHERE at < ?",Date.now()-7*86400000);return (await d.getAllAsync("SELECT body FROM calibration_audit ORDER BY id")).map(x=>JSON.parse(x.body))}
