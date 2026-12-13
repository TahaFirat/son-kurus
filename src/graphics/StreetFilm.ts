import * as T from 'three'

const vertexShader = `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`

// Preserve linear radiance until the final display transform. Only the small target
// gathers light from adjacent pixels, so a street lamp never blurs the shop lettering.
const highlights = `
  varying vec2 coord;
  uniform sampler2D source;
  uniform vec2 pixel;
  vec3 bright(vec2 p) {
    vec3 c = texture2D(source, p).rgb;
    float peak = max(c.r, max(c.g,c.b));
    return min(c,vec3(4.)) * smoothstep(.74, 1.6, peak);
  }
  void main() {
    vec2 d = pixel * 1.15;
    vec3 sum = bright(coord+d) + bright(coord-d)
      + bright(coord+vec2(d.x,-d.y)) + bright(coord+vec2(-d.x,d.y));
    gl_FragColor = vec4(sum*.25,1.);
  }
`

const develop = `
  varying vec2 coord;
  uniform sampler2D source, glow;
  uniform vec2 pixel;
  uniform float night;
  void main() {
    vec2 dx = vec2(pixel.x,0.), dy = vec2(0.,pixel.y);
    vec3 c = texture2D(source,coord).rgb;
    vec3 l = texture2D(source,coord-dx).rgb;
    vec3 r = texture2D(source,coord+dx).rgb;
    vec3 t = texture2D(source,coord+dy).rgb;
    vec3 b = texture2D(source,coord-dy).rgb;
    vec3 weights = vec3(.2126,.7152,.0722);
    vec2 edge = abs(vec2(dot(r-l,weights),dot(t-b,weights)));
    float diagonal = min(edge.x,edge.y)/(max(edge.x,edge.y)+.001);
    c = mix(c,(l+r+t+b)*.25, .45*diagonal*smoothstep(.055,.36,length(edge)));
    vec2 u = dx*6., v = dy*6.;
    vec3 aura = texture2D(glow,coord).rgb*4.;
    aura += 2.*(texture2D(glow,coord+u).rgb + texture2D(glow,coord-u).rgb
              + texture2D(glow,coord+v).rgb + texture2D(glow,coord-v).rgb);
    aura += texture2D(glow,coord+u+v).rgb + texture2D(glow,coord-u-v).rgb
          + texture2D(glow,coord-u+v).rgb + texture2D(glow,coord+u-v).rgb;
    float lum = dot(c,weights);
    vec3 grade = mix(vec3(.9,1.,1.1),vec3(1.05,1.,.94),smoothstep(.035,.62,lum));
    c = c*grade + aura*(.008+.009*night);
    vec2 q = coord*2.-1.;
    c *= 1.-.14*smoothstep(.32,1.8,dot(q,q));
    gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export class StreetFilm {
  private frame = new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  private glow = new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  private uniforms = {
    source:{value:this.frame.texture}, glow:{value:this.glow.texture},
    pixel:{value:new T.Vector2()}, night:{value:0}
  }
  private extract = new T.ShaderMaterial({
    vertexShader,fragmentShader:highlights,uniforms:this.uniforms,depthTest:false,depthWrite:false
  })
  private finish = new T.ShaderMaterial({
    vertexShader,fragmentShader:develop,uniforms:this.uniforms,depthTest:false,depthWrite:false
  })
  private quad = new T.Mesh(new T.PlaneGeometry(2,2),this.extract)
  private lens = new T.OrthographicCamera(-1,1,1,-1,0,1)
  private screen = new T.Scene()
  private size = new T.Vector2()

  constructor() {
    this.quad.frustumCulled=false
    this.screen.add(this.quad)
  }

  render(renderer:T.WebGLRenderer, scene:T.Scene, camera:T.Camera, night:number) {
    const {x:w,y:h}=renderer.getDrawingBufferSize(this.size)
    if(!w || !h)return
    this.frame.setSize(w,h)
    this.glow.setSize(Math.ceil(w/4),Math.ceil(h/4))
    this.uniforms.pixel.value.set(1/w,1/h)
    this.uniforms.night.value=night
    try {
      renderer.setRenderTarget(this.frame)
      renderer.render(scene,camera)
      renderer.setRenderTarget(this.glow)
      this.quad.material=this.extract
      renderer.render(this.screen,this.lens)
    } finally {
      renderer.setRenderTarget(null)
    }
    this.quad.material=this.finish
    renderer.render(this.screen,this.lens)
  }

  dispose() {
    this.frame.dispose()
    this.glow.dispose()
    this.extract.dispose()
    this.finish.dispose()
    this.quad.geometry.dispose()
  }
}
