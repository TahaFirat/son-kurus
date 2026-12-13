import * as T from 'three'

/** Two projections share the same world. Only the side view quantizes the rendered image. */
export class StreetCamera {
  readonly perspective=new T.PerspectiveCamera(34,1,.12,150)
  readonly side=new T.OrthographicCamera(-6,6,4,-4,.1,150)
  private screen=new T.Scene()
  private quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  private target=new T.WebGLRenderTarget(1,1,{
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true
  })
  private quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{street:{value:this.target.texture},size:{value:new T.Vector2()}},
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D street;
      uniform vec2 size;
      void main(){
        vec2 px=floor(coord*size);
        gl_FragColor=texture2D(street,(px+.5)/size);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float b=mod(px.x+px.y*2.,4.)*.25-.375;
        float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
        gl_FragColor.rgb=floor(gl_FragColor.rgb*31.+.5+b*(1.-l))/31.;
      }
    `
  }))
  private aspect=1
  private framing=0
  private zoom=0

  constructor(){ this.screen.add(this.quad) }

  resize(w:number,h:number,quality:number){
    this.aspect=w/Math.max(1,h)
    const height=Math.min(h,[216,288,360][quality])
    const width=Math.max(1,Math.round(height*this.aspect))
    this.target.setSize(width,height)
    this.quad.material.uniforms.size.value.set(width,height)
  }

  frame(x:number,dt:number,menu:boolean,focus:boolean,still:boolean,side:boolean){
    const mix=still||dt===0?1:1-Math.exp(-3*dt)
    this.framing+=(Number(menu)-this.framing)*mix
    this.zoom+=(Number(focus&&!still)-this.zoom)*mix
    const portrait=Math.max(0,1-this.aspect)
    const base=3.53+.54*this.framing+portrait*1.48-.38*this.zoom
    if(side){
      const camera=this.side
      const pixel=2*base/this.target.height
      const snapped=Math.round(x/pixel)*pixel
      camera.top=base
      camera.bottom=-base
      camera.right=base*this.aspect
      camera.left=-camera.right
      camera.position.set(snapped,5.9,13.5)
      camera.lookAt(snapped,1.81,0)
      camera.updateProjectionMatrix()
      return camera
    }
    const camera=this.perspective
    const tilt=still?0:this.framing
    const dx=3.35+tilt*3.1-portrait*3.5
    const dy=3.55-tilt*.91
    const dz=11.5
    const y=1.79+tilt*.34+this.zoom*.2
    camera.position.set(x+dx,y+dy,dz)
    camera.lookAt(x,y,0)
    camera.aspect=this.aspect
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(base/Math.hypot(dx,dy,dz)))
    camera.updateProjectionMatrix()
    return camera
  }

  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
    if(camera===this.side){
      renderer.setRenderTarget(this.target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      renderer.render(this.screen,this.quadCamera)
    }else renderer.render(scene,camera)
  }

  dispose(){
    this.quad.geometry.dispose()
    this.quad.material.dispose()
    this.target.dispose()
  }
}
