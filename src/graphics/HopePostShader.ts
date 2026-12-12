import {Vector2} from 'three'
export const HopePostShader={
 uniforms:{tDiffuse:{value:null},hope:{value:1},warm:{value:0},center:{value:new Vector2(.5,.4)}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float hope,warm;uniform vec2 center;varying vec2 v;
 void main(){
 vec3 c=texture2D(tDiffuse,v).rgb;
 float y=dot(c,vec3(.2126,.7152,.0722));
 c=mix(y*vec3(.62,.82,1.),c,.3+.7*hope);
 float d=length((v-center)*vec2(1.7,1.));
 c+=warm*vec3(.32,.125,.025)*exp(-d*6.);
 c*=1.-.33*smoothstep(.27,.74,length(v-.5));
 gl_FragColor=vec4(c,1.);}`
}
