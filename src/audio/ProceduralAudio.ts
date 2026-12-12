export class ProceduralAudio{
 ctx?:AudioContext
 master!:GainNode
 rain!:GainNode
 wind!:GainNode
 fire!:GainNode
 buffer!:AudioBuffer
 beat=0;step=0;next=0;crackle=0
 unlock(){
 if(this.ctx){if(this.ctx.state==='suspended')void this.ctx.resume();return}
 const c=this.ctx=new AudioContext()
 this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination)
 this.buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
 const samples=this.buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 this.rain=this.noise(2300);this.wind=this.noise(240);this.fire=this.noise(820)
 }
 noise(freq:number,duration=0){
 const c=this.ctx!,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
 n.buffer=this.buffer;n.loop=!duration;f.frequency.value=freq;f.type='bandpass'
 n.connect(f).connect(g).connect(this.master);n.start(0,Math.random())
 g.gain.value=0
 if(duration){g.gain.setValueAtTime(.17,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);n.stop(c.currentTime+duration)}
 return g
 }
 note(f:number,d:number,v:number,delay=0,kind:OscillatorType='sine'){
 if(!this.ctx)return
 const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay
 o.type=kind;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(this.master);o.start(t);o.stop(t+d)
 }
 play(name:string){
 if(!this.ctx)return
 if(name==='guitar')[196,247,294,392].forEach((f,i)=>this.note(f,1.5,.055,i*.043,'triangle'))
 else if(name==='coin'){this.note(1175,.28,.05);this.note(1760,.45,.04,.09)}
 else if(name==='miss')this.note(92,.25,.06,0,'triangle')
 else this.note(440,.12,.04)
 }
 update(mute:boolean,music:boolean,rain:number,fire:number,speed:number){
 if(!this.ctx)return
 const now=this.ctx.currentTime
 this.master.gain.setTargetAtTime(mute?0:.65,now,.04)
 this.wind.gain.value=.08+.04*Math.sin(now)
 this.rain.gain.value=rain*.055;this.fire.gain.value=fire*.065
 if(mute)return
 if(now>this.crackle&&fire>.3){this.noise(3300,.043);this.crackle=now+.15+Math.random()*.55}
 if(Math.abs(speed)>.4&&now>this.step){this.noise(1050,.14);this.note(90,.12,.06);this.step=now+.47-.045*Math.abs(speed)}
 if(music&&now>this.next){
 const f=[294,349,440,523,262,330,392,494,233,294,349,440,220,262,330,392][this.beat%16]
 if(!(this.beat%4)){this.note(f/2,5,.065);this.note(f*.75,4,.032)}
 this.note(f,2.8,.055);this.note(f*2,1.1,.012)
 this.beat++;this.next=now+.92
 }
 }
}
