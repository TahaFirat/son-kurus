import type { GameEngine } from '../core/GameEngine.js'
import { furnishings } from '../data/GameContent.js'
import { anchors } from '../core/Activities.js'

// The room is drawn on a 256-pixel grid. Each purchase adds a separate layer.
export function apartment(g:GameEngine){
  const p=g.p, night=p.time>=1110, penthouse=p.housing===3
  const wood='#663e3b',gold='#f3b35f',ink='#241e34',light='#ffdf9b'
  const r=(x:number,y:number,w:number,h:number,fill:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
  const repeat=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const layer=(i:number,art:string,empty='')=>g.furnished(i)?'<g class="placed" data-point="'+i+'" transform="translate('+(p.layout[i]-anchors[i])+' '+p.depths[i]+')"><title>'+furnishings[i].name+'</title>'+art+'</g>':empty
  const left=penthouse?66:86,width=penthouse?127:84
  const colors=['#cc6053','#79b2a8','#f8c772','#de996d','#7382a3']
  return `<svg class="apartment" viewBox="0 0 256 110" role="img" aria-label="Evimin içi · ${furnishings.filter((_,i)=>g.furnished(i)).map(f=>f.name).join(', ')||'boş oda'}" shape-rendering="crispEdges">
  <defs>
    <linearGradient id="roomSky" x2="0" y2="1"><stop stop-color="${night?'#192543':'#5397b3'}"/><stop offset=".7" stop-color="${night?'#ab5568':'#ffd199'}"/></linearGradient>
    <radialGradient id="lightPool"><stop stop-color="#ffc968" stop-opacity=".58"/><stop offset="1" stop-color="#ffab52" stop-opacity="0"/></radialGradient>
    <clipPath id="vista">${r(left,12,width,50,ink)}</clipPath>
  </defs>
  ${r(0,0,256,110,ink)+r(3,3,250,71,penthouse?'#44606c':'#5b4657')}
  ${repeat(23,i=>r(4+i*11,5,1,68,'#2e21372b'))}
  ${r(3,4,250,2,'#ad7370')+r(3,66,250,7,'#372938')+r(3,66,250,1,'#d78f6a')}
  ${repeat(6,i=>r(3,74+i*6,250,5,i%2?'#815049':'#90594b')+repeat(5,j=>r(10+j*52+i%2*23,74+i*6,1,6,ink)+r(14+j*52,74+i*6,17,1,'#bc7660')))}
  ${r(left-4,8,width+8,58,ink)}
  <g clip-path="url(#vista)">
    ${r(left,12,width,50,'url(#roomSky)')}
    <circle cx="145" cy="25" r="7" fill="${night?'#f5e4c1':'#ffe5a0'}"/>
    ${repeat(18,i=>r(63+i*8,37-i*7%9,8,15,'#514765')+r(65+i*8,39-i*7%9,2,2,night?gold:'#9a8492'))}
    <path d="M75 34 Q110 49 140 34 T205 35" fill="none" stroke="#342f4b"/>
    ${r(74,24,2,25,ink)+r(139,26,2,24,ink)+r(64,43,132,2,ink)+r(64,47,132,16,night?'#28425f':'#397d91')}
    ${repeat(32,i=>r(65+i*43%125,48+i*7%13,3+i%6,1,i%4?'#a1cbd360':gold))}
    <g class="ferry">${r(97,53,21,3,ink)+r(100,50,14,3,'#fae7be')+r(104,47,3,3,'#a74138')+r(99,56,17,1,'#f3d18d')+repeat(4,i=>r(101+i*3,51,2,1,ink))}</g>
    ${p.time>360&&g.weather?'<g class="windowRain">'+repeat(20,i=>r(left+i*31%width,6+i*17%54,1,3,'#e8faff88'))+'</g>':''}
  </g>
  ${r(left+width/2,11,3,52,ink)+r(left,24,width,2,ink)+r(left-6,62,width+12,3,'#eeaa72')}
  ${[left-4,left+width-5].map(a=>r(a,9,10,53,'#963d46')+r(a+2,10,3,51,'#ca5753')+r(a,42,10,2,gold)).join('')}
  ${r(11,13,26,20,wood)+r(13,15,22,16,'#d49c72')+r(15,17,18,12,'#446477')+r(16,25,16,3,'#212a47')+r(25,20,3,7,light)}
  ${layer(5,r(70,85,119,19,'#552c39')+r(72,86,115,16,'#a74043')+r(75,88,109,12,'#de9657')+r(77,89,105,10,'#355365')+repeat(9,i=>`<path fill="${i%2?gold:'#df7564'}" d="M${81+i*12} 94l5 -4 5 4 -5 4z"/>`)+repeat(8,i=>r(67,86+i*2,4,1,light)+r(188,86+i*2,4,1,light)))}
  ${layer(0,r(8,57,8,34,ink)+r(10,58,4,28,'#c27848')+r(13,70,59,15,ink)+r(15,69,55,12,'#ffd5a1')+r(17,66,15,6,'#fff1c9')+r(32,69,38,14,'#307975')+r(32,69,37,4,'#6bb8a2')+r(37,69,4,14,light)+r(12,83,61,4,wood)+r(65,78,6,13,ink)+r(68,79,2,9,gold),r(12,85,49,5,'#513843')+r(13,84,47,3,'#be875b')+r(16,81,12,4,'#d9bd95'))}
  ${layer(4,r(43,14,31,49,ink)+r(45,16,27,45,wood)+repeat(3,j=>r(45,28+j*15,27,2,'#d19759')+repeat(6,i=>r(47+i*4,18+j*15+i%3,3,10-i%3,colors[(i+j)%5]))))}
  ${layer(3,'<circle cx="80" cy="52" r="35" fill="url(#lightPool)"/>'+r(79,45,2,34,ink)+r(75,79,10,2,ink)+r(75,39,10,8,gold)+r(72,44,16,5,light)+r(73,48,14,2,'#e48641'))}
  ${layer(2,r(211,52,35,32,ink)+r(213,56,31,25,'#47646b')+r(215,62,27,15,'#212539')+r(216,64,24,10,'#344355')+r(213,56,30,2,'#aec4b9')+r(221,44,13,8,'#b55a3e')+r(223,42,9,2,gold)+r(217,44,5,3,'#ffc580')+'<g class="steam">'+r(225,36,2,5,'#fff7e1aa')+r(228,31,2,4,light)+'</g>')}
  ${layer(1,r(152,69,52,5,ink)+r(151,68,54,3,'#ce8851')+r(155,73,5,17,wood)+r(196,73,5,17,wood)+r(179,73,17,11,wood)+r(182,76,10,1,gold)+r(169,53,23,14,ink)+r(171,55,19,10,'#407a84')+r(173,57,12,1,light)+r(173,60,7,1,'#9ef1cb')+r(167,67,28,1,'#b7d4dc')+r(154,63,5,5,'#df7255'))}
  ${r(214,24,28,3,wood)+repeat(3,i=>r(216+i*9,20,6,4,'#de8661')+r(215+i*9,16-i%2*4,8,5,'#57876e')+r(217+i*9,14-i%2*4,4,4,'#93c072'))}
  ${repeat(g.ownedBusinesses,i=>r(194+i*11,8,9,10,ink)+r(195+i*11,9,7,8,gold)+r(197+i*11,10,3,4,light))}
  <g class="walker" pointer-events="none">
  ${r(109,92,23,2,'#21193285')}<g class="feet">${[114,122].map(x=>'<g data-hip="'+(x+2)+' 82">'+r(x,82,5,10,ink)+r(x+1,83,2,6,'#465473')+r(x,90,7,2,wood)+'</g>').join('')}</g>
  <g class="tenant">${r(113,66,14,18,ink)+r(114,67,12,16,'#307471')+r(115,68,9,3,gold)+r(114,54,12,13,ink)+r(116,55,10,10,'#db915d')+r(123,60,2,2,ink)+r(112,53,14,5,'#ab403b')+r(111,56,17,2,'#ed7850')+r(111,71,4,11,'#255365')+r(125,71,4,11,'#255365')+r(126,81,3,3,'#edac70')}</g>
  <g class="tenant">${r(114,58,3,6,'#512e32')+r(116,62,2,2,'#a2503b')+r(121,59,4,1,wood)+r(123,62,4,1,'#edaf84')+r(120,64,5,1,wood)+r(115,71,3,11,'#295256')+r(122,72,1,10,'#5aaba0')+r(114,68,4,7,'#b64e36')+r(125,73,3,1,'#5d9e9c')+r(111,81,3,3,'#edac70')}</g>
  </g></svg>`
}
