const assert = require('node:assert/strict');
const {filterWardrobe} = require('./wardrobe-search.js');
const items = [
 {item_name:'Weekend shirt',primary_color:'Pink',material:'Linen',brand:'Example',category:' Tops ',pattern:'Striped'},
 {item_name:'Pink skirt',category:'Bottoms',material:'Cotton'},
 {item_name:'Gift',category:null,brand:null},
];
assert.equal(filterWardrobe(items,' PINK   linen ')[0],items[0]);
assert.equal(filterWardrobe(items,'pink linen').length,1);
assert.equal(filterWardrobe(items,'EXAMPLE striped','tops').length,1);
assert.equal(filterWardrobe(items,'pink','Bottoms')[0],items[1]);
assert.equal(filterWardrobe(items,'pink linen','Bottoms').length,0);
assert.deepEqual(filterWardrobe(items,''),items);
assert.equal(filterWardrobe(items,'not-found').length,0);
assert.equal(filterWardrobe(items,'ＰＩＮＫ').length,2);
assert.equal(items[0].category,' Tops ');
const complete = {item_name: 'Complete shirt', category: 'Tops', primary_color: 'pink', material: 'linen', pattern: 'solid', subcategory: 'shirt'};
const missing = {...complete, material: '  '};
const closet = [complete, missing];
assert.deepEqual(filterWardrobe(closet, '', '', true), [missing]);
assert.deepEqual(filterWardrobe(closet, 'pink', 'tops', true), [missing]);
assert.deepEqual(filterWardrobe(closet, 'linen', '', true), []);
assert.deepEqual(filterWardrobe(closet, '', 'Bottoms', true), []);
assert.deepEqual(filterWardrobe(closet, ''), closet);
for (const field of ['primary_color', 'category', 'material', 'pattern', 'subcategory']) {
 for (const blank of [null, undefined, '', '  ']) {
  const piece = {...complete, [field]: blank};
  assert.deepEqual(filterWardrobe([piece], '', '', true), [piece]);
 }
}
missing.material = 'cotton';
assert.deepEqual(filterWardrobe(closet, '', '', true), []);
console.log('Wardrobe search checks passed, including combined missing-detail filters and completed edits.');
const {sortWardrobe} = require('./wardrobe-search.js');
const sortable = [{item_id:3,item_name:'Zebra',times_worn:2},{item_id:2,item_name:'Apple',times_worn:0},{item_id:1,item_name:'apple',times_worn:0}];
const ids = rows => rows.map(row => row.item_id);
assert.deepEqual(ids(sortWardrobe(sortable, 'least-worn')), [1,2,3]);
assert.deepEqual(ids(sortWardrobe(sortable, 'most-worn')), [3,1,2]);
assert.deepEqual(ids(sortWardrobe(sortable, 'name')), [1,2,3]);
assert.deepEqual(ids(sortWardrobe(sortable)), [3,2,1]);
assert.deepEqual(ids(sortable), [3,2,1]);
assert.deepEqual(sortWardrobe([], 'name'), []);
assert.deepEqual(ids(sortWardrobe(filterWardrobe(sortable, 'apple'), 'least-worn')), [1,2]);
sortable[2].times_worn = 5;
assert.deepEqual(ids(sortWardrobe(sortable, 'least-worn')), [2,3,1]);
console.log('Sorting checks passed: wear counts, names, ties, filtering, and unchanged source order.');
const wearItems = [
 {item_id:1,item_name:'Pink shirt',category:'Tops',times_worn:0},
 {item_id:2,item_name:'Pink skirt',category:'Bottoms',times_worn:3},
 {item_id:3,item_name:'Blue shirt',category:'Tops',times_worn:0},
];
assert.deepEqual(ids(filterWardrobe(wearItems, '', '', false, true)), [1,3]);
assert.deepEqual(ids(filterWardrobe(wearItems, 'pink', 'Tops', true, true)), [1]);
assert.deepEqual(filterWardrobe(wearItems, '', 'Bottoms', false, true), []);
assert.deepEqual(ids(filterWardrobe(wearItems, '')), [1,2,3]);
wearItems[0].times_worn++;
assert.deepEqual(ids(filterWardrobe(wearItems, '', '', false, true)), [3]);
console.log('Unworn filtering checks passed, including combined filters and logging a wear.');
const dated = [
 {item_id:9,created_at:'2026-01-01T00:00:00Z'},
 {item_id:2,created_at:'2026-02-01T00:00:00Z'},
 {item_id:3,created_at:'2026-02-01T00:00:00Z'},
 {item_id:10}, {item_id:11,created_at:'invalid'},
];
assert.deepEqual(ids(sortWardrobe(dated, 'newest')), [3,2,9,11,10]);
assert.deepEqual(ids(dated), [9,2,3,10,11]);
assert.deepEqual(sortWardrobe([], 'newest'), []);
console.log('Newest-added sorting passed for dates, ties, missing dates, and unchanged input.');
const {wardrobeSearchSummary} = require('./wardrobe-search.js');
assert.equal(wardrobeSearchSummary(4,4), '4 of 4 pieces shown');
assert.equal(wardrobeSearchSummary(0,4,{query:' linen ',category:'Tops',missingOnly:true,unwornOnly:true,order:'newest'}), '0 of 4 pieces shown · Search: “linen” · Category: Tops · Missing details only · Unworn only · Sorted by newest added');
assert.equal(wardrobeSearchSummary(2,4,{query:'  ',order:'unknown'}), '2 of 4 pieces shown');
assert.equal(wardrobeSearchSummary(4,4,{order:'name'}), '4 of 4 pieces shown · Sorted by name A–Z');
console.log('Active-filter summaries passed, including cleared filters and sorting.');
const uncategorized = [{item_id:1,item_name:'Pink shirt',category:null},{item_id:2,category:'  '},{item_id:3,category:'Tops'},{item_id:4}];
assert.deepEqual(ids(filterWardrobe(uncategorized,'','',false,false,true)),[1,2,4]);
assert.deepEqual(ids(filterWardrobe(uncategorized,'pink','',true,false,true)),[1]);
assert.deepEqual(filterWardrobe(uncategorized,'','Tops',false,false,true),[]);
uncategorized[0].category='Tops';
assert.deepEqual(ids(filterWardrobe(uncategorized,'','',false,false,true)),[2,4]);
assert.match(wardrobeSearchSummary(2,4,{uncategorizedOnly:true}),/No category only/);
console.log('Uncategorized filter checks passed for blanks, combined filters, and edits.');
const colorItems = [{item_id:1,item_name:'Shirt',category:'Tops',primary_color:'  '},{item_id:2,category:'Tops',primary_color:'pink'},{item_id:3,primary_color:null},{item_id:4}];
assert.deepEqual(ids(filterWardrobe(colorItems,'','',false,false,false,true)),[1,3,4]);
assert.deepEqual(ids(filterWardrobe(colorItems,'shirt','Tops',true,false,false,true)),[1]);
colorItems[0].primary_color='cream';
assert.deepEqual(ids(filterWardrobe(colorItems,'','',false,false,false,true)),[3,4]);
assert.match(wardrobeSearchSummary(2,4,{missingColorOnly:true}),/Missing color only/);
console.log('Missing-color checks passed for blanks, combined filters, and saved colors.');
