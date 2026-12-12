export const buildings=['BARINAK','KÜTÜPHANE','FIRIN','GERİ DÖNÜŞÜM DEPOSU','HALK KLİNİĞİ','SOSYAL DESTEK & İŞ OFİSİ','EMLAK & KİRALIK ODA']
export const traits=['Hayvan dostu','Sıcak duşlu','Sıkı denetimli','Kalabalık ve gürültülü']
export const origins=[
['İflas Eden Tamirci','₺60 ve alet çantası. Zanaat deneyimi %25 fazla. Borç kaygısı ilk üç gün umudu 80 ile sınırlar.'],
['Eski Sokak Müzisyeni','₺30 ve kırık gitar. Onarımdan sonra bahşişler %50 fazla. Soğuktan %25 daha hızlı etkilenir.'],
['Kentsel Dönüşümzede','₺30, termos, battaniye ve 25 evrak. Başvurularda 10 puan indirim. İş deneyimi yok.'],
['Mevsimlik İşçi','₺30 ve tam dayanıklılık. Yevmiye %25 fazla. Evrak sıfırdan başlar ve %25 yavaş ilerler.']]
export const stats=['Açlık','Hijyen','Umut','Sıcaklık','Dayanıklılık']
export const weather=['Bulutlu','Sağanak Yağmur','Sulusepken','Kar Fırtınası']
export const gear=['Palto','Ayakkabı','Bere','Battaniye']
export const items=['Simit','Ekmek','Çorba','Metal','Kâğıt','Elektronik hurda','Ahşap','Bant','Tel','Şemsiye','El radyosu','Gitar','Isıtıcı soba','Alet çantası','Kırık gitar','Termos']
export const skills=[
['Zanaat','Parça tasarrufu · Tel gerekmez','Hassas el · Hedef genişler','Satışta +₺25','Bant gerekmez','Usta zanaatkâr · Oda kiralayabilir'],
['Sokak Müziği','Nota başına +₺2','Daha uzun vuruş aralığı','Nota başına +1 umut','Daha az yorulma','Nota başına +₺5 daha'],
['Dayanıklılık','Koşu yorgunluğu −%20','Dinlenirken +10 enerji','Açlık artışı −%20','Soğuk kaybı −%20','Gece +15 sıcaklık'],
['Eğitim ve Evrak','Kütüphanede +3 evrak','Başvuru eşiği −5','Ders 15 dakika kısalır','Vardiya +₺40','Ders başına +5 umut']]
export const events=[
['Vapurdan inen biri sana sıcak çay uzattı.',3,12],['Simitçi sabah tepsisini taşımana sevindi.',5,18],['Bir otobüs çamuru üstüne sıçrattı.',1,-9],['Sokak korosu eski mahallenden bir türkü söyledi.',2,9],['Kayıp ilanındaki kedi, bakkalın camında uyuyor.',2,6],['Merdivenleri çıkarken çantanın askısı koptu.',4,-6],['Kaldırımda parlayan iki bozuk para buldun.',5,10],['Kuzeyden bir rüzgâr çıktı.',3,-8],['Lokantacı öğle yemeğini paylaştı.',0,-18],['Parkın çeşmesi yeniden akıyor.',1,14],['Son otobüsü kaçıran bir yolcuyla dertleştin.',2,8],['Eski dükkânının yerinde boş bir arsa var.',2,-6],['Çay ocağında biraz soluklandın.',4,14],['Islak bir ilanı düzeltirken iş adresi buldun.',6,5],['Bir çocuk sana kendi çizdiği evi verdi.',2,10]] as const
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
