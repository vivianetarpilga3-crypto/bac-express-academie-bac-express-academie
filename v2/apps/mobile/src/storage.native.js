import * as SQLite from 'expo-sqlite';
let db;
function open(){if(!db){db=SQLite.openDatabaseAsync('bac-express-mobile-05.db').then(async d=>{await d.execAsync('CREATE TABLE IF NOT EXISTS local_state (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);');return d});db.catch(()=>{db=null})}return db}
export async function load(){const d=await open();const row=await d.getFirstAsync('SELECT body FROM local_state WHERE id=1');return row?JSON.parse(row.body):null}
export async function save(state){const d=await open();await d.runAsync('INSERT INTO local_state(id,body) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',JSON.stringify(state))}
export const isVolatile=()=>false;
