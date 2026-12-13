import type {GameEngine} from '../core/GameEngine.js'
import {buildings} from '../data/GameContent.js'

const locals=[
 ['Nermin','Barınak sorumlusu','Yatakları beşte açıyoruz. Dokuzu geçirme, kapıyı kapatmam gerekiyor.'],
 ['Arda','Kütüphaneci','Arka masayı sana ayırdım. Biraz çalışırsan başvuru dosyanı birlikte toparlarız.'],
 ['Feride','Fırıncı','Tepsiler ağır ama ücretini hemen veririm. Akşam sekizden sonra kalan çorbayı dağıtıyoruz.'],
 ['Cem','Depo ustası','Hurdaları tartarım. İstersen bir hurdayı bant ve telle takas edebilirsin.'],
 ['Suna','Hemşire','Önce ellerini ısıtalım. Lavaboyu ücretsiz kullanabilirsin.'],
 ['Deniz','İş danışmanı','Önce bir yevmiye al. Evrakın hazır olunca düzenli işe başvurabiliriz.'],
 ['Orhan','Ev sahibi','Üst katta güneş alan bir oda var. Alt katı da tamir dükkânı ya da mahalle sofrası için ayırabiliriz.']
]
const parcels=['battaniyeler','kitaplar','ekmekler','yedek parçalar','ilk yardım çantası','başvuru dosyaları','anahtarlar']

export function portrait(i:number){
 const hair=['#bfa6a1','#482c40','#742d38','#26253e','#442238','#824533','#bda28b'][i]
 const coat=['#469890','#827bc4','#c65b48','#569672','#72bdc7','#aa6183','#c58549'][i]
 const face=['#efa972','#c78056','#ffbe88','#db925f','#b97352','#f4a673','#df9462'][i]
 return `<svg class="portrait" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">
 <path fill="#141a32" d="M0 0h20v20H0z"/>
 <path fill="${coat}" d="M2 20v-3h3v-2h10v2h3v3z"/>
 <path fill="${hair}" d="M4 14V5h1V3h2V2h7v2h2v10z"/>
 <path fill="${face}" d="M6 7h9v5h-1v2h-2v2H9v-2H7v-2H6z"/>
 <path fill="#261c30" d="M8 9h1v2H8zm5 0h1v2h-1zm-3 3h3v1h-3z"/>
 ${i%2?'<path fill="#ffcf81" d="M6 5h10v2H6z"/>':'<path fill="'+hair+'" d="M5 6h4v2H7v4H5z"/>'}
 <path fill="#ffe3ac" d="M7 15h2v1h3v-1h2v2H7z"/></svg>`
}

export function dialogue(g:GameEngine){
 const i=g.building,p=g.p,[name,role,greeting]=locals[i]
 let line=greeting
 if(g.panel==='cat'){
   const memory=p.catDecision===1?'Tekir’i bulmama yardım ettiğin günü unutmadım. ':'Tekir gece kendi döndü. '
   const reply=p.laleTrust>=0?memory+(g.breakfastReady?'Kapının önündeki simit senin. ':'')+[
     'Seni beklerken bütün mahalleye ilan astım. Birlikte toplar mıyız?',
     'Şu menekşeleri sulamama yardım eder misin?',
     'Sana güveniyorum. Ben çiçek haline gidene kadar tezgâha bakar mısın?',
     'Dünya kadar buket satmışsın! Tekir de senin taburede uyuyakaldı.'
   ][p.laleTrust]:['Tekir sabah çiçek arabasından atladı. Sol kulağında küçük bir çentik var. Nerede saklandığını gördün mü?',
     'İyi ki durağı tarif ettin. Bak, bankın altından çıktı bile. Şimdi eve birlikte gideriz.',
     'Burada beklememi istemiştin. Kepengi açık bıraktım, belki kokumu alıp döner.'][p.catDecision]
   return '<div class="speech">'+portrait(6)+'<div><strong>Lale</strong><small>Çiçekçi</small></div></div><p class="reply">'+reply+'</p>'
 }
 if(g.panel==='delivery'){
   line=g.destination===i
     ? 'Tam zamanında geldin! Sana para, evrak desteği ya da erzak verebilirim. Hangisi işine yarar?'
     : 'Bu paketi '+buildings[g.offer]+' adresine götürür müsün? İçinde '+parcels[i]+' var. En geç 21.50’de orada ol. Teslim işlemi 10 dakika sürüyor.'
 }else if(g.panel==='advice'){
   line=p.sick?'Kliniğe uğra. Hastayken hem yorulursun hem umudunu daha hızlı kaybedersin.':
     p.stats[0]>70?'Çantanda yiyecek varsa şimdi ye. Fırında tepsi taşıyarak da yemek parası kazanabilirsin.':
     p.time>=1020?'Gece yaklaşıyor. Barınağa saat 21.00’den önce yetişebilirsen kuru bir yerde uyursun.':
     p.docs<75?'Kütüphanede çalışıp evrak toplayabilirsin. İş ofisi hijyene de bakıyor. Kliniğin lavabosu ücretsiz.':
     !p.job?'Biraz itibar kazandıysan iş ofisine uğra. Düzenli bir iş, oda kiralamanı kolaylaştırır.':
     'Oda için 100 evrak ve 1.500 lira gerekiyor. Birikimini tamamlayınca emlakçıya uğra.'
 }else if(g.destination===i)line='Bana bir paket getirmişsin. Hadi, teslim fişini imzalayalım.'
 else if(p.delivery===-2)line='Bugünkü yardımın için sağ ol. '+greeting
 return `<div class="speech">${portrait(i)}<div><strong>${name}</strong><small>${role}</small></div></div><p class="reply" aria-live="polite">${line}</p>`
}
