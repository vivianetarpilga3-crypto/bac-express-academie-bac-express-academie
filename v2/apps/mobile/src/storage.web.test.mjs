import assert from 'node:assert/strict';
// 1. working localStorage
const mem=new Map();globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
let m=await import('./storage.web.js?a');
await m.save({schema:3,v:1});assert.deepEqual(await m.load(),{schema:3,v:1});assert.equal(m.isVolatile(),false);
// 2. throwing localStorage (sandbox / private mode): memory fallback, no crash
globalThis.localStorage={getItem(){throw Error('denied')},setItem(){throw Error('denied')},removeItem(){throw Error('denied')}};
m=await import('./storage.web.js?b');
assert.equal(await m.load(),null);await m.save({schema:3,v:2});assert.deepEqual(await m.load(),{schema:3,v:2});assert.equal(m.isVolatile(),true);
// 3. missing localStorage
delete globalThis.localStorage;m=await import('./storage.web.js?c');await m.save({schema:3,v:3});assert.deepEqual(await m.load(),{schema:3,v:3});
console.log('web storage: persistent, throwing and missing localStorage handled');
