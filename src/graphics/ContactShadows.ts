import * as T from 'three'

// One streamed instance per visible actor. Tight contact is retained even when
// the directional shadow map is disabled or the pavement reflects the sky.
export class ContactShadows {
  private matrix=new T.Matrix4()
  private mesh:T.InstancedMesh
  constructor(scene:T.Scene, capacity:number){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:`
        varying vec2 ground;
        void main() {
          ground=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        varying vec2 ground;
        void main() {
          float d=dot(ground,ground);
          float shadow=.36*exp(-d*4.1)+.42*exp(-d*13.);
          gl_FragColor=vec4(.003,.005,.009,shadow);
          #include <colorspace_fragment>
        }
      `
    })
    const plane=new T.PlaneGeometry(1,1)
    plane.rotateX(-Math.PI*.5)
    this.mesh=new T.InstancedMesh(plane,material,capacity)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=2
    scene.add(this.mesh)
  }
  begin(){this.mesh.count=0}
  place(root:T.Object3D,width:number,depth:number){
    if(!root.visible)return
    const {x,z}=root.position
    const m=this.matrix.makeScale(width,1,depth)
    this.mesh.setMatrixAt(this.mesh.count++,m.setPosition(x,z>3.53?-.079:.022,z))
  }
  finish(){this.mesh.instanceMatrix.needsUpdate=true}
}
