import type { Walker } from '../graphics/Traffic.js'
import type { GameEngine } from './GameEngine.js'
import {nextVisit} from './Friends.js'
import {STREET_END} from '../data/StreetLayout.js'

export const encounters=[
  {title:'Dağılan pazar filesi',call:'Eyvah, portakallar!',story:'Filenin sapı koptu. Portakallar kaldırımdan yola doğru yuvarlanıyor.',
   help:'Toplamaya yardım et',minutes:5,extra:'Telle sapı onar',item:8,reply:'Hepsi tamam, sağ ol!'},
  {title:'Son vapur telaşı',call:'İskele ne tarafta?',story:'Yanlış durakta inen bir yolcu iskeleye nasıl ulaşacağını soruyor. Telefonunun şarjı bitmiş.',
   help:'Haritada yolu göster',minutes:3,extra:'Yol parasını karşıla',item:-1,reply:'Yetişeceğim, sağ ol!'},
  {title:'Aç kalan sokak kedisi',call:'Biraz yiyecek var mı?',story:'Bir esnaf, dükkân önünde bekleyen kedinin mama kabını boş bulmuş. Yakında açık bir dükkân arıyor.',
   help:'Esnaftan mama bul',minutes:8,extra:'Mama için katkı yap',item:-1,reply:'Kabı doldurduk!'},
  {title:'Yırtılan afiş',call:'Şuradan tutar mısın?',story:'Mahalle konserinin son afişi rüzgârda yırtılmış. Bir köşesini tutarsan yeniden asılabilir.',
   help:'Afişi birlikte as',minutes:6,extra:'Yırtığı bantla onar',item:7,reply:'Konserde görüşürüz!'},
  {title:'Boş beslenme çantası',call:'Fırın açık mı?',story:'Gece vardiyasından çıkan bir işçi kahvaltı edecek bir yer arıyor.',
   help:'Birlikte fırın ara',minutes:7,extra:'Simitini paylaş',item:0,reply:'Günümü güzelleştirdin!'},
  {title:'Dökülen kitap kolisi',call:'Kitaplar ıslanacak!',story:'Bir sahafın koli tabanı yağmurda açılmış. Eski romanlar kaldırıma saçılıyor.',
   help:'Kitapları kutula',minutes:6,extra:'Bantla koliyi sağlamlaştır',item:7,reply:'Hepsini kurtardık, sağ ol!'},
  {title:'Kırık şemsiye teli',call:'Rüzgâr ters çevirdi!',story:'Yaşlı bir komşunun şemsiyesi rüzgârda bükülmüş, yürümekte zorlanıyor.',
   help:'Durağa kadar eşlik et',minutes:5,extra:'Telle iskeleti bağla',item:8,reply:'Ellerin dert görmesin!'},
  {title:'Tükenen akbil',call:'Bakiye yetmedi!',story:'Genç bir öğrenci otobüse binecek ama kartında sadece birkaç lira eksik kalmış.',
   help:'Yürüyüş kestirmesini tarif et',minutes:4,extra:'Yol ücretini tamamla',item:-1,reply:'Sınava yetişeceğim, çok sağ ol!'},
  {title:'Sönen mangal',call:'Kor söndü!',story:'Kestaneci tezgâhının altında çıra bitmiş, müşteriler sırada bekliyor.',
   help:'Rüzgâra siper ol',minutes:5,extra:'Kartonunla ateşi harla',item:19,reply:'Alev yeniden canlandı, var ol!'}
]

const chats=[
  ['Vapur kalktı mı?', 'Beş dakikaya kalkar.'],
  ['Akşama maç var mı?', 'Kahvede buluşuruz!'],
  ['Bugün pazar nerede?', 'Yokuşun hemen başında.'],
  ['Tekir yine kayıp mı?', 'Fırında uyuyor!'],
  ['Siftah yaptın mı?', 'Az önce, çok şükür.'],
  ['Çok soğuk bugün.', 'Bir çay içelim mi?'],
  ['Lodos fena esiyor!', 'Vapur seferleri sallantıda.'],
  ['Fırından sıcak ekmek çıktı!', 'Kokusu ta buraya geldi.'],
  ['Hurda fiyatları fırlamış.', 'Depodaki Cem iyi ödüyor.'],
  ['İskelede balık bol mu?', 'Az önce iri çinekop çektiler!'],
  ['Kira işleri zorlaştı.', 'Mahalle dayanışması olmasa...'],
  ['Zabıta bu sokaktan geçti mi?', 'Az önce köşeyi döndü.'],
  ['Akşama bozacı geçer mi?', 'Kış gecesi tarçınlı gider!'],
  ['Kütüphane sakin bugün.', 'Evrak işlerini hallettim.'],
  ['Simitler çıtır çıtır.', 'İki tane de martılara atalım.'],
  ['Şu tamirci çok dürüst.', 'Herkes ona gitmeye başladı.'],
  ['Yağmur dinecek gibi değil.', 'Şemsiyesiz çıkılmaz bu havada.'],
  ['Hafta sonu sahil dolu.', 'Aileler yürüyüşe çıkmış!']
]

