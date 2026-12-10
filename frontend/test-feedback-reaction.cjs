const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
let submit, focused=false, calls=[], savedEvents=0;
const panel={addEventListener:(name,handler)=>submit=handler,querySelectorAll:()=>[]};
const loader={},status={},button={},output={};
const form={dataset:{user:'1',rec:'8'},elements:{feedback:{value:'',focus:()=>focused=true}},querySelector:selector=>selector==='button'?button:output};
const context=vm.createContext({document:{querySelector:id=>id==='#recommendation-history'?panel:id==='#feedback-status'?status:loader},mode:'live',user:1,
 api:async(...args)=>{calls.push(args);return [{recommendation_id:8,recommendation:'BUY'}];},esc:value=>String(value??''),
 FormData:function(){return [['feedback',form.elements.feedback.value],['rating',''],['purchased',''],['comments','']];},
 window:{dispatchEvent:()=>savedEvents++},Event:function(){}});
vm.runInContext(fs.readFileSync(__dirname+'/feedback.js','utf8'),context);
(async()=>{
 await loader.onclick({target:loader});
 assert.match(panel.innerHTML,/<select name="feedback" required><option value="" disabled selected>Choose your reaction/);
 calls=[];
 for(const value of ['', 'INVALID']) {
  form.elements.feedback.value=value;await submit({preventDefault(){},target:form});
  assert.equal(calls.length,0);assert.match(output.textContent,/Choose a reaction/);assert.equal(focused,true);
 }
 for(const value of ['LIKE','NEUTRAL','DISLIKE']) {
  form.elements.feedback.value=value;await submit({preventDefault(){},target:form});
  assert.equal(calls.at(-1)[2].feedback,value);assert.equal(calls.at(-1)[1],'PUT');
 }
 assert.equal(savedEvents,3);assert.equal(button.disabled,false);
 console.log('Feedback checks passed: no default reaction, invalid selections blocked, all explicit reactions save.');
})().catch(error=>{console.error(error);process.exitCode=1});
