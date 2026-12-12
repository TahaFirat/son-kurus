import * as T from 'three'
import {buildings} from '../data/GameContent.js'
import {place,block} from '../core/GameEngine.js'
import {paint,lit,part,sign,batch,ball,tube,halo,rng} from '../graphics/ProceduralTextures.js'
const iron=paint('#243848','pas'),rim=paint('#57636a'),wood=paint('#955537','ahşap'),warm=lit('#ffbf67'),dark=paint('#182e40'),light=lit('#fff1bc'),stone=paint('#707e87','taş')
const glowMap=halo()
function glow(g:T.Group,x:number,y:number,z:number,w:number,h:number,alpha:number){
 const o=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,opacity:alpha,blending:T.AdditiveBlending,depthWrite:false}))
 o.scale.set(w,h,1);o.position.set(x,y,z);g.add(o);return o
}
function reflection(g:T.Group,x:number,z:number,w:number){
 const m=new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:.74,blending:T.AdditiveBlending,depthWrite:false})
 const o=part(g,m,x,.012,z,w,5,1,new T.PlaneGeometry());o.rotation.x=-Math.PI/2
}
function lamp(g:T.Group,x:number,z:number){
 part(g,iron,x,2.05,z,.083,4.1,.083,tube)
 part(g,iron,x,.34,z,.23,.68,.23,tube)
 for(const y of [.69,3.86,4.12])part(g,rim,x,y,z,.16,.09,.16,tube)
 part(g,iron,x-.39,4.12,z,.92,.09,.09)
 part(g,iron,x-.79,4,z,.62,.16,.62,new T.CylinderGeometry(.28,.5,1,16))
 part(g,light,x-.79,3.9,z,.43,.11,.43,ball)
 glow(g,x-.79,3.87,z,3,3,.8)
 part(g,new T.MeshBasicMaterial({color:0xffcb77,transparent:true,opacity:.085,depthWrite:false}),x-.79,1.96,z,1,3.84,1,new T.CylinderGeometry(.19,1.8,1,24,1,true))
 reflection(g,x-.79,1.45,2.5)
}
function bench(g:T.Group,x:number,z:number){
 for(const i of [-1,1]){
 part(g,iron,x+i*.89,.29,z,.085,.58,.56)
 part(g,iron,x+i*.89,.73,z-.23,.07,.86,.07)
 }
 for(let j=0;j<3;j++){
 part(g,wood,x,.58,z+j*.18-.18,2.24,.09,.16)
 part(g,wood,x,.76+j*.18,z-.24,2.24,.14,.082)
 }
}
function barrel(g:T.Group,x:number){
 part(g,paint('#953f24','pas'),x,.405,.12,.68,.81,.68,tube)
 for(const y of [.1,.55,.8])part(g,iron,x,y,.12,.715,.065,.715,tube)
 part(g,light,x,.85,.12,.59,.08,.59,tube)
 for(let i=0;i<8;i++){
 const o=part(g,lit(i%2?'#ff851c':'#ffdc68'),x+Math.sin(i*5)*.18,1.01,.12+Math.cos(i*5)*.18,.19,.34+i*.075,.19,new T.ConeGeometry(.5,1,7))
 o.rotation.z=Math.sin(i)*.27;o.name='alev'
 }
 glow(g,x,1.13,.4,2.44,2.44,.88);reflection(g,x,1.25,1.9)
}
function road(g:T.Group,i:number){
 part(g,stone,0,-.13,0,12,.26,4.8)
 part(g,paint('#384855','asfalt'),0,-.31,4.1,12,.23,3.4)
 for(let j=0;j<12;j++)part(g,rim,j-5.5,-.105,2.4,.97,.21,.23)
 for(let j=0;j<11;j++)part(g,iron,-2+j*.075,.005,2.22,.05,.023,.38)
 part(g,paint('#dac99e'),2,-.188,3.65,3,.014,.1)
 if(i%3===1)part(g,iron,-4.9,2.5,2.44,.14,5,.14,tube)
}
function shop(i:number,seed:number){
 const g=new T.Group(),r=rng(seed+i*13),type=place(i,seed)
 g.position.x=i*12;road(g,i)
 const wall=paint(['#96584b','#647e8b','#967c62','#5b706c'][i%4],i%2?'sıva':'tuğla')
 part(g,wall,0,4.1,-3.35,10.65,8.2,1)
 for(const x of [-3.23,3.23]){
 part(g,wall,x,2,-2.63,4.16,4,.54)
 part(g,iron,x,1.75,-2.31,3.36,2.42,.17)
 for(let j=-1;j<=1;j++){
 const u=x+j*1.04
 part(g,lit(r()>.33?'#eea45a':'#ffc978'),u,1.82,-2.205,.96,2,.05)
 for(let k=0;k<5;k++){
 const h=.14+r()*.48
 part(g,wood,u-.37+k*.18,.81+h/2,-2.14,.13,h,.08)
 }
 part(g,iron,u,2.35,-2.135,1.02,.065,.08)
 }
 for(let j=0;j<9;j++){
 const o=part(g,j%2?paint('#ddb880'):paint(i%2?'#9b4831':'#186364'),x-1.6+j*.4,3.02,-1.92,.399,.12,.99)
 o.rotation.x=.27
 part(g,o.material,o.position.x,2.8,-1.45,.4,.23,.07)
 }
 part(g,rim,x,.63,-2.04,3.59,.15,.5)
 glow(g,x,1.67,-1.95,4,3,.36);reflection(g,x,-.25,3.8)
 }
 part(g,wood,0,1.39,-2.76,1.96,2.78,.17)
 for(const j of [-1,1]){
 part(g,iron,j*.51,1.4,-2.61,.95,2.67,.11)
 part(g,warm,j*.51,1.68,-2.53,.76,1.74,.06)
 part(g,wood,j*.51,1.9,-2.48,.8,.063,.06)
 part(g,light,j*.14,1.15,-2.44,.045,.32,.07)
 part(g,rim,j*1.08,1.51,-2.36,.14,3.02,.86)
 }
 part(g,stone,0,.085,-2.12,2.42,.17,.66)
 part(g,iron,0,3.71,-2.29,10.7,.94,.27)
 part(g,sign(buildings[type],['#774733','#184853','#8b4029','#275546','#286463','#254159','#662b24'][type]),0,3.71,-2.12,6.36,.83,.08)
 for(const y of [5.31,7.24])for(const x of [-3.98,-1.33,1.33,3.98]){
 part(g,rim,x,y,-2.82,1.65,1.7,.33)
 part(g,r()>.4?warm:dark,x,y,-2.62,1.47,1.5,.1)
 part(g,iron,x,y,-2.49,.082,1.55,.12)
 part(g,iron,x,y+.28,-2.49,1.53,.08,.12)
 part(g,rim,x,y-.8,-2.54,1.88,.12,.46)
 }
 part(g,rim,-2.62,4.9,-2.39,.87,.59,.56)
 part(g,dark,-2.62,4.9,-2.08,.46,.46,.1,tube).rotation.x=Math.PI/2
 for(let j=0;j<7;j++)part(g,rim,-2.62,4.72+j*.058,-2.014,.53,.022,.03)
 part(g,iron,-5.12,4,-2.17,.13,8,.13,tube)
 for(let j=0;j<8;j++)part(g,rim,-5.12,j+.33,-2.17,.17,.1,.17,tube)
 part(g,paint('#29665e','pas'),-3.74,.53,-.4,1.38,1.03,.85)
 part(g,iron,-3.74,1.09,-.4,1.49,.15,.93)
 part(g,sign('GERİ DÖNÜŞÜM','#245349'),-3.74,.64,.044,1.21,.33,.05)
 part(g,paint('#ae8156','karton'),-4.73,.31,.1,.64,.62,.6)
 lamp(g,5.12,.32)
 if(i%3===0){bench(g,2.83,-.64);barrel(g,4.42)}
 if(i%3===1)bench(g,3.6,0)
 if(i%3===2){
 part(g,wood,3.6,.88,-.2,2.14,.16,.87)
 for(const j of [-1,1])part(g,iron,3.6+j*.85,.4,-.2,.14,.83,.7)
 part(g,sign('TAMİR','#773720'),3.6,.6,.18,1.66,.42,.1)
 for(let j=0;j<6;j++)part(g,rim,3+j*.25,1,-.2,.1,.12,.4).rotation.y=r()
 }
 batch(g);return g
}
export class StreetGenerator{
 street=new T.Group();camp=new T.Group();sky=new T.Group()
 chunks=new Map<number,T.Group>();seed=-1;center=-1
 constructor(){
 const r=rng(89)
 for(let i=-15;i<=15;i++){
 const h=4+r()*13,x=i*3
 part(this.sky,dark,x,h/2-2,-13-r()*8,2.8,h,3)
 for(let j=0;j<h-3;j++)for(let k=0;k<3;k++)if(r()>.6)part(this.sky,warm,x+k*.6-.6,j,-11.45,.25,.43,.11)
 }
 for(let i=-3;i<=3;i++)part(this.sky,iron,10*i,-2,-10,5,5,1,new T.TorusGeometry(1,.115,6,24,Math.PI))
 batch(this.sky)
 const g=this.camp
 road(g,0);bench(g,-.45,-.5);barrel(g,-2.06);lamp(g,-3.4,-1)
 part(g,stone,0,5.7,-2,25,2,5)
 for(const x of [-6,5])part(g,stone,x,1.2,-3,1.5,8,3)
 part(g,iron,0,-1,-3,5.5,5.38,1,new T.TorusGeometry(1,.116,8,36,Math.PI))
 for(let j=0;j<5;j++)part(g,paint('#b78b59','karton'),1.54+j*.48,.12+j*.09,-.67,.85,.44,.83)
 batch(g)
 }
 update(x:number,seed:number,camp:boolean,t:number){
 this.camp.visible=camp;this.street.visible=!camp;this.sky.position.x=x*.76
 const c=Math.max(1,Math.min(12,block(x)))
 if(this.seed!==seed||c!==this.center){
 for(const [i,g] of this.chunks)if(Math.abs(i-c)>1||seed!==this.seed){
 g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()
 if(o instanceof T.Sprite)o.material.dispose()
 if(o instanceof T.Mesh&&o.material.transparent){o.material.dispose();o.geometry.dispose()}})
 this.street.remove(g);this.chunks.delete(i)
 }
 for(let i=c-1;i<=c+1;i++)if(!this.chunks.has(i)){const g=shop(i,seed);this.chunks.set(i,g);this.street.add(g)}
 this.seed=seed;this.center=c
 }
 const animate=(g:T.Group)=>{for(const o of g.children)if(o.name==='alev'){o.scale.y=.65+Math.sin(t*12+o.id)*.24;o.rotation.z=Math.sin(t*7+o.id)*.24}}
 if(camp)animate(this.camp);else this.chunks.forEach(animate)
 }
}
