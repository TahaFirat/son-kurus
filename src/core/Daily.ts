import type {GameEngine} from './GameEngine.js'

// Persist stable task numbers, not localized text. Progress belongs to the calendar day.
const tasks=[
  ['Balık tut',1,'Haritadan İskele’ye git. Tuttuğun balığı satabilirsin.','Balıkçı sana yeni bir misina ayırdı.','Sarma alanı genişler'],
  ['Yiyecek paylaş',1,'Bir yayayla konuş ve çantandan yiyecek ver.','Komşular kahvaltını hazırladı.','−30 açlık'],
  ['Çöp kutusu incele',2,'İki farklı blokta çöp kutusunun yanında F’ye bas.','Depo bulduklarını satın aldı.','+₺55'],
  ['Doğru para üstü ver',2,'Seyyar tezgâhta iki hesabı doğru yap. Gerekirse diğer mahallede dene.','Tezgâh sahibi seni iş ofisine önerdi.','Vardiya ücretine +₺80'],
  ['Dosya işle',2,'Kütüphanede iki dosya işle veya en az bir dosyayla evrakını 100’e tamamla.','Arşiv sorumlusu işlemini hızlandırdı.','+10 evrak veya evrak tamsa +₺40'],
  ['Vardiya tamamla',1,'İş ofisinde yevmiye al veya vardiyaya çık.','Ustabaşı primini gönderdi.','+₺85'],
  ['Ev siparişi teslim et',1,'Evde günlük siparişlerden birini tamamla.','Komşular işini beğendi.','Ev siparişine +₺100'],
  ['Müşteriye hizmet et',2,'Dükkânlarında toplam iki sipariş teslim et.','İki müşteri arkadaşlarını da getirdi.','Her satışa +₺25'],
  ['Balık tut',2,'İskele’de aynı gün iki balık yakala.','Balıkçılar payını gönderdi.','+₺95'],
  ['Yiyecek paylaş',2,'İki farklı yayaya yiyecek ver.','Terzi montunun astarını onardı.','120 dakika sıcaklık koruması']
] as const

const events=[
  ['Boş ağlar','Rıza’nın ağı yırtıldı. Akşam sofrasına balık mı getireceksin, kendi erzağını mı paylaşacaksın?',1,2],
  ['Kapanış telaşı','Depo son kamyonu bekliyor. Tezgâhta da kasaya bakacak kimse yok.',3,4],
  ['Burs başvuruları','Kütüphanede dosyalar birikti. Öğrencilerin bir kısmı öğle yemeği de yiyemedi.',5,2],
  ['Vapur iptali','Yolcular iskelede kaldı. Simitçinin kuyruğu uzuyor, balıkçılar kıyıdan avlanıyor.',4,9],
  ['Çatı akıyor','Barınağa malzeme gerekiyor. Depoda çalışabilir ya da kullanılabilir parçalar toplayabilirsin.',6,3],
  ['İki kişilik sofra','Nermin iki yeni misafir bekliyor. Çantandan mı vereceksin, kıyıda mı avlanacaksın?',10,1],
  ['Pazar hazırlığı','Esnafın yarına yetiştirmesi gereken işleri var. Tezgâhı mı, evrakları mı üstlenirsin?',4,5],
  ['Kıyı temizliği','Rüzgâr kıyıya atık taşıdı. Geri dönüşüme yardım et ya da ekibe yiyecek götür.',3,2],
  ['Lokantanın ilk günü','Mahalle lokantası açılıyor. Mutfak balık, salon çalışan bekliyor.',9,6],
  ['Kayıp defter','Arşivin taşınma günü. Dosyaları düzenle ya da kutu bulmak için sokağa çık.',5,3],
  ['Gece nöbeti','Nöbetçiler acıktı. Onlara yiyecek verebilir veya simitçinin yükünü hafifletebilirsin.',10,4],
  ['İlk siparişler','İskeledeki kooperatif ilk teslimatına hazırlanıyor. Ava mı çıkarsın, işin başına mı geçersin?',1,6]
] as const

export function dailyEvent(g:GameEngine,day=g.p.day){
  const index=(g.p.seed+day-1)%events.length
  const [title,story,left,right]=events[index]
  const chosen=g.p.promiseId
  if(index%4===1&&(chosen?chosen===8||chosen===4&&g.ownedBusinesses:g.ownedBusinesses))
    return {title,story:['Komşu dükkân erken kapandı.','Akşam sofrasına para topluyoruz.','Lokantanın ilk masrafı çıktı.'][Math.floor(index/4)]+' Müşterileri sen mi ağırlarsın, tezgâha mı destek olursun?',ids:[8,4]}
  if(index%4===2&&(chosen?chosen===7||chosen===2&&g.hasHome:g.hasHome))
    return {title,story:['Öğrenciler için','Pazar ekibi için','Nöbetçiler için'][Math.floor(index/4)]+' paket hazırlanıyor. Evden sipariş mi alırsın, sokakta yiyecek mi dağıtırsın?',ids:[7,2]}
  if((left===5||right===5)&&g.p.docs>=100&&!g.p.fileRound&&chosen!==5)
    return {title,story:'Evrakların tam. Mahallenin bugün geri dönüşüm ve tezgâh işlerine desteği gerekiyor.',ids:[3,4]}
  return {title,story,ids:[left,right]}
}
export function dailyTask(g:GameEngine,id=g.p.promiseId){
  const p=g.p
  if(!Number.isInteger(id)||id<1||id>tasks.length)return
  const [name,goal,hint,news,benefit]=tasks[id-1]
  const value=[p.caughtToday,p.shared.filter(Boolean).length,p.searched.filter(Boolean).length,p.changeToday,
    p.fileRound&&p.docs===100?2:p.fileRound,+p.shift,+(p.orderDay===p.day),p.sales.reduce((a,b)=>a+b,0),p.caughtToday,p.shared.filter(Boolean).length][id-1]
  return {name,goal,hint,news,benefit,done:value>=goal,progress:Math.min(value,goal)+'/'+goal}
}
export function settleDay(g:GameEngine){
  const p=g.p,t=dailyTask(g)
  p.previousTask=t?.done?p.promiseId:-p.promiseId
  p.promiseId=p.caughtToday=p.changeToday=0
  if(t)p.goodwill=Math.max(0,p.goodwill+(t.done?1:-1))
}
export function applyMorning(g:GameEngine){
  const p=g.p
  if(p.previousTask<0){g.stat(2,-4);return}
  if(!p.previousTask)return
  if(p.goodwill>0&&p.goodwill%3===0)p.rep++
  switch(p.previousTask){
    case 2:g.stat(0,-30);break
    case 3:g.money(55);break
    case 5:if(p.docs===100)g.money(40);else p.docs=Math.min(100,p.docs+10);break
    case 6:g.money(85);break
    case 9:g.money(95);break
    case 10:p.warmBuff=Math.min(180,p.warmBuff+120);break
  }
}
export function morningNews(g:GameEngine){
  const p=g.p,t=dailyTask(g,Math.abs(p.previousTask))
  if(!t)return ''
  return p.previousTask<0?t.name+' görevi yarım kaldı. −4 umut.':
    t.news+' '+t.benefit+(p.goodwill%3===0?' · +1 itibar':'')
}
