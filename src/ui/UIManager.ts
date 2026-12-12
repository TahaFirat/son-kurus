import {Notebook} from './Notebook.js'
import {dialogue} from './Dialogue.js'
import {BLOCK_COUNT,isStop,clock,GameEngine,place,type Action,type State} from '../core/GameEngine.js'
import {buildings,gear,items,nights,origins,skills,stats,traits,weather} from '../data/GameContent.js'
import {storageOK,write} from '../core/SaveManager.js'
import type {Scene25D} from '../graphics/Scene25D.js'
const icons={
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
 play:'M7 4l13 8-13 8Z',arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7 7-7-7 7-7',
 home:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
 bag:'M8 6V4q4-3 8 0v2M5 21V10a7 5 0 0 1 14 0v11ZM8 21v-7h8v7M2 13v6m20 0v-6',
 pause:'M8 5v14M16 5v14',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 skill:'M12 22V9M8 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 18Q3 19 3 11q9 0 9 7ZM12 21q0-8 9-8 0 8-9 8Z',
 settings:'M3 6h6m5 0h7M3 12h12m4 0h2M3 18h2m4 0h12M9 4h4v4H9zM15 10h4v4h-4zM5 16h4v4H5z',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 food:'M4 3v6q3 5 6 0V3M7 3v18M19 21V3q-6 2-5 11h5',
 water:'M12 2Q-3 20 12 22 27 20 12 2ZM8 14q0 3 3 4',
 heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
 heat:'M12 3a3 3 0 0 0-3 3v8a5 5 0 1 0 6 0V6a3 3 0 0 0-3-3ZM12 10v8',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',coin:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M10 6v11q7 0 7-6M7 10l7-3m-7 6 7-3',
 moon:'M19 16A10 10 0 0 1 8 4a9 9 0 1 0 11 12Z',
 key:'M14 7a5 5 0 1 0-5 5L2 19v3h4v-3h3l4-8M10 7h.1',
 tool:'M15 3a6 6 0 0 0-6 8l-7 7 4 4 7-7a6 6 0 0 0 8-7l-4 4-5-5Z',
 music:'M9 17V6l12-3v12M9 17a3 3 0 1 0-6 0 3 3 0 1 0 6 0M21 15a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 close:'M5 5l14 14M5 19 19 5'
}
type Icon=keyof typeof icons
function icon(k:Icon){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
const $=(id:string)=>document.getElementById(id)!
const sign=(n:number)=>Math.round(n).toLocaleString('tr-TR')
export class UIManager{
 book=new Notebook()
 openPage(page:'map'|'journal'){
   this.book.page=page
   this.g.go('PAUSED')
 }
 g:GameEngine;app=$('app');last='';handlers:(()=>void)[]=[];keys=new Set<string>();stick=0;pointer=-1;pad=false;ask=false;actionKey='';base=0;scene?:Scene25D;audio?:unknown;noticeEl?:HTMLElement
 constructor(game:GameEngine,scene?:Scene25D,audio?:unknown,notice?:HTMLElement){
 this.g=game
 this.scene=scene
 this.audio=audio
 this.noticeEl=notice
 this.app.addEventListener('click',e=>{
 const btn=(e.target as Element).closest('button')
 if(btn&&!btn.disabled){game.sound('tap');this.handlers[Number(btn.dataset.i)]?.();this.sync()}
 })
 window.addEventListener('keydown',e=>{
 if(e.repeat || (e.code==='Space' && (e.target as Element)?.closest?.('button')))return
 this.keys.add(e.code)
 if(game.state==='PLAYING' && ['KeyM','KeyJ'].includes(e.code)){
   this.openPage(e.code==='KeyM'?'map':'journal')
   this.sync()
   return
 }
 if(game.state==='BUILDING_MODAL'){
   if(e.code==='Escape'&&['advice','delivery'].includes(game.panel)){
     this.talk('door')
     return
   }
   if(/^Digit[1-9]$/.test(e.code)){
     const choice=this.app.querySelectorAll<HTMLButtonElement>('.answers button')[Number(e.key)-1]
     choice?.click()
     return
   }
 }
 if(e.code==='Escape'){if(game.state==='PLAYING')game.go('PAUSED');else if(['PAUSED','BAG','SKILLS','BUILDING_MODAL'].includes(game.state))game.go('PLAYING')}
 if(e.code==='Space'||e.code==='KeyE'){
 e.preventDefault()
 if(game.state==='MINIGAME')game.tap()
 else if(game.state==='PLAYING')game.nearby()[0]?.[1]()
 else if(game.state==='MENU'){if(game.canContinue)game.resume();else game.start(0)}
 }
 this.sync()
 })
 window.addEventListener('keyup',e=>this.keys.delete(e.code))
 window.addEventListener('blur',()=>{this.keys.clear();this.release();if(game.state==='PLAYING')game.go('PAUSED')})
 this.app.addEventListener('pointerdown',e=>{
 const target=e.target as Element
 if(target.closest('#stick')){this.pointer=e.pointerId;$('stick').setPointerCapture(e.pointerId);this.drag(e)}
 if(target.closest('#tap')){e.preventDefault();game.tap()}
 })
 this.app.addEventListener('pointermove',e=>this.drag(e))
 for(const k of ['pointerup','pointercancel','lostpointercapture'])this.app.addEventListener(k,e=>{if((e as PointerEvent).pointerId===this.pointer)this.release()})
 this.sync()
 }
 release(){this.pointer=-1;this.stick=0;if($('thumb'))$('thumb').style.transform=''}
 drag(e:PointerEvent){
 if(e.pointerId!==this.pointer||!$('stick'))return
 const r=$('stick').getBoundingClientRect()
 this.stick=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.35)))
 $('thumb').style.transform='translateX('+this.stick*r.width*.3+'px)'
 }
 input(){
 const g=this.g,cp=navigator.getGamepads?.()[0],a=cp?.axes[0]||0
 const press=!!cp?.buttons[0]?.pressed
 if(press&&!this.pad){if(g.state==='PLAYING')g.nearby()[0]?.[1]();else if(g.state==='MINIGAME')g.tap()}
 this.pad=press
 const down=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b))
 g.axis=this.stick||down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(Math.abs(a)>.16?a:0)
 }
 btn(label:string,fn:()=>void,k?:Icon,cls='',reason=''){
 const i=this.handlers.push(fn)-1
 return `<button data-i="${i}" class="${cls}" ${reason?'disabled':''}>${k?icon(k):''}<span>${label}${reason?'<small>'+reason+'</small>':''}</span></button>`
 }
 actions(a:Action[],cls=''){return a.map(([n,f,r])=>this.btn(n,f,undefined,cls,r)).join('')}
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
   if(g.panel==='door'){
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
 this.book.observe(g)
 if(s!=='PAUSED')this.book.page=''
 if(this.last===key)return
 this.last=key;this.handlers=[];this.release()
 // Oyun durumu olmayan ekranlarda (menü/ayarlar) oyuncu verisi bulunmaz.
 if(!p&&!['MENU','ORIGIN_SELECT','STORIES','SETTINGS'].includes(s)){this.app.innerHTML='';return}
 const nav=(s:State)=>()=>g.go(s)
 const close=this.btn('Kapat',nav(['ORIGIN_SELECT','SETTINGS','STORIES'].includes(s)?'MENU':'PLAYING'),'close','square')
 const panel=(title:string,body:string,right=false,exit=true)=>`<section class="glass panel ${right?'drawer':''}"><header><h2>${title}</h2>${exit?close:''}</header>${body}</section>`
 const primary=(label:string,fn:()=>void)=>this.btn(label,fn,'arrow','gold')
 const goal=p?`<p>₺${sign(p.cash)} / 1.500 · Evrak ${sign(p.docs)}/100 · ${p.job?'Düzenli iş':g.level(0)===5?'Usta zanaatkâr':'Düzenli iş veya ustalık gerekli'}</p>`:''
 let html=''
 this.app.className=s.toLowerCase()
 switch(s){
 case 'MENU':
 html=`<div class="brand"><h1><span class="sr-only">SON KURUŞ</span><svg class="wordmark" viewBox="0 0 55 10" aria-hidden="true" shape-rendering="crispEdges"><path fill="#fff0ce" d="M1 0h4v2H2v1h3v4H0V5h3V4H0V1h1zM6 0h5v7H6zM8 2v3h1V2zM12 0h2v1h1v2h1V0h2v7h-2V6h-1V4h-1v3h-2z" fill-rule="evenodd"/><path fill="#ffbd62" fill-rule="evenodd" d="M21 0h2v3h1V1h1V0h2v2h-1v1h-1v1h1v1h1v2h-2V6h-1V5h-1v2h-2zM28 0h2v5h2V0h2v7h-6zM35 0h6v4h-1v1h1v2h-2V5h-2v2h-2zM37 2v1h2V2zM42 0h2v5h2V0h2v7h-6zM50 0h4v2h-3v1h3v4h-1v2h-3V8h1V7h-2V5h3V4h-3V1h1z"/></svg></h1><div class="subtitle">YENİ BİR BAŞLANGIÇ</div>
 <nav>${this.btn('Yeni Oyun',()=>{this.ask=g.canContinue;g.go('ORIGIN_SELECT')},'play','gold')}${this.btn('Sokakta Hayatta Kalma',()=>location.assign('./sokakta-hayatta-kalma.html'),'arrow')}${this.btn(g.canContinue?'Devam Et · Gün '+g.saved.day:'Devam Et',()=>g.resume(),'arrow','',g.canContinue?'':'Kayıt yok')}${this.btn('Hikâyeler ve Başarımlar',nav('STORIES'),'book')}${this.btn('Ses ve Grafik Kalitesi',nav('SETTINGS'),'settings')}</nav><small class="shortcut">BOŞLUK · ${g.canContinue?'Kayda dön':'Tamirci olarak başla'}</small></div><div class="corner">${this.sound()}</div>`;break
 case 'ORIGIN_SELECT':
 html=panel('Nereden başlıyorsun?',this.ask?'<p>Yeni bir yolculuk mevcut gün kaydının üzerine yazacak. Kalıcı kazanımların korunur.</p>'+primary('Karakter seçimine geç',()=>{this.ask=false;g.revision++})+this.btn('Kayda dön',()=>g.resume()):'<div class="grid">'+origins.map(([name,text],i)=>this.btn('<b>'+name+'</b><small>'+text+'</small>',()=>g.start(i),(['tool','music','home','bolt'] as Icon[])[i],'origin')).join('')+'</div>');break
 case 'STORIES':
 html=panel('Hikâyeler ve Başarımlar',`<p>En uzun yolculuk · ${m.best} gün<br>Anahtar teslimi · ${m.wins} kez<br>Sadık dost · ${m.dog?'Tanıştınız':'Henüz tanışmadınız'}</p><h3>Gece defteri · ${m.stories.filter(Boolean).length}/24</h3>`+nights.map(([name,text],i)=>m.stories[i]?'<details><summary>'+name+'</summary><p>'+text+'</p></details>':'').join(''));break
 case 'SETTINGS':
 html=panel('Ses ve Grafik Kalitesi',this.btn(m.mute?'Sesi aç':'Sesi kapat',()=>{m.mute=!m.mute;write('meta',m);g.revision++},'sound')+this.btn('Müzik · '+(m.music?'Açık':'Kapalı'),()=>{m.music=!m.music;write('meta',m);g.revision++},'music')+this.btn('Görünüm · '+(g.pixel?'Piksel sanatı':'3D'),()=>{g.pixel=!g.pixel;write('pixel',g.pixel);g.revision++},'settings')+'<h3>Grafik kalitesi</h3><div class="row">'+['Düşük','Orta','Yüksek'].map((n,i)=>this.btn(n,()=>{m.quality=i;write('meta',m);g.revision++},undefined,i===m.quality?'gold':'')).join('')+'</div>');break
 case 'PLAYING':
 if(!p){html='';break}
 html=`<aside class="glass stats">${stats.map((n,i)=>`<div style="--bar:${['#ffac60','#74d2fa','#ff8481','#ffc151','#81dbab'][i]}">${icon((['food','water','heart','heat','bolt'] as Icon[])[i])}<span>${n}</span><meter id="m${i}" max="100"></meter><b id="v${i}"></b></div>`).join('')}<small id="status"></small></aside>
 <aside class="corner"><div class="glass clock"><i class="dial"></i><strong id="clock"></strong><small id="weather"></small></div><div class="row"><div class="glass money">${icon('coin')}<b id="cash"></b></div>${this.btn('Çanta',nav('BAG'),'bag','square')}${this.btn('Yetenekler',nav('SKILLS'),'skill','square')}${this.btn('Mahalle haritası',()=>this.openPage('map'),'map','square')}${this.btn('Görev günlüğü',()=>this.openPage('journal'),'book','square')}${this.sound()}${this.btn('Duraklat',nav('PAUSED'),'pause','square')}</div></aside>
 <div id="route" role="status"></div><div id="prompt"></div><div id="stick"><i id="thumb"></i></div><div id="controls">A / D &nbsp; Hareket &nbsp; · &nbsp; E &nbsp; Etkileşim</div><div id="actions"></div>`;this.actionKey='';this.base=this.handlers.length;break
 case 'PAUSED':
 if(this.book.page==='map'){
   this.app.classList.add('atlas')
   html=panel('Mahalle haritası',this.book.map(g,(label,click,cls,reason)=>this.btn(label,click,undefined,cls,reason)))
   break
 }
 if(this.book.page==='journal'){
   this.app.classList.add('journal')
   html=panel('Görev günlüğü',this.book.journal(g)+'<h3>Bir oda kirala</h3>'+goal+primary('Haritada hedef seç',()=>this.openPage('map')))
   break
 }
 if(!p){html=panel('Mola',primary('Devam et',nav('PLAYING'))+this.btn('Ana menü',nav('MENU'),'home'));break}
 html=panel('Mola',goal+primary('Devam et',nav('PLAYING'))+this.btn('Kaydet ve ana menüye dön',()=>{g.save();g.go('MENU')},'home')+'<h3>Cadde rehberi</h3>'+Array.from({length:BLOCK_COUNT},(_,i)=>'<small>'+(g.zone===i?'◆ ':'')+(i+1)+' · '+buildings[place(i,p.seed)]+' · '+['Varil','Bank','Tamir'][i%3]+'</small>').join(''));break
 case 'BUILDING_MODAL':{
 const local=['door','advice','delivery'].includes(g.panel)
 const title=g.panel==='work'?'Tamir Tezgâhı':g.panel==='bench'?'Park Bankı':buildings[g.building]
 const info='<div class="ledger">'+clock(p.time)+' · ₺'+sign(p.cash)+' · '+sign(p.docs)+' evrak · '+p.rep+' itibar</div>'
 const extra=g.panel==='door'&&!g.building?'<small>'+g.shelter.map(i=>traits[i]).join(' · ')+'</small>':g.panel==='door'&&g.building===6?goal:''
 html=panel(title,info+extra+(local?this.conversation():'<div class="answers">'+this.actions(g.choices())+'</div>')+this.btn('Sokağa dön',nav('PLAYING'),'back','exit'),true)
 break}
 case 'SKILLS':
 html=panel('Yetenekler ve Yaşam Gelişimi',skills.map(([n,...list],i)=>`<article><b>${n} · ${g.level(i)}/5</b><small>${sign(p.xp[i])} / 100 deneyim</small><meter max="100" value="${p.xp[i]}"></meter>${list.map((a,k)=>'<small class="'+(k<g.level(i)?'done':'')+'">'+(k<g.level(i)?'✓ ':k+1+' · ')+a+'</small>').join('')}</article>`).join(''),true);break
 case 'BAG':
 html=panel('Çanta ve Kıyafet',goal+'<h3>Katmanlar</h3>'+gear.map((n,i)=>i===3&&!p.blanket?'':this.btn(n+' · %'+sign(p.wet[i])+' ıslak · '+(p.worn[i]?'Çıkar':'Giy'),()=>{p.worn[i]=!p.worn[i];g.revision++;g.save()})).join('')+'<h3>Taşıdıkların · '+g.weight.toLocaleString('tr-TR',{maximumFractionDigits:2})+' / '+g.capacity+' kg</h3><small>'+(g.weight>g.capacity?'Fazla yük yürüyüşünü yavaşlatıyor. ':'')+'Dayanıklılık · '+sign(p.stats[4])+'/100</small><div class="slots">'+items.map((n,i)=>!p.bag[i]?'':'<article>'+icon((['food','food','food','tool','book','bolt','tool','tool','tool','water','music','music','heat','tool','music','water'] as Icon[])[i]??'bag')+n+' × '+p.bag[i]+'<div class="row">'+([0,1,2,9,10,12,15].includes(i)?this.btn(i===9&&p.umbrella||i===12&&p.heat?'Kapat':i===10?'Dinle ve tüket':'Kullan',()=>g.use(i),undefined,'',i===15&&p.tea?'Bugün boş':''):'')+(i<3&&(p.met||p.dog)?this.btn('Köpeğe ver',()=>g.use(i,true)):'')+'</div></article>').join('')+'</div>',true);break
 case 'MINIGAME':
 html=`<section class="glass mini"><h2>${g.mini.type?items[g.mini.type]+' · 3 isabet gerekiyor':'Sokak Müziği'}</h2><p id="result"></p><button id="tap"><i style="width:${g.width*200}%"></i><b id="cursor">♪</b></button><small>Halka altın bölgeye girdiğinde dokun veya Boşluk tuşuna bas.</small></section>`;break
 case 'NIGHT_EVENT':
 html=panel('GECE KARARI',`<div class="nightArt">${icon(p.card?'moon':'heart')}<small>KÖPRÜ ALTI KAMPI · 22.00</small></div><h3>${nights[p.card][0]}</h3><p>${nights[p.card][1]}</p><small>♥ Umut &nbsp; ♨ Sıcaklık &nbsp; ▤ Evrak &nbsp; ₺${sign(p.cash)}</small>`+this.actions(g.choices())+'<small>'+(p.dog?'Dostun eşyalarını koruyor.':'Yalnız uyursan %35 olasılıkla en fazla ₺35 kaybedersin.')+'</small>',true,false);break
 case 'DAY_SUMMARY':
 html=panel('Gün '+p.day+' · 23.00','<p id="summary"></p>'+this.book.journal(g,true)+stats.map((n,i)=>'<small>'+n+' · '+sign(p.stats[i])+'</small>').join('')+skills.map(([n],i)=>'<small>'+n+' +'+sign(p.xp[i]-p.base[i])+' deneyim</small>').join('')+primary('Sabaha uyan',()=>g.morning()),true,false);break
 case 'VICTORY':case 'GAME_OVER':
 html=panel(s==='VICTORY'?'Yeni bir hayat':'Yolun sonu','<p>'+(s==='VICTORY'?'Anahtar ilk dönüşte takıldı. Sonra kapı açıldı. Paltomu astım. '+(p.dog?'Dostum pencerenin altına kıvrıldı. ':'')+'Yıllar sonra ilk kez bir formdaki adres satırını boş bırakmayacağım.':'Gün '+p.day+' · Umudun tükendi. Gece defterin ve yaşadıkların bir sonraki yolculuğa kalacak.')+'</p><p>Kalıcı başlangıç desteği · ₺'+Math.min(50,m.best*5)+(m.wins?' ve bir sıcak çorba':'')+'</p>'+primary('Yeniden başla',nav('ORIGIN_SELECT'))+this.btn('Ana menü',nav('MENU'),'home'),false,false);break
 }
 this.app.innerHTML=html
 if(s==='DAY_SUMMARY' && $('summary'))$('summary').textContent=p.summary
 if(s==='BUILDING_MODAL')this.app.querySelector?.<HTMLButtonElement>('.answers button:enabled')?.focus({preventScroll:true})
 }
 update(){
 this.sync()
 const g=this.g,p=g.p
 if(!p)return
 const notice=this.noticeEl||$('notice'),msg=g.state==='SETTINGS'&&g.noticeTime>0&&g.notice.startsWith('3D')?g.notice:g.state!=='PLAYING'?'':!storageOK?'Tarayıcı kayda izin vermedi.':g.noticeTime>0?g.notice:''
 if(notice.textContent!==msg)notice.textContent=msg
 if(g.state==='MINIGAME'){
 const cur=$('cursor'),res=$('result')
 if(cur)cur.style.left=(g.cursor||0)*100+'%'
 if(res)res.textContent='İsabet '+g.mini.hits+' · Seri ×'+g.mini.combo+' · '+Math.ceil((g.mini.type?8:12)-g.mini.time)+' sn'
 }
 if(g.state!=='PLAYING')return
 const key=g.zone+String(g.site)+String(p.searched[g.zone])+String(!!g.weather&&p.time<1300)
 if(this.actionKey!==key){this.actionKey=key;this.handlers.length=this.base;const box=$('actions');if(box)box.innerHTML=this.actions(g.nearby(),'round')}
 const prompt=$('prompt')
 if(prompt){
 prompt.hidden=String(g.site)!=='door'
 const label=g.destination===g.building?'◆ Teslim et':'◆ Konuş'
 if(!prompt.hidden && prompt.textContent!==label)prompt.textContent=label
 }
 const put=(id:string,t:string)=>{const el=$(id);if(el&&el.textContent!==t)el.textContent=t}
 p.stats.forEach((v,i)=>{const n=Math.round(v),bar=$('m'+i) as HTMLMeterElement|null;if(!bar)return;if(bar.value!==n)bar.value=n;put('v'+i,String(n))})
 put('clock','GÜN '+p.day+'  •  '+clock(p.time)+'  •  '+g.temp+'°C')
 put('weather',weather[g.weather]+' · '+this.book.name(g.zone)+' · '+(g.zone+1)+'. blok'+(isStop(g.zone)?' · Durak':''))
 put('route',[g.route,g.deliveryRoute].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' • '))
 put('cash','₺'+sign(p.cash))
 put('status',[p.sick?'Hasta':'',g.exposed&&g.weather?'Rüzgâr · '+g.feelsLike+'°C':'',p.stats[3]<25?'Üşüyorsun':'',Math.max(...p.wet)>45?'Islak':'',p.stats[0]>80?'Açsın':''].filter(Boolean).join(' · '))
 }
}
