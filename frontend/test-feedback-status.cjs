const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const forms=[0,1,2].map(id=>{
 const nodes={'button':{},'.review-state':{},'.feedback-result':{}};
 return {dataset:{rec:String(id)},elements:Object.fromEntries(['feedback','rating','purchased','comments'].map(key=>[key,{}])),querySelector:key=>nodes[key]};
});
const panel={querySelectorAll:()=>forms,addEventListener(){}},status={},loader={};
const filter={},next={};
const context=vm.createContext({document:{querySelector:id=>id==='#next-unreviewed'?next:id==='#needs-review'?filter:id==='#recommendation-history'?panel:id==='#feedback-status'?status:loader},mode:'live',user:1,
 api:async()=>forms.map((form,i)=>({recommendation_id:i,recommendation:'BUY'})),esc:String,
 AbortSignal:{timeout:()=>null},fetch:async url=>{
 if(url.includes('/recommendations/0/'))return {status:404};
 if(url.includes('/recommendations/1/'))return {ok:true,json:async()=>({feedback:'NEUTRAL',rating:3,purchased:false,comments:'Maybe'})};
 return {status:500,ok:false};
 }});
vm.runInContext(fs.readFileSync(__dirname+'/feedback.js','utf8'),context);
(async()=>{
 await loader.onclick({target:loader});
 assert.match(status.textContent,/1 of 3 loaded recommendations reviewed · 1 left to review · 1 unavailable/);
 assert.equal(forms[0].querySelector('.review-state').textContent,'Not reviewed yet');
 assert.equal(forms[0].querySelector('button').disabled,false);
 assert.equal(forms[1].querySelector('.review-state').textContent,'Reviewed');
 assert.equal(forms[1].querySelector('button').textContent,'Update feedback');
 assert.equal(forms[1].elements.feedback.value,'NEUTRAL');
 assert.equal(forms[2].querySelector('.review-state').textContent,'Review status unavailable');
 assert.equal(forms[2].querySelector('button').disabled,true);
 filter.checked=true;filter.onchange();
 assert.deepEqual(forms.map(form=>form.hidden),[false,true,true]);
 forms[1].dataset.dirty='true';filter.onchange();assert.equal(forms[1].hidden,false);
 filter.checked=false;filter.onchange();assert.ok(forms.every(form=>!form.hidden));
 const focused=[];
 forms.forEach((form,i)=>{form.scrollIntoView=()=>{};form.elements.feedback.focus=()=>focused.push(i);});
 assert.equal(next.disabled,false);
 next.onclick();forms[1].dataset.review='pending';next.onclick();next.onclick();
 assert.deepEqual(focused,[0,1,0]);
 forms[0].dataset.review='saved';forms[1].dataset.review='saved';filter.onchange();
 assert.equal(next.disabled,true);
 let prompts=0,loads=0;
 context.window={confirm:()=>{prompts++;return false;}};
 context.api=async()=>{loads++;return [];};
 forms[1].dataset.saving='true';
 await loader.onclick({target:loader});
 assert.equal(prompts,0);assert.equal(loads,0);
 delete forms[1].dataset.saving;
 const content=panel.innerHTML;
 await loader.onclick({target:loader});
 assert.equal(prompts,1);assert.equal(loads,0);assert.equal(panel.innerHTML,content);
 context.window.confirm=()=>true;
 await loader.onclick({target:loader});
 assert.equal(loads,1);assert.equal(panel.innerHTML,'');
 console.log('Review status checks passed for new, saved, and failed-to-load feedback.');
})().catch(e=>{console.error(e);process.exitCode=1});
