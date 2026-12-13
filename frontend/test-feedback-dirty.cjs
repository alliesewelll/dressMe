const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const handlers={},nodes={button:{},'.feedback-result':{},'.feedback-dirty':{},'.review-state':{}};
const form={dataset:{rec:'1',user:'1'},elements:{feedback:{value:'LIKE'}},querySelector:key=>nodes[key]};
let resolve,reject;
const context=vm.createContext({document:{querySelector:id=>id==='#recommendation-history'?{addEventListener:(name,fn)=>handlers[name]=fn}:{}},mode:'live',user:1,
 api:()=>new Promise((yes,no)=>{resolve=yes;reject=no;}),FormData:function(){return [['feedback','LIKE'],['rating',''],['purchased',''],['comments','']];},window:{dispatchEvent(){}},Event:function(){}});
vm.runInContext(fs.readFileSync(__dirname+'/feedback.js','utf8'),context);
const edit={target:{closest:()=>form}},submit={target:form,preventDefault(){}};
(async()=>{
 handlers.input(edit);assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');
 let pending=handlers.submit(submit);resolve({});await pending;
 assert.equal(nodes['.feedback-dirty'].textContent,'');
 handlers.change(edit);pending=handlers.submit(submit);handlers.input(edit);resolve({});await pending;
 assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');assert.match(nodes['.feedback-result'].textContent,/Save again/);
 pending=handlers.submit(submit);reject(new Error('Offline'));await pending;
 assert.equal(nodes['.feedback-dirty'].textContent,'Unsaved changes');assert.equal(nodes.button.disabled,false);
 console.log('Unsaved feedback checks passed: edits, successful saves, edits during saving, and failed saves.');
})().catch(e=>{console.error(e);process.exitCode=1});
