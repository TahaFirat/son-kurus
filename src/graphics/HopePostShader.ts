import * as THREE from 'three'

/**
 * Umut (Hope) değerine göre sahnenin renk doygunluğunu soğuk gri-maviye çeken,
 * iyilik/ateş anlarında sıcak kehber ışık halkası açan tam ekran efekt katmanı.
 */
export class HopePostShader {
  private scene = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private material: THREE.ShaderMaterial
  private quad: THREE.Mesh
  private target: THREE.WebGLRenderTarget
  private hope = 0.7
  private warm = 0
  private time = 0

  constructor(private renderer: THREE.WebGLRenderer) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2())
    this.target = new THREE.WebGLRenderTarget(Math.max(2, size.x), Math.max(2, size.y), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.UnsignedByteType
    })

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.target.texture },
        uHope: { value: 0.7 },
        uWarm: { value: 0 },
        uTime: { value: 0 },
        uVignette: { value: 0.42 }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D tDiffuse;
        uniform float uHope;
        uniform float uWarm;
        uniform float uTime;
        uniform float uVignette;
        varying vec2 vUv;

        vec3 cold(vec3 c) {
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          return mix(vec3(l), c, 0.18) * vec3(0.82, 0.90, 1.06);
        }

        void main() {
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          float desat = clamp(1.0 - uHope, 0.0, 1.0);
          vec3 graded = mix(base, cold(base), desat * 0.85);

          float luma = dot(graded, vec3(0.299, 0.587, 0.114));
          graded += vec3(0.055, 0.030, 0.004) * smoothstep(0.55, 1.0, luma) * (1.0 - desat * 0.5);

          vec2 c = vUv - 0.5;
          float ring = smoothstep(0.62, 0.30, length(c));
          graded += vec3(1.0, 0.62, 0.22) * uWarm * ring * 0.16;

          float pulse = 0.5 + 0.5 * sin(uTime * 1.6);
          graded += vec3(1.0, 0.70, 0.32) * uWarm * pulse * 0.035;

          float vig = smoothstep(0.95, 0.28, length(c) * 1.28);
          graded *= mix(1.0 - uVignette, 1.0, vig);

          gl_FragColor = vec4(graded, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false
    })

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  setSize(width: number, height: number) {
    this.target.setSize(Math.max(2, Math.floor(width)), Math.max(2, Math.floor(height)))
  }

  setHope(hope: number) {
    this.hope = Math.min(1, Math.max(0, hope / 100))
  }

  setWarm(warm: number) {
    this.warm = Math.min(1, Math.max(0, warm))
  }

  render(scene: THREE.Scene, camera: THREE.Camera, dt: number) {
    this.time += dt
    this.material.uniforms.uHope.value = this.hope
    this.material.uniforms.uWarm.value = this.warm
    this.material.uniforms.uTime.value = this.time

    this.renderer.setRenderTarget(this.target)
    this.renderer.render(scene, camera)
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.target.dispose()
    this.material.dispose()
    this.quad.geometry.dispose()
  }
}
