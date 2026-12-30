import assert from "node:assert/strict";
import {blank,review,reconcile} from "../app/review.ts";
const source = `Hey! I run a small clothing brand called UrbanThread and
we're looking to build an online store.

We need customers to browse products, add items to their
cart, create accounts and track their orders.

The website should look premium and minimal, something
like Zara but more youthful and colourful.

We only need 4 pages initially — Home, Shop, About Us,
Contact, Wishlist and an order tracking page.

We might include international shipping later, but it
would be great if it was available from day one.

I'm not sure whether we need online payments yet.
Cash on delivery is definitely required.

Our budget is ₹50,000, although we cannot spend more
than ₹35,000 under any circumstances.

We want to launch within three weeks, but there's no
strict deadline.

Also, make sure it's fast, secure and easy to use.`;
const mock = [{...blank(),status:"Confirmed",task:true,quote:"build an online store.",text:"Develop online store for UrbanThread with product browsing, cart functionality, user accounts, and order tracking."}];
for(const rows of [review(source),reconcile(source,mock),reconcile(source,[])]) {
 const tasks = rows.filter(i=>i.task);
 console.log(tasks.map(i=>i.text));
 assert.equal(tasks.length,6);
 for(const re of [/store/i,/browse products/,/cart/,/create accounts/,/track their orders/,/cash on delivery/i]) assert.equal(tasks.filter(i=>re.test(i.text)).length,1);
 assert.ok(tasks.every(i=>i.quote && source.includes(i.quote)));
 assert.equal(rows.filter(i=>i.status==="Unclear" && /Stated budget|Target of/.test(i.text)).length,2);
 assert.equal(reconcile(source,rows).filter(i=>i.task).length,6);
}
for(const text of ["Cash on delivery is not required.","Maybe support COD later.","Users should browse products or create accounts.","Users must view and download reports."]) assert.equal(reconcile(text,[]).length,0);
assert.equal(reconcile("Members must upload files and share links.",[]).length,2);
