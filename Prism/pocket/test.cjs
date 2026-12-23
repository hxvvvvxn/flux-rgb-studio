const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const read=f=>readFileSync(path.resolve(__dirname,f),'utf8');
const noop=()=>{};
let count=0;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),roundRect:(...args)=>{assert(args.every(Number.isFinite));count++}}, {get:(obj,x)=>obj[x]??noop});
const elements={};
function element(){
 return {children:[],dataset:{},style:{setProperty:noop},setAttribute:noop,append(...args){this.children.push(...args)},replaceChildren(){this.children=[]},prepend:noop,getContext:()=>ctx,querySelector:element};
}
for(const [,id] of read('index.html').matchAll(/id="(\w+)"/g))elements[id]=element();
for(const model of ['79','68'])elements.models.children.push({...element(),dataset:{model}});
for(const [id,n,m] of [['light',0,100],['rate',25,200]])Object.assign(elements[id],{min:n,max:m});
const globals={document:{getElementById:id=>elements[id],createElement:element},window:{addEventListener:noop,scrollTo:noop},requestAnimationFrame:noop,assert};
const code=['../engine.js','../gallery.js','pocket.js'].map(read).join('\n');
vm.runInNewContext(code+`
let tests=0;
for(const el of byId('models').children){
 el.onclick();
 for(let m=0;m<3;m++){
   byId('modes').children[m].onclick();
   for(let g=0;g<(m?1:4);g++){
     if(!m) byId('filters').children[g].onclick();
     for(const btn of byId('cards').children){
       btn.onclick();assert.equal(styles.length,device.lamps.length);fire(device.keys[9],1);tick(++tests*65);releaseKey(1);
       assert.equal(byId('title').textContent,btn.textContent);
     }
   }
 }
}
assert.equal(tests,234);
byId('pause').onclick();assert(paused);byId('pause').onclick();
byId('power').onclick();assert(!state.on);draw();
byId('power').onclick();assert(state.on);
byId('next').onclick();assert.equal(state.index,0);
byId('previous').onclick();assert.equal(state.index,23);
`,globals);
assert(count>80000);
console.log("234 model and mode pairs, on/off, touch events, playback OK");