type Scene={actor:Walker,partner?:Walker,end:number,replyAt:number,reply:string,source:number,product:string,price:number}
export class Neighbourhood {
  visit?:{source:number,id:number}
  // Position the original walker before the street is drawn, never spawn a duplicate.
  arrangeVisit(g:GameEngine){
    const visit=this.visit=nextVisit(g)
    if(!visit)return
    const w=g.street.walkers[visit.id]
    const places=[2.6,-2.6,1.8,-1.8].map(dx=>g.p.x+dx).filter(x=>x>=-5&&x<=STREET_END)
    const space=(x:number)=>Math.min(...g.street.walkers.filter(o=>o!==w).map(o=>Math.abs(o.x-x)))
    w.x=w.target=places.sort((a,b)=>space(b)-space(a))[0]
    w.pause=0
    this.hold(w,g.street.time+30,Math.sign(g.p.x-w.x))
    g.ecosystem.pushBubble(w.x,'Seni arıyordum!','warm',5)
  }
  incident?:{actor:Walker,index:number,end:number}
  scene?:Scene
  nextEvent=6
  nextScene=.5
  private scan=0
  private lastChat=-1
  private hold(w:Walker,end:number,look:number){
    w.holdUntil=end
    w.look=look
    w.moving=false
    w.socialAfter=end+7
  }
  finish(g:GameEngine,answer:string){
    const event=this.incident
    if(!event)return
    event.actor.holdUntil=g.street.time+1
    event.actor.socialAfter=g.street.time+6
    g.ecosystem.pushBubble(event.actor.x,answer,'warm',2)
    this.incident=undefined
    this.nextEvent=g.street.time+18+Math.random()*14
  }
  update(g:GameEngine){
    const {street,p,ecosystem}=g, now=street.time
    if(now<this.scan)return
    this.scan=now+.15
    const s=this.scene
    if(s&&now>=s.replyAt){
      if(s.product){
        s.actor.wallet-=s.price
        s.actor.carrying=s.product
      }
      ecosystem.pushBubble(s.source,s.reply,'warm',2)
      s.replyAt=Infinity
    }
    if(s&&now>=s.end)this.scene=undefined
    if(this.incident){
      if(now>=this.incident.end||Math.abs(this.incident.actor.x-p.x)>16||p.time>=1310)
        this.finish(g,'Bir yolunu bulurum.')
      return
    }
    if(this.scene||g.state!=='PLAYING')return
    const locals=street.walkers.filter(w=>w.id!==this.visit?.id&&!w.crossing&&!w.depth&&!w.waited&&Math.abs(w.x-p.x)<9&&w.holdUntil<=now)
    if(!locals.length)return
    if(!g.visitor&&now>=this.nextEvent&&p.time<1310&&!p.streetSleep&&!p.begging&&!g.waking){
      const pool=p.day>=2?encounters.length:5
      const choices=encounters.slice(0,pool).map((_,i)=>i).filter(i=>!(p.encounters&(1<<i)))
      const actor=locals.filter(w=>Math.abs(w.x-p.x)<=5.8).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
      if(actor&&choices.length){
        const index=choices[Math.floor(Math.random()*choices.length)]
        this.incident={actor,index,end:now+22}
        this.hold(actor,now+22,Math.sign(p.x-actor.x)||1)
        ecosystem.pushBubble(actor.x,encounters[index].call,'warn',3)
        return
      }
    }
    if(now<this.nextScene)return
    const free=locals.filter(w=>w.socialAfter<=now)
    for(const actor of free){
      const partner=free.find(o=>o.dir!==actor.dir&&(o.x-actor.x)*actor.dir>1.35&&(o.x-actor.x)*actor.dir<3.1)
      if(!partner)continue
      const index=(this.lastChat+1+Math.floor(Math.random()*(chats.length-1)))%chats.length
      this.lastChat=index
      const [line,reply]=chats[index],end=now+4.6
      this.hold(actor,end,actor.dir)
      this.hold(partner,end,partner.dir)
      this.scene={actor,partner,end,replyAt:now+2.2,reply,source:partner.x,product:'',price:0}
      ecosystem.pushBubble(actor.x,line,'neutral',2)
      this.nextScene=end+1
      return
    }
    for(const actor of free){
      if(actor.wallet<4)continue
      const zone=Math.round(actor.x/12),offset=actor.x-zone*12
      const cart=g.cartAt(zone)
      const stall=cart&&Math.abs(offset+2.5)<.85
      const bakery=g.shopAt(zone)===2&&Math.abs(offset)<.65
      if(!stall&&!bakery)continue
      const drink=stall&&(actor.id%2===0||actor.wallet<cart.price)
      const product=stall?(drink?cart.drink:cart.food):'Ekmek'
      const price=stall&&!drink?cart.price:4
      if(actor.wallet<price)continue
      const end=now+4.1,source=zone*12-(stall?1.25:0)
      this.hold(actor,end,Math.sign(source-actor.x)||1)
      this.scene={actor,end,replyAt:now+1.9,reply:'Buyur, afiyet olsun!',source,product,price}
      ecosystem.pushBubble(actor.x,'Bir '+product.toLocaleLowerCase('tr-TR')+' lütfen.','neutral',1.8)
      this.nextScene=end+1
      return
    }
  }
}
