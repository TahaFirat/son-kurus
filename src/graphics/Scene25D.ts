import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {StreetGenerator} from '../world/StreetGenerator'
import {ActorRig,Crowd} from '../entities/ActorRig'
import {GameEngine,block} from '../core/GameEngine'
import {WeatherSystem} from './WeatherSystem'
import {HopePostShader} from './HopePostShader'
import {publishGameDebugState} from '../engine/DebugBridge'
export class Scene25D{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(28,1,.1,80)
 street=new StreetGenerator();actor=new ActorRig();crowd=new Crowd();weather=new WeatherSystem()
 key=new T.DirectionalLight(0xfff0dd,2.2)
 rim=new T.DirectionalLight(0x93c5fd,.65)
 sky=new T.HemisphereLight(0xfff5e4,0x3b2f2f,.9)
 lamp=new T.PointLight(0xffb353,24,8);fire=new T.PointLight(0xff7619,9,5);shop=new T.PointLight(0xffc779,18,7)
 composer=new EffectComposer(this.renderer)
 bloom=new UnrealBloomPass(new T.Vector2(256,144),.28,.3,.82)
 hope=new ShaderPass(HopePostShader)
 fog=new T.FogExp2(0x526583,.036)
 env:T.WebGLRenderTarget
 observer=new ResizeObserver(()=>this.size())
 quality=-1;time=0;last='';screen=new T.Vector3();fps=60;heat=0;rain=1
 constructor(){
 const r=this.renderer,s=this.scene
 document.body.prepend(r.domElement)
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.info.autoReset=false
 this.camera.position.set(0,2.35,13.5)
 const pm=new T.PMREMGenerator(r),room=new RoomEnvironment()
 this.env=pm.fromScene(room,.04);s.environment=this.env.texture;s.environmentIntensity=.85;room.dispose();pm.dispose()
 s.fog=this.fog;s.background=this.fog.color
 const k=this.key;k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-14,right:14,top:14,bottom:-14});k.shadow.bias=-.0005;k.shadow.normalBias=.02
 s.add(k,k.target,this.sky,this.rim,this.rim.target,this.lamp,this.fire,this.shop,this.street.street,this.street.sky,this.street.camp,this.actor.root,this.actor.dog,this.weather,this.crowd)
 this.composer.addPass(new RenderPass(s,this.camera));this.composer.addPass(this.bloom);this.composer.addPass(this.hope);this.composer.addPass(new OutputPass())
 this.observer.observe(document.body);this.size()
 }
 size(){
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,[1,1.5,2][this.quality]||1)
 this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false)
 this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.composer.setPixelRatio(dpr);this.composer.setSize(w,h)
 }
 render(game:GameEngine,dt:number,raw:number){
 const p=game.p,q=game.meta.quality,c=this.camera,state=game.state
 if(q!==this.quality){this.quality=q;this.size();this.bloom.enabled=q===2;this.renderer.shadowMap.enabled=q>0}
 this.time+=dt;const t=this.time
 const menu=['MENU','ORIGIN_SELECT','STORIES','SETTINGS'].includes(state),camp=['NIGHT_EVENT','DAY_SUMMARY','GAME_OVER'].includes(state),win=state==='VICTORY'
 const hour=menu?19.6:win?7:p.time/60
 const day=T.MathUtils.clamp(Math.min((hour-5)/5,(22-hour)/5),0,1)
 this.fog.color.setHex(0x31466b).lerp(new T.Color(0xa4bfce),day)
 if(hour<9||hour>17&&hour<20)this.fog.color.lerp(new T.Color(0xec9965),.24)
 this.sky.intensity=.72+day*.8;this.key.intensity=.62+day*1.58
 const x=menu?3.32:camp?-.44:p.x,center=menu?.66:camp?1.2:x
 const jump=camp!==['NIGHT_EVENT','DAY_SUMMARY','GAME_OVER'].includes(this.last)||Math.abs(c.position.x-center)>9
 c.position.x=jump?center:T.MathUtils.damp(c.position.x,center,5.2,dt)
 c.fov=T.MathUtils.damp(c.fov,camp||menu||game.site==='door'?24:28,4,dt)
 c.rotation.x=-.052;c.updateProjectionMatrix();this.last=state
 this.street.update(x,menu?2:p.seed,camp,t)
 this.actor.update(x,game.speed,t,dt,camp,p.stats[3]<25,state==='MINIGAME'&&!game.mini.type,!menu&&(p.dog||state==='NIGHT_EVENT'&&!p.card),menu?[true,true,true]:p.worn,!menu&&p.umbrella,game.noticeTime>3&&game.notice.startsWith('♥'))
 this.crowd.visible=!camp;this.crowd.update(x,t,dt,state==='MINIGAME'&&!game.mini.type&&game.mini.hits>0)
 this.rain=win?0:menu?1:camp?Math.max(1,game.weather):game.weather
 this.weather.update(dt,t,c.position.x,x,this.rain,!menu&&game.temp<4,q,this.actor.facing)
 this.key.position.set(x+4,9,4);this.key.target.position.x=x;this.rim.position.set(x-3,5,-4);this.rim.target.position.x=x
 const b=block(x)*12,fx=camp?-2.06:36*Math.round((x-4.42)/36)+4.42
 this.lamp.position.set(camp?-4.19:b+4.33,3.66,.37);this.shop.position.set(b,2,-1.72);this.shop.visible=!camp
 this.fire.position.set(fx,1.46,.35);this.fire.intensity=10+2*Math.sin(t*11)
 this.heat=Math.max(0,1-Math.abs(x-fx)/4)
 const u=this.hope.uniforms;u.hope.value=menu||win?1:p.stats[2]/100;u.warm.value=win?1:this.heat*.52+game.glow*.35
 this.renderer.info.reset();this.composer.render()
 this.screen.set(x,1,0).project(c);u.center.value.set(.5+.5*this.screen.x,.5+.5*this.screen.y)
 this.screen.set(b,2.61,-1.8).project(c)
 this.fps+=.07*(1/Math.max(.004,raw)-this.fps)
 publishGameDebugState(this.renderer,{state,day:p.day,coins:p.cash,lives:+!!p.stats[2],score:p.docs+p.cash,entities:this.scene.children.length,customers:this.crowd.visible?6:0,fps:Math.round(this.fps),playerPos:{x,y:0,z:0}})
 }
 dispose(){
 this.observer.disconnect()
 const seen=new Set<T.Material>()
 this.scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()
 if(o instanceof T.Mesh||o instanceof T.Sprite||o instanceof T.Line){
 o.geometry.dispose();seen.add(o.material as T.Material)
 }})
 seen.forEach(m=>{for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();m.dispose()})
 this.composer.passes.forEach(p=>p.dispose());this.composer.dispose();this.env.dispose();this.key.shadow.dispose();this.renderer.dispose();this.renderer.domElement.remove()
 }
}
