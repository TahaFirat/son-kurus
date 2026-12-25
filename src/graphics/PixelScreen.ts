export interface PointLight3D {
  /** UV X (0 = sol, 1 = sağ) */
  x: number
  /** UV Y (0 = alt, 1 = üst — WebGL UV uzayı) */
  y: number
  /** Piksel düzleminden yükseklik (0.04 .. 0.36) */
  z: number
  /** UV cinsinden etki yarıçapı */
  radius: number
  /** Doğrusal RGB ışık şiddeti */
  r: number
  g: number
  b: number
  /** 0 = küresel, -1 = sola hüzme, +1 = sağa hüzme, -2 = aşağı sokak lambası konisi */
  cone: number
}

export interface EmberSource3D {
  x: number
  y: number
  power: number
}

export interface ScreenMood {
  focus: boolean
  ambient: [number, number, number]
  cold: number
  warm: number
  fatigue: number
  time: number
  quality?: number
  reduced?: boolean
  weather?: number
  wind?: number
  wetness?: number
  night?: number
  cameraX?: number
  camFrac?: number
  groundUvY?: number
  sunUv?: [number, number]
  sunColor?: [number, number, number]
  lights?: readonly PointLight3D[]
  embers?: readonly EmberSource3D[]
}

const MAX_LIGHTS = 12
const MAX_CONES = 10
const WEATHER_INSTANCES = 180
const EMBER_COUNT = 108
const MOTE_COUNT = 64

const QUAD_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 coord;
void main() {
  coord = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FINAL_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
uniform float uCamFrac;
uniform vec2 grid;
out vec2 coord;
void main() {
  coord = aPos * 0.5 + 0.5;
  float padX = (grid.x + 2.0) / max(1.0, grid.x);
  float shiftX = (uCamFrac / max(1.0, grid.x)) * 2.0;
  gl_Position = vec4(aPos.x * padX + shiftX, aPos.y, 0.0, 1.0);
}
`

const LIT_FRAG = `#version 300 es
precision highp float;
in vec2 coord;
out vec4 fragColor;

uniform sampler2D street;
uniform sampler2D normalMap;
uniform sampler2D lightMap;
uniform sampler2D atmoMap;
uniform vec3 ambient;
uniform float uTime;
uniform float uWetness;
uniform float uWeather;
uniform float uNight;
uniform float uGroundY;
uniform float uAspect;
uniform vec2 uSunPos;
uniform vec3 uSunCol;
uniform float uGodRayWeight;
uniform float uAtmoWeight;
uniform float uWaterRipple;
uniform int uLightCount;
uniform vec2 texel;
uniform vec2 grid;
uniform vec4 uLightsPos[${MAX_LIGHTS}];
uniform vec4 uLightsCol[${MAX_LIGHTS}];

const float BAYER[16] = float[16](
  0.0 / 16.0,  8.0 / 16.0,  2.0 / 16.0, 10.0 / 16.0,
 12.0 / 16.0,  4.0 / 16.0, 14.0 / 16.0,  6.0 / 16.0,
  3.0 / 16.0, 11.0 / 16.0,  1.0 / 16.0,  9.0 / 16.0,
 15.0 / 16.0,  7.0 / 16.0, 13.0 / 16.0,  5.0 / 16.0
);

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float bayer4(vec2 p) {
  ivec2 f = ivec2(mod(floor(p), 4.0));
  return BAYER[f.x + (f.y << 2)];
}

vec2 waterRippleNormal(vec2 px) {
  vec2 n = vec2(0.0);
  float w1 = sin(px.x * 0.36 + uTime * 3.4 + sin(px.y * 0.55 + uTime * 1.8) * 1.4);
  float w2 = cos(px.y * 0.68 - uTime * 2.9 + px.x * 0.19);
  n += vec2(w1, w2) * 0.16;

  if (uWeather > 0.5 && uWeather < 1.5) {
    vec2 cell = floor(px / 14.0);
    vec2 local = fract(px / 14.0) - 0.5;
    float seed = hash12(cell);
    float phase = fract(uTime * (1.15 + seed * 0.75) + seed * 7.13);
    vec2 center = (vec2(hash12(cell + 4.1), hash12(cell + 9.7)) - 0.5) * 0.45;
    vec2 diff = (local - center) * vec2(1.0, 1.85);
    float dist = length(diff);
    float ring = sin((dist - phase * 0.52) * 34.0) * exp(-abs(dist - phase * 0.52) * 18.0) * (1.0 - phase);
    n += normalize(diff + vec2(0.0001)) * ring * 0.52;
  }
  return n;
}

void main() {
  vec2 uv = coord;
  vec2 pxCoord = floor(uv * grid);
  float dither = bayer4(pxCoord) - 0.5;

  vec4 ns = texture(normalMap, uv);
  bool isBadge = ns.b > 0.005 && ns.b < 0.020;
  bool isSky = ns.b <= 0.005;
  bool isWater = ns.b >= 0.72;
  float specMask = clamp(ns.b * 1.18, 0.0, 1.0);

  vec2 waterWave = vec2(0.0);
  vec2 sampleUv = uv;
  if (isWater && uWaterRipple > 0.5) {
    waterWave = waterRippleNormal(pxCoord) * clamp(0.45 + uWetness * 0.75, 0.35, 1.15);
    sampleUv = clamp(uv + floor(waterWave * 1.85 + 0.5) * texel * 0.5, vec2(0.001), vec2(0.999));
  }

  vec3 base = texture(street, sampleUv).rgb;
  if (isBadge) {
    fragColor = vec4(base, 1.0);
    return;
  }

  vec3 lightRaw = texture(lightMap, uv).rgb;
  vec2 nXY = (ns.rg * 2.0 - 1.0) * 1.25 + waterWave;
  vec3 N = normalize(vec3(nXY, 0.66));

  vec3 normalDiffuse = vec3(0.0);
  vec3 normalSpecular = vec3(0.0);

  if (!isSky && uLightCount > 0) {
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
      if (i >= uLightCount) break;
      vec4 lp = uLightsPos[i];
      if (lp.w <= 0.001) break;
      vec4 lc = uLightsCol[i];

      vec2 delta2D = vec2((lp.x - uv.x) * uAspect, lp.y - uv.y);
      float dist2D = length(delta2D);
      if (dist2D >= lp.w) continue;

      vec3 Lvec = vec3(delta2D, lp.z);
      vec3 Ldir = normalize(Lvec);
      float att = clamp(1.0 - dist2D / lp.w, 0.0, 1.0);
      att = att * att * (1.35 - 0.35 * att);

      float cone = lc.w;
      if (cone < -1.5) {
        float downAlign = clamp(-Ldir.y * 1.24, 0.16, 1.0);
        att *= mix(0.28, 0.96, downAlign);
      } else if (abs(cone) > 0.5) {
        float beamDir = sign(cone);
        float forward = (-Ldir.x) * beamDir;
        float spread = smoothstep(0.08, 0.72, forward) * (1.0 - smoothstep(0.05, 0.48, abs(Ldir.y)));
        att *= mix(0.06, 0.88, spread);
      }

      float ndotl = max(0.0, dot(N, Ldir));
      float quantized = floor(ndotl * 5.0 + dither * 0.55 + 0.35) / 5.0;
      float bevelBoost = clamp(quantized * 1.12, 0.0, 1.15);
      normalDiffuse += lc.rgb * (att * bevelBoost);

      vec3 H = normalize(Ldir + vec3(0.0, 0.0, 1.0));
      float shininess = isWater ? 42.0 : mix(14.0, 32.0, specMask);
      float spec = pow(max(0.0, dot(N, H)), shininess) * specMask;
      float specStep = isWater ? floor(spec * 5.0 + dither * 0.35 + 0.35) / 5.0 : spec;
      normalSpecular += lc.rgb * (att * specStep * (isWater ? 0.62 : 0.26));
    }
  }

  vec3 totalLight = ambient + lightRaw * 0.54 + normalDiffuse * 0.56 + dither * 0.016;
  totalLight = clamp(totalLight, vec3(0.38, 0.40, 0.48), vec3(1.38));

  float baseLuma = dot(base, vec3(0.299, 0.587, 0.114));
  float inkGuard = isWater ? 1.0 : smoothstep(0.06, 0.22, baseLuma);
  float emissive = smoothstep(0.74, 0.95, baseLuma);
  vec3 lit = mix(base * totalLight, base * max(vec3(1.0), totalLight * 0.92), emissive);
  lit += normalSpecular * inkGuard;

  if (isWater) {
    float fresnel = clamp(0.18 + length(waterWave) * 0.45, 0.0, 0.42) * uWetness;
    vec3 skyTint = mix(vec3(0.22, 0.30, 0.44), vec3(0.08, 0.12, 0.24), uNight);
    lit = mix(lit, lit * 0.88 + skyTint * 0.22, fresnel * 0.45);
  }

  if (uGodRayWeight > 0.01 && uv.y > uGroundY * 0.42) {
    vec2 rayDelta = (uSunPos - uv) * 0.135;
    vec2 rayUv = uv;
    float illuminationDecay = 1.0;
    float shaft = 0.0;
    for (int s = 0; s < 6; s++) {
      rayUv += rayDelta;
      vec2 clampedRay = clamp(rayUv, vec2(0.002), vec2(0.998));
      float occMat = texture(normalMap, clampedRay).b;
      vec3 rayCol = texture(street, clampedRay).rgb;
      float skyOpen = occMat <= 0.005 ? 1.0 : 0.0;
      float skyLuma = dot(rayCol, vec3(0.299, 0.587, 0.114));
      float sunProx = exp(-length((clampedRay - uSunPos) * vec2(uAspect, 1.0)) * 5.0);
      shaft += skyOpen * (sunProx * 0.90 + smoothstep(0.45, 0.92, skyLuma) * 0.36) * illuminationDecay;
      illuminationDecay *= 0.82;
    }
    float verticalFade = smoothstep(uGroundY * 0.42, 1.0, uv.y);
    lit += uSunCol * (shaft * 0.145 * uGodRayWeight * verticalFade);
  }

  if (uAtmoWeight > 0.5) {
    lit += texture(atmoMap, uv).rgb;
  }
  fragColor = vec4(max(vec3(0.0), lit), 1.0);
}
`

const BLOOM_FRAG = `#version 300 es
precision highp float;
in vec2 coord;
out vec4 fragColor;
uniform sampler2D litMap;
uniform vec2 texel;

