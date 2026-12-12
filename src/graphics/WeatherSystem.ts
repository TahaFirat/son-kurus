import * as T from 'three'
export class WeatherSystem extends T.Group{
 drops=new Float32Array(1600*6)
 geo=new T.BufferGeometry()
 mat=new T.LineBasicMaterial({color:0xc0e5ff,transparent:true,opacity:.38,depthWrite:false})
 ring=new T.InstancedMesh(new T.RingGeometry(.88,1,16),new T.MeshBasicMaterial({color:0x95d8ff,transparent:true,opacity:.35,side:T.DoubleSide}),64)
 breath=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xe2f4ff,transparent:true,opacity:.14,depthWrite:false}),9)
 dummy=new T.Object3D()
 constructor(){
 super()
 for(let i=0;i<this.drops.length;i+=6){this.drops[i]=Math.random()*24-12;this.drops[i+1]=Math.random()*10;this.drops[i+2]=Math.random()*6-3}
 this.geo.setAttribute('position',new T.BufferAttribute(this.drops,3))
 const rain=new T.LineSegments(this.geo,this.mat);rain.frustumCulled=this.ring.frustumCulled=this.breath.frustumCulled=false
 this.add(rain,this.ring,this.breath)
 }
 update(dt:number,t:number,x:number,player:number,mode:number,cold:boolean,quality:number,dir:number){
 this.position.x=x;this.ring.visible=!!mode&&mode<3;this.breath.visible=cold
 const a=this.drops,count=mode?600+quality*500:0
 this.geo.setDrawRange(0,count*2);this.mat.opacity=mode===3?.9:.34
 for(let i=0;i<count*6;i+=6){
 const snow=mode===3||mode===2&&i%12===0
 a[i]-=dt*(snow?1.2+Math.cos(t+i):3);a[i+1]-=dt*(snow?1.6:10)
 if(a[i+1]<0){a[i+1]+=10;a[i]=Math.random()*24-12}
 a[i+3]=a[i]+(snow?.023:.078);a[i+4]=a[i+1]+(snow?.029:.26);a[i+5]=a[i+2]
 }
 this.geo.attributes.position.needsUpdate=true
 for(let i=0;i<64;i++){
 const o=this.dummy,r=(t+i*.37)%1
 o.position.set(i*7.67%20-10,.018,.3+i*1.61%3);o.scale.setScalar(.012+.18*r);o.rotation.x=-Math.PI/2;o.updateMatrix();this.ring.setMatrixAt(i,o.matrix)
 }
 for(let i=0;i<9;i++){
 const o=this.dummy,r=(t*.72+i*.043)%1
 o.position.set(player-x+dir*(.31+.48*r),1.58+.32*r,.12);o.scale.setScalar(.11*Math.sin(Math.PI*r));o.updateMatrix();this.breath.setMatrixAt(i,o.matrix)
 }
 this.ring.instanceMatrix.needsUpdate=this.breath.instanceMatrix.needsUpdate=true
 }
}
