const KEY='bac-express-mobile-lab-v1';
export async function load(){const s=globalThis.localStorage.getItem(KEY);return s?JSON.parse(s):null}
export async function save(state){globalThis.localStorage.setItem(KEY,JSON.stringify(state))}
