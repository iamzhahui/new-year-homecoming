import test from "node:test";
import assert from "node:assert/strict";
import {sampleLamp} from "../../../app/stations/hongcun/pigments.mjs";
import {
  BOOK_KEY, newBook, readBook, journalStore, earnedSeal, mark, craft, order,
  eat, pack, furnish, recordPhoto,
} from "../../../app/stations/hongcun/journal.mjs";

test("one order debits the correct purse, can be eaten, and never spends market tokens",()=>{
  const start=newBook(), a=order(start,0,6);
  assert.deepEqual([a.coins,a.orders,a.food],[0,1,[6,0,0]]);
  assert.equal(start.coins,18);
  assert.equal(order(a,0,1),a);
  assert.equal(order(start,1,4),start);
  for(const q of [-1,0,1.5,7,NaN])assert.equal(order(start,2,q),start);
  const b=eat(a,0);
  assert.equal(b.food[0],5);
  assert.equal(eat(b,1),b);
  assert.equal(pack(b,[3,4,0]),b);
  assert.equal(pack(b,[0,0,1]),b);
  const c=pack(b,[0,1,3]);
  assert.deepEqual(c.market,[0,1,3]);
  assert.deepEqual(furnish(c,"basket").home.basket,c.market);
});
test("tea and the three lantern activities independently qualify, an empty pond does not",()=>{
  const start=newBook(),lamp=craft(start,sampleLamp);
  assert.equal(earnedSeal(start),false);
  assert.equal(earnedSeal(mark(start,"tea",{tea:0})),true);
  assert.equal(earnedSeal(lamp),false);
  assert.equal(earnedSeal(craft(recordPhoto(start,"moon"),sampleLamp)),false);
  assert.equal(earnedSeal(recordPhoto({...lamp,carry:false},"moon")),false);
  assert.equal(earnedSeal(recordPhoto(lamp,"moon")),true);
  assert.equal(earnedSeal({...lamp,parade:true}),true);
  assert.equal(earnedSeal(furnish(lamp,-1)),true);
  assert.equal(furnish(start,1),start);
});
test("lantern collection, door arrangement, preferred drink, footprints and best survive a return",()=>{
  let b=furnish(craft(newBook(),sampleLamp),-1);
  b=furnish(mark(b,"paper",{couplet:0}),"couplet");
  const other={...sampleLamp,shape:1,scales:[3,2,1,0]};
  b=craft(craft(b,other),other);
  b=recordPhoto({...b,tea:1,blossoms:15},"moon");
  assert.equal(b.collection.length,2);
  assert.deepEqual(b.done,["lantern","inn","paper","moon"]);
  assert.deepEqual(b.home.lamp,sampleLamp);
  assert.deepEqual(b.lamp,other);
  assert.deepEqual(readBook(JSON.stringify(b)),b);
  const bad=readBook('{"done":["tea","tea","__proto__"],"lamp":{"tone":95},"coins":-1,"home":{"basket":[555]},"coffee":46,"blossoms":-1}');
  assert.deepEqual(bad,mark(newBook(),"tea"));
});
test("storage errors are visible and a damaged record is preserved",()=>{
  let raw=null,n=0;
  const storage={getItem:()=>raw,setItem(k,s){assert.equal(k,BOOK_KEY);raw=s;}};
  const db=journalStore(storage);
  const off=db.subscribe(()=>n++);
  db.save(b=>craft(b,sampleLamp));off();
  assert.equal(n,1);
  assert.equal(journalStore(storage).snapshot().book.carry,true);
  raw="{err";
  const broken=journalStore(storage);
  broken.save(b=>order(b,2,1));
  assert.equal(raw,"{err");
  assert.equal(broken.snapshot().persistent,false);
  assert.equal(broken.snapshot().book.coins,16);
  const denied=journalStore({getItem:()=>null,setItem(){throw Error("full");}});
  denied.save(b=>order(b,2,1));
  assert.equal(denied.snapshot().persistent,false);
});
