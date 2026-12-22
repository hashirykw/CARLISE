// 1200x630 share images on Carlise's own photographs. Logo and headline stay inside the central 630 px square that WhatsApp crops to.
import {launch} from './shot.mjs';import {serve} from './serve.mjs';import fs from 'fs';
const s=await serve(),b=await launch();
const P=[['og-home','x-hall','30% 40%','The factory behind your film','PPF, colour PPF, wrap and window film',1],
['og-films','x-car-chameleon','50% 60%','Five film lines, one factory','Specifications for the trade',1],
['og-label','packaging','50% 40%','Your brand on our film','Private label PPF, wrap and tint',1],
['og-dist','x-stock-wide','50% 60%','Sell Carlise film in your market','50+ countries, duties-paid delivery',1],
['og-factory','x-slit','60% 50%','Made in Qingyuan, start to finish','Coated, slit, tested and packed',1],
['og-quote','x-car-red','50% 45%','Build your quote sheet','Prices, samples and private label',1]];
for(const [f,im,pos,h,sub] of P){
fs.writeFileSync('_og.html',`<!doctype html><style>@font-face{font-family:N;src:url(fonts/newsreader-display.woff2)}@font-face{font-family:M;src:url(fonts/mona-sans.woff2);font-weight:200 900}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:#fff;font-family:M;background:#0c1013}.b{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${pos}}
.v{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 52%,rgb(8 12 15/.8),rgb(8 12 15/.46) 70%,rgb(8 12 15/.2))}.x{position:absolute;left:300px;right:300px;top:0;bottom:0;display:grid;align-content:center;justify-items:center;text-align:center}
.l{width:250px;margin-bottom:34px}h1{font:400 78px/1 N;letter-spacing:-.02em;margin:0;text-wrap:balance}p{font-size:26px;font-weight:500;margin:24px 0 0;color:#e3e9ed}i{width:54px;height:3px;background:#d60826;margin-top:30px}</style>
<img class="b" src="img/${im}.webp"><div class="v"></div><div class="x"><img class="l" src="img/logo-word-dark.png"><h1>${h}</h1><p>${sub}</p><i></i></div>`);
const p=await b.newPage({viewport:{width:1200,height:630}});await p.goto(`http://localhost:${s.port}/_og.html`,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`og/${f}.jpg`,type:'jpeg',quality:86});console.log(f,fs.statSync(`og/${f}.jpg`).size>>10);await p.close()}
fs.rmSync('_og.html');await b.close();s.close();
