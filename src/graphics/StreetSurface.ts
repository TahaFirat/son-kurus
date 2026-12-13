import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { makeTexture, wetAsphalt, wetPavement } from './ProceduralTextures.js'

const reflection = {
  uniforms:{
    tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},
    wet:{value:0},seconds:{value:0},rain:{value:0}
  },
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec2 ground;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      ground=(modelMatrix*vec4(position,1.)).xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,
  fragmentShader:`
    varying vec4 projected;
    varying vec2 ground;
    uniform sampler2D tDiffuse;
    uniform float wet,seconds,rain;
    float hash(vec2 p){return fract(sin(dot(p,vec2(53.1,31.7)))*1681.5);}
    float noise(vec2 p){
      vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec2 p=ground*vec2(1.2,2.1);
      float n=.63*noise(p)+.25*noise(3.*p)+.12*noise(14.*p);
      float puddle=smoothstep(.66-wet*.34,.85-wet*.34,n);
      vec2 uv=projected.xy/projected.w;
      vec2 cell=ground*2.8;
      float age=fract(seconds*1.6+hash(floor(cell)));
      float radius=length(fract(cell)-.5);
      float ring=sin((radius-age*.48)*66.)*max(0.,1.-abs(radius-age*.48)*9.)*(1.-age);
      vec2 offset=vec2(noise(p*26.),noise(p.yx*42.))-.5;
      uv+=offset*(.025-.021*puddle)+rain*vec2(0.,ring*.013);
      vec2 blur=vec2(.0008,.0025)*(2.-puddle);
      vec3 reflected=texture2D(tDiffuse,uv).rgb*.5+
        (texture2D(tDiffuse,uv+blur).rgb+texture2D(tDiffuse,uv-blur).rgb)*.25;
      gl_FragColor=vec4(reflected,wet*(.065+.52*puddle));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
}

export class StreetSurface {
  private pavement:T.MeshStandardMaterial
  private asphalt:T.MeshStandardMaterial
  private mirror?:Reflector
  private mask:T.MeshBasicMaterial
  private streaks:T.InstancedMesh

  constructor(renderer:T.WebGLRenderer, scene:T.Scene, middle:number, span:number){
    const stone=makeTexture(wetPavement(),span/4,1.75)
    const road=makeTexture(wetAsphalt(),span/5.5,1.65)
    this.pavement=new T.MeshStandardMaterial({map:stone,bumpMap:stone,bumpScale:.055,color:0xe3e5ec})
    this.asphalt=new T.MeshStandardMaterial({map:road,bumpMap:road,bumpScale:.022})
    const plane=(w:number,z:number,y:number,mat:T.Material)=>{
      const mesh=new T.Mesh(new T.PlaneGeometry(span,w),mat)
      mesh.receiveShadow=true
      mesh.rotation.x=-Math.PI/2
      mesh.position.set(middle,y,z)
      scene.add(mesh)
    }
    plane(7,0,0,this.pavement)
    plane(9,7.93,-.095,this.asphalt)
    const curb=new T.Mesh(new T.BoxGeometry(span,.16,.34),new T.MeshStandardMaterial({color:0x989994}))
    curb.position.set(middle,-.054,3.4)
    curb.receiveShadow=true
    scene.add(curb)

    const count=Math.floor(span/3)
    const lines=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.69}),count*2)
    const m=new T.Matrix4()
    for(let i=0;i<count;i++){
      const x=middle-span/2+i*3
      lines.setMatrixAt(i,m.makeScale(1.55,.006,.095).setPosition(x,-.09,7.9))
      lines.setColorAt(i,new T.Color(0xd7d5bf))
      lines.setMatrixAt(i+count,m.makeScale(2.94,.012,.13).setPosition(x,.03,3.44))
      lines.setColorAt(i+count,new T.Color(i%2?0x31353d:0xebbb47))
    }
    scene.add(lines)
    this.mask=new T.MeshBasicMaterial({color:0x86a9be,transparent:true,depthWrite:false})
    this.streaks=new T.InstancedMesh(new T.CircleGeometry(1,18),this.mask,count)
    for(let i=0;i<count;i++){
      m.makeRotationX(-Math.PI/2).scale(new T.Vector3(.4+.46*(i%4),.1+.06*(i%6),1))
      this.streaks.setMatrixAt(i,m.setPosition(middle-span/2+3*i,.009,.17+(i*17%23)*.12))
    }
    scene.add(this.streaks)
    if(renderer.extensions.has('EXT_color_buffer_float')){
      this.mirror=new Reflector(new T.PlaneGeometry(span,6.82),{
        shader:reflection,textureWidth:512,textureHeight:320,clipBias:.002,multisample:0
      })
      this.mirror.rotation.x=-Math.PI/2
      this.mirror.position.set(middle,.006,-.12)
      this.mirror.visible=false
      const mat=this.mirror.material as T.ShaderMaterial
      mat.transparent=true
      mat.depthWrite=false
      this.mirror.renderOrder=-1
      scene.add(this.mirror)
    }
  }

  resize(width:number,height:number,quality:number){
    const scale=Math.min(.6,(quality===2?960:512)/Math.max(width,height))
    this.mirror?.getRenderTarget().setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)))
  }

  update(wet:number, rain:boolean, time:number, detailed:boolean){
    this.pavement.roughness=.89-.59*wet
    this.asphalt.roughness=.93-.72*wet
    this.mask.opacity=wet*.24
    this.streaks.visible=wet>.02&&(!detailed||!this.mirror)
    if(this.mirror){
      this.mirror.visible=detailed&&wet>.045
      const u=(this.mirror.material as T.ShaderMaterial).uniforms
      u.wet.value=wet
      u.seconds.value=time
      u.rain.value=Number(rain)
    }
  }

  dispose(){
    this.pavement.map?.dispose()
    this.asphalt.map?.dispose()
    this.mirror?.dispose()
  }
}
