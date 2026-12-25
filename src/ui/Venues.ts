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
  const a=g.activities,night=g.p.time>=1110,bite=a.fishing==='bite',reel=a.fishing==='reel',caught=g.p.fish.reduce((s,n)=>s+n,0)
  const fishColor=['#8fd3e8','#6be0b8','#f7cf6a'][a.species]??'#8fd3e8'
  const fishFin=['#3e7c9e','#2c8a72','#c97c2e'][a.species]??'#3e7c9e'
  return svg+`<defs><linearGradient id="pierSky" x2="0" y2="1"><stop stop-color="${night?'#181b3b':'#2f6ea8'}"/><stop offset=".62" stop-color="${night?'#4a325c':'#78a7c9'}"/><stop offset="1" stop-color="${night?'#8c4a6b':'#ffbe7d'}"/></linearGradient></defs>`+
    r(0,0,256,54,'url(#pierSky)')+
    `<circle cx="192" cy="${night?18:24}" r="${night?9:12}" fill="${night?'#f6ecc2':'#ffe59e'}"/>`+
    (night?`<circle cx="196" cy="16" r="7" fill="#181b3b"/>`+repeat(14,i=>r((i*41+13)%248,4+(i*13)%18,1,1,'#fff4c4cc')):
      '<g class="cloudA">'+r(22,10,24,4,'#fff2d6aa')+r(26,7,14,3,'#fff2d6cc')+'</g><g class="cloudB">'+r(118,13,28,4,'#ffe7c499')+r(124,10,16,3,'#fff0d4bb')+'</g>')+
    // Anadolu yakası silüeti + cami kubbesi + Boğaz köprüsü
    repeat(38,i=>r(i*7,38+i*11%8,7,16,night?'#2b2745':'#433d5f')+r(i*7+2,41+i*11%8,2,2,night?'#ffcf6b':'#f2b653bb'))+
    r(162,33,10,18,'#35304f')+r(164,30,6,3,'#35304f')+r(173,25,2,26,'#35304f')+
    '<path d="M5 34Q54 47 105 20Q168 47 232 20L256 28" fill="none" stroke="#312945" stroke-width="1.2"/>'+
    r(104,17,3,35,ink)+r(231,17,3,35,ink)+(night?r(105,15,2,2,'#ff5442')+r(232,15,2,2,'#ff5442'):'')+
    r(0,35,256,2,ink)+repeat(20,i=>r(109+i*6,23+Math.sin(i/20*Math.PI)*11,1,13-Math.sin(i/20*Math.PI)*11,ink))+
    // Uçuşan Boğaz martıları
    '<g class="gull1"><path class="wing" d="M0 2L3 0L6 2L9 0L12 2" fill="none" stroke="#fff6e0" stroke-width="1.5"/></g>'+
    '<g class="gull2"><path class="wing" d="M0 2L2 0L4 2L6 0L8 2" fill="none" stroke="#ffeac2" stroke-width="1.3"/></g>'+
    // Deniz + katmanlı hareketli dalgalar + güneş/ay yansıması
    r(0,51,256,59,night?'#1d3254':'#1f5c78')+r(0,51,256,14,night?'#254068':'#296f8c')+
    repeat(12,i=>r(180+i%4*3,54+i*4,18-i,1,night?'#ffe9a855':'#ffcf7788'))+
    '<g class="waveA">'+repeat(20,i=>r(i*26,56+(i%5)*10,10+(i%3)*4,1,'#9de2e655'))+'</g>'+
    '<g class="waveB">'+repeat(18,i=>r(i*28+9,61+(i%4)*11,8+(i%4)*3,1,'#10243d66'))+'</g>'+
    // Vapur + baca dumanı + köpük izi
    '<g class="ferry">'+r(68,57,24,1,'#d4f5f288')+r(74,59,16,1,'#d4f5f255')+r(88,54,32,4,ink)+r(90,49,26,5,paper)+r(98,44,4,5,'#ba4934')+r(97,41,3,2,'#f2ebe077')+r(94,38,4,2,'#f2ebe044')+repeat(6,i=>r(92+4*i,51,2,2,ink))+'</g>'+
    // Ahşap iskele kazıkları + fener + balık kovası
    repeat(4,i=>r(7+i*19,79,7,31,'#3a2530')+r(8+i*19,79,2,31,'#563740')+r(5+i*19,92,11,1,'#9de2e666'))+
    r(0,75,78,8,'#542f36')+r(0,75,78,3,'#c98958')+repeat(8,i=>r(i*10,75,1,8,'#3a2127'))+
    // İskele feneri
    r(10,48,2,27,ink)+r(11,48,1,27,'#7b6b78')+r(8,44,7,6,ink)+r(9,45,5,4,night?'#ffe27a':'#d6c49a')+(night?'<circle cx="11.5" cy="47" r="10" fill="#ffcf6633"/>':'')+
    // Balık kovası (tutulan balık varsa kuyrukları görünür!)
    r(22,65,12,10,ink)+r(23,66,10,8,'#6a7b8c')+r(23,66,10,2,'#9db3c7')+(caught>0?r(25,62,3,4,'#8fd3e8')+r(29,63,3,3,'#f7cf6a'):'')+
    // Balıkçı + esneyen olta + misina + şamandıra + su sıçraması + zıplayan balık
    person(49,75,'#367b74','#c64f36')+
    '<path class="rod" d="M54 57 Q74 36 96 22" fill="none" stroke="#361f2c" stroke-width="2.6" stroke-linecap="square"/>'+
    '<path class="rodHi" d="M55 56 Q74 36 96 22" fill="none" stroke="#c98e52" stroke-width="1" stroke-linecap="square"/>'+
    (a.fishing==='idle'?'':
      `<path class="fishingLine" stroke="#eef7df" stroke-width="1" fill="none"/>`+
      `<g class="ripple"><ellipse cx="0" cy="0" rx="10" ry="2.2" fill="none" stroke="#c4f5ec" stroke-width="1"/><ellipse cx="0" cy="1" rx="5" ry="1.2" fill="none" stroke="#9de2e699" stroke-width="1"/></g>`+
      `<g class="splashSpray" opacity="0">${r(-7,-7,2,2,'#dffaf5')+r(-4,-11,2,2,'#ffffff')+r(3,-10,2,2,'#dffaf5')+r(6,-6,2,2,'#b7ebe4')+r(0,-13,2,2,'#ffffff')}</g>`+
      `<g class="fishJump" opacity="0">${r(-10,-4,16,8,ink)+r(-9,-3,14,6,fishColor)+r(-8,-2,10,2,'#ffffffcc')+r(-7,1,9,1,fishFin)+r(3,-2,2,2,ink)+r(4,-2,1,1,'#ffffff')+r(-14,-5,5,10,ink)+r(-13,-4,4,8,fishFin)+r(-2,-6,5,3,fishFin)+r(-1,4,4,2,fishFin)}</g>`+
      `<g class="bobber">${r(-3,-5,6,9,ink)+r(-2,-4,4,4,'#fc5339')+r(-2,0,4,3,paper)+r(0,-7,1,3,gold)}</g>`)+
    (bite?`<g class="biteBadge">${r(116,12,84,15,ink)+r(117,13,82,13,'#b83a2c')+r(118,14,80,1,'#ffe49c')+label(158,22,'! ŞİMDİ ÇEK !')}</g>`:'')+
    (reel?`<g class="reelBadge">${r(116,12,84,14,ink)+r(117,13,82,12,'#195e58')+r(118,14,80,1,'#8df2c6')+label(158,22,'SAR! · '+a.hits+'/2')}</g>`:'')+
    '</svg>'
}
