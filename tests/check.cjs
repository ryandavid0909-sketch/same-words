// Standalone logic checks, without browser dependencies. Invoke with node tests/check.cjs.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const code = fs.readFileSync('src/app.js','utf8');
const logic = code.substring(0,code.indexOf('/* ---------- small helpers'));
const saved = JSON.stringify({stage:'reason',letter:{writer:'comm'},pullman:{},fields:{reason:'unfinished'},back:[]});
const make = value => vm.runInNewContext(logic+';({diff,changed,S})',{sessionStorage:{getItem:()=>value}});
const {S,diff,changed}=make(saved);
assert.equal(S.stage,'reason');
assert.equal(S.fields.reason,'unfinished');
for(const item of ['{}','x','{"stage":"nope"}','null'])assert.equal(make(item).S.stage,'start');
assert.equal(changed('12.5%','125%'),true);
assert.equal(changed('one two','one two'),false);
function check(a,b){
  const d=diff(a,b);
  assert.equal(d.filter(p=>p.k!=='ins').map(p=>p.t).join(' '),a);
  assert.equal(d.filter(p=>p.k!=='del').map(p=>p.t).join(' '),b);
}
const samples=['','12.5%','125%','I don’t know','They knew everyone.','They knew some workers.','三人','Why?','why','a a b','a b a','no one','a'.repeat(220)];
for (const a of samples) for(const b of samples)check(a,b);
const html=fs.readFileSync('index.html','utf8');
assert.ok(html.includes(code));
assert.ok(!html.includes('/*STYLE*/'));
assert.match(html,/data:font\/woff2;base64/);
assert.doesNotMatch(html,/SEALED|assessor-only|api_key|<script src=/i);
console.log('Passed resume, invalid storage fallback, exact text changes, '+samples.length**2+' round trips, self-contained build.');