vec3 extractHDR(vec2 uv) {
  vec3 c = texture(litMap, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  float knee = smoothstep(0.84, 1.24, luma);
  return c * knee;
}

void main() {
  vec2 r1 = texel * 1.5;
  vec2 r2 = texel * 3.5;
  vec3 b = extractHDR(coord) * 0.20;
  b += extractHDR(coord + vec2( r1.x,  r1.y)) * 0.12;
  b += extractHDR(coord + vec2(-r1.x,  r1.y)) * 0.12;
  b += extractHDR(coord + vec2( r1.x, -r1.y)) * 0.12;
  b += extractHDR(coord + vec2(-r1.x, -r1.y)) * 0.12;
  b += extractHDR(coord + vec2( r2.x,  0.0 )) * 0.08;
  b += extractHDR(coord + vec2(-r2.x,  0.0 )) * 0.08;
  b += extractHDR(coord + vec2( 0.0,   r2.y)) * 0.08;
  b += extractHDR(coord + vec2( 0.0,  -r2.y)) * 0.08;
  fragColor = vec4(b, 1.0);
}
`

const FINAL_FRAG = `#version 300 es
precision highp float;
in vec2 coord;
out vec4 fragColor;

uniform sampler2D litMap;
uniform sampler2D bloomMap;
uniform sampler2D normalMap;
uniform float focus;
uniform float cold;
uniform float warm;
uniform float fatigue;
uniform float uTime;
uniform float uNight;
uniform float uBloomWeight;
uniform vec2 bloomTexel;
uniform vec2 grid;

const float BAYER[16] = float[16](
  0.0 / 16.0,  8.0 / 16.0,  2.0 / 16.0, 10.0 / 16.0,
 12.0 / 16.0,  4.0 / 16.0, 14.0 / 16.0,  6.0 / 16.0,
  3.0 / 16.0, 11.0 / 16.0,  1.0 / 16.0,  9.0 / 16.0,
 15.0 / 16.0,  7.0 / 16.0, 13.0 / 16.0,  5.0 / 16.0
);

float bayer4(vec2 p) {
  ivec2 f = ivec2(mod(floor(p), 4.0));
  return BAYER[f.x + (f.y << 2)];
}

void main() {
  vec2 d = coord - 0.5;
  vec2 uv = 0.5 + d * (1.0 - focus * 0.065);
  vec2 pxCoord = floor(uv * grid);
  float dither = bayer4(pxCoord) - 0.5;

  vec3 color = texture(litMap, uv).rgb;
  if (uBloomWeight > 0.01) {
    float matClass = texture(normalMap, uv).b;
    vec2 br = bloomTexel * 1.35;
    vec3 bloom = texture(bloomMap, uv).rgb * 0.36;
    bloom += texture(bloomMap, uv + vec2( br.x,  br.y)).rgb * 0.16;
    bloom += texture(bloomMap, uv + vec2(-br.x,  br.y)).rgb * 0.16;
    bloom += texture(bloomMap, uv + vec2( br.x, -br.y)).rgb * 0.16;
    bloom += texture(bloomMap, uv + vec2(-br.x, -br.y)).rgb * 0.16;

    if (matClass < 0.025 && uv.y > 0.46) {
      float farHaze = smoothstep(0.46, 0.94, uv.y) * 0.08;
      color = mix(color, color * 0.95 + bloom * 0.18 + vec3(0.04, 0.06, 0.11) * uNight, farHaze);
    }

    float flicker = 1.0 + sin(uTime * 7.4) * (0.014 + warm * 0.018);
    color += bloom * (0.18 + uNight * 0.07 + warm * 0.08) * uBloomWeight * vec3(1.06, 0.94, 0.80) * flicker;
  }

  float edge = length(d * vec2(1.15, 1.0));
  if (cold > 0.01) {
    float frostMask = smoothstep(0.45, 0.82, edge + dither * 0.11) * cold * (1.0 - warm * 0.72);
    color = mix(color, vec3(0.74, 0.88, 1.0), frostMask * 0.28);
  }
  if (warm > 0.01) {
    float hearthPulse = 0.90 + 0.10 * sin(uTime * 8.2) + 0.05 * cos(uTime * 13.7);
    float hearthEdge = smoothstep(0.22, 0.84, edge) * warm * hearthPulse;
    float hearthCore = (1.0 - smoothstep(0.0, 0.72, edge)) * warm * hearthPulse;
    // Sıcak ocak / ateş ortamı: soğuk gölgeleri bal-amber tona yumuşatır, kenarlara canlı kor ısısı yayar
    color = mix(color, color * vec3(1.11, 1.01, 0.88) + vec3(0.032, 0.014, 0.003), warm * 0.55 * hearthPulse);
    color += vec3(0.15, 0.068, 0.018) * hearthEdge + vec3(0.055, 0.024, 0.005) * hearthCore;
  }
  if (fatigue > 0.01) {
    float gray = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(color, vec3(gray) * vec3(0.92, 0.94, 1.0), fatigue * 0.34);
  }

  color *= 1.0 - dot(d, d) * (0.14 + focus * 0.30 + fatigue * 0.15);
  color *= smoothstep(0.0, 0.0025, min(coord.y, 1.0 - coord.y) - focus * 0.044);

  color = (color * (2.42 * color + 0.03)) / (color * (2.38 * color + 0.58) + 0.14);
  color = mix(vec3(dot(color, vec3(0.299, 0.587, 0.114))), color, 1.03);
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`

const CONE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec4 aTransform; // xy = apex UV, z = len, w = spread
layout(location = 2) in vec4 aColor;     // rgb + alpha
layout(location = 3) in float aAngle;    // 0 = down, +-PI/2 = right/left
uniform float uAspect;
out vec2 vConeUv;
out vec4 vCol;
void main() {
  if (aColor.a <= 0.002) {
    vCol = vec4(0.0);
    vConeUv = vec2(0.0);
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }
  float along = aPos.y * 0.5 + 0.5; // 0 = base, 1 = apex
  float side = aPos.x;              // -1 .. +1
  float width = mix(aTransform.w, aTransform.w * 0.12, along);
  vec2 local = vec2(side * width, -(1.0 - along) * aTransform.z);
  float cs = cos(aAngle), sn = sin(aAngle);
  vec2 rot = vec2(local.x * cs - local.y * sn, local.x * sn + local.y * cs);
  vec2 uv = aTransform.xy + vec2(rot.x / max(0.25, uAspect), rot.y);
  vConeUv = vec2(side, along);
  vCol = aColor;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
`

const CONE_FRAG = `#version 300 es
precision highp float;
in vec2 vConeUv;
in vec4 vCol;
out vec4 fragColor;
uniform float uTime;
void main() {
  if (vCol.a <= 0.002) discard;
  float axial = pow(clamp(vConeUv.y, 0.0, 1.0), 1.35) * smoothstep(0.0, 0.28, vConeUv.y);
  float edge = pow(clamp(1.0 - abs(vConeUv.x), 0.0, 1.0), 1.75);
  float mist = 0.88 + 0.12 * sin(vConeUv.y * 12.0 - uTime * 2.2 + vConeUv.x * 3.14159);
  float alpha = axial * edge * mist * vCol.a;
  fragColor = vec4(vCol.rgb * alpha, alpha);
}
`

const WEATHER_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec4 aSeed;
uniform float uTime;
uniform float uWeather;
uniform float uWind;
uniform float uCamX;
uniform float uAspect;
uniform float uDensity;
uniform vec4 uLightsPos[${MAX_LIGHTS}];
uniform vec4 uLightsCol[${MAX_LIGHTS}];
out vec2 vUv;
out vec4 vTint;
void main() {
  vUv = aPos * 0.5 + 0.5;
  if (uWeather < 0.5 || aSeed.w > uDensity) {
    vTint = vec4(0.0);
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }
  bool isSnow = uWeather >= 1.5;
  float depthScale = mix(0.55, 1.45, aSeed.z);
  float fallSpeed = isSnow ? (0.42 + aSeed.w * 0.35) : (3.6 + aSeed.z * 2.4 + aSeed.w * 1.1);
  float yUv = fract(aSeed.y - uTime * fallSpeed * 0.32);
  float sway = isSnow ? sin(uTime * 2.1 + aSeed.x * 18.0) * 0.04 : 0.0;
  float parallax = uCamX * (0.0024 + aSeed.z * 0.0036);
  float xUv = fract(aSeed.x - uTime * uWind * (isSnow ? 0.06 : 0.14) - parallax) + sway;

  float w = (isSnow ? (0.009 + aSeed.z * 0.007) : (0.003 + aSeed.z * 0.0025)) * depthScale;
  float h = isSnow ? w : (0.042 + aSeed.z * 0.046) * depthScale;
  float tilt = isSnow ? (uTime * 1.5 + aSeed.x * 6.0) : atan(uWind * 0.18);
  vec2 local = aPos * vec2(w, h) * 0.5;
  float cs = cos(tilt), sn = sin(tilt);
  vec2 rot = vec2(local.x * cs - local.y * sn, local.x * sn + local.y * cs);
  vec2 uv = vec2(xUv + rot.x / max(0.25, uAspect), yUv + rot.y);

  vec3 baseCol = isSnow ? vec3(0.78, 0.86, 0.96) : vec3(0.42, 0.56, 0.74);
  vec3 litBoost = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 lp = uLightsPos[i];
    if (lp.w <= 0.001) continue;
    float d = length(vec2((uv.x - lp.x) * uAspect, uv.y - lp.y));
    if (d < lp.w) {
      float a = 1.0 - d / lp.w;
      litBoost += uLightsCol[i].rgb * (a * a * 1.15);
    }
  }
  float alpha = isSnow ? (0.34 + aSeed.z * 0.28) : (0.11 + aSeed.z * 0.15 + min(0.28, dot(litBoost, vec3(0.33)) * 0.25));
  vTint = vec4(baseCol * alpha + litBoost * 0.24, alpha);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
`

const WEATHER_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vTint;
out vec4 fragColor;
void main() {
  if (vTint.a <= 0.002) discard;
  float tipFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
  fragColor = vec4(vTint.rgb * tipFade, vTint.a * tipFade);
}
`

const EMBER_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;
uniform float uTime;
uniform float uWind;
uniform float uAspect;
uniform vec4 uEmbers[4];
out vec3 vColor;
void main() {
  int idx = int(aSeed.x + 0.5);
  vec4 src = idx == 0 ? uEmbers[0] : idx == 1 ? uEmbers[1] : idx == 2 ? uEmbers[2] : uEmbers[3];
  if (src.z <= 0.05 || aSeed.w > src.z) {
    vColor = vec3(0.0);
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float life = fract(aSeed.y + uTime * (0.42 + aSeed.w * 0.45));
  float angle = aSeed.z * 6.28318 + life * (5.5 + aSeed.w * 4.0);
  float swirlR = (0.008 + life * 0.042) * (0.5 + aSeed.z * 0.8);
  vec2 uv = src.xy + vec2(
    (cos(angle) * swirlR - life * life * uWind * 0.05) / max(0.25, uAspect),
    life * (0.14 + src.z * 0.18)
  );
  vec3 hot = vec3(1.0, 0.92, 0.62);
  vec3 mid = vec3(1.0, 0.44, 0.10);
  vec3 cool = vec3(0.65, 0.12, 0.03);
  vec3 c = life < 0.38 ? mix(hot, mid, life / 0.38) : mix(mid, cool, (life - 0.38) / 0.62);
  float fade = (1.0 - life) * smoothstep(0.0, 0.08, life) * (0.72 + 0.28 * sin(uTime * 19.0 + aSeed.z * 30.0));
  vColor = c * fade * 1.15;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = life < 0.36 && aSeed.z > 0.45 ? 2.5 : 1.5;
}
`

const MOTE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;
uniform float uTime;
uniform float uCamX;
uniform float uAspect;
uniform vec4 uLightsPos[${MAX_LIGHTS}];
uniform vec4 uLightsCol[${MAX_LIGHTS}];
out vec3 vColor;
void main() {
  float x = fract(aSeed.x - uCamX * 0.0038 + sin(uTime * 0.25 + aSeed.w * 6.28) * 0.04);
  float y = fract(aSeed.y * 0.65 + 0.12 + cos(uTime * 0.32 + aSeed.x * 9.0) * 0.03);
  vec2 uv = vec2(x, y);
  vec3 glow = vec3(0.0);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec4 lp = uLightsPos[i];
    if (lp.w <= 0.001) continue;
    float d = length(vec2((uv.x - lp.x) * uAspect, uv.y - lp.y));
    if (d < lp.w * 0.78) {
      float a = 1.0 - d / (lp.w * 0.78);
      glow += uLightsCol[i].rgb * (a * a);
    }
  }
  float twinkle = 0.5 + 0.5 * sin(uTime * (2.4 + aSeed.w * 3.0) + aSeed.x * 25.0);
  vColor = glow * twinkle * 0.18;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}
`

const POINT_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 fragColor;
void main() {
  if (dot(vColor, vColor) < 0.0002) discard;
  fragColor = vec4(vColor, 1.0);
}
`

interface FrameTarget {
  fbo: WebGLFramebuffer
  tex: WebGLTexture
  w: number
  h: number
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)
  if (!sh) throw new Error('WebGL2 shader allocation failed')
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh) || 'shader compile error'
    gl.deleteShader(sh)
    throw new Error(info)
  }
  return sh
}

function linkProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  const prog = gl.createProgram()
  if (!prog) throw new Error('WebGL2 program allocation failed')
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) || 'program link error'
    gl.deleteProgram(prog)
    throw new Error(info)
  }
  return prog
}

function createTexture(gl: WebGL2RenderingContext, filter: number): WebGLTexture {
  const tex = gl.createTexture()
  if (!tex) throw new Error('WebGL2 texture allocation failed')
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

function createTarget(gl: WebGL2RenderingContext, w: number, h: number, filter: number): FrameTarget {
  const tex = createTexture(gl, filter)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  const fbo = gl.createFramebuffer()
  if (!fbo) throw new Error('WebGL2 framebuffer allocation failed')
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { fbo, tex, w, h }
}

/**
 * Sıfır Bağımlılıklı Saf WebGL2 HD Piksel Sanatı Çok Geçişli Görüntüleme Motoru:
 * Geçiş 0 (atmoTarget): Hacimsel ışık konileri, derinlikli yağmur/kar, yükselen kor kıvılcımları ve toz zerreleri.
 * Geçiş 1 (litTarget): G-Buffer normal haritalı Bayer-basamaklı aydınlatma, su kırılması ve üst-ufuk God-Rays.
 * Geçiş 2 (bloomTarget): Yarı çözünürlük Kawase HDR parlama çıkarımı.
 * Geçiş 3 (Ekran): Jilet keskinliğinde NearestFilter piksel sanatı + bloom + fizyolojik atmosfer ve ton eşleme.
 */
export class PixelScreen {
  readonly renderer: { readonly domElement: HTMLCanvasElement }
  readonly softwareRenderer: boolean
  private gl: WebGL2RenderingContext
  private source: HTMLCanvasElement
  private lightSource: HTMLCanvasElement
  private normalSource?: HTMLCanvasElement

  private streetTex: WebGLTexture
  private lightTex: WebGLTexture
  private normalTex: WebGLTexture
  private streetTexW = 0
  private streetTexH = 0
  private lightTexW = 0
  private lightTexH = 0
  private normalTexW = 0
  private normalTexH = 0
  private atmoTarget: FrameTarget
  private litTarget: FrameTarget
  private bloomTarget: FrameTarget

  private litProg: WebGLProgram
  private bloomProg: WebGLProgram
  private finalProg: WebGLProgram
  private coneProg: WebGLProgram
  private weatherProg: WebGLProgram
  private emberProg: WebGLProgram
  private moteProg: WebGLProgram

  private quadVao: WebGLVertexArrayObject
  private quadVbo: WebGLBuffer
  private coneVao: WebGLVertexArrayObject
  private coneTransformBuf: WebGLBuffer
  private coneColorBuf: WebGLBuffer
  private coneAngleBuf: WebGLBuffer
  private weatherVao: WebGLVertexArrayObject
  private weatherSeedBuf: WebGLBuffer
  private emberVao: WebGLVertexArrayObject
  private emberSeedBuf: WebGLBuffer
  private moteVao: WebGLVertexArrayObject
  private moteSeedBuf: WebGLBuffer

  // Sıfır-tahsisli uniform tamponları
  private lightsPos = new Float32Array(MAX_LIGHTS * 4)
  private lightsCol = new Float32Array(MAX_LIGHTS * 4)
  private emberSources = new Float32Array(4 * 4)
  private coneTransforms = new Float32Array(MAX_CONES * 4)
  private coneColors = new Float32Array(MAX_CONES * 4)
  private coneAngles = new Float32Array(MAX_CONES)
  private coneCount = 0

  // Önbellekli uniform konumları
  private litLoc: Record<string, WebGLUniformLocation | null>
  private bloomLoc: Record<string, WebGLUniformLocation | null>
  private finalLoc: Record<string, WebGLUniformLocation | null>
  private coneLoc: Record<string, WebGLUniformLocation | null>
  private weatherLoc: Record<string, WebGLUniformLocation | null>
  private emberLoc: Record<string, WebGLUniformLocation | null>
  private moteLoc: Record<string, WebGLUniformLocation | null>

  private lastGridW = 0
  private lastGridH = 0
  private lastViewW = 0
  private lastViewH = 0
  private lastScaleQ = -1
  private focusVal = 0
  private coldVal = 0
  private warmVal = 0
  private fatigueVal = 0
  private drawnOnce = false

  constructor(
    source: HTMLCanvasElement,
    lightSource: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    normalSource?: HTMLCanvasElement
  ) {
    this.gl = context
    this.source = source
    this.lightSource = lightSource
    this.normalSource = normalSource
    this.renderer = { domElement: context.canvas as HTMLCanvasElement }

    const gl = context
    let rendererName = ''
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      rendererName = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '')
    } catch { /* ignore */ }
    this.softwareRenderer = /swiftshader|llvmpipe|softpipe|software|basic render|subzero/i.test(rendererName)

    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)

    const gw = Math.max(1, source.width || 384)
    const gh = Math.max(1, source.height || 224)
    this.lastGridW = gw
    this.lastGridH = gh

    this.streetTex = createTexture(gl, gl.NEAREST)
    this.lightTex = createTexture(gl, gl.LINEAR)
    this.normalTex = createTexture(gl, gl.NEAREST)
    gl.bindTexture(gl.TEXTURE_2D, this.normalTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 18, 255]))
    this.normalTexW = 1
    this.normalTexH = 1

    this.atmoTarget = createTarget(gl, gw, gh, gl.NEAREST)
    this.litTarget = createTarget(gl, gw, gh, gl.NEAREST)
    this.bloomTarget = createTarget(gl, Math.max(1, gw >> 1), Math.max(1, gh >> 1), gl.LINEAR)

    this.litProg = linkProgram(gl, QUAD_VERT, LIT_FRAG)
    this.bloomProg = linkProgram(gl, QUAD_VERT, BLOOM_FRAG)
    this.finalProg = linkProgram(gl, FINAL_VERT, FINAL_FRAG)
    this.coneProg = linkProgram(gl, CONE_VERT, CONE_FRAG)
    this.weatherProg = linkProgram(gl, WEATHER_VERT, WEATHER_FRAG)
    this.emberProg = linkProgram(gl, EMBER_VERT, POINT_FRAG)
    this.moteProg = linkProgram(gl, MOTE_VERT, POINT_FRAG)

    const locs = (prog: WebGLProgram, names: string[]) =>
      Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)]))

    this.litLoc = locs(this.litProg, [
      'street', 'normalMap', 'lightMap', 'atmoMap', 'ambient', 'uTime', 'uWetness',
      'uWeather', 'uNight', 'uGroundY', 'uAspect', 'uSunPos', 'uSunCol', 'uGodRayWeight',
      'uAtmoWeight', 'uWaterRipple', 'uLightCount', 'texel', 'grid', 'uLightsPos', 'uLightsCol'
    ])
    this.bloomLoc = locs(this.bloomProg, ['litMap', 'texel'])
    this.finalLoc = locs(this.finalProg, [
      'litMap', 'bloomMap', 'normalMap', 'focus', 'cold', 'warm', 'fatigue',
      'uTime', 'uNight', 'uBloomWeight', 'uCamFrac', 'bloomTexel', 'grid'
    ])
    this.coneLoc = locs(this.coneProg, ['uAspect', 'uTime'])
    this.weatherLoc = locs(this.weatherProg, [
      'uTime', 'uWeather', 'uWind', 'uCamX', 'uAspect', 'uDensity', 'uLightsPos', 'uLightsCol'
    ])
    this.emberLoc = locs(this.emberProg, ['uTime', 'uWind', 'uAspect', 'uEmbers'])
    this.moteLoc = locs(this.moteProg, ['uTime', 'uCamX', 'uAspect', 'uLightsPos', 'uLightsCol'])

    // Tam ekran / parçacık birim dörtgeni (-1..+1)
    const quadData = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])
    this.quadVbo = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo)
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW)

    this.quadVao = gl.createVertexArray()!
    gl.bindVertexArray(this.quadVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    // Koniler VAO (örneklemeli)
    this.coneVao = gl.createVertexArray()!
    gl.bindVertexArray(this.coneVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    this.coneTransformBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.coneTransformBuf)
    gl.bufferData(gl.ARRAY_BUFFER, this.coneTransforms.byteLength, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(1, 1)

    this.coneColorBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.coneColorBuf)
    gl.bufferData(gl.ARRAY_BUFFER, this.coneColors.byteLength, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(2, 1)

    this.coneAngleBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.coneAngleBuf)
    gl.bufferData(gl.ARRAY_BUFFER, this.coneAngles.byteLength, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(3, 1)

    // Yağmur / Kar VAO (örneklemeli)
    const weatherSeeds = new Float32Array(WEATHER_INSTANCES * 4)
    for (let i = 0; i < WEATHER_INSTANCES; i++) {
      weatherSeeds[i * 4] = ((i * 73.13) % 100) / 100
      weatherSeeds[i * 4 + 1] = ((i * 197.7) % 100) / 100
      weatherSeeds[i * 4 + 2] = ((i * 41.3) % 100) / 100
      weatherSeeds[i * 4 + 3] = ((i * 29.9) % 100) / 100
    }
    this.weatherVao = gl.createVertexArray()!
    gl.bindVertexArray(this.weatherVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.weatherSeedBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.weatherSeedBuf)
    gl.bufferData(gl.ARRAY_BUFFER, weatherSeeds, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(1, 1)

    // Kıvılcımlar VAO
    const emberSeeds = new Float32Array(EMBER_COUNT * 4)
    for (let i = 0; i < EMBER_COUNT; i++) {
      emberSeeds[i * 4] = i % 4
      emberSeeds[i * 4 + 1] = ((i * 37.7) % 100) / 100
      emberSeeds[i * 4 + 2] = ((i * 83.1) % 100) / 100
      emberSeeds[i * 4 + 3] = ((i * 53.9) % 100) / 100
    }
    this.emberVao = gl.createVertexArray()!
    gl.bindVertexArray(this.emberVao)
    this.emberSeedBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.emberSeedBuf)
    gl.bufferData(gl.ARRAY_BUFFER, emberSeeds, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)

    // Toz zerreleri VAO
    const moteSeeds = new Float32Array(MOTE_COUNT * 4)
    for (let i = 0; i < MOTE_COUNT; i++) {
      moteSeeds[i * 4] = ((i * 61.7) % 100) / 100
      moteSeeds[i * 4 + 1] = ((i * 23.3) % 100) / 100
      moteSeeds[i * 4 + 2] = ((i * 89.9) % 100) / 100
      moteSeeds[i * 4 + 3] = ((i * 47.1) % 100) / 100
    }
    this.moteVao = gl.createVertexArray()!
    gl.bindVertexArray(this.moteVao)
    this.moteSeedBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.moteSeedBuf)
    gl.bufferData(gl.ARRAY_BUFFER, moteSeeds, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)

    gl.bindVertexArray(null)

    // Sabit doku kanalları
    gl.useProgram(this.litProg)
    gl.uniform1i(this.litLoc.street, 0)
    gl.uniform1i(this.litLoc.normalMap, 1)
    gl.uniform1i(this.litLoc.lightMap, 2)
    gl.uniform1i(this.litLoc.atmoMap, 3)

    gl.useProgram(this.bloomProg)
    gl.uniform1i(this.bloomLoc.litMap, 0)

    gl.useProgram(this.finalProg)
    gl.uniform1i(this.finalLoc.litMap, 0)
    gl.uniform1i(this.finalLoc.bloomMap, 1)
    gl.uniform1i(this.finalLoc.normalMap, 2)
  }

  private resizeTarget(target: FrameTarget, w: number, h: number) {
    if (target.w === w && target.h === h) return
    const gl = this.gl
    target.w = w
    target.h = h
    gl.bindTexture(gl.TEXTURE_2D, target.tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  }

  private syncGridTargets() {
    const gw = Math.max(1, this.source.width)
    const gh = Math.max(1, this.source.height)
    if (gw !== this.lastGridW || gh !== this.lastGridH) {
      this.lastGridW = gw
      this.lastGridH = gh
      this.resizeTarget(this.atmoTarget, gw, gh)
      this.resizeTarget(this.litTarget, gw, gh)
      this.resizeTarget(this.bloomTarget, Math.max(1, gw >> 1), Math.max(1, gh >> 1))
    }
  }

  private updateCones(lights: readonly PointLight3D[] | undefined, night: number, weather: number) {
    const fogBoost = 1 + (weather === 1 ? 0.38 : weather >= 2 ? 0.28 : 0)
    let count = 0
    if (lights) {
      for (let i = 0; i < lights.length && count < MAX_CONES; i++) {
        const l = lights[i]
        if (l.cone === 0 || l.radius <= 0.001) continue
        const off = count * 4
        if (l.cone < -1.5) {
          const len = l.radius * 0.88
          this.coneTransforms[off] = l.x
          this.coneTransforms[off + 1] = l.y
          this.coneTransforms[off + 2] = len
          this.coneTransforms[off + 3] = len * 0.48
          this.coneAngles[count] = 0
          const alpha = Math.min(0.11, (0.025 + night * 0.05) * fogBoost)
          this.coneColors[off] = l.r
          this.coneColors[off + 1] = l.g
          this.coneColors[off + 2] = l.b
          this.coneColors[off + 3] = alpha
        } else {
          const dir = Math.sign(l.cone)
          const len = l.radius * 0.72
          this.coneTransforms[off] = l.x
          this.coneTransforms[off + 1] = l.y
          this.coneTransforms[off + 2] = len
          this.coneTransforms[off + 3] = len * 0.16
          this.coneAngles[count] = dir > 0 ? Math.PI * 0.48 : -Math.PI * 0.48
          const alpha = Math.min(0.065, (0.012 + night * 0.028 + (weather >= 1 ? 0.018 : 0)) * fogBoost)
          this.coneColors[off] = l.r
          this.coneColors[off + 1] = l.g
          this.coneColors[off + 2] = l.b
          this.coneColors[off + 3] = alpha
        }
        count++
      }
    }
    this.coneCount = count
    if (count > 0) {
      const gl = this.gl
      gl.bindBuffer(gl.ARRAY_BUFFER, this.coneTransformBuf)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.coneTransforms.subarray(0, count * 4))
      gl.bindBuffer(gl.ARRAY_BUFFER, this.coneColorBuf)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.coneColors.subarray(0, count * 4))
      gl.bindBuffer(gl.ARRAY_BUFFER, this.coneAngleBuf)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.coneAngles.subarray(0, count))
    }
  }

  private uploadCanvasTex(
    unit: number,
    tex: WebGLTexture,
    src: HTMLCanvasElement,
    prevW: number,
    prevH: number
  ): [number, number] {
    const gl = this.gl
    const sw = Math.max(1, src.width)
    const sh = Math.max(1, src.height)
    gl.activeTexture(unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (sw !== prevW || sh !== prevH) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
      return [sw, sh]
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src)
    return [prevW, prevH]
  }

  private applyCanvasScale(quality: number) {
    if (!this.lastViewW || !this.lastViewH) return
    const gw = Math.max(1, this.lastGridW)
    const gh = Math.max(1, this.lastGridH)
    const maxScale = quality === 0 || this.softwareRenderer ? 1 : quality === 1 ? 2 : 3
    const fitScale = Math.max(1, Math.min(maxScale, Math.round(this.lastViewH / gh)))
    let bw = Math.min(this.lastViewW, gw * fitScale)
    let bh = Math.min(this.lastViewH, gh * fitScale)
    // 4K/5K monitörlerde fragment shader yükünü makul piksel katında sınırla
    if (bw > 1440 || bh > 900) {
      const k = Math.min(1440 / bw, 900 / bh)
      bw = Math.max(gw, Math.round(bw * k))
      bh = Math.max(gh, Math.round(bh * k))
    }
    const canvas = this.renderer.domElement
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw
      canvas.height = bh
    }
    this.lastScaleQ = quality
  }

  settled(focus: boolean, cold: number, warm: number, fatigue: number) {
    if (!this.drawnOnce) return false
    return (
      Math.abs(Number(focus) - this.focusVal) < 0.002 &&
      Math.abs(cold - this.coldVal) < 0.002 &&
      Math.abs(warm - this.warmVal) < 0.002 &&
      Math.abs(fatigue - this.fatigueVal) < 0.002
    )
  }

  resize(width: number, height: number, quality = 2) {
    if (!width || !height) return
    this.lastViewW = width
    this.lastViewH = height
    this.syncGridTargets()
    this.applyCanvasScale(quality)
  }

  draw(dt: number, mood: boolean | ScreenMood) {
    const gl = this.gl
    const m: ScreenMood = typeof mood === 'boolean'
      ? { focus: mood, ambient: [0.88, 0.86, 0.94], cold: 0, warm: 0, fatigue: 0, time: 0 }
      : mood

    this.syncGridTargets()
    const gw = this.lastGridW
    const gh = this.lastGridH
    const aspect = gw / Math.max(1, gh)

    const quality = this.softwareRenderer ? 0 : (m.quality ?? 2)
    const reduced = !!m.reduced
    if (quality !== this.lastScaleQ) this.applyCanvasScale(quality)
    const night = m.night ?? 0.6
    const weather = m.weather ?? 0
    const wind = m.wind ?? 0.3
    const wetness = m.wetness ?? 0

    const lights = m.lights
    const maxL = reduced || quality === 0 ? 5 : quality === 1 ? 8 : MAX_LIGHTS
    const activeLightCount = Math.min(maxL, lights?.length ?? 0)
    for (let i = 0; i < MAX_LIGHTS; i++) {
      const off = i * 4
      if (i < activeLightCount && lights) {
        const l = lights[i]
        this.lightsPos[off] = l.x
        this.lightsPos[off + 1] = l.y
        this.lightsPos[off + 2] = l.z
        this.lightsPos[off + 3] = l.radius
        this.lightsCol[off] = l.r
        this.lightsCol[off + 1] = l.g
        this.lightsCol[off + 2] = l.b
        this.lightsCol[off + 3] = l.cone
      } else {
        this.lightsPos[off] = 0
        this.lightsPos[off + 1] = 0
        this.lightsPos[off + 2] = 0.1
        this.lightsPos[off + 3] = 0
        this.lightsCol[off] = 0
        this.lightsCol[off + 1] = 0
        this.lightsCol[off + 2] = 0
        this.lightsCol[off + 3] = 0
      }
    }

    const embers = m.embers
    let activeEmbers = 0
    for (let i = 0; i < 4; i++) {
      const off = i * 4
      if (!reduced && quality > 0 && embers && i < embers.length) {
        this.emberSources[off] = embers[i].x
        this.emberSources[off + 1] = embers[i].y
        this.emberSources[off + 2] = embers[i].power
        this.emberSources[off + 3] = 0
        activeEmbers++
      } else {
        this.emberSources[off] = -10
        this.emberSources[off + 1] = -10
        this.emberSources[off + 2] = 0
        this.emberSources[off + 3] = 0
      }
    }

    // 1. Geçiş 0: Piksel ızgaralı atmosfer — yalnız aktif efekt varsa FBO bağla ve çiz!
    const wantCones = !reduced && quality > 0
    this.updateCones(wantCones ? lights : undefined, night, weather)
    const wantWeather = !reduced && quality > 0 && weather >= 1
    const wantEmbers = !reduced && quality > 0 && activeEmbers > 0
    const wantMotes = !reduced && quality >= 2 && activeLightCount > 0
    const hasAtmo = this.coneCount > 0 || wantWeather || wantEmbers || wantMotes

    if (hasAtmo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.atmoTarget.fbo)
      gl.viewport(0, 0, gw, gh)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)

      if (this.coneCount > 0) {
        gl.useProgram(this.coneProg)
        gl.uniform1f(this.coneLoc.uAspect, aspect)
        gl.uniform1f(this.coneLoc.uTime, m.time)
        gl.bindVertexArray(this.coneVao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.coneCount)
      }

      if (wantWeather) {
        const wCount = quality === 1 ? (WEATHER_INSTANCES >> 1) : WEATHER_INSTANCES
        gl.useProgram(this.weatherProg)
        gl.uniform1f(this.weatherLoc.uTime, m.time)
        gl.uniform1f(this.weatherLoc.uWeather, weather)
        gl.uniform1f(this.weatherLoc.uWind, wind)
        gl.uniform1f(this.weatherLoc.uCamX, m.cameraX ?? 0)
        gl.uniform1f(this.weatherLoc.uAspect, aspect)
        gl.uniform1f(this.weatherLoc.uDensity, quality === 1 ? 0.68 : 1.0)
        gl.uniform4fv(this.weatherLoc.uLightsPos, this.lightsPos)
        gl.uniform4fv(this.weatherLoc.uLightsCol, this.lightsCol)
        gl.bindVertexArray(this.weatherVao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wCount)
      }

      if (wantEmbers) {
        gl.useProgram(this.emberProg)
        gl.uniform1f(this.emberLoc.uTime, m.time)
        gl.uniform1f(this.emberLoc.uWind, wind)
        gl.uniform1f(this.emberLoc.uAspect, aspect)
        gl.uniform4fv(this.emberLoc.uEmbers, this.emberSources)
        gl.bindVertexArray(this.emberVao)
        gl.drawArrays(gl.POINTS, 0, quality === 1 ? (EMBER_COUNT >> 1) : EMBER_COUNT)
      }

      if (wantMotes) {
        gl.useProgram(this.moteProg)
        gl.uniform1f(this.moteLoc.uTime, m.time)
        gl.uniform1f(this.moteLoc.uCamX, m.cameraX ?? 0)
        gl.uniform1f(this.moteLoc.uAspect, aspect)
        gl.uniform4fv(this.moteLoc.uLightsPos, this.lightsPos)
        gl.uniform4fv(this.moteLoc.uLightsCol, this.lightsCol)
        gl.bindVertexArray(this.moteVao)
        gl.drawArrays(gl.POINTS, 0, MOTE_COUNT)
      }

      gl.disable(gl.BLEND)
    }

    // 2. Tuval dokularını sıfır-tahsisli texSubImage2D ile GPU'ya aktar
    ;[this.streetTexW, this.streetTexH] = this.uploadCanvasTex(gl.TEXTURE0, this.streetTex, this.source, this.streetTexW, this.streetTexH)
    if (this.normalSource) {
      ;[this.normalTexW, this.normalTexH] = this.uploadCanvasTex(gl.TEXTURE1, this.normalTex, this.normalSource, this.normalTexW, this.normalTexH)
    } else {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, this.normalTex)
    }
    ;[this.lightTexW, this.lightTexH] = this.uploadCanvasTex(gl.TEXTURE2, this.lightTex, this.lightSource, this.lightTexW, this.lightTexH)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, this.atmoTarget.tex)

    // 3. Geçiş 1: Normal haritalı piksel aydınlatma + su kırılması + God-Rays
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.litTarget.fbo)
    gl.viewport(0, 0, gw, gh)
    gl.useProgram(this.litProg)
    gl.uniform3f(this.litLoc.ambient, m.ambient[0], m.ambient[1], m.ambient[2])
    gl.uniform1f(this.litLoc.uTime, m.time)
    gl.uniform1f(this.litLoc.uWetness, wetness)
    gl.uniform1f(this.litLoc.uWeather, weather)
    gl.uniform1f(this.litLoc.uNight, night)
    gl.uniform1f(this.litLoc.uGroundY, m.groundUvY ?? 0.35)
    gl.uniform1f(this.litLoc.uAspect, aspect)
    gl.uniform2f(this.litLoc.uSunPos, m.sunUv?.[0] ?? 0.54, m.sunUv?.[1] ?? 0.82)
    gl.uniform3f(this.litLoc.uSunCol, m.sunColor?.[0] ?? 0.55, m.sunColor?.[1] ?? 0.68, m.sunColor?.[2] ?? 0.95)
    gl.uniform1f(this.litLoc.uGodRayWeight, reduced || quality < 2 ? 0 : (0.06 + night * 0.055 + (weather === 1 ? 0.035 : 0)))
    gl.uniform1f(this.litLoc.uAtmoWeight, hasAtmo ? 1 : 0)
    gl.uniform1f(this.litLoc.uWaterRipple, reduced || quality === 0 ? 0 : 1)
    gl.uniform1i(this.litLoc.uLightCount, activeLightCount)
    gl.uniform2f(this.litLoc.texel, 1 / gw, 1 / gh)
    gl.uniform2f(this.litLoc.grid, gw, gh)
    gl.uniform4fv(this.litLoc.uLightsPos, this.lightsPos)
    gl.uniform4fv(this.litLoc.uLightsCol, this.lightsCol)
    gl.bindVertexArray(this.quadVao)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // 4. Geçiş 2: Yarı çözünürlük Kawase HDR Bloom (düşük kalitede/azaltılmış modda tamamen atlanır!)
    const useBloom = !reduced && quality >= 1
    const bw = this.bloomTarget.w
    const bh = this.bloomTarget.h
    if (useBloom) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomTarget.fbo)
      gl.viewport(0, 0, bw, bh)
      gl.useProgram(this.bloomProg)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.litTarget.tex)
      gl.uniform2f(this.bloomLoc.texel, 1 / gw, 1 / gh)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    // 5. Geçiş 3: Ekran birleştirme (NearestFilter piksel sanatı + Bloom + Fizyoloji)
    const rate = Math.min(1, dt * 4.2)
    this.focusVal += (Number(m.focus) - this.focusVal) * rate
    this.coldVal += (m.cold - this.coldVal) * rate
    this.warmVal += (m.warm - this.warmVal) * rate
    this.fatigueVal += (m.fatigue - this.fatigueVal) * rate

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.useProgram(this.finalProg)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.litTarget.tex)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.bloomTarget.tex)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, this.normalTex)
    gl.uniform1f(this.finalLoc.focus, this.focusVal)
    gl.uniform1f(this.finalLoc.cold, this.coldVal)
    gl.uniform1f(this.finalLoc.warm, this.warmVal)
    gl.uniform1f(this.finalLoc.fatigue, this.fatigueVal)
    gl.uniform1f(this.finalLoc.uTime, m.time)
    gl.uniform1f(this.finalLoc.uNight, night)
    gl.uniform1f(this.finalLoc.uBloomWeight, useBloom ? (quality === 1 ? 0.72 : 1.0) : 0.0)
    gl.uniform1f(this.finalLoc.uCamFrac, reduced || quality === 0 ? 0 : (m.camFrac ?? 0))
    gl.uniform2f(this.finalLoc.bloomTexel, 1 / Math.max(1, bw), 1 / Math.max(1, bh))
    gl.uniform2f(this.finalLoc.grid, gw, gh)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    this.drawnOnce = true
  }

  dispose() {
    const gl = this.gl
    for (const p of [this.litProg, this.bloomProg, this.finalProg, this.coneProg, this.weatherProg, this.emberProg, this.moteProg]) {
      gl.deleteProgram(p)
    }
    for (const v of [this.quadVao, this.coneVao, this.weatherVao, this.emberVao, this.moteVao]) {
      gl.deleteVertexArray(v)
    }
    for (const b of [this.quadVbo, this.coneTransformBuf, this.coneColorBuf, this.coneAngleBuf, this.weatherSeedBuf, this.emberSeedBuf, this.moteSeedBuf]) {
      gl.deleteBuffer(b)
    }
    for (const t of [this.streetTex, this.lightTex, this.normalTex, this.atmoTarget.tex, this.litTarget.tex, this.bloomTarget.tex]) {
      gl.deleteTexture(t)
    }
    for (const f of [this.atmoTarget.fbo, this.litTarget.fbo, this.bloomTarget.fbo]) {
      gl.deleteFramebuffer(f)
    }
    this.renderer.domElement.remove()
  }
}
