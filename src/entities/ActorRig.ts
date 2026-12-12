import * as T from 'three'
import {ball,tube,part,paint} from '../graphics/ProceduralTextures.js'
const dark=paint('#192336'),shoe=paint('#43291f'),coat=paint('#426775'),skin=paint('#efaf80'),red=paint('#ce5029'),tan=paint('#ac6234')
function joint(o:T.Object3D,x:number,y:number,z:number){const j=new T.Group();o.add(j);j.position.set(x,y,z);return j}
export class ActorRig{
 root=new T.Group();body=joint(this.root,0,.78,0);head=joint(this.body,0,.77,0)
 arms:T.Group[]=[];legs:T.Group[]=[];dog=new T.Group();tail=joint(this.dog,-.28,.34,0)
 guitar=joint(this.body,.3,.19,.36);hand=joint(this.body,.38,.3,-.22)
 hat=joint(this.head,0,0,0);jacket=joint(this.body,0,0,0);shoes:T.Mesh[]=[]
 facing=1;walk=0
 constructor(){
 const a=this.body,h=this.head,d=this.dog
 part(a,dark,0,.28,0,.53,.85,.58,ball)
 part(this.jacket,coat,0,.26,0,.58,.91,.62,ball)
 part(this.jacket,coat,0,.015,0,.57,.26,.57,tube)
 part(a,red,.04,.59,0,.6,.15,.62,tube)
 part(a,red,.27,.4,.16,.085,.34,.14).rotation.z=.24
 part(a,tan,-.33,.28,0,.31,.61,.55)
 part(a,shoe,-.46,.21,0,.13,.31,.45)
 part(a,paint('#d7b984'),-.34,.6,0,.24,.24,.61,tube).rotation.x=Math.PI/2
 part(h,skin,.07,.06,0,.48,.5,.47,ball)
 part(h,shoe,.045,-.035,0,.48,.34,.48,ball)
 part(h,skin,.305,.04,0,.105,.105,.13,ball)
 part(this.hat,red,.03,.22,0,.55,.37,.54,ball)
 part(this.hat,red,.035,.16,0,.56,.12,.56,tube)
 part(this.hat,tan,0,.415,0,.15,.15,.15,ball)
 for(const i of [-1,1]){
 part(h,dark,.245,.076,i*.14,.046,.055,.046,ball)
 part(h,skin,.02,.02,i*.226,.096,.13,.07,ball)
 const leg=joint(a,0,0,.135*i),arm=joint(a,0,.49,.31*i)
 this.legs.push(leg);this.arms.push(arm)
 part(leg,dark,0,-.33,0,.21,.73,.215,tube)
 this.shoes.push(part(leg,shoe,.055,-.68,0,.36,.21,.26,ball))
 part(arm,coat,0,-.215,0,.235,.61,.235,ball)
 part(arm,tan,0,-.27,.101*i,.13,.15,.018)
 part(arm,skin,0,-.49,0,.16,.19,.16,ball)
 }
 part(this.guitar,tan,-.08,0,0,.48,.53,.13,ball)
 part(this.guitar,shoe,.33,.1,0,.75,.09,.075).rotation.z=.25
 part(this.guitar,dark,0,.02,.077,.155,.155,.02,ball)
 part(this.hand,dark,0,.49,0,.025,1.25,.025,tube)
 part(this.hand,paint('#ce7135'),-.24,1,0,1.7,.74,1.7,new T.SphereGeometry(.5,24,8,0,Math.PI*2,0,Math.PI/2))
 part(d,tan,0,.33,0,.79,.38,.32,ball)
 part(d,tan,.33,.53,0,.4,.4,.38,ball)
 part(d,paint('#fff0c3'),.47,.47,0,.29,.18,.24,ball)
 part(d,dark,.6,.5,0,.095,.08,.1,ball)
 part(d,red,.27,.37,0,.28,.07,.33,tube)
 part(this.tail,tan,-.14,.09,0,.42,.09,.09,ball).rotation.z=-.62
 for(const i of [-1,1]){
 part(d,shoe,.26,.59,i*.16,.14,.31,.12,ball)
 part(d,dark,.464,.56,i*.115,.05,.05,.05,ball)
 for(const j of [-1,1])part(d,tan,j*.22,.16,i*.09,.108,.32,.1,tube)
 }
 this.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
 }
 update(x:number,speed:number,t:number,dt:number,sit:boolean,cold:boolean,music:boolean,dog:boolean,gear:boolean[],umbrella:boolean,pet:boolean){
 const move=Math.min(1,Math.abs(speed))
 this.walk+=dt*(4+Math.abs(speed)*2)
 if(move>.1)this.facing=Math.sign(speed)
 this.root.position.x=x;this.root.rotation.y=-this.facing*.34+(this.facing<0?Math.PI:0)
 this.body.position.y=(sit?.54:.78)+.022*Math.sin(t*3)+move*.052*Math.abs(Math.cos(this.walk))
 this.body.rotation.z=(pet?-.45:-.055)-move*.1+(cold?.035*Math.sin(31*t):0)
 this.head.rotation.z=.04*Math.sin(t*2)
 this.legs.forEach((l,i)=>{l.rotation.z=sit?1.15:Math.sin(this.walk+i*Math.PI)*move*.78
 this.arms[i].rotation.z=music?1.3+.3*Math.sin(t*10+i):pet?.7+.16*Math.sin(t*14):umbrella&&!i?1.3:-l.rotation.z*.65+.12
 this.shoes[i].material=gear[1]?shoe:dark})
 this.hat.visible=gear[2];this.jacket.visible=gear[0];this.hand.visible=umbrella;this.guitar.visible=music
 this.dog.visible=dog;const dest=x-(sit?-.89:this.facing*.98)
 this.dog.position.x=Math.abs(dest-this.dog.position.x)>4?dest:T.MathUtils.damp(this.dog.position.x,dest,6,dt)
 this.dog.rotation.y=x>this.dog.position.x?0:Math.PI
 this.dog.position.y=move*.06*Math.abs(Math.sin(this.walk))
 this.dog.rotation.z=move?.04*Math.sin(this.walk):.19;this.dog.scale.y=move?1:.83
 this.tail.rotation.z=.48*Math.sin(t*(pet?19:8))
 }
}
export class Crowd extends T.Group{
 meshes:T.InstancedMesh[]=[]
 offsets=[[0,.93,.57,.99],[0,1.53,.38,.45],[0,1.91,1.66,.54],[.23,1.49,.026,.94],[-.12,.32,.17,.65],[.12,.32,.17,.65]]
 dummy=new T.Object3D()
 constructor(){
 super()
 for(const geo of [ball,ball,new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2),tube,tube,tube]){
 const m=new T.InstancedMesh(geo,paint('#172337'),6);m.frustumCulled=false;this.add(m);this.meshes.push(m)
 }
 }
 positions=[-7,-4,-2,3,5,8]
 update(x:number,t:number,dt:number,playing:boolean){
 for(let i=0;i<6;i++){
 const dir=i%2?1:-1
 let u=this.positions[i],stop=playing&&Math.abs(u-x)<2.9
 if(!stop)u+=dir*dt*(.65+i*.12)
 if(Math.abs(u-x)>10)u=x-Math.sign(u-x)*9.96
 this.positions[i]=u
 this.meshes.forEach((m,j)=>{
 const [a,b,w,h]=this.offsets[j],o=this.dummy
 o.position.set(u+a,b+(stop?0:.025*Math.sin(t*7+i)),-1.1-i*.12)
 o.scale.set(w,h,w);o.rotation.z=j>3&&!stop?.5*Math.sin(t*5+j*Math.PI+i):0;o.updateMatrix();m.setMatrixAt(i,o.matrix)
 })
 }
 for(const m of this.meshes)m.instanceMatrix.needsUpdate=true
 }
}
