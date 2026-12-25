export const buildings=['BARINAK','KÜTÜPHANE','FIRIN','GERİ DÖNÜŞÜM DEPOSU','HALK KLİNİĞİ','SOSYAL DESTEK & İŞ OFİSİ','EMLAK & KİRALIK ODA']
export const traits=['Hayvan dostu','Sıcak duşlu','Sıkı denetimli','Kalabalık ve gürültülü']
export const origins=[
['İflas Eden Tamirci','₺3 ve alet çantası. Zanaat deneyimi %25 fazla. Borç kaygısı ilk üç gün umudu 80 ile sınırlar.'],
['Eski Sokak Müzisyeni','₺3 ve kırık gitar. Onarımdan sonra bahşişler %50 fazla. Soğuktan %25 daha hızlı etkilenir.'],
['Kentsel Dönüşümzede','₺3, termos, battaniye ve 25 evrak. Başvurularda 10 puan indirim. İş deneyimi yok.'],
['Mevsimlik İşçi','₺3 ve tam dayanıklılık. Yevmiye %25 fazla. Evrak sıfırdan başlar ve %25 yavaş ilerler.']]
export const stats=['Açlık','Hijyen','Umut','Sıcaklık','Dayanıklılık']
export const weather=['Bulutlu','Sağanak Yağmur','Sulusepken','Kar Fırtınası']
export type SeasonId='autumn'|'winter'|'spring'|'summer'
export const seasonNames:Record<SeasonId,string>={
  autumn:'Sonbahar',
  winter:'Kış',
  spring:'İlkbahar',
  summer:'Yaz'
}
export const weekdays=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'] as const
export type CityMoodId='normal'|'market'|'inflation'|'lodos'|'inspection'|'solidarity'
export const cityMoods:Record<CityMoodId,{name:string,desc:string}>={
  normal:{name:'Sakin İstanbul Günü',desc:'Şehirde piyasa ve sokak akışı dengeli.'},
  market:{name:'Semt Pazarı & Kalabalık',desc:'Sokak satışı ve dilencilik +%22, seyyar tezgâhta +₺2 bahşiş, kahveci cirosu +%20.'},
  inflation:{name:'Zam & Enflasyon Dalgası',desc:'Fırın erzakları +₺2 pahalandı ama Depo’da hurda fiyatları +%20 yükseldi.'},
  lodos:{name:'Sert Lodos & Vapur İptali',desc:'Rüzgâr sertleşti (−2°C hissedilen), iskelede mendil ve sıcak satışlar canlandı.'},
  inspection:{name:'Sıkı Zabıta Denetimi',desc:'Zabıta ısısı +%30 hızlı artar; temiz sicille vardiya ve ilanlara +₺25 prim.'},
  solidarity:{name:'Mahalle Dayanışma Günü',desc:'Klinik tedavisi ₺10, fırın ekmek/simit −₺2 indirimli, yardımlaşma morali yüksek.'}
}
export const gear=['Palto','Ayakkabı','Bere','Battaniye']
export const items=['Simit','Ekmek','Çorba','Metal','Kâğıt','Elektronik hurda','Ahşap','Bant','Tel','Şemsiye','El radyosu','Gitar','Isıtıcı soba','Alet çantası','Kırık gitar','Termos','Su şişesi','Mendil paketi','Karton tabela','Karton','Bayat yemek','Muşamba örtü','İş eldiveni','Kömür torbası','Uyku tulumu','Çekçek arabası']
export type HealthState='healthy'|'cold'|'flu'|'poisoned'|'hypothermia'
export const healthLabels:Record<HealthState,string>={
  healthy:'Sağlıklı',
  cold:'Üşütme',
  flu:'Ağır Grip',
  poisoned:'Gıda Zehirlenmesi',
  hypothermia:'Hipotermi Tehlikesi'
}
export const tiers=[
['Sokak','Sokakta Hayatta Kalma','Cebinde son kuruşlarla yağmurlu sokaklarda tutunmaya çalışıyorsun.'],
['Yevmiyeci','Günlük İş & Zanaat','Tepsi taşıyıp, hurda toplayıp, satış ve tamirle ilk birikimini yapıyorsun.'],
['Kiracı','Düzenli İş & Kiralık Ev','Sabit gelir, banka hesabı ve başını soktuğun sıcak bir daire.'],
['Esnaf','Kendi Dükkânın','Artık kendi işinin patronusun; mahallede adın güvenle anılıyor.'],
['Girişimci','İşletme & Emlak Ağı','Şubeler ve kira gelirleriyle İstanbul’da büyüyen bir iş insanısın.'],
['Zirve','İstanbul’un Zirvesi','Sokaktan gelip Boğaz manzaralı kendi rezidansına ve marka imparatorluğuna ulaştın.']
] as const
export type BeggingPosture='sit'|'sign'|'tissue'|'water'
export const postures:{id:BeggingPosture,name:string,hint:string,item?:number}[]=[
{id:'sit',name:'Sessiz Oturuş',hint:'Eşya gerekmez · Düşük zabıta riski'},
{id:'sign',name:'Karton Tabela',hint:'Karton tabela gerekir · +%45 bağış şansı',item:18},
{id:'tissue',name:'Mendil Satışı',hint:'Mendil paketi gerekir · Yüksek gelir (₺18–₺28)',item:17},
{id:'water',name:'Su Satışı',hint:'Su şişesi gerekir · Hızlı satış (₺14–₺22)',item:16}
]
export const wardrobes=[
{id:0,name:'Eski Parka',cost:0,desc:'Başlangıç kıyafeti · Yağmurda çabuk ıslanır.'},
{id:1,name:'Temiz Kaşe Kaban',cost:180,desc:'Soğuk koruması +%18 · İş ve esnaf itibarını artırır.'},
{id:2,name:'Terzi Takım Elbise',cost:480,desc:'Maaş ve işletme gelirine +%15 bonus · Üst düzey prestij.'}
] as const
export const housingTiers=[
{id:0,name:'Sokak / Barınak',deposit:0,dailyRent:0,desc:'Gece barınağa yetiş veya köprü altında kamp kur.'},
{id:1,name:'Pansiyon Odası',deposit:85,dailyRent:0,desc:'Tek gecelik sıcak oda, duş ve hırsızlığa karşı tam güvenlik.'},
{id:2,name:'Kiralık Daire',deposit:650,dailyRent:75,desc:'Kendi anahtarın, her gece sıcak duş ve güvenli uyku.'},
{id:3,name:'Boğaz Rezidansı',deposit:15000,dailyRent:0,desc:'Kendi tapulu evin · Kira yok, Boğaz manzarası ve zirve prestiji.'},
{id:4,name:'Kendi odam',deposit:1500,dailyRent:0,desc:'Kirasız odan · Evden sipariş al.'}
] as const
export const furnishings=[
  {name:'Yün yatak',cost:120,perk:'Sabah 6 saat dinçlik'},
  {name:'Çalışma masası',cost:220,perk:'Sipariş başına +₺100'},
  {name:'Ocak ve çaydanlık',cost:180,perk:'Her sabah −20 açlık'},
  {name:'Okuma lambası',cost:95,perk:'Her sabah +5 umut'},
  {name:'Ceviz kitaplık',cost:350,perk:'Sipariş başına +5 zanaat deneyimi'},
  {name:'El dokuması kilim',cost:280,perk:'Sabah 90 dk soğuk koruması'}
] as const
export const businesses=[
{id:0,name:'Mahalle Tamir Atölyesi',district:'Atölyeler',costs:[1200,2200,3800],profits:[220,380,620],reqRep:0,reqDocs:0,desc:'Elektronik ve küçük ev aleti tamiri. Düzenli günlük kâr sağlar.'},
{id:1,name:'İskele Kahvecisi & Fırını',district:'İskele',costs:[2800,4400,7200],profits:[480,800,1250],reqRep:3,reqDocs:25,desc:'Vapur yolcularına sıcak çay, kahve ve taze simit.'},
{id:2,name:'Hanlar Ticaret & Emlak Ofisi',district:'Hanlar',costs:[6500,9800,15000],profits:[1050,1700,2600],reqRep:6,reqDocs:70,desc:'Şehir çapında toptan ticaret ve gayrimenkul danışmanlığı.'}
] as const
export const RENTAL_COST=3500
export const RENTAL_DAILY_INCOME=420
export const MAX_RENTALS=4
export const jobTiers=[
  {tier:0,name:'Gündelikçi',wage:180,reqDocs:0,reqHygiene:45,reqRep:0,reqWardrobe:0,maxCrime:100,desc:'Günlük yevmiye · Sabit sözleşme yok.'},
  {tier:1,name:'Çırak / Bulaşıkçı',wage:280,reqDocs:30,reqHygiene:50,reqRep:0,reqWardrobe:0,maxCrime:60,desc:'İlk düzenli basamak · 30 evrak ve 50 hijyen.'},
  {tier:2,name:'Kasiyer / Tezgâhtar',wage:420,reqDocs:75,reqHygiene:60,reqRep:0,reqWardrobe:0,maxCrime:40,desc:'Düzenli sözleşmeli iş · Kendi odan için yeterli.'},
  {tier:3,name:'Atölye Teknisyeni / Memur',wage:580,reqDocs:90,reqHygiene:68,reqRep:2,reqWardrobe:1,maxCrime:20,desc:'Temiz kaban + 90 evrak + 2 itibar · Yüksek maaş.'},
  {tier:4,name:'Semt Yöneticisi',wage:760,reqDocs:100,reqHygiene:75,reqRep:5,reqWardrobe:2,maxCrime:0,desc:'Takım elbise + 100 evrak + temiz sicil · Zirve maaşı.'}
] as const
export interface DailyGig {
  readonly id: number
  readonly title: string
  readonly desc: string
  readonly minutes: number
  readonly pay: number
  readonly stamina: number
  readonly hygieneCost: number
  readonly reqHygiene: number
  readonly reqDocs: number
  readonly repGain: number
  readonly docsGain: number
  readonly xpSlot: number
}
export const dailyGigTemplates: readonly DailyGig[] = [
  {id:0,title:'Vapur iskelesi yük indir',desc:'Sabah vapurundan gelen kasaları kamyona taşı.',minutes:65,pay:90,stamina:18,hygieneCost:6,reqHygiene:20,reqDocs:0,repGain:0,docsGain:0,xpSlot:2},
  {id:1,title:'Mahalle broşürü dağıt',desc:'Üç sokakta yeni açılan dükkânın ilanlarını bırak.',minutes:50,pay:68,stamina:10,hygieneCost:2,reqHygiene:35,reqDocs:0,repGain:1,docsGain:3,xpSlot:1},
  {id:2,title:'Depo raf sayımı yap',desc:'Koli barkodlarını deftere geçir, düzenli sayım yap.',minutes:70,pay:98,stamina:12,hygieneCost:3,reqHygiene:40,reqDocs:20,repGain:0,docsGain:5,xpSlot:3},
  {id:3,title:'Eski soba ve tesisat taşı',desc:'Han avlusundaki ağır demir parçaları araca yükle.',minutes:55,pay:102,stamina:24,hygieneCost:10,reqHygiene:15,reqDocs:0,repGain:0,docsGain:0,xpSlot:0},
  {id:4,title:'Belediye anketi doldur',desc:'Duraktaki yolcularla kısa ulaşım anketi yap.',minutes:45,pay:76,stamina:8,hygieneCost:0,reqHygiene:50,reqDocs:15,repGain:1,docsGain:4,xpSlot:3},
  {id:5,title:'Fırın odunluğu istifle',desc:'Kuru meşe odunlarını yağmurdan önce içeri diz.',minutes:60,pay:84,stamina:16,hygieneCost:7,reqHygiene:20,reqDocs:0,repGain:0,docsGain:0,xpSlot:2},
  {id:6,title:'Sahaf kitaplarını tasnif et',desc:'Yağmurdan kurtarılan ciltleri konu sırasına diz.',minutes:55,pay:80,stamina:8,hygieneCost:1,reqHygiene:45,reqDocs:10,repGain:1,docsGain:8,xpSlot:3},
  {id:7,title:'Küçük ev aleti testi',desc:'İkinci el elektrikçide çalışmayan fiş ve anahtarları ayıkla.',minutes:65,pay:108,stamina:12,hygieneCost:4,reqHygiene:35,reqDocs:15,repGain:0,docsGain:0,xpSlot:0}
] as const
export interface ShiftChoice {
  readonly label: string
  readonly detail: string
  readonly cash?: number
  readonly rep?: number
  readonly hope?: number
  readonly stamina?: number
  readonly docs?: number
  readonly crime?: number
  readonly xpSlot?: number
  readonly xp?: number
  readonly bagItem?: number
  readonly bagQty?: number
}
export interface ShiftEvent {
  readonly title: string
  readonly story: string
  readonly options: readonly [ShiftChoice, ShiftChoice]
}
export const shiftEvents: readonly ShiftEvent[] = [
  {
    title: 'Fazla Mesai Teklifi',
    story: 'Ustabaşı akşam sevkiyatı için bir saat daha kalmanı istiyor. Kolların yorgun ama ücret iyi.',
    options: [
      {label: 'Mesaiye kal', detail: '+₺75 · +1 itibar · −14 dayanıklılık', cash: 75, rep: 1, stamina: -14},
      {label: 'Teşekkür edip çık', detail: '+3 umut · Ek yorgunluk yok', hope: 3}
    ]
  },
  {
    title: 'Kasadaki Fazla Para',
    story: 'Gün sonu sayımında masanın kenarında sahipsiz ₺40 buldun; kimse henüz fark etmedi.',
    options: [
      {label: 'Dürüstçe teslim et', detail: '+2 itibar · +6 umut', rep: 2, hope: 6},
      {label: 'Cebine at', detail: '+₺40 · +%15 sicil riski', cash: 40, crime: 15}
    ]
  },
  {
    title: 'Toptancı Kamyonu',
    story: 'Yağmur bastırmadan iki palet koliyi içeri taşımak gerek. Hızlı davranırsan ustabaşı ödüllendirecek.',
    options: [
      {label: 'Hızlıca omuzla', detail: '+₺45 · +12 zanaat XP · −12 dayanıklılık', cash: 45, xpSlot: 0, xp: 12, stamina: -12},
      {label: 'Normal tempoda bitir', detail: '+₺15 ek bahşiş', cash: 15}
    ]
  },
  {
    title: 'Sıcak Mutfak Paylaşımı',
    story: 'Aşçı artan tencere çorbasını personele dağıtıyor; kapıda üşüyen bir çırak bekliyor.',
    options: [
      {label: 'Çırakla bölüş', detail: '+1 itibar · +8 umut · +1 çorba', rep: 1, hope: 8, bagItem: 2, bagQty: 1},
      {label: 'Hepsini çantana al', detail: '+2 sıcak çorba', bagItem: 2, bagQty: 2}
    ]
  },
  {
    title: 'Arızalı Elektrik Panosu',
    story: 'Depo lambaları yanıp sönüyor, elektrikçi yarın gelecek. Ufak bir tamirle işi hızlandırabilirsin.',
    options: [
      {label: 'Kabloyu onar', detail: '+₺55 · +14 zanaat XP · −8 dayanıklılık', cash: 55, xpSlot: 0, xp: 14, stamina: -8},
      {label: 'Sigortayı kapatıp bırak', detail: '+2 umut · Güvenli tercih', hope: 2}
    ]
  },
  {
    title: 'Ustabaşının İrsaliye Defteri',
    story: 'Dağılan irsaliyeleri temize çekecek dikkatli biri aranıyor; resmi evrak işlerine de elin alışır.',
    options: [
      {label: 'Defteri düzenle', detail: '+10 evrak · +10 eğitim XP · +₺25', docs: 10, xpSlot: 3, xp: 10, cash: 25},
      {label: 'Vardiyayı kapatıp dinlen', detail: '+8 dayanıklılık', stamina: 8}
    ]
  },
  {
    title: 'Sinirli Müşteri',
    story: 'Eksik teslimat yüzünden sesini yükselten bir müşteri tezgâhın önünde bekliyor.',
    options: [
      {label: 'Sakinleştirip çözüm üret', detail: '+2 itibar · +₺35 · −6 dayanıklılık', rep: 2, cash: 35, stamina: -6},
      {label: 'Müdüre yönlendir', detail: '+2 umut', hope: 2}
    ]
  },
  {
    title: 'Akşamüstü Toptan İskontosu',
    story: 'Toptancı elinde kalan 3 su şişesi ve 3 mendil paketini maliyetine bırakıyor.',
    options: [
      {label: 'Satış stoku al', detail: '−₺18 · +3 Su & +3 Mendil', cash: -18, bagItem: 16, bagQty: 3},
      {label: 'Nakit bahşişi tercih et', detail: '+₺15 bahşiş', cash: 15}
    ]
  }
] as const
export const skills=[
['Zanaat','Parça tasarrufu · Tel gerekmez','Hassas el · Hedef genişler','Satışta +₺25','Bant gerekmez','Usta zanaatkâr · Oda kiralayabilir'],
['Sokak Müziği','Nota başına +₺2','Daha uzun vuruş aralığı','Nota başına +1 umut','Daha az yorulma','Nota başına +₺5 daha'],
['Dayanıklılık','Koşu yorgunluğu −%20','Dinlenirken +10 enerji','Açlık artışı −%20','Soğuk kaybı −%20','Gece +15 sıcaklık'],
['Eğitim ve Evrak','Kütüphanede +3 evrak','Başvuru eşiği −5','Ders 15 dakika kısalır','Vardiya +₺40','Ders başına +5 umut']]
export const events=[
['Vapurdan inen biri sana sıcak çay uzattı.',3,12],['Simitçi sabah tepsisini taşımana sevindi.',5,18],['Bir otobüs çamuru üstüne sıçrattı.',1,-9],['Sokak korosu eski mahallenden bir türkü söyledi.',2,9],['Kayıp ilanındaki kedi, bakkalın camında uyuyor.',2,6],['Merdivenleri çıkarken çantanın askısı koptu.',4,-6],['Kaldırımda parlayan iki bozuk para buldun.',5,10],['Kuzeyden bir rüzgâr çıktı.',3,-8],['Lokantacı öğle yemeğini paylaştı.',0,-18],['Parkın çeşmesi yeniden akıyor.',1,14],['Son otobüsü kaçıran bir yolcuyla dertleştin.',2,8],['Eski dükkânının yerinde boş bir arsa var.',2,-6],['Çay ocağında biraz soluklandın.',4,14],['Islak bir ilanı düzeltirken iş adresi buldun.',6,5],['Bir çocuk sana kendi çizdiği evi verdi.',2,10],
['İskele büfesinde askıda sıcak poğaça kalmış.',0,-15],['Boğaz’dan yükselen vapur düdüğü içine ferahlık verdi.',2,6],['Kestanecinin mangalının yanında ellerini ısıttın.',3,11],['Bir tamirci çırağı fazladan taşıma işine yardım ettiğin için bahşiş verdi.',5,22],['Yağmur oluğundan sızan su omzunu ıslattı.',3,-6],['Sahafın önündeki kutudan iş ilanları gazete küpürü buldun.',6,6],['Mahalle berberi aynanın önünden geçerken sıcak çay ısmarladı.',3,10],['Akşam trafiğinde egzoz dumanı bunalttı.',1,-6],['Yaşlı bir teyze merdiven poşetlerini taşıdığın için dua edip harçlık verdi.',5,16],['Kıyıdaki balıkçılar ızgara kokusuyla moralini yükseltti.',2,7],['Soğuk demir korkuluktan rüzgâr iyice esti.',3,-7],['Belediye çeşmesinde elini yüzünü yıkayıp ferahladın.',1,12],['Han avlusundaki çaycı sabah siftahında taze simit bölüştü.',0,-14],
['Vapur iskelesinde unutulmuş bir gazete buldun, iş ilanlarını not ettin.',6,5],['Pazarcı kapanışta ezilmemiş iki elma uzattı.',0,-12],['Mahalle kahvesinde soba kenarında ücretsiz çay ikram edildi.',3,13],['Ani sağanakta ayakkabın su birikintisine battı.',3,-8],['Eski bir komşun seni tanıyıp eline yol harçlığı sıkıştırdı.',5,25],['Belediye bandosu meydanda neşeli bir marş çaldı.',2,9]
] as const
// Gece seçeneklerinde sırasıyla umut, sıcaklık, para ve evrak değişir.
export type Choice=[string,number,number,number,number]
export const nights:[string,string,Choice,Choice,Choice][]=[
['Köprüde iki göz','Bir köpek ıslak burnunu avucuna dayadı. Cebindeki simidi kokluyor.',['Bir öğün paylaş',14,-4,0,0],['Birlikte ateşe yaklaş',5,8,0,0],['Yoluna devam et',-3,14,0,0]],
['Son kontör','Annenin numarası hâlâ aklında. Büfenin ışığı sönmek üzere.',['Sesini duy',14,0,-10,0],['Mektup yaz',6,-4,0,3],['Sabahı bekle',-2,10,0,0]],
['Islak dosya','Bir genç, yağmurda dağılan evrakını toplamaya çalışıyor.',['Sayfaları topla',9,-7,0,5],['Dosya al',6,0,-8,8],['Saçağa çağır',3,6,0,0]],
['Gece baskısı','Matbaacı sabaha yetişecek küçük bir iş teklif ediyor.',['Sabaha dek katla',-5,-9,65,0],['Bir saat yardım et',3,-4,28,0],['Sıcak odada oku',2,8,0,4]],
['Çatlak bardak','Çaycı iki bardak çıkardı. Biri çatlak, tıpkı eskisi gibi.',['İkramı kabul et',4,12,0,0],['Çayı sen söyle',12,9,-12,0],['Bulaşığa kal',1,-4,30,0]],
['Kayıp anahtar','Mazgalın altında pirinç bir anahtar parlıyor.',['Sahibini ara',13,-9,0,0],['Muhtarlığa bırak',4,-3,0,7],['Sabah için işaretle',0,8,0,0]],
['Karton ev','Rüzgâr komşunun kartonlarını savurmuş.',['Duvarı onar',10,-8,0,0],['Branda al',7,16,-18,0],['Köşeni paylaş',5,4,0,0]],
['Uykusuz öğrenci','Otobüs durağında sınav notlarını okuyan biri var.',['Birlikte çalış',5,-7,0,12],['Kahve getir',10,6,-14,3],['Sessizce dinle',2,5,0,4]],
['Yarım şarkı','Köprünün yankısı unuttuğun bir nakaratı geri getirdi.',['Yüksek sesle söyle',12,-5,8,0],['Sözleri yaz',7,0,0,4],['Melodiyi sakla',4,7,0,0]],
['İskele nöbeti','Balıkçı ağlarını toplarken yardım istiyor.',['Ağları çek',3,-14,58,0],['Kasaları diz',2,-6,26,0],['Sobayı yak',6,13,0,0]],
['Vesikalık','Gece açık fotoğrafçı son filmi takmış.',['Fotoğraf çektir',6,0,-25,16],['Dükkânı temizle',2,5,20,0],['Fiyatı not et',1,7,0,2]],
['Külün altında','Varilin dibinde son bir kor var.',['Odun ara',4,10,0,0],['Kömür al',8,25,-20,0],['Koru devret',14,-8,0,0]],
['Eski adres','Bir zarfın üzerinde çocukluğunun sokak adı yazılı.',['Adrese yürü',10,-10,0,8],['Postacıya ver',5,0,0,4],['Anılarını anlat',8,4,0,0]],
['Kırık teker','Pazarcının arabası rampada kaldı.',['Yokuşu birlikte çık',8,-10,32,0],['Tamirci çağır',11,0,-9,2],['Kasaları gözet',2,5,12,0]],
['Mavi atkı','Terk edilmiş bir atkının ucunda bir okul arması var.',['Okula götür',11,-6,0,5],['Korkuluğa as',4,4,0,0],['Gece için ödünç al',-3,18,0,0]],
['Bir tas daha','Çorba dağıtımında son kepçe sana kaldı.',['Sıradakine bırak',15,-4,0,0],['İkiye böl',8,8,0,0],['İçini ısıt',2,18,0,0]],
['Çatıda ışık','Apartman görevlisi çatının aktığını söylüyor.',['Kova taşı',4,-8,40,0],['Tutanak yaz',2,2,0,9],['Yağmur dinene kadar kal',5,11,0,0]],
['Son sefer','Şoför garaja kadar seni götürebilir.',['Gidiş dönüş yap',7,15,-9,0],['Biletleri say',3,4,17,3],['Köprüde kal',6,2,0,0]],
['Küçük kütüphane','Bir kutu kitap su almaya başladı.',['Kitapları kurtar',9,-9,0,9],['Bir şiir oku',12,0,0,1],['Kutuyu ört',4,6,0,0]],
['İlk maaş','Kamptan bir dost ilk maaşını almış. Kutlama var.',['Tatlı getir',18,3,-20,0],['İşin yolunu sor',6,-3,0,10],['Çay demle',6,12,0,0]],
['Silik mühür','Dilekçenin mührü yağmurdan okunmuyor.',['Yeniden yaz',2,-5,0,12],['Kopya çıkar',6,3,-12,9],['Dosyayı kurut',4,10,0,2]],
['Perde arası','Açık hava sinemasından eski bir komedi duyuluyor.',['Filmi izle',16,-10,0,0],['Bilet kes',4,-5,35,0],['Kuliste bekle',4,12,0,0]],
['Karla gelen','Fırıncı sabah yolu için kar kürüyen birini arıyor.',['Sokağı aç',4,-15,70,0],['Kapı önünü temizle',6,-4,22,0],['Fırını gözet',2,14,9,0]],
['Bir oda çiz','Bir çocuk yarın yaşayacağın evi çizmeni istedi.',['Pencereye deniz çiz',15,-4,0,0],['Kira hesabı yap',6,2,0,9],['Renkli kalem al',20,0,-15,0]]
]
