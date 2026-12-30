import assert from "node:assert/strict";
import {blank,review,reconcile} from "../app/review.ts";
const cost = "Our budget is ₹50,000, although we cannot spend more than ₹35,000 under any circumstances.";
const time = "We want to launch within three weeks, but there's no strict deadline.";
const input = "Hey! We need an online store. "+cost+" "+time;
const mock = [ {...blank(),status:"Confirmed",text:"Budget cap of ₹35,000.",quote:"₹35,000"},
{...blank(),status:"Confirmed",text:"Target launch timeline of three weeks.",quote:time} ];
for(const rows of [review(input),reconcile(input,mock),reconcile(input,[])]) {
 for(const quote of [cost,time]){
 const hits = rows.filter(i=>i.quote && quote.includes(i.quote));
 assert.equal(hits.length,1);
 assert.equal(hits[0].status,"Unclear");
 assert.equal(hits[0].quote,quote);
 assert.ok(hits[0].question && !hits[0].task);
 }
 assert.deepEqual(reconcile(input,rows),rows);
}
for(const line of ["Budget is ₹80,000.","Launch within six weeks.",cost.replace("50,000","25,000"),cost.replace("50,000","35,000")]) assert.deepEqual(reconcile(line,[]),[]);
console.log("Constraint checks passed");
