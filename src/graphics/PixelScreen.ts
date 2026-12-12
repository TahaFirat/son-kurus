import {
  CanvasTexture, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry,
  Scene, ShaderMaterial, WebGLRenderer
} from 'three'

// Piksel dokusunu tam çözünürlükte büyütürken kenar ışığını ve sinema bantlarını uygula.
export class PixelScreen {
  readonly renderer: WebGLRenderer
  private scene=new Scene()
  private camera=new OrthographicCamera(-1,1,1,-1,0,2)
  private geometry=new PlaneGeometry(2,2)
  private texture: CanvasTexture
  private material: ShaderMaterial
  constructor(source:HTMLCanvasElement,context:WebGL2RenderingContext){
    this.renderer=new WebGLRenderer({canvas:context.canvas as HTMLCanvasElement,context})
    this.texture=new CanvasTexture(source)
    this.texture.generateMipmaps=false
    this.texture.minFilter=this.texture.magFilter=NearestFilter
    this.material=new ShaderMaterial({
      uniforms:{street:{value:this.texture},focus:{value:0}},
      vertexShader:`
        varying vec2 coord;
        void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
      `,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D street;
        uniform float focus;
        void main(){
          vec2 d=coord-.5;
          vec3 color=texture2D(street,.5+d*(1.-focus*.08)).rgb;
          color*=1.-dot(d,d)*(.34+focus*.36);
          color*=smoothstep(.0,.002,min(coord.y,1.-coord.y)-focus*.052);
          gl_FragColor=vec4(color,1.);
        }
      `
    })
    this.scene.add(new Mesh(this.geometry,this.material))
  }
  resize(width:number,height:number){
    this.texture.dispose()
    this.texture.needsUpdate=true
    this.renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
    this.renderer.setSize(width,height,false)
  }
  draw(dt:number,focus:boolean){
    const zoom=this.material.uniforms.focus
    zoom.value+=(Number(focus)-zoom.value)*Math.min(1,dt*4)
    this.texture.needsUpdate=true
    this.renderer.render(this.scene,this.camera)
  }
  dispose(){
    this.geometry.dispose()
    this.texture.dispose()
    this.material.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
