import assert from 'node:assert/strict';import {offer,pack} from './offers.mjs';
const cases=[
 ['Buy one get one free\n£3.00',2,300],['2 for 1\n£3.00',2,300],['Buy 1, get 1 free\n£3',2,300],['Any 4 for 3 Cheapest Item Free Mix & Match\nItem price\n£3.75\n£15/kg',4,1125],['3 for 2\n£1.50',3,300],['Half price. Was £3\n£1.50',1,150],['Now £2.75, Was £3.75\n350g £7.86/kg',1,275],['£6.25 Clubcard Price (£6.25/kg)\n£7.00\n£7.00/kg',1,625],['£1.50\nWas£2.00\n£15.00/1kg',1,150],['Was £1.65, now £1.52',1,152],['Buy 2 identical packs: 2 for £5\n£3.00',2,500]];
for(const [s,q,p] of cases){let v=offer(s,'Waitrose');assert.ok(v,s);assert.equal(v.qty,q,s);assert.equal(v.total,p,s)}
for(const s of ['Buy any 3 for £8\n£3.99','2 for £5\n£3.00','Meal deal £10\n£4','£3.00\n£12.00/kg','50% off selected items','Buy one get one half price\n£3','Now £3, Was £2','introductory price £1.50 will be £2.50','buy paste and protein for £10','2 for £8\nWas £10'])assert.equal(offer(s,'Ocado'),null,s);
assert.equal(pack('4 x 125 g').amount,500);assert.equal(pack('2 × 1.5L').amount,3000);assert.equal(pack('12 eggs'),null);
await import('./test-feed.mjs');
console.log('Price and pack tests passed.');
