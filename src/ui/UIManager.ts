import {Notebook} from './Notebook.js'
import {dialogue,portrait} from './Dialogue.js'
import {isStop,clock,GameEngine,type Action,type State} from '../core/GameEngine.js'
import {buildings,gear,items,nights,origins,skills,stats,traits,weather} from '../data/GameContent.js'
import {storageOK,write,read} from '../core/SaveManager.js'
import type {Scene25D} from '../graphics/Scene25D.js'
const pixels={
 chat:'M1 1h14v1h1v9h-1v1H8v1H6v1H4v1H2v-3H1v-1H0V2h1zm1 2v7h2v2h1v-1h2v-1h7V3zm1 2h2v2H3zm4 0h2v2H7zm4 0h2v2h-2z',
 home:'M0 7h2V5h2V3h2V1h4v2h2v2h2v2h2v2h-2v6H9v-5H7v5H2V9H0z',
 back:'M8 1H6v2H4v2H2v2H0v2h2v2h2v2h2v2h2v-3H6v-2h9V6H6V4h2z',
 coin:'M4 0h8v1h2v2h1v2h1v6h-1v2h-1v2h-2v1H4v-1H2v-2H1v-2H0V5h1V3h1V1h2zm1 2v1H3v2H2v6h1v2h2v1h6v-1h2v-2h1V5h-1V3h-2V2zM7 4h2v8H7z',
 moon:'M5 1h5v1H8v2H6v4h2v2h6V8h1v4h-2v2h-2v1H5v-1H3v-2H1V5h1V3h3z',
 key:'M9 1h5v1h1v6h-2v1H9v2H7v2H5v2H1v-3h2v-2h2V8h2V3h2zm1 2v3h3V3z',
 music:'M3 3h4V2h5V1h3v11h-1v1h-4v-1H9V9h1V8h3V5H9v1H5v8H4v1H1v-1H0v-3h1v-1h2z',
 tool:'M9 1h3v2h-2v3h3V4h2v4h-2v1h-3v1H8v2H6v2H4v1H1v-3h2v-2h2V8h2V3h2z',
 play:'M3 1h2v2h3v2h3v2h3v2h-3v2H8v2H5v2H3z',
 pause:'M3 2h4v12H3zm7 0h4v12h-4z',
 close:'M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z',
 bag:'M5 1h6v2h2v2h1v3h1v6h-2v1H3v-1H1V8h1V5h1V3h2zm2 2v1h2V3zM5 6v1h6V6zm-1 4v3h8v-3zm2 1h4v1H6z',
 map:'M1 3h2V2h3V1h1v1h3v1h1V2h3V1h1v12h-2v1h-3v1H9v-1H6v-1H5v1H2v1H1zm2 2v7h2V4H4v1zm4-1v7h1v1h1V5H8V4zm4 1v7h1v-1h1V4h-1v1z',
 book:'M1 2h6v1h2V2h6v12H9v1H7v-1H1zm2 2v8h4V5H6V4zm6 1v7h4V4h-3v1z',
 skill:'M5 1h6v1h2v3h-2v2H9v2h2V8h4v4h-2v1H9v2H7v-2H3v-1H1V8h4v1h2V7H5V5H3V2h2zm1 2v1h1v1h2V4h1V3z',
 heart:'M2 2h4v1h1v1h2V3h1V2h4v2h2v4h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V4h2zM3 4v3h1V5h2V4z',
 bolt:'M8 0h5L9 6h5v1l-9 9H4l3-7H2V8z',
 heat:'M6 1h4v1h1v8h1v4h-2v1H6v-1H4v-4h1V2h1zm1 2v5h2V3z',
 water:'M7 0h2v3h2v3h2v2h1v4h-1v2h-2v1H5v-1H3v-2H2V8h1V6h2V3h2zM5 8v4h2v-1H6V8z',
 food:'M1 1h1v4h1V1h2v4h1V1h1v6H5v8H3V7H1zm12 0h2v14h-2v-5h-3V5h1V3h2z',
 arrow:'M8 1h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H8v-3h2v-2H1V6h9V4H8z',
 sound:'M0 6h3V4h2V2h3v12H5v-2H3v-2H0zm10-1h2v6h-2zm3-3h1v2h1v8h-1v2h-1z',
 mute:'M0 6h3V4h2V2h3v12H5v-2H3v-2H0zm10-1h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
 settings:'M1 3h2V1h3v2h9v2H6v1H3V5H1zm0 5h9V6h3v2h2v2h-2v1h-3v-1H1zm0 5h4v-2h3v2h7v2H1z'
}
type Icon=keyof typeof pixels
function icon(k:Icon){
 return `<svg class="pixelIcon" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${pixels[k]}"/></svg>`
}
const $=(id:string)=>document.getElementById(id)!
const sign=(n:number)=>Math.round(n).toLocaleString('tr-TR')
export class UIManager{
 book=new Notebook()
 private returnIndex=''
 private lastChoice=-Infinity
 private get confirming(){return performance.now()-this.lastChoice<280}
 private reveal=read('reveal',false)
 private line?:{node:HTMLElement,text:string,start:number}
 private completeLine(){
   if(!this.line)return false
   this.line.node.textContent=this.line.text
   this.line=undefined
   return true
 }
 private showReply(reply:HTMLElement){
   this.g.sound('voice')
   const text=reply.textContent||''
   reply.removeAttribute('aria-live')
   const spoken=document.createElement('span')
   spoken.className='sr-only'
   spoken.textContent=text
   const visible=document.createElement('span')
   visible.setAttribute('aria-hidden','true')
   visible.textContent=text
   reply.replaceChildren(spoken,visible)
   if(this.reveal&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     this.line={node:visible,text,start:performance.now()}
     visible.textContent=''
   }
 }
 private neutral=false
 mix=[...read('mix',[65,75,70]),read('musicLevel',55)].map(v=>Math.max(0,Math.min(100,v)))
 resetControls(){
   this.g.axis=this.g.speed=0
   this.g.running=false
   this.g.pan=0
   this.scout=undefined
   this.pad=true
   this.keys.clear()
   this.release()
   this.neutral=true
 }
 private newGame(){
   this.ask=this.g.canContinue||this.g.unreadable
   this.g.go('ORIGIN_SELECT')
 }
 openPage(page:'map'|'journal'){
   if(page==='map')this.book.mapDistrict=this.g.district
   this.book.page=page
   if(page==='journal')this.book.selected=-1
   this.g.go('PAUSED')
 }
 g:GameEngine;app=$('app');last='';handlers:(()=>void)[]=[];keys=new Set<string>();stick=0;pointer=-1;pad=false;ask=false;actionKey='';base=0;scene?:Scene25D;audio?:unknown;noticeEl?:HTMLElement
 constructor(game:GameEngine,scene?:Scene25D,audio?:unknown,notice?:HTMLElement){
 this.g=game
 this.scene=scene
 this.audio=audio
 this.noticeEl=notice
 this.app.tabIndex=-1
 this.app.addEventListener('input',e=>{
   const slider=e.target as HTMLInputElement
   if(slider.dataset.channel===undefined)return
   const channel=Number(slider.dataset.channel)
   if(!Number.isInteger(channel)||channel<0||channel>=this.mix.length||!Number.isFinite(slider.valueAsNumber))return
   this.mix[channel]=Math.max(0,Math.min(100,slider.valueAsNumber))
   if(channel===3)write('musicLevel',this.mix[3])
   else write('mix',this.mix.slice(0,3))
   const value=slider.nextElementSibling
   if(value)value.textContent='%'+this.mix[channel]
 })
 this.app.addEventListener('wheel',e=>{
   if(game.state!=='PLAYING'||e.ctrlKey||!e.deltaY)return
   e.preventDefault()
   if(performance.now()-this.zoomTime<175)return
   this.zoomTime=performance.now()
   this.changeZoom(e.deltaY<0?1:-1)
 },{passive:false})
 this.app.addEventListener('click',e=>{
 const btn=(e.target as Element).closest('button')
 if(!btn&&game.state==='PLAYING'&&e.target===this.app&&this.streetPoint){
   if(this.suppressTap){this.suppressTap=false;return}
   const fraction=e.clientX/Math.max(1,innerWidth)
   const person=this.walkerAt?.(fraction,e.clientY/Math.max(1,innerHeight))
   if(person!==undefined){
     game.requestHelp(person)
     this.sync()
     return
   }
   const x=this.streetPoint(fraction)
   const door=Math.round(x/12)*12
   game.walkTo(Math.abs(x-door)<1.3?door:x)
   return
 }
 if((e.target as Element).closest('.reply,.answers')&&this.completeLine()){this.lastChoice=performance.now();return}
 if(btn&&!btn.disabled){
 if(this.confirming&&(btn.closest('.answers,.night_event,#actions')||e.detail>1))return
 const answer=btn.closest('.answers')
 if(btn.closest('.night_event')||answer&&(!btn.classList.contains('quest')||e.detail>0))this.lastChoice=performance.now()
 if(game.state==='PLAYING'||game.state==='MENU')this.returnIndex=btn.dataset.i??''
 game.sound('tap');this.handlers[Number(btn.dataset.i)]?.();this.sync()}
 })
 window.addEventListener('keydown',e=>{
 if(e.repeat){if(['Space','Enter','KeyE','NumpadEnter'].includes(e.code))e.preventDefault();return}
 if(['Space','Enter','KeyE','NumpadEnter'].includes(e.code)){
   if(this.confirming){e.preventDefault();return}
   if(this.completeLine()){this.lastChoice=performance.now();e.preventDefault();return}
 }
 if(e.code==='Tab'&&game.state!=='PLAYING'){
   const controls=[...this.app.querySelectorAll<HTMLElement>('button:enabled,input,summary')].filter(el=>el.getClientRects().length)
   const next=controls.indexOf(document.activeElement as HTMLElement)+(e.shiftKey?-1:1)
   if(next<0||next>=controls.length){e.preventDefault();controls[e.shiftKey?controls.length-1:0]?.focus()}
   return
 }
 if(game.state==='MINIGAME'&&['Space','Enter'].includes(e.code)){e.preventDefault();game.tap();return}
 if(e.code==='Space'&&(e.target as Element)?.closest?.('button,summary'))return
 if(game.state==='PLAYING'){
   if(['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0'].includes(e.code)&&!e.ctrlKey&&!e.metaKey){
     e.preventDefault()
     this.changeZoom(e.code==='Digit0'?0:['Equal','NumpadAdd'].includes(e.code)?1:-1)
     return
   }
   if(e.code==='Escape'&&game.walkingTo!==null){game.stopWalking();return}
   if(e.code==='ArrowLeft'||e.code==='ArrowRight')e.preventDefault()
   this.keys.add(e.code)
   this.returnIndex=''
 }
 if(e.code==='Escape'&&this.book.page==='journal'&&this.book.selected>=0&&innerWidth<768){
   this.book.selected=-1;game.revision++;this.sync();return
 }
 if(game.state==='PAUSED'&&((e.code==='KeyM'&&this.book.page==='map')||(e.code==='KeyJ'&&this.book.page==='journal'))){
   game.go('PLAYING');this.sync();return
 }
 if(game.state==='PLAYING'&&e.code==='KeyH'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   e.preventDefault()
   game.requestHelp()
   this.sync()
   return
 }
 if(game.state==='PLAYING' && ['KeyM','KeyJ'].includes(e.code)){
   this.openPage(e.code==='KeyM'?'map':'journal')
   this.sync()
   return
 }
 if(game.state==='BUILDING_MODAL'){
   if(e.code==='Escape'&&['advice','delivery','cat'].includes(game.panel)){
     if(game.site==='stop'){game.go('PLAYING');this.sync();return}
     this.talk('door')
     return
   }
   if(/^Digit[1-9]$/.test(e.code)){
     const choice=this.app.querySelectorAll<HTMLButtonElement>('.answers button')[Number(e.key)-1]
     choice?.click()
     return
   }
 }
 if(e.code==='Escape'&&['ORIGIN_SELECT','SETTINGS','STORIES'].includes(game.state)){
   game.go('MENU');this.sync();return
 }
 if(e.code==='Escape'){if(game.state==='PLAYING')game.go('PAUSED');else if(['PAUSED','BAG','SKILLS','BUILDING_MODAL'].includes(game.state))game.go('PLAYING')}
 if(e.code==='Space'||e.code==='KeyE'||(!e.code&&e.key?.toLowerCase()==='e')){
 e.preventDefault()
 if(game.state==='PLAYING')game.nearby()[0]?.[1]()
 else if(game.state==='MENU'){if(game.unreadable)this.newGame();else if(game.canContinue)game.resume();else game.start(0)}
 }
 this.sync()
 })
 window.addEventListener('keyup',e=>this.keys.delete(e.code))
 window.addEventListener('blur',()=>{this.resetControls();if(game.state==='PLAYING')game.go('PAUSED')})
 this.app.addEventListener('pointerdown',e=>{
 const target=e.target as Element
 if(target===this.app&&game.state==='PLAYING'&&e.button===0&&e.isPrimary){
   this.suppressTap=false
   this.scout={id:e.pointerId,x:e.clientX,moved:false}
   this.app.setPointerCapture(e.pointerId)
 }
 if(target.closest('#stick')){this.pointer=e.pointerId;$('stick').setPointerCapture(e.pointerId);this.drag(e)}
 if(target.closest('#tap')){e.preventDefault();if(!this.confirming)game.tap()}
 })
 this.app.addEventListener('pointermove',e=>{
   const drag=this.scout
   if(drag&&e.pointerId===drag.id){
     const dx=drag.x-e.clientX
     if(Math.abs(dx)>7)drag.moved=true
     if(drag.moved)game.pan=Math.max(-.48,Math.min(.48,dx/Math.max(innerWidth,1)))
   }else this.drag(e)
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])this.app.addEventListener(k,e=>{
   const id=(e as PointerEvent).pointerId
   if(this.scout?.id===id){
     this.suppressTap=this.scout.moved
     this.scout=undefined
     game.pan=0
   }
   if(id!==this.pointer)return
   this.release()
   if(k!=='pointerup')game.speed=game.axis=0})
 this.sync()
 }
 streetPoint?:(fraction:number)=>number
 walkerAt?:(x:number,y:number)=>number|undefined
 private zoomTime=-Infinity
 private scout?:{id:number,x:number,moved:boolean}
 private suppressTap=false
 private changeZoom(change:number){
   const g=this.g
   g.zoom=change?Math.max(0,Math.min(2,g.zoom+change)):1
   write('streetZoom',g.zoom)
   this.updateZoom()
 }
 private updateZoom(){
   const label=$('zoomLabel')
   if(label)label.textContent=['Uzak','Orta','Yakın'][this.g.zoom]
   const out=$('zoomOut') as HTMLButtonElement|null,into=$('zoomIn') as HTMLButtonElement|null
   if(out)out.disabled=this.g.zoom===0
   if(into)into.disabled=this.g.zoom===2
 }
 release(){this.pointer=-1;this.stick=0;if($('thumb'))$('thumb').style.transform=''}
 drag(e:PointerEvent){
 if(e.pointerId!==this.pointer||!$('stick'))return
 const r=$('stick').getBoundingClientRect()
 this.stick=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.35)))
 $('thumb').style.transform='translateX('+this.stick*r.width*.3+'px)'
 }
 input(){
 const g=this.g
 let cp:Gamepad|null|undefined
 if(!this.padBlocked){
   try{cp=navigator.getGamepads?.()[0]}catch{this.padBlocked=true}
 }
 const a=cp?.axes[0]||0
 const press=!!cp?.buttons[0]?.pressed
 if(press&&!this.pad&&!this.confirming){if(g.state==='PLAYING')g.nearby()[0]?.[1]();else if(g.state==='MINIGAME')g.tap()}
 this.pad=press
 const down=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b))
 if(Math.abs(a)<=.16)this.neutral=false
 g.running=g.state==='PLAYING'&&(!!down('ShiftLeft','ShiftRight')||Math.abs(this.stick)>.92||!!cp?.buttons[1]?.pressed)
 g.axis=g.state!=='PLAYING'?0:this.stick||down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(!this.neutral&&Math.abs(a)>.16?a:0)
 }
 private padBlocked=false
 private zoomButton(closer:boolean){
   const i=this.handlers.push(()=>this.changeZoom(closer?1:-1))-1
   return `<button id="${closer?'zoomIn':'zoomOut'}" data-i="${i}" aria-label="${closer?'Yakınlaştır':'Uzaklaştır'}">${closer?'+':'−'}</button>`
 }
 btn(label:string,fn:()=>void,k?:Icon,cls='',reason=''){
 const i=this.handlers.push(fn)-1
 const tooltip=cls==='square'&&/^[\p{L} ]+$/u.test(label)?` title="${label}"`:''
 return `<button data-i="${i}" class="${cls}"${tooltip} ${cls.includes('selected')?'aria-current="step"':''} ${reason?'disabled':''}>${k?icon(k):''}<span>${label}${reason?'<small>'+reason+'</small>':''}</span></button>`
 }
 actions(a:Action[],cls=''){return a.map(([n,f,r])=>this.btn(n,f,undefined,cls,r)).join('')}
 private audioControls(){
   const g=this.g,m=g.meta
   const toggle=(key:'mute'|'music')=>()=>{m[key]=!m[key];write('meta',m);g.revision++}
   const sliders=['Ortam','Konuşma','Efektler','Müzik']
   return '<div class="row audioSwitch">'+
     this.btn(m.mute?'Sesi aç':'Sesi kapat',toggle('mute'),m.mute?'mute':'sound')+
     this.btn('Müzik · '+(m.music?'Açık':'Kapalı'),toggle('music'),'music')+'</div>'+
     [3,0,1,2].map(i=>`<label class="mix">${sliders[i]}<input type="range" min="0" max="100" data-channel="${i}" value="${this.mix[i]}"><span>%${this.mix[i]}</span></label>`).join('')
 }
 private viewButton(){
   const g=this.g
   return this.btn('Görünüm · '+(g.pixel?'Piksel sanatı':'3B sokak'),()=>{
     g.pixel=!g.pixel
     write('pixelMode',g.pixel)
     g.revision++
   },'settings')+(g.pixel?'':this.btn('Kamera · '+(g.sideView?'Piksel yan görünüm':'Perspektif'),()=>{
     g.sideView=!g.sideView
     write('sideView',g.sideView)
     g.revision++
   },'map'))
 }
 sound(){return this.btn(this.g.meta.mute?'Sesi aç':'Sesi kapat',()=>{this.g.meta.mute=!this.g.meta.mute;write('meta',this.g.meta);this.g.revision++},this.g.meta.mute?'mute':'sound','square')}
 talk(topic:string){
   this.g.panel=topic
   this.g.revision++
   this.sync()
   this.app.querySelector?.('.panel')?.scrollTo(0,0)
 }
 conversation(){
   const g=this.g,p=g.p
   const back=this.btn('Diğer konular',()=>this.talk('door'),'back')
   let answers=''
   if(g.panel==='cat'){
     answers+=this.actions(g.choices())
     if(g.site==='door')answers+=back
   }else if(g.panel==='door'){
     if(g.floristHere)answers+=this.btn(g.breakfastReady?'Lale’nin simidi · 12.00’ye kadar':p.catDecision?'Lale’ye uğra':'Çiçekçi Lale · Tekir nerede?',()=>this.talk('cat'),'book','quest')
     if(p.delivery===-1 || g.destination===g.building){
       answers+=this.btn(p.delivery<0?'Bugün yardıma ihtiyacın var mı?':'Paketi teslim etmek istiyorum',()=>this.talk('delivery'),'bag','quest')
     }
     answers+=this.actions(g.choices())
     answers+=this.btn('Ne önerirsin?',()=>this.talk('advice'),'book')
   }else{
     if(g.panel==='delivery')answers+=this.actions(g.choices())
     answers+=back
   }
   return dialogue(g)+'<div class="answers">'+answers+'</div>'
 }
 sync(){
 const g=this.g,p=g.p,s=g.state,m=g.meta,key=s+g.revision
 if(s!=='PLAYING')g.waking=false
 this.book.observe(g)
 if(s!=='PAUSED'){this.book.page='';this.book.selected=-1}
 else if(g.panel==='map'&&!this.book.page){
   this.book.page='map'
   this.book.mapDistrict=g.district
 }
 if(s==='ORIGIN_SELECT')this.book.scroll=0
 if(this.last===key)return
 const old=this.app.querySelector?.<HTMLElement>('.journal .panel')
 if(old&&(!old.querySelector('.tasks.detail')||innerWidth>=768))this.book.scroll=old.scrollTop
 const previous=this.app.className
 const audioOpen=s==='PAUSED'&&this.app.querySelector?.('details.soundPanel[open]')
 if(previous!==s.toLowerCase())this.resetControls()
 const focused=(document.activeElement as HTMLElement|undefined)?.dataset?.i
 this.line=undefined
 this.last=key;this.handlers=[];this.release()
 // Oyun durumu olmayan ekranlarda (menü/ayarlar) oyuncu verisi bulunmaz.
 if(!p&&!['MENU','ORIGIN_SELECT','STORIES','SETTINGS'].includes(s)){this.app.innerHTML='';return}
 const nav=(s:State)=>()=>g.go(s)
 const close=this.btn('Kapat',nav(['ORIGIN_SELECT','SETTINGS','STORIES'].includes(s)?'MENU':'PLAYING'),'close','square')
 const panel=(title:string,body:string,right=false,exit=true)=>`<section role="dialog" aria-modal="true" aria-label="${title}" class="glass panel ${right?'drawer':''}"><header><h2>${title}</h2>${exit?close:''}</header>${body}</section>`
 const primary=(label:string,fn:()=>void)=>this.btn(label,fn,'arrow','gold')
 const goal=()=>p.endless?'<p>Sonsuz mod · Umudunu koru. Gün sınırı yok.</p>':
   '<h3>Yeni Bir Hayat</h3>'+g.paths.map(path=>'<article><b>'+(path.ready?'✓ ':'')+path.name+'</b><small>'+path.progress+'</small></article>').join('')
 const modes=()=>goal()+(p.completed?'':primary(p.endless?'Hikâyeye dön':'Sonsuz moda geç',()=>g.toggleEndless()))
 let html=''
 this.app.className=s.toLowerCase()
 switch(s){
 case 'MENU':
 const backup=g.backup
 const resume=g.canContinue?this.btn('Devam Et<small>Gün '+g.saved.day+' · '+clock(g.saved.time)+'</small>',()=>g.resume(),'play','gold'):''
 const start=this.btn('Yeni Oyun',()=>this.newGame(),resume?'arrow':'play',resume?'newRun':'gold')
 html=`<div class="brand"><div class="titleArt">
 <svg class="emblem" viewBox="0 0 180 53" aria-hidden="true">
   <path d="M1 34h51m76 0h51M61 34a29 29 0 0 1 58 0M65 41q7-5 15 0t15 0 15 0 9 0M77 47q7-4 14 0t13 0"/>
   <path d="M71 29h37l-6 8H78ZM78 29v-8h22v8m-16-8v-5h10v5M68 11q-6-3-9 1-3-5-8-4m55 4q5-3 8 0 4-6 10-5"/>
 </svg>
 <h1 class="wordmark">SON <em>KURUŞ</em></h1>
 <div class="subtitle">YENİ BİR BAŞLANGIÇ</div></div>
 <nav aria-label="Ana menü">${g.unreadable?'<p role="alert">Kayıt açılamadı. Yeniden dene.</p>'+this.btn('Yeniden dene',()=>g.reloadSave())+(backup?this.btn('Yedeği geri yükle · Gün '+backup.day+' · '+clock(backup.time),()=>g.restoreBackup()):''):''}
 ${resume}${start}
 ${this.btn('Hikâyeler',nav('STORIES'),'book')}
 ${this.btn('Ayarlar',nav('SETTINGS'),'settings')}</nav><small class="shortcut">BOŞLUK · ${g.unreadable?'Yeni oyun onayı':g.canContinue?'Kayda dön':'Tamirci olarak başla'}</small></div><div class="corner">${this.sound()}</div>`;break
 case 'ORIGIN_SELECT':
 html=panel('Nereden başlıyorsun?',this.ask?'<p>Yeni bir yolculuk mevcut gün kaydının üzerine yazacak. Kalıcı kazanımların korunur.</p>'+primary('Karakter seçimine geç',()=>{this.ask=false;g.revision++})+(g.canContinue?this.btn('Kayda dön',()=>g.resume()):this.btn('Vazgeç',nav('MENU'))):'<div class="grid">'+origins.map(([name,text],i)=>this.btn('<b>'+name+'</b><small>'+text+'</small>',()=>g.start(i),(['tool','music','home','bolt'] as Icon[])[i],'origin')).join('')+'</div>');break
 case 'STORIES':
 html=panel('Hikâyeler ve Başarımlar',`<p>En uzun yolculuk · ${m.best} gün<br>Kendi odam · ${m.wins-m.shop-m.kitchen}<br>Mahalle tamircisi · ${m.shop}<br>Mahalle sofrası · ${m.kitchen}<br>Sadık dost · ${m.dog?'Tanıştınız':'Henüz tanışmadınız'}</p><h3>Gece defteri · ${m.stories.filter(Boolean).length}/24</h3>`+nights.map(([name,text],i)=>m.stories[i]?'<details><summary>'+name+'</summary><p>'+text+'</p></details>':'').join(''));break
 case 'SETTINGS':
 html=panel('Ayarlar',this.audioControls()+
   '<h3>Görüntü</h3>'+this.viewButton()+
   this.btn('Diyalog · '+(this.reveal?'Harf harf':'Anında'),()=>{this.reveal=!this.reveal;write('reveal',this.reveal);g.revision++})+
   '<h3>Grafik kalitesi</h3><div class="row">'+['Düşük','Orta','Yüksek'].map((n,i)=>this.btn(n,()=>{m.quality=i;write('meta',m);g.revision++},undefined,i===m.quality?'gold':'')).join('')+'</div>');break
 case 'PLAYING':
 if(!p){html='';break}
 if(g.waking)this.app.classList.add('waking')
 html=`<aside class="glass stats" aria-label="Karakter durumu"><strong id="place"></strong>${stats.map((n,i)=>`<div style="--bar:${['#ffac60','#74d2fa','#ff8481','#ffc151','#81dbab'][i]}">${icon((['food','water','heart','heat','bolt'] as Icon[])[i])}<span>${n}</span><meter aria-label="${n}" id="m${i}" max="100"></meter><b id="v${i}"></b></div>`).join('')}<small id="status"></small></aside>
 <aside class="corner"><div class="glass clock"><i class="dial" id="dial" aria-hidden="true"></i><strong id="clock"></strong><small><span id="weather"></span> <span id="savedAt" role="status"></span></small></div><div class="row"><div class="glass money">${icon('coin')}<b id="cash"></b></div>${this.btn('Çanta',nav('BAG'),'bag','square')}${this.btn('Yetenekler',nav('SKILLS'),'skill','square')}${this.btn('Mahalle haritası',()=>this.openPage('map'),'map','square')}${this.btn('Görev günlüğü',()=>this.openPage('journal'),'book','square')}${this.sound()}${this.btn('Duraklat',nav('PAUSED'),'pause','square')}</div></aside>
 <div id="saveError" hidden><span role="alert">İlerleme kaydedilemedi.</span>${this.btn('Yeniden dene',()=>g.retrySave())}</div><div id="traffic" aria-hidden="true"></div><div id="route" role="status"></div><div id="stick"><i id="thumb"></i></div><div id="zoomControls" aria-label="Kamera mesafesi">
 ${this.zoomButton(false)}
 <span id="zoomLabel"></span>
 ${this.zoomButton(true)}</div>
 <div id="controls"><span><kbd>A</kbd><kbd>D</kbd> Yürü</span><span><kbd>Shift</kbd> Koş</span><span><kbd>E</kbd> Etkileşim</span><span><kbd>M</kbd> Harita</span></div>
 ${g.waking?this.btn('Barınağa yürü · 12 m',()=>g.walkTo(12),'moon','nightGoal'):''}
 <div id="ask">${this.btn('Yardım iste',()=>g.requestHelp(),'chat')}</div>
 <div id="walk" hidden>${this.btn('Dur',()=>g.stopWalking(),'pause')}</div><div id="actions" aria-live="polite"></div>`;this.actionKey='';this.base=this.handlers.length;break
 case 'PAUSED':
 if(this.book.page==='map'){
   this.app.classList.add('atlas')
   html=panel('Mahalle haritası',this.book.map(g,(label,click,cls,reason)=>this.btn(label,click,undefined,cls,reason)))
   break
 }
 if(this.book.page==='journal'){
   this.app.classList.add('journal')
   html=panel('Görev günlüğü',this.book.tasks(g,(n,f,c)=>this.btn(n,f,undefined,c))+this.book.journal(g)+modes()+primary('Haritada hedef seç',()=>this.openPage('map')))
   break
 }
 if(!p){html=panel('Mola',primary('Devam et',nav('PLAYING'))+this.btn('Ana menü',nav('MENU'),'home'));break}
 html=panel('Mola',
   '<div class="saveLine">'+this.book.name(g.zone)+' · Gün '+p.day+' · '+clock(p.time)+'<small>'+(storageOK?'Kaydedildi · '+clock(g.saved.time):'Kayıt bekliyor')+'</small></div>'+
   primary('Devam et',nav('PLAYING'))+
   '<div class="row">'+this.btn('Harita',()=>this.openPage('map'),'map')+this.btn('Günlük',()=>this.openPage('journal'),'book')+'</div>'+
   '<details class="soundPanel"'+(audioOpen?' open':'')+'><summary>Ses ayarları</summary>'+this.audioControls()+'</details>'+
   '<details><summary>Hedefler ve oyun modu</summary>'+modes()+'</details>'+
   '<details><summary>Nasıl oynanır?</summary><p>Sokağa dokunarak yürü, sürükleyerek etrafına bak. Koşmak için kolu sonuna kadar it.</p><small>A / D · Yürü　 Shift · Koş　 E · Etkileşim<br>H · Konuş　 M · Harita　 J · Günlük</small></details>'+
   this.btn('Kaydet ve ana menüye dön',()=>{if(g.save())g.go('MENU');else g.go('PLAYING')},'home'));break
 case 'BUILDING_MODAL':{
 if(g.panel==='aid'||g.panel==='aidResult'){
   const result=g.panel==='aidResult'
   const asked=p.asked[g.helperId],shared=p.shared[g.helperId],food=g.spareFood
   const intro='<div class="speech">'+portrait(g.helperId%7)+'<div><strong>'+g.helperName+'</strong><small>'+this.book.name(g.zone)+' · '+clock(p.time)+'</small></div></div>'
   const response=result?g.aidReply:asked||shared?'Yine karşılaştık. Nasılsın?':'Merhaba, bir şey mi soracaktın?'
   const target=g.suggestedBlock
   const follow=target>=0&&Math.abs(p.x-target*12)>=1.55?
     primary('Tarif edilen yere yürü',()=>{g.go('PLAYING');g.walkTo(target*12)}):''
   const shareReason=shared?'Bugün paylaştın':food<0?'Çantanda yiyecek yok':''
   const body=result?
     '<p class="receipt" role="status">'+g.aidReceipt+'</p>'+follow+this.btn('Sokağa dön',nav('PLAYING'),'back',follow?'exit':'gold'):
     '<small>'+(asked?'Bugün bu kişiden yardım istedin.':'Aynı kişiden günde bir kez yardım isteyebilirsin.')+'</small><div class="answers streetTalk">'+
       (asked?'':this.btn('Bozuk paranız var mı? · 2 dk',()=>g.askFor('money'),'coin')+
       this.btn('Yiyecek bir şeyiniz var mı? · 2 dk',()=>g.askFor('food'),'food'))+
       this.btn((food<0?'Yiyecek':items[food])+' paylaş · 2 dk',()=>g.shareFood(),'heart','',shareReason)+
       this.btn('Yol tarifi sor',()=>this.talk('aidDirections'),'map','quest')+
     '</div>'+this.btn('Sokağa dön',nav('PLAYING'),'back','exit')
   html=panel('Sokak sohbeti',intro+'<p class="reply">'+response+'</p>'+body)
   break
 }
 if(g.panel==='aidDirections'){
   const places=['Barınak','Kütüphane','Fırın','Geri dönüşüm deposu','Halk kliniği','İş ofisi','Kiralık oda']
   const rows=places.map((name,i)=>this.btn(name,()=>g.askDirections(i),'map')).join('')
   html=panel('Yol tarifi','<p>'+g.helperName+' en yakın yeri haritanda işaretleyecek. Bu konuşma 1 dakika sürer.</p><div class="answers streetTalk">'+rows+'</div>'+this.btn('Sohbete dön',()=>this.talk('aid'),'back','exit'))
   break
 }
 const local=['door','advice','delivery','cat'].includes(g.panel)
 const title=g.panel==='cat'?(p.laleTrust<0?'Tekir nerede?':'Çiçekçi Lale · Güven '+p.laleTrust+'/3'):g.panel==='work'?'Tamir Tezgâhı':g.panel==='bench'?'Park Bankı':buildings[g.building]
 const info='<div class="ledger">'+clock(p.time)+' · ₺'+sign(p.cash)+' · '+sign(p.docs)+' evrak · '+p.rep+' itibar</div>'
 const extra=g.panel==='door'&&!g.building?'<small>'+g.shelter.map(i=>traits[i]).join(' · ')+'</small>':g.panel==='door'&&g.building===6?(p.endless?goal():'<small>Yeni Bir Hayat · Seçimin hikâyeyi bitirir. Ardından sonsuz modda devam edebilirsin.</small>'):''
 html=panel(title,info+extra+(local?this.conversation():'<div class="answers">'+this.actions(g.choices())+'</div>')+this.btn('Sokağa dön',nav('PLAYING'),'back','exit'),true)
 break}
 case 'SKILLS':
 html=panel('Yetenekler ve Yaşam Gelişimi',skills.map(([n,...list],i)=>`<article><b>${n} · ${g.level(i)}/5</b><small>${sign(p.xp[i])} / 100 deneyim</small><meter max="100" value="${p.xp[i]}"></meter>${list.map((a,k)=>'<small class="'+(k<g.level(i)?'done':'')+'">'+(k<g.level(i)?'✓ ':k+1+' · ')+a+'</small>').join('')}</article>`).join(''),true);break
 case 'BAG':
 html=panel('Çanta ve Kıyafet',this.actions(g.companionActions())+'<h3>Katmanlar</h3>'+gear.map((n,i)=>i===3&&!p.blanket?'':this.btn(n+' · %'+sign(p.wet[i])+' ıslak · '+(p.worn[i]?'Çıkar':'Giy'),()=>{p.worn[i]=!p.worn[i];g.revision++;g.save()})).join('')+'<h3>Taşıdıkların · '+g.weight.toLocaleString('tr-TR',{maximumFractionDigits:2})+' / '+g.capacity+' kg</h3><small>'+(g.weight>g.capacity?'Fazla yük yürüyüşünü yavaşlatıyor. ':'')+'Dayanıklılık · '+sign(p.stats[4])+'/100</small><div class="slots">'+items.map((n,i)=>!p.bag[i]?'':'<article>'+icon((['food','food','food','tool','book','bolt','tool','tool','tool','water','music','music','heat','tool','music','water'] as Icon[])[i]??'bag')+n+' × '+p.bag[i]+'<div class="row">'+([0,1,2,9,10,12,15].includes(i)?this.btn(i===9&&p.umbrella||i===12&&p.heat?'Kapat':i===10?'Dinle ve tüket':'Kullan',()=>g.use(i),undefined,'',i===15&&p.tea?'Bugün boş':''):'')+(i<3&&(p.met||p.dog)?this.btn('Köpeğe ver',()=>g.use(i,true)):'')+'</div></article>').join('')+'</div>',true);break
 case 'MINIGAME':
 html=`<section class="glass mini"><h2>${g.mini.type?items[g.mini.type]+' · 3 isabet gerekiyor':'Sokak Müziği'}</h2><p id="result"></p><button id="tap" aria-label="Ritmi yakala"><i style="width:${g.width*200}%"></i><b id="cursor">♪</b></button><small>Halka altın bölgeye girdiğinde dokun veya Boşluk tuşuna bas.</small></section>`;break
 case 'NIGHT_EVENT':
 html=panel('GECE KARARI',`<div class="nightArt">${icon(p.card?'moon':'heart')}<small>KÖPRÜ ALTI KAMPI · 22.00</small></div><h3>${nights[p.card][0]}</h3><p>${nights[p.card][1]}</p>${g.winter?`<p class="frostNote">Don uyarısı · ${g.winterNote}</p>`:""}<small>♥ Umut &nbsp; ♨ Sıcaklık &nbsp; ▤ Evrak &nbsp; ₺${sign(p.cash)}</small>`+this.actions(g.choices())+'<small>'+(p.dog?'Dostun eşyalarını koruyor.':'Yalnız uyursan %35 olasılıkla en fazla ₺35 kaybedersin.')+'</small>',true,false);break
 case 'DAY_SUMMARY':
 html=panel('Gün '+p.day+' · 23.00','<p id="summary"></p>'+this.book.journal(g,true)+stats.map((n,i)=>'<small>'+n+' · '+sign(p.stats[i])+'</small>').join('')+skills.map(([n],i)=>'<small>'+n+' +'+sign(p.xp[i]-p.base[i])+' deneyim</small>').join('')+primary('Sabaha uyan',()=>g.morning()),true,false);break
 case 'VICTORY':case 'GAME_OVER':{
 const story={
   room:'Anahtar ilk dönüşte takıldı. Sonra kapı açıldı. Paltomu astım. '+(p.dog?'Dostum pencerenin altına kıvrıldı. ':'')+'Yıllar sonra ilk kez bir formdaki adres satırını boş bırakmayacağım.',
   shop:'Kepengi ilk kez ben kaldırdım. Lale, yıllardır susan radyosunu getirdi. Öğleye doğru bütün sokak aynı şarkıyı dinliyordu.',
   kitchen:'Kapının önüne iki masa çıkardım. Biri ekmek getirdi, biri bir tencere çorba. Akşam olunca yarının menüsünü birlikte yazdık.'
 }
 const victory=s==='VICTORY'
 html=panel(victory?'Yeni Bir Hayat · '+g.paths.find(path=>path.id===g.ending)!.name:'Yolun sonu','<p>'+(victory?story[g.ending]:'Gün '+p.day+' · Umudun tükendi. Gece defterin ve yaşadıkların bir sonraki yolculuğa kalacak.')+'</p><p>Kalıcı başlangıç desteği · ₺'+Math.min(50,m.best*5)+(m.wins?' ve bir sıcak çorba':'')+'</p>'+(victory?'<small>Hikâyen tamamlandı. Aynı gün ve kalan kaynaklarınla devam edebilirsin. Umudun tükenirse oyun biter.</small>'+primary('Sonsuz modda devam et',()=>g.toggleEndless()):'')+primary('Yeniden başla',nav('ORIGIN_SELECT'))+this.btn('Ana menü',nav('MENU'),'home'),false,false);break}
 }
 this.app.innerHTML=html
 if(this.noticeEl?.nodeType===1)(s==='PLAYING'?this.app:document.body).append(this.noticeEl)
 if(s==='PLAYING')this.updateZoom()
 if(s==='SETTINGS'){
  const release=document.querySelector?.<HTMLMetaElement>('meta[name="game-release"]')
  if(release){
   const label=document.createElement('small')
   label.textContent='Sürüm · '+release.content
   this.app.querySelector('.panel')?.append(label)
  }
 }
 const reply=this.app.querySelector?.<HTMLElement>('.reply')
 if(reply)this.showReply(reply)
 if(s==='DAY_SUMMARY' && $('summary'))$('summary').textContent=p.summary
 if(!this.app.querySelector)return
 const find=(selector:string)=>this.app.querySelector<HTMLElement>(selector)
 const dialog=find('.panel')
 if(dialog&&reply){
   reply.id='dialogue-text'
   dialog.setAttribute('aria-describedby',reply.id)
 }
 if(dialog){
   const journal=this.book.page==='journal'
   const detail=journal&&this.book.selected>=0&&innerWidth<768
   const same=previous===this.app.className
   const target=detail?find('.taskBack'):journal?find('.taskList .gold'):s==='BUILDING_MODAL'?find('.answers button:enabled'):same&&focused?find('button[data-i="'+focused+'"]'):null
   const control=target||find('button:enabled')
   control?.focus({preventScroll:true})
   if(journal&&!detail){
     dialog.scrollTop=this.book.scroll
     if(this.book.scroll>0){dialog.tabIndex=-1;dialog.focus({preventScroll:true})}
   }
   else control?.scrollIntoView({block:'nearest'})
 }else if(s==='PLAYING'||s==='MENU'){
   const index=previous===this.app.className?focused:this.returnIndex
   const caller=index?find('button[data-i="'+index+'"]'):null
   ;(caller||this.app).focus({preventScroll:true})
   if(s!=='PLAYING'||this.returnIndex!==String(this.base))this.returnIndex=''
 }
 }
 trafficUntil=0
 traffic(name:string){
   const caption=$('traffic')
   if(!caption||!this.g.meta.mute)return
   caption.textContent=name==='driveRight'?'Araç →':'← Araç'
   this.trafficUntil=performance.now()+1300
 }
 update(){
 this.sync()
 if(this.line){
   const {node,text,start}=this.line
   const n=Math.ceil((performance.now()-start)*.03)
   if(n>=text.length)this.completeLine()
   else if(node.textContent?.length!==n)node.textContent=text.slice(0,n)
 }
 const g=this.g,p=g.p
 if(!p)return
 const notice=this.noticeEl||$('notice')
 const msg=g.noticeTime>0&&(g.state==='PLAYING'||(g.pixel&&g.notice.startsWith('3B')))?g.notice:''
 if(notice.textContent!==msg)notice.textContent=msg
 if(g.state==='MINIGAME'){
 const cur=$('cursor'),res=$('result')
 if(cur)cur.style.left=(g.cursor||0)*100+'%'
 if(res)res.textContent='İsabet '+g.mini.hits+' · Seri ×'+g.mini.combo+' · '+Math.ceil((g.mini.type?8:12)-g.mini.time)+' sn'
 }
 if(g.state!=='PLAYING')return
 if(g.waking&&(p.x!==0||g.walkingTo!==null||g.axis||!storageOK)){
   g.waking=false
   this.app.classList.remove('waking')
 }
 if(this.trafficUntil&&performance.now()>this.trafficUntil){$('traffic').textContent='';this.trafficUntil=0}
 if($('saveError').hidden!==storageOK)$('saveError').hidden=storageOK
 const key=g.zone+String(g.site)+String(p.searched[g.zone])
 if(this.actionKey!==key){
   this.actionKey=key
   this.handlers.length=this.base
   const box=$('actions'),actions=g.nearby()
   if(g.site==='door'){
     const firstMeeting=g.floristHere&&(!p.catDecision||g.breakfastReady)&&g.destination!==g.building
     actions[0][0]+=' · '+(firstMeeting?'Çiçekçi Lale':buildings[g.building])
   }
   if(box){
     box.innerHTML=this.actions(actions.slice(0,1),'round')
     if(this.returnIndex===String(this.base)){
       box.querySelector?.('button')?.focus({preventScroll:true})
       this.returnIndex=''
     }
   }
 }
 const put=(id:string,t:string)=>{const el=$(id);if(el&&el.textContent!==t)el.textContent=t}
 p.stats.forEach((v,i)=>{const n=Math.round(v),bar=$('m'+i) as HTMLMeterElement|null;if(!bar)return;if(bar.value!==n)bar.value=n;put('v'+i,String(n))})
 put('clock','Gün '+p.day+'  ·  '+clock(p.time)+'  ·  '+g.temp+' °C')
 const dial=$('dial'), minute=Math.floor(p.time)
 if(dial?.style?.setProperty&&dial.style.getPropertyValue('--minute')!==String(minute)){
   dial.style.setProperty('--minute',String(minute))
 }
 put('place',this.book.name(g.zone)+' · '+(g.zone+1)+'. blok'+(isStop(g.zone)?' · Durak':''))
 put('weather',weather[g.weather])
 put('savedAt',storageOK&&g.saved.seed?'✓ Kaydedildi':'')
 const ask=$('ask')
 if(ask){
   ask.hidden=g.walkingTo!==null
   const label=ask.querySelector?.('span')
   const person=g.helper
   const text=person?g.walkerName(person.id)+' ile konuş':'Birine yaklaş'
   if(label&&label.textContent!==text)label.textContent=text
   const button=ask.querySelector?.('button')
   if(button&&button.title!==text+' (H)')button.title=text+' (H)'
 }
 const walk=$('walk')
 if(walk){
   walk.hidden=g.walkingTo===null
   const title=walk.querySelector?.('span')
   if(title&&g.walkingTo!==null){
     const label=Math.ceil(Math.abs(g.walkingTo-p.x))+' m · Dur'
     if(title.textContent!==label)title.textContent=label
   }
 }
 const route=[g.route,g.deliveryRoute].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' • ')
 const winterHint=p.day===2&&p.time>=1020?'Kış geliyor · Hazırlıklar için günlüğe bak.':
   g.winter&&p.time>=1020&&p.time<1260?'Don uyarısı · Barınağa 21.00’den önce gir.':''
 const shelter=g.site==='door'&&g.building===0?'Barınağa gir · Son giriş 21.00':'21.00’den önce barınağa ulaş.'
 put('route',route||(p.firstNight&&p.time<1260?shelter:winterHint))
 put('cash','₺'+sign(p.cash))
 put('status',[p.sick?'Hasta':'',g.exposed&&g.weather?'Rüzgâr · '+g.feelsLike+'°C':'',p.stats[3]<25?'Üşüyorsun':'',Math.max(...p.wet)>45?'Islak':'',p.stats[0]>80?'Açsın':''].filter(Boolean).join(' · '))
 }
}
