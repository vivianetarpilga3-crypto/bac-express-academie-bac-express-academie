const KEY='bac-express-mobile-05';
export async function load(){const s=globalThis.localStorage.getItem(KEY);return s?JSON.parse(s):null}
export async function save(state){globalThis.localStorage.setItem(KEY,JSON.stringify(state))}

const AUDIT_KEY="bac-express-calibration-audit-v1";
export async function readCalibrationAudits(){const rows=JSON.parse(globalThis.localStorage.getItem(AUDIT_KEY)||"[]").filter(x=>x.storedAt>=Date.now()-7*86400000);globalThis.localStorage.setItem(AUDIT_KEY,JSON.stringify(rows));return rows.map(x=>x.record)}
export async function appendCalibrationAudit(record){const rows=JSON.parse(globalThis.localStorage.getItem(AUDIT_KEY)||"[]").filter(x=>x.storedAt>=Date.now()-7*86400000);rows.push({storedAt:Date.now(),record});globalThis.localStorage.setItem(AUDIT_KEY,JSON.stringify(rows))}
