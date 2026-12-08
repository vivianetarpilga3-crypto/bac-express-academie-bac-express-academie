const KEY='bac-express-mobile-05';
// localStorage can be missing or throw (private browsing, sandboxed frames). In that case
// the session keeps working in memory and says so, instead of locking the app.
let memory=null,volatile=false;
function store(){try{const s=globalThis.localStorage;const probe=KEY+':probe';s.setItem(probe,'1');s.removeItem(probe);return s}catch{volatile=true;return null}}
export const isVolatile=()=>volatile;
export async function load(){const s=store();if(!s)return memory?JSON.parse(memory):null;const v=s.getItem(KEY);return v?JSON.parse(v):null}
export async function save(state){const s=store(),body=JSON.stringify(state);if(!s){memory=body;return}s.setItem(KEY,body)}
