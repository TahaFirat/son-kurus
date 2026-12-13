import type { GameEngine } from '../core/GameEngine.js';
import { ITEMS, REAL_WORLD_ECONOMY, type StreetSpot } from './WorldData.js';

export interface DialogueChoice {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  onSelect: (engine: GameEngine) => { nextMessage?: string; close?: boolean };
}

export interface DialoguePayload {
  speaker: string;
  subtitle: string;
  body: string;
  choices: DialogueChoice[];
}

/**
 * Her etkileşim noktası (StreetSpot) için oyuncunun anlık fizyolojik,
 * ekonomik ve saat durumuna duyarlı gerçekçi etkileşim menüsü üretir.
 */
function baseDialogue(engine: GameEngine, spot: StreetSpot): DialoguePayload {
  const s = engine.getState();
  const hour = Math.floor(s.hourFloat);
  const isOpen = spot.openHour === 0 && spot.closeHour === 24
    ? true
    : hour >= spot.openHour && hour < spot.closeHour;
  const totalCash = engine.getSpendableCash();

  switch (spot.kind) {
    case 'halk_ekmek': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kepenkler Kapalı · Açılış 07:00 – 18:00',
          body: 'Büfenin kepenkleri inmiş, kasalar toplanmış. Sabah 07:00’de yeniden taze Halk Ekmek gelecek.',
          choices: [{ id: 'leave', label: 'Geri dön', onSelect: () => ({ close: true }) }]
        };
      }
      return {
        speaker: spot.name,
        subtitle: `Büfe Açık · Cebindeki Nakit: ${totalCash.toFixed(2)} TL`,
        body: 'Camın arkasında buğusu üstünde kasalar dizili. Büfeci sıradakilere hızlıca poşet uzatıyor. Sokakta kalori başına en ucuz gıda burada.',
        choices: [
          {
            id: 'buy_he',
            label: `Halk Ekmek al (12,50 TL · +640 kcal)`,
            disabled: totalCash < ITEMS.halk_ekmek.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('halk_ekmek');
              return { close: true };
            }
          },
          {
            id: 'buy_hsimit',
            label: `Halk Simidi al (14,00 TL · +290 kcal)`,
            disabled: totalCash < ITEMS.halk_simit.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('halk_simit');
              return { close: true };
            }
          },
          { id: 'close', label: 'Sıradan çık', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'fountain': {
      return {
        speaker: spot.name,
        subtitle: 'Ücretsiz Temiz Su · Hijyen Tavanı %55',
        body: 'Mermer musluklardan buz gibi şebeke suyu akıyor. Soğuk suyla elini yüzünü yıkamak sokak kirini alır ama üstünü hafif nemlendirebilir.',
        choices: [
          {
            id: 'drink_water',
            label: 'Kana kana su iç (Ücretsiz · +%35 Su)',
            onSelect: (eng) => {
              eng.useFountain('drink');
              return { close: true };
            }
          },
          {
            id: 'refill_bottle',
            label: s.inventory.hasEmptyBottle
              ? 'Boş pet şişeyi doldur (Ücretsiz · Çantada yedek su)'
              : 'Boş pet şişeyi doldur (Önce 1 kez Pet Su alıp şişesini saklamalısın)',
            disabled: !s.inventory.hasEmptyBottle || s.inventory.filledWaterBottles >= 2,
            onSelect: (eng) => {
              eng.useFountain('refill');
              return { close: true };
            }
          },
          {
            id: 'wash_face',
            label: 'Elini yüzünü ve boynunu yıka (+Hijyen, +%8 hafif ıslaklık)',
            onSelect: (eng) => {
              eng.useFountain('wash');
              return { close: true };
            }
          },
          { id: 'close', label: 'Uzaklaş', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'bakery': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kapalı · 06:00 – 22:00',
          body: 'Fırının ışıkları sönmüş ancak duvar dibinde hâlâ hafif bir ılıklık hissediliyor.',
          choices: [{ id: 'leave', label: 'Ayrıl', onSelect: () => ({ close: true }) }]
        };
      }
      return {
        speaker: 'Fırıncı Mahmut Usta',
        subtitle: `Esnaf Güveni: ${s.social.artisanTrust}/100 · Nakit: ${totalCash.toFixed(2)} TL`,
        body: 'Kapıdan yüzüne sıcacık hamur ve odun ateşi buharı vuruyor. "Buyur kardeşim, ne vereyim?"',
        choices: [
          {
            id: 'buy_bread',
            label: 'Sıcak fırın ekmeği al (17,50 TL · +510 kcal)',
            disabled: totalCash < ITEMS.firin_ekmek.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('firin_ekmek');
              return { close: true };
            }
          },
          {
            id: 'buy_simit',
            label: 'Sıcak simit al (30,00 TL · +320 kcal)',
            disabled: totalCash < ITEMS.sokak_simidi.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('sokak_simidi');
              return { close: true };
            }
          },
          {
            id: 'buy_water',
            label: 'Pet Su al (12,00 TL · +%28 Su + Boş Şişe kazandırır)',
            disabled: totalCash < ITEMS.pet_su.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('pet_su');
              return { close: true };
            }
          },
          {
            id: 'ask_stale',
            label: 'Bayat / kırık ekmek var mı diye kibarca sor (Saat 20:00 sonrası)',
            disabled: hour < 20 || s.flags.askedBakeryToday,
            onSelect: (eng) => {
              const msg = eng.askBakeryForStaleBread();
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Hayırlı işler de ve çık', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'soup_shop': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kapalı · 06:00 – 23:00',
          body: 'Kazanlar yıkanmış, kepenk indirilmiş.',
          choices: [{ id: 'leave', label: 'Geri dön', onSelect: () => ({ close: true }) }]
        };
      }
      const canWorkDishwasher = s.social.artisanTrust >= 35 && s.physiology.hygienePct >= 50 && hour >= 18 && hour <= 21 && !s.flags.workedShiftToday;
      return {
        speaker: 'Kanaat Çorbacısı · Salih Usta',
        subtitle: `Esnaf Güveni: ${s.social.artisanTrust}/100 · Hijyen: %${Math.round(s.physiology.hygienePct)}`,
        body: 'Buharı tüten mercimek kazanının kokusu sokağa taşıyor. İçerideki buhar soğuktan uyuşmuş parmaklarını gevşetiyor.',
        choices: [
          {
            id: 'buy_soup',
            label: 'Az Mercimek Çorbası + Ekmek iç (100,00 TL · +580 kcal, +0.75°C Isı)',
            disabled: totalCash < ITEMS.mercimek_corbasi.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('mercimek_corbasi');
              return { close: true };
            }
          },
          {
            id: 'ask_backdoor',
            label: 'Kapanışta (21:30–22:55) artan çorba rica et (Hijyen >= %30 gerekir)',
            disabled: hour < 21 || s.physiology.hygienePct < 30 || s.flags.askedSoupToday,
            onSelect: (eng) => {
              const msg = eng.askSoupShopBackdoor();
              return { nextMessage: msg };
            }
          },
          {
            id: 'work_dishes',
            label: `Akşam bulaşık vardiyasına gir (+${REAL_WORLD_ECONOMY.DISHWASHER_DAILY_WAGE_TL} TL + Sıcak Çorba · 3 saat, Güven>=35 & Hijyen>=50)`,
            disabled: !canWorkDishwasher,
            onSelect: (eng) => {
              const msg = eng.workDishwasherShift();
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Çık', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'tea_stall': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kapalı · 07:00 – 21:00',
          body: 'Semaver söndürülmüş, tabureler üst üste toplanmış.',
          choices: [{ id: 'leave', label: 'Ayrıl', onSelect: () => ({ close: true }) }]
        };
      }
      return {
        speaker: 'Çınar Çay Ocağı',
        subtitle: `Nakit: ${totalCash.toFixed(2)} TL`,
        body: 'Bakır semaverden sıcak buhar yükseliyor. Esnafa çay dağıtan çırak seni süzüyor.',
        choices: [
          {
            id: 'buy_tea',
            label: 'İnce belli sıcak çay iç (30,00 TL · +0.38°C Isı, +6 Moral)',
            disabled: totalCash < ITEMS.sicak_cay.priceTL,
            onSelect: (eng) => {
              eng.buyAndConsume('sicak_cay');
              return { close: true };
            }
          },
          {
            id: 'help_clean_street',
            label: 'Ocağın önünü süpürüp boş kartonları topla (30 dk · +7 Esnaf Güveni, +1.2 kg Karton)',
            disabled: s.flags.helpedTeaStallToday,
            onSelect: (eng) => {
              const msg = eng.helpCleanTeaStall();
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Ayrıl', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'dumpster': {
      const load = engine.getCurrentCarryKg();
      return {
        speaker: spot.name,
        subtitle: `Taşıma Yükü: ${load.toFixed(1)} / ${s.economy.maxCarryKg.toFixed(1)} kg`,
        body: 'Konteynerin ve dükkan kenarının içinde ezilmiş oluklu kartonlar, ofis kağıtları ve pet şişeler olabilir. Çöp karıştırmak kalori harcatır ve hijyeni düşürür.',
        choices: [
          {
            id: 'scavenge_now',
            label: '15 dakika geri dönüşüm ve kuru karton ara (-6 Hijyen, ~70 kcal)',
            disabled: load >= s.economy.maxCarryKg,
            onSelect: (eng) => {
              const msg = eng.scavengeSpot(spot.id);
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Bırak', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'scrap_yard': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kapalı · 08:00 – 20:00',
          body: 'Demir kapı asma kilitli. Kantar sabah 08:00’de açılıyor.',
          choices: [{ id: 'leave', label: 'Geri dön', onSelect: () => ({ close: true }) }]
        };
      }
      const keep2kgValue = engine.calculateScrapSaleValue(true);
      const sellAllValue = engine.calculateScrapSaleValue(false);
      return {
        speaker: 'Özdemir Hurda Kantar',
        subtitle: `2026 Alım Tarifesi: Karton 4,40 TL/kg · Beyaz Kağıt 4,80 TL/kg · Metal/Pet 8,50 TL/kg`,
        body: `Üzerindeki tartılabilir malzeme:\n• Karton: ${s.economy.cardboardKg.toFixed(1)} kg (Not: Gece beton üstünde donmamak için 2.0 kg kuru karton ayırman önerilir)\n• Kağıt: ${s.economy.scrapPaperKg.toFixed(1)} kg\n• Kutu/Pet: ${s.economy.recyclableKg.toFixed(1)} kg`,
        choices: [
          {
            id: 'sell_keep_bed',
            label: `2 kg yataklık kartonu ayırıp kalanını sat (+${keep2kgValue.toFixed(2)} TL)`,
            disabled: keep2kgValue <= 0.1,
            onSelect: (eng) => {
              const msg = eng.sellScrap(true);
              return { nextMessage: msg };
            }
          },
          {
            id: 'sell_all',
            label: `Elimdeki her şeyi kantarla sat (+${sellAllValue.toFixed(2)} TL · Gece kartonsuz kalırsın!)`,
            disabled: sellAllValue <= 0.1,
            onSelect: (eng) => {
              const msg = eng.sellScrap(false);
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Kantardan in', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'hardware': {
      if (!isOpen) {
        return {
          speaker: spot.name,
          subtitle: 'Kapalı · 08:00 – 20:00',
          body: 'Dükkan kapalı.',
          choices: [{ id: 'leave', label: 'Geri dön', onSelect: () => ({ close: true }) }]
        };
      }
      return {
        speaker: 'Spotçu & Toptan Malzeme',
        subtitle: `Toplam Nakit (Açık + Zula): ${totalCash.toFixed(2)} TL`,
        body: 'Raflarda hurda çuvalları, ikinci el kışlık kıyafetler ve seyyar satıcıların aldığı toptan kağıt mendil paketleri dizili.',
        choices: [
          {
            id: 'buy_tissues',
            label: `10’lu Kağıt Mendil Paketi al (45,00 TL · Tanesi 15 TL’den satılır, onurlu gelir)`,
            disabled: totalCash < ITEMS.mendil_paketi_10lu.priceTL,
            onSelect: (eng) => {
              const msg = eng.buyEquipment('mendil_paketi_10lu');
              return { nextMessage: msg };
            }
          },
          {
            id: 'buy_sack',
            label: s.inventory.hasSack ? 'Büyük Hurda Çuvalı (Zaten alındı)' : 'Büyük Boy Hurda Çuvalı al (35,00 TL · +14 kg kapasite)',
            disabled: s.inventory.hasSack || totalCash < ITEMS.hurda_cuvali.priceTL,
            onSelect: (eng) => {
              const msg = eng.buyEquipment('hurda_cuvali');
              return { nextMessage: msg };
            }
          },
          {
            id: 'buy_sweater',
            label: s.inventory.hasSweater ? 'İkinci El Yün Kazak (Giyiliyor)' : 'İkinci El Yün Kazak al (140,00 TL · +0.38 clo yalıtım)',
            disabled: s.inventory.hasSweater || totalCash < ITEMS.ikinci_el_kazak.priceTL,
            onSelect: (eng) => {
              const msg = eng.buyEquipment('ikinci_el_kazak');
              return { nextMessage: msg };
            }
          },
          {
            id: 'buy_cart',
            label: s.inventory.hasCart ? 'Çekçekli Hurda Arabası (Alındı)' : `İkinci el hurda arabası al (420 TL · ${s.economy.maxCarryKg+(ITEMS.el_arabasi.carryBonusKg??43)} kg kapasite)`,
            disabled: s.inventory.hasCart || totalCash < ITEMS.el_arabasi.priceTL,
            onSelect: (eng) => {
              const msg = eng.buyEquipment('el_arabasi');
              return { nextMessage: msg };
            }
          },
          {
            id: 'buy_coat',
            label: s.inventory.hasWinterCoat ? 'Kalın Kışlık Mont (Giyiliyor)' : 'Kalın Su İtici Kışlık Mont al (550,00 TL · +0.85 clo)',
            disabled: s.inventory.hasWinterCoat || totalCash < ITEMS.kislik_mont.priceTL,
            onSelect: (eng) => {
              const msg = eng.buyEquipment('kislik_mont');
              return { nextMessage: msg };
            }
          },
          {
            id: 'rent_room_win',
            label: `Bekar Odası Depozitosunu Öde ve Kayıtlı Hayata Geç (${REAL_WORLD_ECONOMY.ROOM_DEPOSIT_GOAL_TL} TL)`,
            disabled: totalCash < REAL_WORLD_ECONOMY.ROOM_DEPOSIT_GOAL_TL,
            onSelect: (eng) => {
              const msg = eng.completeEscapeFromStreets();
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Dükkandan çık', onSelect: () => ({ close: true }) }
        ]
      };
    }

    case 'shelter': {
      const canEnter = isOpen;
      const carryKg = engine.getCurrentCarryKg();
      return {
        speaker: 'Belediye Geçici Kış Barınağı Görevlisi',
        subtitle: 'Kabul Saatleri: 19:00 – 21:00 · Sıcak Yatak + Akşam Çorbası + Duş',
        body: canEnter
          ? `Kayıt masası açık. İçerisi 21°C, sıcak çorba, temiz duş ve sabah 07:00’ye kadar güvenli uyku var.\nUyarı: Barınak kuralları gereği içeriye hurda yükü (${carryKg.toFixed(1)} kg) alınmaz; dışarı bırakılan hurdanın gece çalınma ihtimali vardır.`
          : 'Demir kapı kilitli. Görevli pencereden sesleniyor: "Akşam kabulümüz 19:00 ile 21:00 arası kardeşim. Saati kaçırdıysan saçak altına kuru karton ser, rüzgarda kalma."',
        choices: [
          {
            id: 'enter_shelter',
            label: 'Kaydını yaptır, duş al, sıcak çorba iç ve sabaha kadar uyu (07:00)',
            disabled: !canEnter,
            onSelect: (eng) => {
              const msg = eng.sleepInMunicipalShelter();
              return { nextMessage: msg };
            }
          },
          { id: 'close', label: 'Kapıdan ayrıl', onSelect: () => ({ close: true }) }
        ]
      };
    }
  }
}

const trusted:Record<StreetSpot['kind'],string> = {
  halk_ekmek:'Çaycı senden bahsetti. Sabahları hep ilk sen geliyormuşsun.',
  fountain:'Şadırvanı temiz tutmana sevindim. Poliklinik için şu karşı sokağa dön.',
  bakery:'Mahalle seni tanıyor artık. Yarın yedide gel, ilk tepsiyi beraber çıkaralım.',
  soup_shop:'Tezgâhı sana bırakınca gözüm arkada kalmıyor. Kepçeyi astım, çorban hazır.',
  tea_stall:'Senin süpürdüğün yerde tek yaprak kalmadı. Mahmut Usta bugün seni sordu.',
  dumpster:'Bakkal sana ayırdığı kolilerin üstüne bir parça ip bırakmış.',
  scrap_yard:'Yükün ağırlaşmış. Spotçuda hâlâ bir el arabası vardı, bir sor.',
  hardware:'Oda için konuştuğumuz adam uğradı. Depozitoyu tamamlayınca anahtar burada.',
  shelter:'Dün bıraktığın köşe boş. Sabah işe kalkacaksan kapıya yakın bir yatak seç.'
};

const voices:Record<StreetSpot['kind'],string[]> = {
  halk_ekmek:['Sabah ilk kasayı ben indiriyorum. Sıra uzun görünür ama çabuk erir.','Son kasayı açtım. Yarın yine yedide buradayız.'],
  fountain:['Çeşmenin solundaki musluk daha rahat açılıyor.','Akşam ayazında taşlar kaygan oluyor, yavaş bas.'],
  bakery:['Un çuvalları geldi. Öğlene kadar bir çift ele daha ihtiyacım var.','Tezgâhı topluyorum. Bayat ekmek kaldıysa bakarım.'],
  soup_shop:['Mercimeği yeni ocağa koydum. Karnın açsa arka kapıyı çal.','Masalar boşalınca bulaşık başlar. Önlük askıda.'],
  tea_stall:['İlk dem benden, ama şu kapının önünü de biri süpürse…','Son bardaklar dönmeden semaveri söndürmem.'],
  dumpster:['Sabah sevkiyatından kalan kolileri yağmurdan önce ayır.','Kartonun kuru yüzünü içe katla, gece işine yarar.'],
  scrap_yard:['Kantarı sıfırladım. Kartonu ayrı koyalım.','Kamyon birazdan kalkacak. Yataklık payını ayırdın mı?'],
  hardware:['Şantiyeye işçi sabah yazılır. Montun yanında olsun.','İş çıkışında herkes buradan geçer. Mendil satacaksan şimdi tam saati.'],
  shelter:['Listeyi akşam açıyoruz. Gelmeden saatine bak.','Yatağını gösteririm. Islak giysilerini girişte asabilirsin.']
};

export function buildSpotDialogue(engine:GameEngine,spot:StreetSpot):DialoguePayload {
  const payload=baseDialogue(engine,spot);
  const s=engine.getState();
  if(payload.choices[0]?.id==='leave')return payload;
  const line=s.social.artisanTrust>=40?trusted[spot.kind]:voices[spot.kind]?.[s.hourFloat<14?0:1];
  if(line)payload.body+='\n\n“'+line+'”';
  if(spot.kind==='fountain'&&s.infection){
    payload.choices.unshift({id:'clinic',label:'Belediye polikliniğine git · Ücretsiz · 30 dk · 08.00–17.00',
      disabled:s.hourFloat<8||s.hourFloat>=17,onSelect:g=>({nextMessage:g.visitClinic()})});
  }
  if(spot.kind==='bakery'||spot.kind==='hardware'){
    const kind=spot.kind==='bakery'?'bakery':'construction';
    const job=engine.dayJob(kind);
    const title=kind==='bakery'?'Fırın · 40 güven ve %50 hijyen':'İnşaat · 55 güven ve mont';
    payload.choices.splice(-1,0,{id:kind+'_shift',disabled:!job.available,
      label:`${title} · ${kind==='bakery'?'07':'08'}.00–12.00 · ${job.hours} sa · +${job.wage} TL`,
      hint:s.infection?'Önce polikliniğe git.':'Günde bir vardiya. En az 900 kcal ve %55’in altında yorgunluk gerekir.',
      onSelect:g=>({nextMessage:g.workDayJob(kind)})});
  }
  return payload;
}
