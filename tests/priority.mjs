// Run with Node 24+ from the project folder: node tests/priority.mjs
import {score, rank,valid} from "../app/priority.ts";
import assert from "node:assert/strict";
assert.equal(score([5,5,5,5]),100);
assert.equal(score([0,0,0,0]),0);
assert.equal(score([5,4,5,4]),92);
assert.equal(score([5,4,5,4],[0,0,0,100]),80);
assert.throws(()=>score([1,2,3,4],[0,0,0,0]));
assert.equal(valid([6,5,5,5]),false);
const items=["Visual style","Scope","Deadline"].map(text=>({status:"Missing",text,question:text+"?"}));
assert.deepEqual(rank(items).map(r=>r.item.text),["Scope","Deadline","Visual style"]);
assert.equal(rank(items,[0,0,0,100])[0].item.text,"Deadline");
items[1].status="Confirmed";
assert.equal(rank(items).length,2);
assert.equal(rank([{...items[0],ratings:[5,5,5,5]}])[0].level,"High");
console.log("Priority checks passed");
