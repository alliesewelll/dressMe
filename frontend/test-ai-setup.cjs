const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const button={},status={};
let data,request;
const context=vm.createContext({mode:'demo',AbortSignal,document:{querySelector:id=>id==='#check-ai'?button:status},
 fetch:async(path,options)=>{request={path,options};return {ok:true,json:async()=>data};}});
vm.runInContext(fs.readFileSync(__dirname+'/ai-setup.js','utf8'),context);
(async()=>{
 data={configured:false,missing:['STYLE_VISION_MODEL']};
 await button.onclick();
 assert.equal(request.path,'/ai/status');assert.equal(request.options.body,undefined);
 assert.match(status.textContent,/STYLE_VISION_MODEL/);assert.doesNotMatch(status.textContent,/OPENAI_API_KEY/);
 data={configured:true};await button.onclick();assert.match(status.textContent,/Connect your wardrobe/);
 context.mode='live';await button.onclick();assert.match(status.textContent,/confirm consent/);
 data={};await button.onclick();assert.match(status.textContent,/FastAPI/);assert.equal(button.disabled,false);
 console.log('AI setup checks passed');
})().catch(error=>{console.error(error);process.exitCode=1});
