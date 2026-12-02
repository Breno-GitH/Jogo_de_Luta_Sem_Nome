import{readFileSync,writeFileSync}from'node:fs';
const file='src/render/budokai-fx.ts';let s=readFileSync(file,'utf8');s=s.replace('import { drawAssistBody } from \'./arena-assists\';',"import { drawAssistBody, drawSpiritAura, drawSpiritBurst } from './arena-assists';");
for(const name of['budokai-energy','budokai-serpent-fx','budokai-transit'])s=s.replace(`  "${name}",\n`,'');
const start=s.indexOf('export function drawBudokaiEvents('),end=s.indexOf('export function drawBudokaiWorldFx(',start);if(start<0||end<0)throw Error('events anchors');
s=s.slice(0,start)+`export function drawBudokaiEvents(c:CanvasRenderingContext2D,a:ArenaState,_images?:EventImages){
 const b=a.budokai,h=isArenaEvent(a.hazard)&&isBudokaiEvent(a.hazard.kind)?a.hazard:undefined;if(!b||b.sequence||b.area!=="snake"||!h)return;
 const t=eventTiming(a,h),warning=["preparation","warning"].includes(h.stage);c.save();
 if(warning){c.fillStyle="#fff2bf";c.font="bold 11px monospace";c.textAlign="center";c.fillText(eventSpec(a,h).warningLabel,640,470);drawSpiritAura(c,h.kind==="spirit-gust"?160:h.x,578,a.tick,72,true);}
 if(h.stage==="action")for(const p of tournamentMovingPieces(h,t)){if(h.kind==="spirit-gust"){for(let n=0;n<12;n++){c.fillStyle=n%2?"#fff1bfaa":"#d8c8e899";const y=490+n%4*17;c.fillRect(Math.round(p.x-60+n*7),y,24+n%3*9,2);}}else{drawSpiritAura(c,p.x,580,a.tick,115,true);drawSpiritBurst(c,p.x,550,Math.max(0,(p.p-.6)*75),true);}}
 const age=h.age-impactAt(a,h);if(age>=0&&age<40&&h.kind!=="spirit-gust")drawSpiritBurst(c,h.x,560,age,true);c.restore();
}
`+s.slice(end);
s=s.replace('prop(c, images, "budokai-transit", 3, 640, 660, 650, 550);','drawSpiritBurst(c,640,560,(tick-15)*1.2);');
s=s.replace('prop(c, images, "budokai-transit", frame, f.x, 605, 240, 420);','drawSpiritAura(c,f.x,605,tick,departure?340:260,!departure);');
s=s.replace('prop(c, images, "budokai-transit", 1, x, y + 3, 40, 100);','drawSpiritAura(c,x,y+3,tick,90);');writeFileSync(file,s);
