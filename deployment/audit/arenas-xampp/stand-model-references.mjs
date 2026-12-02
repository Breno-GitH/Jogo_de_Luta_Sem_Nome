import {chromium} from '@playwright/test';
const refs={hierophant:'https://static.jojowiki.com/images/thumb/2/25/latest/20210522080028/HierophantGreenClean-MS.png/1280px-HierophantGreenClean-MS.png',chariot:'https://static.jojowiki.com/images/thumb/e/e7/latest/20210516053641/SilverChariotClean-MS.png/1280px-SilverChariotClean-MS.png',fool:'https://p2.bahamut.com.tw/B/2KU/93/0001082693.JPG'};
const b=await chromium.launch({channel:'chrome',headless:true});
try{for(const[name,url]of Object.entries(refs)){const p=await b.newPage({viewport:{width:1500,height:1200}});await p.goto(url,{waitUntil:'load'});await p.locator('img').first().screenshot({path:`deployment/audit/arenas-xampp/intervention-references/${name}-model.png`});await p.close();}}finally{await b.close();}
