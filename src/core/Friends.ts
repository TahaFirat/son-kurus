import type {GameEngine} from './GameEngine.js'
import {WALKER_COUNT} from '../graphics/Traffic.js'

// Stable walker IDs survive the street being rebuilt each morning.
export const newFriends=()=>Array.from({length:WALKER_COUNT},()=>({
  kind:0,day:0,due:0,trust:0,stage:'new',introducedBy:-1,extra:false
}))
type Friend=ReturnType<typeof newFriends>[number]
const stories=[
  {memory:'Pazar filem koptuğunda portakalları kurtardın.',label:'Pazar filesi',gift:'Pazardan iki ekmek getirdim.',item:1,count:2},
  {memory:'Sayende son vapura yetiştim.',label:'Son vapur',gift:'Bugün yol paran benden. Al, ₺30.',cash:30},
  {memory:'Kedinin mama kabını birlikte doldurmuştuk.',label:'Sokak kedisi',gift:'Esnaf senin için iki sıcak çorba ayırdı.',item:2,count:2},
  {memory:'O yırtık afişi birlikte astık. Konser doldu!',label:'Konser afişi',gift:'Organizatör sana da ₺60 ayırdı.',cash:60},
  {memory:'Gece vardiyasından çıktığımda kahvaltı bulmama yardım ettin.',label:'Vardiya çıkışı',gift:'Ustabaşım seni tanımak istedi. Sana kefil oldum.',rep:2},
  {memory:'Açken simidini benimle paylaştın.',label:'Paylaşılan simit',gift:'İlk maaşımı aldım. Bu kez kahvaltın benden.',item:0,count:2},
  {memory:'O gün bana ekmeğini verdin.',label:'Paylaşılan ekmek',gift:'Fırında işe girdim. İki ekmek de sana ayırdım.',item:1,count:2},
  {memory:'Üşüdüğüm gün çorbanı paylaştın.',label:'Paylaşılan çorba',gift:'Bugün tencereyi ben kaynattım. İki kâse getirdim.',item:2,count:2},
  {memory:'Yağmurda dağılan kitap kolimi birlikte kurtardık.',label:'Sahaf kolisi',gift:'Sana sahaftan bulduğum ₺45 telif payını ayırdım.',cash:45},
  {memory:'Rüzgârda ters dönen şemsiyemi düzeltmiştin.',label:'Kırık şemsiye',gift:'Evden iki taze ekmek sardım, afiyet olsun.',item:1,count:2},
  {memory:'Kartım yetmediğinde yetişip beni sınava yetiştirdin.',label:'Tükenen akbil',gift:'Bursum yattı, yol harçlığın benden: ₺35.',cash:35},
  {memory:'Tezgâhın koru sönerken yetişip ateşi kurtardın.',label:'Sönen mangal',gift:'Ustalar seni konuştu, mahallede adın yürüdü.',rep:2}
]
const passedBy:Record<number,string>={
  1:'Filem koptuğunda yanımdan geçmiştin. O gün portakalların yarısı yola gitti.',
  2:'İskeleyi sormuştum, duramamıştın. O gece son vapuru kaçırdım.',
  3:'Kediye mama ararken karşılaşmıştık. Sen gidince bakkal yardım etti.',
  4:'Afişi tek başıma asmak zor oldu. O gün acelen vardı galiba.',
  5:'Fırını sormuştum, hatırladın mı? O sabah işe aç gittim.',
  9:'Kitap kolisi dağılınca tek başıma toplamak zorunda kaldım, iki cilt ıslandı.',
  10:'Rüzgârda şemsiyem kırılınca durağa kadar sırılsıklam yürüdüm.',
  11:'Otobüsü kaçırdım ama bir sonraki seferle yetişmeye çalıştım.',
  12:'Koru tek başıma yeniden yakana kadar tezgâh yarım saat bekledi.'
}
const extraThanks:Record<number,string>={
  1:'Fileye taktığın tel hâlâ sapasağlam.',
  2:'Verdiğin parayla vapura bindim. Son anda yetiştim!',
  3:'Verdiğin parayla aldığımız mamayı Tekir çok sevdi.',
  4:'Bantladığın afiş hâlâ duvarda. Konser doldu!',
  5:'Vardiyadan çıktığımda son simidini bana vermiştin.',
  9:'Bantladığın kitap kolisi tek damla su almadan dükkâna ulaştı.',
  10:'Telle bağladığın şemsiye fırtınada bile sapasağlam durdu.',
  11:'Tamamladığın bilet sayesinde sınava tam vaktinde girdim.',
  12:'Verdiğin kartonla mangal bir dakikada harlandı, akşam iyi satış yaptım.'
}
function memory(m:Friend){return m.extra?(extraThanks[m.kind]??stories[m.kind-1].memory):stories[m.kind-1].memory}
export function validFriends(list:Friend[],day:number){
  const integer=(n:number,low:number,high:number)=>Number.isSafeInteger(n)&&n>=low&&n<=high
  const encounterKind=(k:number)=>integer(k,1,5)||integer(k,9,stories.length)
  return list.length===WALKER_COUNT&&list.every((m,id)=>
    integer(m.trust,-2,5)&&integer(m.introducedBy,-1,WALKER_COUNT-1)&&m.introducedBy!==id&&
    (m.stage==='new'?m.kind===0&&m.day===0&&m.due===0:
      (m.extra||m.stage==='declined'?encounterKind(m.kind):integer(m.kind,1,stories.length))&&integer(m.day,1,day)&&
      (['waiting','relay'].includes(m.stage)?integer(m.due,m.day+2,day+4):
       ['accepted','passed','declined'].includes(m.stage)&&m.due===0)))
}
export function remember(g:GameEngine,id:number,kind:number,points:number){
  const p=g.p,m=p.friends[id]
  m.trust=Math.max(-2,Math.min(5,m.trust+points))
  // A second encounter must not postpone or erase an outstanding visit.
  if(m.due)return
  m.day=p.day;m.kind=kind;m.extra=points>1
  m.stage=points<0?'declined':'waiting'
  if(points>0)m.due=p.day+2+(points>1?0:(p.seed+id+kind)%3)
}
export function nextVisit(g:GameEngine){
  const p=g.p
  if(p.ended||p.lastVisit===p.day)return
  let source=-1
  p.friends.forEach((m,i)=>{
    if(m.due&&m.due<=p.day&&(source<0||m.due<p.friends[source].due))source=i
  })
  if(source<0)return
  const m=p.friends[source]
  const id=m.stage==='relay'?(source+1+p.seed%(WALKER_COUNT-1))%WALKER_COUNT:source
  return {source,id}
}
export function recall(g:GameEngine,id:number){
  const m=g.p.friends[id],story=stories[m.kind-1]
  if(m.stage==='declined')return passedBy[m.kind]??''
  if(m.introducedBy>=0&&!m.due)return g.walkerName(m.introducedBy)+' aracılığıyla bana yardım etmiştin. Seni unutmadım.'
  if(!story)return ''
  return memory(m)+(m.stage==='passed'?' Payını başkasına bıraktığını da unutmadım.':' Seni görmek güzel.')
}
export function visitStory(g:GameEngine,source:number){
  const m=g.p.friends[source],story=stories[m.kind-1],relay=m.stage==='relay'
  const days=g.p.day-m.day
  const reply=relay?g.walkerName(source)+' bana senin payını getirdi. O gün cebimde bir kuruş yoktu. Şimdi mahallede seni herkes tanısın istiyorum.':
    memory(m)+' '+story.gift
  const benefit=relay?'+2 itibar · +6 umut':story.cash?'₺'+story.cash:story.rep?'+2 itibar':['2 simit','2 ekmek','2 çorba'][story.item!]
  return {reply,benefit,relay,days,label:story.label}
}
export function resolveVisit(g:GameEngine,source:number,id:number,pass:boolean){
  const p=g.p,m=p.friends[source],story=stories[m.kind-1],relay=m.stage==='relay'
  if(relay){
    p.friends[id].introducedBy=source
    p.friends[id].trust=Math.min(5,p.friends[id].trust+1)
    p.rep+=2;g.stat(2,6)
    m.stage='passed';m.due=0
  }else if(pass){
    m.stage='relay';m.due=p.day+2
  }else{
    if(story.cash)g.money(story.cash)
    if(story.rep)p.rep+=story.rep
    if(story.item!==undefined)p.bag[story.item]+=story.count
    m.stage='accepted';m.due=0
  }
  p.lastVisit=p.day
}
export function friendNotes(g:GameEngine){
  return g.p.friends.flatMap((m,id)=>{
    if(!m.kind&&m.introducedBy<0)return []
    const status=m.stage==='declined'?'Yoluna devam ettin':m.stage==='relay'?'Payını birine ulaştıracak':
      m.stage==='passed'?'Payın sahibine ulaştı':m.stage==='accepted'?'Sana yardım etti':m.due<=g.p.day?'Seni arıyor':'Yardımını hatırlıyor'
    const link=m.introducedBy>=0?g.walkerName(m.introducedBy)+' sayesinde tanıştınız':''
    const note=m.kind?'Gün '+m.day+' · '+stories[m.kind-1].label+' · '+status:''
    return [g.walkerName(id)+' · Güven '+m.trust+' · '+[note,link].filter(Boolean).join(' · ')]
  })
}
