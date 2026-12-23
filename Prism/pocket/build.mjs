import {readFileSync, writeFileSync, mkdirSync,copyFileSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const dest=resolve(process.argv[2]||"dist");
mkdirSync(dest,{recursive:true});
for(const f of ["pocket.css","pocket.js","index.html","logo.svg","../engine.js","../gallery.js"]){
 copyFileSync(join(here,f),join(dest,f.split("/").pop()));
}
const original=readFileSync(join(here,"../Prism.html"),"utf8");
const add=readFileSync(join(here,"studio.inc"),"utf8");
const html=original.replace("<body>",'<body><a class="pocketBack" href="./">PRISM · Мобильная версия</a>').replace("</body>",()=>add+"</body>");
writeFileSync(join(dest,"studio.html"),html);
