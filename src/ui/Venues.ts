import type {GameEngine} from '../core/GameEngine.js'
import {crew,products,roles} from '../core/Activities.js'

const ink='#1a192f',gold='#f2b653',paper='#ffdfae'
const r=(x:number,y:number,w:number,h:number,c:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('')
const label=(x:number,y:number,s:string)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="'Jersey 15','Pixelify Sans',monospace" font-size="8" font-weight="400" fill="${paper}">${s}</text>`
function person(x:number,y:number,color:string,hat:string,flip=1){
  return `<g transform="translate(${x} ${y}) scale(${flip} 1)">
    ${r(-10,-1,21,2,'#17183070')}
    <g class="feet">${[-6,2].map(x=>'<g data-hip="'+(x+2)+' -12">'+r(x,-12,5,12,ink)+r(x+1,-10,2,7,x<0?'#546579':'#45536e')+r(x,-3,7,3,'#552f2e')+'</g>').join('')}</g>
    <g class="tenant">${r(-7,-27,15,18,ink)+r(-6,-26,13,15,color)+r(-7,-24,4,11,'#13183255')+r(-6,-26,13,2,gold)+r(3,-24,1,12,'#ffdc9477')+r(-7,-14,3,3,'#dfa376')+r(6,-14,3,3,'#dfa376')+r(-6,-37,12,10,ink)+r(-3,-35,9,7,'#edab7c')+r(-4,-32,2,3,'#ae6250')+r(3,-34,2,2,ink)+r(5,-32,2,1,'#edab7c')+r(2,-29,3,1,'#9f5843')+r(-5,-40,10,4,hat)+r(-7,-37,14,2,hat)+r(-5,-38,8,1,'#fff1ad77')}</g></g>`
}
const svg='<svg class="apartment" viewBox="0 0 256 110" shape-rendering="crispEdges">'
export function storeArt(g:GameEngine){
  const a=g.activities,id=a.shop,staff=g.p.staff[id],c=a.customer(g),color=['#366276','#904633','#41645c'][id]
  const product=(j:number,x:number,y:number)=>{
    if(id===1)return j===1?`<circle cx="${x}" cy="${y}" r="6" stroke="#eda247" stroke-width="4" fill="none"/>`:r(x-5,y-4,10,9,paper)+r(x-4,y-4,8,3,j?'#583735':'#c05228')+r(x-7,y+5,14,2,gold)
    if(id===2)return r(x-6,y-8,13,16,[paper,'#afd5c7','#74b8d5'][j])+repeat(3,k=>r(x-4,y-5+k*3,8-k,1,ink))+r(x+1,y+4,4,2,'#b45143')
    return j===1?`<circle cx="${x}" cy="${y}" r="8" fill="${paper}"/>`+r(x-1,y-6,2,7,ink)+r(x,y,4,1,ink):r(x-7,y-7,15,14,ink)+r(x-5,y-5,11,9,j?'#70aeab':gold)+r(x-4,y-3,8,2,ink)+r(x-4,y,4,2,paper)
  }
  return svg+r(0,0,256,110,ink)+r(2,2,252,70,color)+repeat(6,i=>r(2,72+6*i,252,5,i%2?'#865143':'#764541'))+
    r(7,10,47,62,ink)+r(10,13,41,54,'#62869e')+r(11,37,39,30,'#c99174')+repeat(5,i=>r(11+i*8,40+i%3*4,7,27-i%3*4,'#3f415e'))+
    repeat(7,i=>r(6+i*7,5,7,12,i%2?'#ab3c3e':paper))+
    '<g data-point="0">'+(c.remaining>0?person(30,87,['#d58146','#906385','#439187'][c.item],'#453047')+r(5,24,50,14,ink)+label(30,34,a.inService?products[id][a.pending]:c.name):label(30,34,'Kapalı'))+r(6,21,48,70,'transparent')+'</g>'+
    products[id].map((name,j)=>{
      const x=a.stations[j+1]
      return '<g data-point="'+(j+1)+'">'+r(x-21,10,42,57,ink)+r(x-19,12,38,53,'#503236')+r(x-18,15,36,12,'#32253b')+label(x,24,name)+
      repeat(3,k=>r(x-16+k*11,32+k%2,8,7,[gold,paper,'#78b39c'][k]))+r(x-18,40,36,2,'#c48856')+product(j,x,53)+r(x-20,64,40,3,gold)+r(x-22,68,44,12,'#542e30')+r(x-23,68,46,3,'#e6a463')+r(x-16,73,32,5,'#945039')+'</g>'
    }).join('')+
    '<g data-point="4">'+r(218,6,35,73,'#272139')+label(235,18,staff?crew[id]:'İşe al')+label(235,28,staff?roles[g.p.duties[id]]:'₺120')+
    (staff?person(233,72,'#ba6847','#2c2136',-1):r(223,40,20,18,paper)+r(231,43,4,12,color)+r(227,47,12,4,color))+r(216,67,37,15,'#492f38')+r(216,67,37,3,gold)+'</g>'+
    '<g class="walker" pointer-events="none">'+person(120,94,'#34796f','#c64732')+(a.carried>=0?product(a.carried,130,75):'')+'</g></svg>'
}

export function pierArt(g:GameEngine){
  const a=g.activities,night=g.p.time>=1110,bite=a.fishing==='bite'
  return svg+`<defs><linearGradient id="pierSky" x2="0" y2="1"><stop stop-color="${night?'#24234b':'#4383b7'}"/><stop offset="1" stop-color="${night?'#894e72':'#ffc281'}"/></linearGradient></defs>`+
    r(0,0,256,54,'url(#pierSky)')+'<circle cx="178" cy="26" r="12" fill="#ffe4a1"/>'+
    repeat(38,i=>r(i*7,37+i*11%9,7,17,'#433e60')+r(i*7+2,40+i*11%9,2,2,gold))+
    '<path d="M5 33Q54 47 105 20Q168 48 232 20L256 28" fill="none" stroke="#3d3252"/>'+
    r(104,17,3,34,ink)+r(231,17,3,34,ink)+r(0,35,256,2,ink)+repeat(20,i=>r(109+i*6,23+Math.sin(i/20*Math.PI)*11,1,13-Math.sin(i/20*Math.PI)*11,ink))+
    r(0,51,256,59,night?'#263c60':'#256782')+repeat(72,i=>r(i*31%251,53+i*17%56,4+i%12,1,i%5?'#94d7dd61':'#13284177'))+
    repeat(12,i=>r(168+i%4*3,54+i*4,18-i,1,'#ffcf7777'))+
    '<g class="ferry">'+r(88,54,30,4,ink)+r(91,49,24,5,paper)+r(98,45,4,5,'#ba4934')+repeat(6,i=>r(92+4*i,51,2,2,ink))+'</g>'+
    repeat(4,i=>r(7+i*19,79,7,31,'#412b36'))+r(0,75,78,8,'#593339')+r(0,75,78,3,'#c98958')+person(48,75,'#367b74','#c64f36')+
    '<path class="rod" d="M53 58L90 21" stroke="#2c1c2e" stroke-width="2"/>'+
    (a.fishing==='idle'?'':`<path class="fishingLine" stroke="#ebf5d9" fill="none"/><g class="bobber">${r(-3,-4,6,8,'#fc5339')+r(-3,-1,6,3,paper)}</g><g class="ripple">${r(-9,0,18,1,'#baeee2')+r(-5,2,10,1,'#baeee277')}</g>`)+
    (bite?label(161,68,'ŞİMDİ ÇEK!'):'')+'</svg>'
}
