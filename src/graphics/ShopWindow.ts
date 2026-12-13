import * as T from 'three'
import { makeTexture, rng } from './ProceduralTextures.js'

const wallColors = ['#90523b','#674938','#bc6b35','#36565a','#40898a','#755340','#734733']
const labels = ['DANIŞMA','OKUMA SALONU','TAŞ FIRIN','AYRIŞTIRMA','DANIŞMA','BAŞVURU','KİRALIK']
const pigments = ['#774935','#953d2e','#1a4b52','#4b695a','#cd9950','#d7b58b']

// One deterministic illustration per business. The panes sample a wider room than
// the window aperture, leaving space for parallax on both sides of the street.
function room(kind:number) {
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=384
  const c=canvas.getContext('2d')!
  const random=rng(112+kind*329)
  const box=(x:number,y:number,w:number,h:number,fill:string|CanvasGradient)=>{
    c.fillStyle=fill
    c.fillRect(x,y,w,h)
  }
  const oval=(x:number,y:number,rx:number,ry:number,color:string)=>{
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    c.fill()
  }
  const wall=c.createLinearGradient(0,0,0,384)
  wall.addColorStop(0,'#241e25')
  wall.addColorStop(.46,wallColors[kind])
  wall.addColorStop(1,'#281e25')
  box(0,0,768,384,wall)
  for(let i=0;i<34;i++)box(i*24,70,2,285,'#0002')
  for(let i=0;i<3;i++) {
    const x=120+264*i
    const lamp=c.createRadialGradient(x,116,5,x,116,149)
    lamp.addColorStop(0,'#fff6c7')
    lamp.addColorStop(.34,kind===4?'#a5f4f981':'#ffbf6a8a')
    lamp.addColorStop(1,'#ffbd6200')
    box(x-150,0,300,266,lamp)
    box(x-2,0,4,101,'#2a2423')
    oval(x,103,16,14,'#fff9d7')
    oval(x,98,34,11,'#322e2a')
    box(x-18,82,36,16,'#3a3026')
    box(x-32,104,64,4,'#ffdf91')
  }
  for(const x of [19,494]){
    box(x,132,255,222,'#2a1f20')
    box(x+6,139,243,207,'#5c392c')
    for(let j=0;j<3;j++){
      const y=206+64*j
      box(x+5,y-67,245,21,'#170c144f')
      if(kind===2){
        for(let i=0;i<5;i++){
          const cx=x+30+48*i
          oval(cx,y-13,23,13,'#b75922')
          oval(cx,y-18,21,11,'#fbb153')
          for(let k=0;k<3;k++)oval(cx+9*k-9,y-22,3,6,'#ffe49c')
        }
      }else if(kind===4){
        for(let i=0;i<9;i++){
          const px=x+13+25*i
          box(px,y-31,19,31,'#e3e8db')
          box(px+3,y-38,13,8,j%2?'#407e80':'#bb5840')
          box(px,y-21,19,7,'#499c94')
        }
      }else{
        for(let p=10;p<226;){
          const w=(kind===1?7:24)+Math.floor(random()*14)
          const h=24+random()*33
          box(x+p,y-h,w,h,pigments[Math.floor(random()*pigments.length)])
          box(x+p+2,y-h+4,w-4,3,'#eac287')
          box(x+p+1,y-8,w-2,2,'#422833')
          box(x+p,y-h,2,h,'#fff3')
          p+=w+2
        }
      }
      box(x,y,255,9,'#281e20')
      box(x,y,255,2,'#dea260')
    }
  }
  box(301,152,166,72,'#432b24')
  box(306,157,156,62,'#ffe1a4')
  c.textAlign='center'
  c.font='bold 17px "Segoe UI", sans-serif'
  c.fillStyle='#643e30'
  c.fillText(labels[kind],384,193,146)
  for(const x of [281,472]){
    for(let i=0;i<7;i++)oval(x+Math.sin(i*4)*16,256+Math.sin(i)*11,6,17,i%2?'#324e38':'#5d813a')
    box(x-14,273,28,26,'#a55038')
  }
  box(217,296,344,15,'#e2a761')
  box(226,311,326,73,'#412f2a')
  for(let j=0;j<21;j++)box(227+j*15.5,317,12,67,'#66422c')
  for(let i=0;i<850;i++)box(random()*768,random()*384,1.5,1.5,'#fff1')
  const map=makeTexture(canvas)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  return map
}

export class ShopWindows {
  private materials=new Map<number,T.ShaderMaterial>()
  private light={value:1}
  illuminate(night:number) {this.light.value=1.04+night*1.18}

  add(group:T.Group,kind:number) {
    let material=this.materials.get(kind)
    if(!material){
      material=new T.ShaderMaterial({
        uniforms:{interior:{value:room(kind)},light:this.light},
        vertexShader:`
          varying vec2 st;
          varying vec3 viewRay;
          void main(){
            vec4 point=modelMatrix*instanceMatrix*vec4(position,1.);
            st=uv;
            viewRay=cameraPosition-point.xyz;
            gl_Position=projectionMatrix*viewMatrix*point;
          }
        `,
        fragmentShader:`
          varying vec2 st;
          varying vec3 viewRay;
          uniform sampler2D interior;
          uniform float light;
          void main(){
            vec3 ray=normalize(viewRay);
            vec2 inside=vec2(.5)+(st-.5)*vec2(.76,.84)-ray.xy*vec2(.115,.07);
            vec3 c=texture2D(interior,inside).rgb*light;
            vec2 frame=smoothstep(vec2(0.),vec2(.12),min(st,1.-st));
            c*=.51+.49*frame.x*frame.y;
            float band=fract(st.x*.87+st.y*.25+ray.x*.46);
            float sheen=smoothstep(.23,.59,band)*(1.-smoothstep(.59,.63,band));
            float rim=pow(1.-abs(ray.z),3.);
            c+=vec3(.085,.145,.21)*(.14+sheen*.44+rim*1.3)*(.46+.54*st.y);
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `
      })
      this.materials.set(kind,material)
    }
    const pair=new T.InstancedMesh(new T.PlaneGeometry(3.48,1.97),material,2)
    for(let i=0;i<2;i++)pair.setMatrixAt(i,new T.Matrix4().makeTranslation(i?3.04:-3.04,1.48,-1.095))
    group.add(pair)
  }

  dispose() {
    for(const material of this.materials.values()){
      material.uniforms.interior.value.dispose()
      material.dispose()
    }
    this.materials.clear()
  }
}
