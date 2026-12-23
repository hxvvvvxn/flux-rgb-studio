<style>
.pocketBack{display:block;color:#ffaf84;text-decoration:none;background:#191a1b;padding:12px 3%;font-size:15px}
@media (max-width:680px){
  header .line{padding:10px 0}
  header .brand,header .line>svg,.deck #pin{display:none}
  header .push{display:none}
  #model,#profile{flex:1;max-width:none;min-width:132px}
  button,select,.top button,.paintbar button,.strip button,.deck>button{min-height:40px;font-size:14px}
  input[type=text],input[type=search],input[type=number]{font-size:16px}
  #effects button,#reactGrid button{min-height:58px;font-size:13px}
  .deck{padding:9px 0}
  .canvas{width:98%}
  #tools button{padding:6px}
  #groups{overflow-x:auto;flex-wrap:nowrap}
  #hint{display:none}
}
</style>
<script>
(()=>{
 if(!navigator.hid){
   $("connect").hidden=true;
   $("status").textContent="Предпросмотр";
 }
 const numbers=location.hash.slice(1).split(",").map(Number);
 if(numbers.length!==6||!numbers.every(Number.isInteger))return;
 const [id,mode,group,index,brightness,enabled]=numbers;
 const sets=[[7,0,2,6,9,5,8,1,3,4,10].map(i=>reel[i]),scenes,pictures,trails];
 if(![68,79].includes(id)||![0,1,2].includes(mode)||!sets[group]||brightness<0||brightness>100)return;
 const item=mode===0?sets[group][index]:mode===1?motionIds[index]:reactions[index+1];
 if(item===undefined||index<0)return;
 history.replaceState(null,"",location.pathname);
 $("model").value=String(id);
 load();
 if(storageBlocked)return;
 const title=mode===0?item.name:mode===1?fxName(item):item;
 const p=fresh();p.name=title+" · Web";p.master=brightness;p.blackout=!enabled;
 if(mode===0){
    p.piece=title;
    const raw=recipe(board,item);
    p.stack[0].name=title;
    p.stack[0].pixels=raw.map(s=>s.part==="ink"?s:null);
    p.settings=raw.map(s=>s.part==="ink"?{...s,fx:9,react:0,level:0,part:"back"}:s);
 }else{
    const fx=mode===1?item:9;
    const colors=fx>=36?fullRGB:Object.values(presets)[index%12];
    p.settings=board.lamps.map(()=>({...defaults,colors,level:100,fx,react:mode===2?index+1:0,only:mode===2}));
 }
 const found=profiles.findIndex(s=>JSON.stringify(s)===JSON.stringify(p));
 if(found<0)profiles.push(p);
 switchProfile(found<0?profiles.length-1:found);
 if(mode===2){tab(true);$("demo").click()}
})();
</script>
