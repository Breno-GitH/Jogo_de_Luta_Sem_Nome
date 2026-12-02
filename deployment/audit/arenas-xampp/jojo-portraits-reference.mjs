import {chromium} from '@playwright/test';import{writeFile}from'node:fs/promises';
const b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:1600,height:1000}});await p.goto('https://jojoasbr.bn-ent.net/character/',{waitUntil:'domcontentloaded'});
for(const[name,alt]of[['vanilla','ヴァニラ・アイス'],['kakyoin','花京院典明'],['petshop','ペット・ショップ'],['iggy','イギー'],['polnareff','ジャン=ピエール・ポルナレフ'],['jotaro','空条承太郎']]){const image=p.locator(`img[alt="${alt}"]`).first();await image.scrollIntoViewIfNeeded();await image.screenshot({path:`deployment/audit/arenas-xampp/intervention-references/${name}-official.png`});}
await b.close();
