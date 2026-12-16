// Dependency-free tests for pure frontend business logic.
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const storage = new Map();
const elements = {'cart-count': {}, status: {}};
const context = vm.createContext({
  SUPABASE_URL:'YOUR_PROJECT_URL', SUPABASE_KEY:'YOUR_PUBLISHABLE_OR_ANON_KEY',
  window:{}, document:{getElementById:id=>elements[id]},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
});
const file = fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
vm.runInContext(file.replace(/attachShell\(\);\s*$/,''),context);
const run = source => vm.runInContext(source,context);
assert.equal(run("money(22.5)"),'AED 22.50');
assert.equal(run("escapeHTML('<script>&')"),'&lt;script&gt;&amp;');
assert.equal(run("readCart().length"),0);
assert.equal(run("addToCart(1,3,2)"),true);
assert.equal(run("readCart()[0].quantity"),2);
assert.equal(elements['cart-count'].textContent,2);
assert.equal(run("addToCart(1,3,2)"),false);
assert.equal(run("readCart()[0].quantity"),2);
assert.equal(run("addToCart(2,0)"),false);
assert.equal(run("addToCart(2,5,-1)"),false);
assert.equal(run("addToCart(2,5,1)"),true);
assert.equal(run("readCart().length"),2);
assert.equal(elements['cart-count'].textContent,3);
storage.set('campus-cart','INVALID JSON');
assert.equal(run("readCart().length"),0);
storage.set('campus-cart','[null,{"id":-1,"quantity":1},{"id":1,"quantity":0},{"id":2,"quantity":4}]');
assert.equal(run("readCart().length"),1);
assert.equal(run("readCart()[0].id"),2);
run("writeCart([])");
assert.equal(elements['cart-count'].textContent,0);
console.log('PASS: 17 local unit assertions (cart persistence, stock, quantities, escaping, currency formatting).');
