import type { GameEngine } from './GameEngine.js'
import { BLOCK_COUNT } from '../data/StreetLayout.js'
import { furnishings, housingTiers } from '../data/GameContent.js'

function settle(g:GameEngine){
  const p=g.p,project=g.project
  const stages=[
    ['İlk siparişini teslim et',p.orders>0,'room','Evden ilk işini yap. Masan olmasa da sipariş alabilirsin.'],
    ['Yün yatak al',g.furnished(0),'goods','₺120 · Güne dinç başla.'],
    ['Çalışma masası al',g.furnished(1),'goods','₺220 · Her siparişten ₺100 daha kazan.'],
    ['İlk işletmeni aç',g.ownedBusinesses>0,'biz','₺1.200’den başlayan sermayeyle işini kur. Kâr her sabah bankana geçer.'],
    ['İlk çalışanını al',p.staff.some(Boolean),'biz','₺120 · Bir sokak dostunu işe al ve işletmenin kârını %22 artır.'],
    ['İşletmeni büyüt',p.businesses.some(n=>n>=2),'biz','İşletmelerinden birini ikinci seviyeye yükselt.'],
    ['Odanı tamamla',furnishings.every((_,i)=>g.furnished(i)),'goods','Kalan eşyaları al. Her biri odana yeni bir özellik katar.'],
    ['İkinci işini kur',g.ownedBusinesses>=2,'biz','Yeni bir sektöre gir. Siparişler ve vardiyalar sermaye kazandırır.'],
    ['Ustalığa ulaş',p.businesses.some(n=>n===3),'biz','Bir işletmeni üçüncü seviyeye çıkar.'],
    ['Boğaz’a taşın',p.housing===3,'biz','₺15.000 biriktir. Yeni evine eşyalarınla birlikte taşın.'],
    [project.name,false,'biz','Mahalle projesi '+(p.projects+1)+' · '+p.orders+'/'+project.orders+' sipariş ve ₺'+project.cost+' destek.']
  ] as const
  const index=stages.findIndex(s=>!s[1]),[title,,action,detail]=stages[index]
  return {steps:stages.map(([label,done])=>({label,done})),chapter:index+1,shop:6,zone:p.homeZone,place:'Evim',action,title,detail,
    metres:Math.ceil(Math.abs(p.homeZone*12-p.x)),here:g.zone===p.homeZone&&g.site==='door'}
}

const places=['Barınak','Kütüphane','Fırın','Depo','Klinik','İş ofisi','Emlakçı']

// Mevcut kayıt da aynı aşamaları kullanır. Evrak ve para harcandığında hedef yeniden hesaplanır.
export function homeJourney(g:GameEngine){
  if(g.hasHome)return settle(g)
  const p=g.p, hygiene=p.stats[1], qualified=p.job||g.level(0)===5
  const entry=25-g.jobDiscount, hire=75-g.jobDiscount
  const experience=qualified||p.shift||p.rep>0
  const steps=[
    {label:'İlk geceyi geçir',done:!p.firstNight},
    {label:'Yevmiye al veya 1 itibar kazan',done:experience},
    {label:'Düzenli işe gir veya zanaatta ustalaş',done:qualified},
    {label:'Evraklarını tamamla',done:p.docs>=100},
    {label:'₺1.500 nakit biriktir',done:p.cash>=1500},
    {label:'Emlakçıdan anahtarı al',done:p.completed}
  ]
  const chapter=steps.findIndex(s=>!s.done)+1||steps.length
  function goal(shop:number,action:string,title:string,detail:string){
    let zone=-1,dist=Infinity
    for(let i=0;i<BLOCK_COUNT;i++){
      const d=Math.abs(i*12-p.x)
      if(d<dist&&g.shopAt(i)===shop){zone=i;dist=d}
    }
    return {steps,chapter,shop,zone,place:places[shop],action,title,detail,metres:Math.ceil(dist),
      here:g.site==='door'&&g.building===shop}
  }
  const wash=()=>goal(4,'Umumi lavaboda','Klinikte yıkan','Lavabo ücretsiz. Temiz kıyafetle başvurunu yapabilirsin.')
  const study=(need:number)=>hygiene<35?wash():goal(1,p.fileRound<3?'Evrak masası':'Ders çalış',
    'Evrak topla · '+Math.floor(p.docs)+'/'+need,'Kütüphanede dosyaları eşleştir veya ders çalış. Bugünkü hedefin '+need+' evrak.')
  const night=()=>{
    if(p.housing===1||p.housing===2){
      const homeName=housingTiers[p.housing].name
      return goal(6,'Evine dön',homeName+' hazır','Saat 18.00’den sonra Emlak Ofisi’nden ya da 22.00’de '+homeName.toLocaleLowerCase('tr-TR')+'na dönüp güvenle uyuyabilirsin.')
    }
    if(p.time>=1260||g.shelterFull||(p.dog&&!g.shelter.includes(0))){
      if(hygiene<30)return wash()
      return goal(4,p.time<1200?'Akşamı bekle':'Acil bekleme','Klinikte gecele','Barınağa giremiyorsun. Saat 20.00’den sonra acil bekleme salonu ücretsiz.')
    }
    if(p.time<1020)return goal(0,'Akşamı bekle','Barınakta dinlen','Bugünkü vardiyan bitti. İçeride akşama kadar dinlen, sonra bir yatak iste.')
    if(g.shelter.includes(2)&&hygiene<40)return wash()
    return goal(0,'Gecele ve çorba','Barınakta gecele','Saat 21.00’den önce Nermin’den yatak iste. Çorba ve sıcak bir gece yarına güç verir.')
  }
  if(p.firstNight)return night()
  if(qualified&&p.docs>=100&&p.cash>=1500)return goal(6,'Anahtarı teslim','Anahtarını al','₺1.500 ödeyip kendi odana taşın. Sırada evini döşemek ve işini kurmak var.')
  if(p.time>=1110)return night()
  if((p.health==='flu'||p.health==='hypothermia')&&(p.cash>=20||p.rep>=2))
    return goal(4,p.cash>=20?'Tedavi ol':'Acil dayanışma','Klinikte tedavi ol','Çalışmadan önce iyileşmen gerekiyor.')
  if(!experience&&p.docs<entry)return study(entry)
  if(!qualified&&experience){
    if(p.docs<hire)return study(hire)
    if(hygiene<60)return wash()
    return goal(5,'Düzenli işe','İşe başvur','İş ofisinde düzenli işe başvur. Sonraki vardiyalar en az ₺420 kazandırır.')
  }
  if(qualified&&p.docs<100)return study(100)
  if(qualified&&p.cash+p.bank>=1500)return goal(5,'Bankadan','Bankadan para çek','Anahtar için ₺1.500 nakit gerekiyor. Eksik miktar ₺'+(1500-p.cash)+'.')
  if(p.shift||p.time>=1080)return night()
  if(p.stats[4]<30)return goal(0,'Kısa mola','Gücünü topla','Vardiyaya başlamak için 30 dayanıklılık gerekiyor.')
  if(hygiene<45)return wash()
  return goal(5,p.job?'Vardiya':'Yevmiye',p.job?'Vardiyaya gir':'Yevmiye al',
    'Saat 18.00’den önce işe başla. Dört saat çalışıp ₺'+g.wage+' ve 1 itibar kazan. Günde bir vardiya yapabilirsin.')
}
