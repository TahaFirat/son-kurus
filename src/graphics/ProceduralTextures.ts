import * as T from 'three'
const mats=new Map<string,T.Material>()
export function rng(seed:number){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function canvas(w=512,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!}
function map(ctx:CanvasRenderingContext2D,color=true){
 const t=new T.CanvasTexture(ctx.canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(color)t.colorSpace=T.SRGBColorSpace
 return t
}
export function paint(color:string,kind=''){
 const key=color+kind
 if(!mats.has(key)){
 const wet=kind==='taş'||kind==='asfalt'
 const m=new T.MeshStandardMaterial({color,roughness:wet?.16:.76,metalness:wet?.15:kind==='pas'?.48:0})
 if(kind){
 const c=canvas(),r=rng(79),gray=(n:number)=>'hsl(0,0%,'+n+'%)'
 c.fillStyle='#717171';c.fillRect(0,0,512,512)
 const w=kind==='tuğla'?64:kind==='taş'?128:512,h=kind==='tuğla'?26:kind==='taş'||kind==='ahşap'?64:512
 for(let y=0;y<512;y+=h)for(let x=(y/h%2&&w<512?-w/2:0);x<512;x+=w){
 c.fillStyle=gray(74+r()*24);c.fillRect(x+1,y+1,w-2,h-2)
 c.fillStyle='#ffffff50';c.fillRect(x+2,y+2,w-4,2)
 }
 for(let i=0;i<23000;i++){
 c.fillStyle=r()>.45?'#ffffff34':'#12182030'
 c.fillRect(r()*512,r()*512,kind==='ahşap'?r()*65:kind==='karton'?7:2,r()*2)
 }
 m.bumpMap=map(c,false);m.roughnessMap=m.bumpMap;m.bumpScale=wet?.035:.055
 if(kind==='pas'){c.fillStyle='#ab482d55';for(let i=0;i<520;i++)c.fillRect(r()*512,r()*512,r()*12,r()*5)}
 m.map=map(c)
 if(wet){m.map.repeat.set(3,2);m.bumpMap.repeat.copy(m.map.repeat)}
 }
 mats.set(key,m)
 }
 return mats.get(key)!
}
export function lit(color:string){
 if(!mats.has('!'+color))mats.set('!'+color,new T.MeshBasicMaterial({color,toneMapped:false}))
 return mats.get('!'+color)!
}
export function sign(text:string,bg:string){
 if(!mats.has(text)){
 const c=canvas(1024,128)
 c.fillStyle=bg;c.fillRect(0,0,1024,128);c.strokeStyle='#f4be70';c.lineWidth=3;c.strokeRect(7,7,1010,114)
 c.fillStyle='#fff1c9';c.shadowColor='#ffb048';c.shadowBlur=9;c.textAlign='center';c.font='bold 78px Arial';c.fillText(text,512,91,960)
 const t=map(c);mats.set(text,new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.95}))
 }
 return mats.get(text)!
}
export function halo(){
 const c=canvas(128,128),g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#fff8dc');g.addColorStop(.3,'#ff991b60');g.addColorStop(1,'#ffac3800');c.fillStyle=g;c.fillRect(0,0,128,128)
 return map(c)
}
export const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,16,12),tube=new T.CylinderGeometry(.5,.5,1,16)
export function part(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube){
 const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true;parent.add(mesh);return mesh
}
export function batch(group:T.Group){
 const buckets=new Map<string,T.Mesh[]>()
 for(const child of group.children)if(child instanceof T.Mesh&&!child.material.transparent){
 const k=child.geometry.id+'_'+child.material.id
 if(!buckets.has(k))buckets.set(k,[])
 buckets.get(k)!.push(child)
 }
 for(const list of buckets.values())if(list.length>1){
 const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
 list.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);group.remove(o)})
 m.receiveShadow=true;group.add(m)
 }
}
