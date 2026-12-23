"use strict";
const byId=id=>document.getElementById(id);
const display=byId("keyboard"),ctx=display.getContext("2d");
const featured=[7,0,2,6,9,5,8,1,3,4,10].map(i=>reel[i]);
const sets=[featured,scenes,pictures,trails];
const choices=[sets,motionIds.map((id,i)=>({name:fxName(id),fx:id,colors:id>=36?fullRGB:Object.values(presets)[i%12]})),reactions.slice(1).map((name,i)=>({name,react:i+1,fx:9,colors:Object.values(presets)[i%12]}))];
const collections=["Из ролика","Сцены","Рисунки","Маршруты"];
const groupNames=["Пресеты","Эффекты","Отклик"];
const total=[sets.flat().length,choices[1].length,choices[2].length];
const groupList=(mode,index)=>mode===0?sets[index]:choices[mode];
function loadState(){
  const initial={model:"79",mode:0,group:0,index:0,light:95,rate:100,on:true};
  try{
    const s=JSON.parse(localStorage.getItem("prism.pocket"));
    if(s&&["79","68"].includes(s.model)&&[0,1,2].includes(s.mode)&&sets[s.group]&&groupList(s.mode,s.group)[s.index]&&Number.isInteger(s.index)&&s.light>=0&&s.light<=100&&s.rate>=25&&s.rate<=200&&typeof s.on==="boolean")return s;
  }catch{}
  return initial;
}
const state=loadState();
function persist(){
  try{localStorage.setItem("prism.pocket",JSON.stringify(state))}catch{}
  byId("editor").href="studio.html#"+[state.model,state.mode,state.group,state.index,state.light,Number(state.on)].join(",");
}
let device,styles,unit,offset,held=new Map(),events=[],clock=0,previous=0,paused=false,dirty=true,lastTouch=-99,active,reactive;
const list=()=>groupList(state.mode,state.group);
function statusText(){
 byId("hint").textContent=!state.on||state.light===0?"Подсветка выключена":paused?"На паузе":reactive?"Коснитесь клавиш для вспышки":"Коснитесь клавиш";
 byId("power").setAttribute("aria-checked",state.on);
 const pause=byId("pause");
 pause.setAttribute("aria-label",paused?"Продолжить":"Пауза");
 pause.querySelector("path").setAttribute("d",paused?"M6 4v16l13-8z":"M6 5h4v14H6zm8 0h4v14h-4z");
 dirty=true;
}
function makeBoard(){
 device=layout(state.model);
 const made=state.model==="68";
 offset=made?1.38:1.28;
 unit=80;
 display.width=unit*17.4;
 display.height=unit*(made?7:8.2);
 if(!made){
   for(let j=0;j<3;j++){
     const n=j===1?52:17;
     for(let i=0;i<n;i++){
       const t=(i+.5)/n;
       device.lamps.push({zone:["Слева","Панель","Справа"][j],x:j===1?t*16:j===0?-.26:16.26,y:j===1?-.53:t*6.2});
     }
   }
 }
 for(const btn of byId("models").children)btn.setAttribute("aria-pressed",btn.dataset.model===state.model);
}
function choose(index,manual=true){
 state.index=index;active=list()[index];
 held.clear();events=[];clock=0;lastTouch=-99;
 if(manual){state.on=true;paused=false}
 const raw=state.mode===0?recipe(device,active):device.lamps.map(()=>({...defaults,...active,only:state.mode===2,react:active.react||0,level:100}));
 styles=raw.map(prepare);
 reactive=state.mode===2||state.mode===0&&active.reel&&active.react||state.mode===1&&[10,11].includes(active.fx);
 byId("title").textContent=active.name;
 for(const [i,b] of [...byId("cards").children].entries())b.setAttribute("aria-pressed",index===i);
 statusText();persist();
}
function fire(key,token){
 const ids=key.ids;
 if(held.has(token))releaseKey(token);
 const e={ids,x:key.x+key.w/2,y:key.y+.5,time:clock,key};
 events.push(e);
 if(token!=null){held.set(token,e);lastTouch=clock}else e.up=clock+.18;
 dirty=true;
}
function releaseKey(token){
 const e=held.get(token);
 if(e){e.up=clock;held.delete(token);dirty=true}
}
function keyAt(e){
 const r=display.getBoundingClientRect();
 const scale=Math.min(r.width/display.width,r.height/display.height);
 const x=(e.clientX-r.left-(r.width-display.width*scale)*.5)/scale/unit-.7,
 y=(e.clientY-r.top-(r.height-display.height*scale)*.5)/scale/unit-offset;
 return device.keys.find(k=>x>=k.x&&x<k.x+k.w&&y>=k.y&&y<k.y+1);
}
display.onpointerdown=e=>{
 display.setPointerCapture(e.pointerId);
 const key=keyAt(e);if(key)fire(key,e.pointerId);
};
display.onpointermove=e=>{
 if(!display.hasPointerCapture(e.pointerId))return;
 const key=keyAt(e);
 if(held.get(e.pointerId)?.key!==key){releaseKey(e.pointerId);if(key)fire(key,e.pointerId)}
};
display.onlostpointercapture=display.onpointercancel=display.onpointerup=e=>releaseKey(e.pointerId);
window.addEventListener("keydown",e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches("input"))return;
 if(e.key==="Escape"&&document.body.classList.contains("focus")){byId("focus").click();return}
 const key=device.keys.find(k=>k.code===e.code);if(key)fire(key,e.code);
});
window.addEventListener("keyup",e=>releaseKey(e.code));
window.addEventListener("blur",()=>{for(const t of held.keys())releaseKey(t)});
function rounded(x,y,w,h,r,fill){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
}
function shade(y,h,a,b){
 const s=ctx.createLinearGradient(0,y,0,y+h);s.addColorStop(0,a);s.addColorStop(1,b);return s;
}
function disk(x,y,r,fill){
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
}
function draw(){
 const made=state.model==="68",height=made?5:6.28;
 ctx.setTransform(unit,0,0,unit,.7*unit,offset*unit);
 ctx.clearRect(-1,-2,19,10);
 const intensity=state.on?state.light/100:0;
 const down=new Set(),presses=new Map();
 for(const h of events)for(const id of h.ids){
   if(h.up==null||clock<h.up)down.add(id);
   if(h.up==null||clock-h.up<.34)presses.set(id,h.up==null?1:clamp(1-(clock-h.up)*3));
 }
 const colors=styles.map((s,i)=>{
   const rgb=intensity?color(s,device.lamps[i],i,clock,events):[0,0,0];
   const pulse=presses.get(i)||0;
   return rgb.map(v=>Math.round((v+(255-v)*pulse*(reactive?0:.62))*intensity));
 });
 const ink=c=>"rgb("+c.join(",")+")";
 const grad=ctx.createLinearGradient(-.5,0,16.5,0);
 for(let j=0;j<=8;j++)grad.addColorStop(j/8,ink(colors[Math.floor(j/8*12)]));
 ctx.save();ctx.globalAlpha=.38;
 rounded(-.48,-1.03,16.96,height+1.53,.39,grad);
 ctx.restore();
 rounded(-.45,-1.02,16.9,height+1.52,.38,"#09090a");
 rounded(-.45,-1.1,16.9,height+1.5,.38,shade(-1.1,height+1.5,"#babec3","#606167"));
 rounded(-.42,-1.07,16.84,height+1.4,.36,shade(-1.05,height+1.4,"#55565a","#323337"));
 rounded(-.09,-.10,16.18,height+.2,.19,"#101114");
 for(let i=0;i<device.lamps.length;i++){
    const l=device.lamps[i];if(l.zone==="Клавиши")continue;
    const back=l.zone==="Панель",w=back?(made?.22:.27):.105,h=back?(made?.16:.23):.305;
    rounded(l.x-w/2,l.y-h/2,w,h,.04,ink(colors[i]));
 }
 if(!made){
   rounded(15.06,1.34,1.9,1.91,.15,"#454649");
   rounded(15.16,1.43,1.7,1.69,.13,"#08090b");
   ctx.fillStyle=ink(colors[1]);
   for(let j=0;j<11;j++){const h=.13+.63*wave(j/9+clock*.5)*intensity;rounded(15.36+j*.12,2.25-h/2,.067,h,.03,ink(colors[j]))}
   for(const [y,c] of [[3.8,"#babcc1"],[4.82,"#ff8550"]]){
     disk(16.02,y,.458,"#151618");disk(16.02,y,.395,shade(y-.4,.8,c,"#59585b"));disk(16.02,y,.307,c);
     rounded(15.99,y-.3,.06,.12,.02,"#292928");
   }
 }
 ctx.textAlign="center";ctx.textBaseline="middle";
 for(const k of device.keys){
   const pressed=k.ids.some(i=>down.has(i));
   const x=k.x+.042,y=k.y+.035+(pressed?.053:0),w=k.w-.084,h=pressed?.83:.90;
   let fill=ink(colors[k.ids[0]]);
   if(k.ids.length>1){
     fill=ctx.createLinearGradient(x,y,x+w,y);
     k.ids.forEach((id,j)=>fill.addColorStop(j/(k.ids.length-1),ink(colors[id])));
   }
   rounded(x-.014,y-.014,w+.028,h+.057,.13,"#050507");
   rounded(x,y,w,h,.115,fill);
   rounded(x+.018,y+.02,w-.036,h-.04,.104,shade(y,h,"#21202df0","#0e101d88"));
   rounded(x+.044,y+.034,w-.088,h-.13,.094,fill);
   rounded(x+.044,y+.034,w-.088,h-.13,.094,shade(y,h,"#22232bd8","#151623b5"));
   rounded(x+.12,y+.046,w-.24,.014,.006,"#ffffff28");
   ctx.fillStyle=intensity&&colors[k.ids[0]].some(v=>v>4)?"#fff":"#919399";
   ctx.font="600 "+(k.label.length>2?".235":".292")+"px -apple-system,Arial,sans-serif";
   if(k.code==="Space")rounded(x+w/2-.33,y+.44,.66,.028,.012,ctx.fillStyle);
   else ctx.fillText(k.label,x+w/2,y+h*.47,w-.14);
 }
}
function tick(t){
 requestAnimationFrame(tick);
 if(document.hidden||t-previous<32||paused&&!dirty)return;
 if(!paused)clock+=Math.min(.075,(t-previous)/1000)*state.rate/100;
 previous=t;
 events=events.filter(e=>e.up==null||clock-e.up<4).slice(-12);
 if(reactive&&clock-lastTouch>3&&(!events.length||clock-events.at(-1).time>2.25)){
   const key=device.keys.find(k=>k.code===["KeyG","KeyS","KeyK"][Math.floor(clock/2.25)%3]);fire(key,null);
 }
 draw();dirty=false;
}
function thumbnail(canvas,item,i){
 const c=canvas.getContext("2d"),w=300,h=84;
 canvas.width=w;canvas.height=h;
 const stops=item.fx>=36?["#ff4c53","#ffc85c","#6bff86","#25edff","#7167ff","#ff5edb"]:item.colors;
 const paint=c.createLinearGradient(25,0,275,0);
 stops.forEach((hex,j)=>paint.addColorStop(j/(stops.length-1),hex));
 c.fillStyle=paint;
 if(item.rows){
   item.rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
     if(ch===".")return;
     c.fillStyle=stops[Number(ch)-1];c.beginPath();c.roundRect(53+x*15,6+y*15,12,12,3);c.fill();
   }));return;
 }
 for(let j=0;j<29;j++){
   const x=j/28,t=x-.5;
   const amp=[.5+.45*Math.sin(10*x+.4)*Math.cos(5*x),Math.exp(-t*t*18),.86-.65*Math.abs(t),.1+.83*wave(t*2),.48+.38*Math.cos(17*x+2.8),.9*Math.exp(-t*t*6)*(.4+.6*wave(x*3)),.35+.63*frac(Math.sin(j*23)*17),.82*wave(x/2)][i%8];
   const bar=8+amp*66;
   c.beginPath();c.roundRect(35+j*8.15,(h-bar)/2,5.6,bar,2.8);c.fill();
 }
}
function button(container,label,selected,action){
 const el=document.createElement("button");
 el.textContent=label;el.setAttribute("aria-pressed",selected);el.onclick=action;container.append(el);return el;
}
function buildLibrary(){
 const modes=byId("modes"),filters=byId("filters"),cards=byId("cards");
 modes.replaceChildren();filters.replaceChildren();cards.replaceChildren();
 groupNames.forEach((name,i)=>{
  const b=button(modes,name,state.mode===i,()=>{if(state.mode!==i){state.mode=i;buildLibrary();choose(0);window.scrollTo(0,0)}});
  b.append(Object.assign(document.createElement("small"),{textContent:total[i]}));
 });
 if(state.mode===0)collections.forEach((name,i)=>button(filters,name,state.group===i,()=>{if(state.group!==i){state.group=i;buildLibrary();choose(0);window.scrollTo(0,0)}}));
 list().forEach((it,i)=>{
   const b=button(cards,it.name,false,()=>choose(i));
   const icon=document.createElement("canvas");icon.setAttribute("aria-hidden","true");b.prepend(icon);thumbnail(icon,it,i);
 });
 cards.scrollTop=0;
}
function step(n){
 choose((state.index+n+list().length)%list().length);
 const cards=byId("cards"),picked=cards.children[state.index];
 if(cards.scrollHeight>cards.clientHeight)cards.scrollTop+=picked.getBoundingClientRect().top-cards.getBoundingClientRect().top;
}
byId("previous").onclick=()=>step(-1);
byId("next").onclick=()=>step(1);
byId("pause").onclick=()=>{paused=!paused;statusText()};
byId("power").onclick=()=>{state.on=!state.on;if(state.on&&!state.light){byId("light").value=95;byId("light").oninput()}statusText();persist()};
byId("focus").onclick=()=>{
 const full=document.body.classList.toggle("focus");
 byId("focus").setAttribute("aria-pressed",full);byId("focus").setAttribute("aria-label",full?"Свернуть":"Увеличить клавиатуру");
};
for(const el of byId("models").children)el.onclick=()=>{state.model=el.dataset.model;makeBoard();choose(state.index,false)};
for(const id of ["light","rate"]){
 const el=byId(id);
 el.value=state[id];
 function update(){
   state[id]=+el.value;
   el.style.setProperty("--progress",100*(state[id]-el.min)/(el.max-el.min)+"%");
   byId(id+"Out").value=state[id]+"%";
 }
 el.oninput=()=>{update();if(id==="light")state.on=state.light>0;statusText();persist()};
 update();
}
makeBoard();buildLibrary();choose(state.index,false);requestAnimationFrame(tick);
