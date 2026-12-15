const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const handlers={},nodes={button:{},'.feedback-result':{},'.feedback-dirty':{},'.review-state':{}};
const form={dataset:{rec:'1',user:'1'},elements:{feedback:{value:'LIKE'}},querySelector:key=>nodes[key]};
let resolve,reject,calls=0;
const context=vm.createContext({document:{querySelector:id=>id==='#recommendation-history'?{addEventListener:(name,fn)=>handlers[name]=fn}:{}},mode:'live',user:1,
 api:()=>{calls++;return new Promise((yes,no)=>{resolve=yes;reject=no;});},FormData:function(){return [['feedback','LIKE'],['rating',''],['purchased',''],['comments','']];},window:{dispatchEvent(){}},Event:function(){}});
vm.runInContext(fs.readFileSync(__dirname+'/feedback.js','utf8'),context);
const edit={target:{closest:()=>form}},submit={target:form,preventDefault(){}};
(async()=>{
 handlers.input(edit);assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');
 let pending=handlers.submit(submit);
 assert.equal(nodes.button.textContent,'Saving…');assert.equal(nodes.button.disabled,true);
 await handlers.submit(submit);assert.equal(calls,1);
 resolve({});await pending;assert.equal(form.dataset.saving,undefined);assert.equal(nodes.button.textContent,'Update feedback');
 assert.equal(nodes['.feedback-dirty'].textContent,'');
 handlers.change(edit);pending=handlers.submit(submit);handlers.input(edit);resolve({});await pending;
 assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');assert.match(nodes['.feedback-result'].textContent,/Save again/);
 pending=handlers.submit(submit);reject(new Error('Offline'));await pending;
 assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');assert.equal(nodes.button.disabled,false);assert.equal(nodes.button.textContent,'Update feedback');
 pending=handlers.submit(submit);resolve({});await pending;assert.equal(calls,4);
 form.dataset.failed='true';await handlers.submit(submit);assert.equal(calls,4);
 console.log('Unsaved feedback checks passed: edits, successful saves, edits during saving, and failed saves.');
})().catch(e=>{console.error(e);process.exitCode=1});
