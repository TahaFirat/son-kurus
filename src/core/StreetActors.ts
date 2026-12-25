import { BLOCK_COUNT } from '../data/StreetLayout.js'
import type { Vehicle, Walker } from '../graphics/Traffic.js'

export interface Officer {
  id: number
  x: number
  dir: 1 | -1
  state: 'patrol' | 'inspect' | 'warn' | 'leave'
  timer: number
  phase: number
  flashlight: boolean
  zoneMin: number
  zoneMax: number
  cooldown: number
}

export interface Thief {
  active: boolean
  x: number
  dir: 1 | -1
  state: 'lurk' | 'stalk' | 'flee'
  timer: number
  phase: number
  alert: number
  cooldown: number
}

export interface SplashEvent {
  x: number
  dir: number
  age: number
  maxAge: number
  intensity: number
}

export interface CoinArc {
  fromX: number
  toX: number
  age: number
  duration: number
  amount: number
}

export interface StreetBubble {
  x: number
  text: string
  age: number
  maxAge: number
  tone: 'warm' | 'warn' | 'cold' | 'neutral'
}

export interface Footprint {
  x: number
  yOff: number
  age: number
  maxAge: number
}

export interface RummageScrap {
  x: number
  vx: number
  vy: number
  age: number
  color: string
}

export interface ActorCallbacks {
  onOfficerWarn: (x: number, sleeping: boolean) => void
  onOfficerApproach?: (x: number, sleeping: boolean) => void
  onThiefNear?: (x: number) => void
  onThiefSteal: (x: number) => void
  onThiefScared: (x: number, byDog: boolean) => void
  onCarSplash: (x: number) => void
}

export interface ActorInput {
  dt: number
  playerX: number
  playerSpeed: number
  playerCash: number
  hasDog: boolean
  begging: boolean
  sleeping: boolean
  sheltered: boolean
  isLitSpot: boolean
  zabitaHeat: number
  minutes: number
  weather: number
  temp: number
  wetness: number
  winter: number
  cars: readonly Vehicle[]
  walkers: readonly Walker[]
}

const KIND_LINES = ['Kolay gelsin', 'Allah versin', 'Sıcak çay iç', 'İyi akşamlar', 'Geçmiş olsun']
const COLD_LINES = ['Çok soğuk...', 'Ayaz çıktı', 'Donuyoruz', 'Kar tutuyor']
const RAIN_LINES = ['Sağanak bastırdı!', 'Sırılsıklam olduk', 'Şemsiyem ters döndü', 'Taksi de durmuyor']
const MORNING_LINES = ['Taze sıcak simit!', 'Günaydın komşu', 'Çay taze çıktı!', 'Bereketli günler']
const NIGHT_VENDOR_LINES = ['Bozaaa! Taze boza!', 'Sıcak kestane!', 'Son vapur kalkıyor']

/**
 * Gerçek dünya İstanbul sokak ekosistemi ve çevre fiziği:
 * Zabıta/Bekçi devriyeleri, Yankesici/Hırsız pususu, Varil ateşi yakıtı,
 * Araç su sıçratması, 4 kademeli kar birikimi + ayak izleri ve canlı yaya tepkileri.
 */
export class StreetEcosystem {
  readonly officers: Officer[] = [
    { id: 0, x: 18, dir: 1, state: 'patrol', timer: 0, phase: 0, flashlight: false, zoneMin: 2, zoneMax: 84, cooldown: 0 },
    { id: 1, x: 144, dir: -1, state: 'patrol', timer: 0, phase: 2, flashlight: false, zoneMin: 96, zoneMax: 210, cooldown: 0 },
    { id: 2, x: 264, dir: 1, state: 'patrol', timer: 0, phase: 4, flashlight: false, zoneMin: 220, zoneMax: (BLOCK_COUNT - 1) * 12, cooldown: 0 }
  ]

  readonly thief: Thief = {
    active: false, x: 0, dir: 1, state: 'lurk', timer: 0, phase: 0, alert: 0, cooldown: 28
  }

  // Varil ateşi yakıtı (blok % 3 === 0 olan her blok için 0..100) + kömür koru (yavaş yanma)
  readonly barrelFuel = new Map<number, number>()
  readonly barrelCoal = new Map<number, number>()
  readonly splashes: SplashEvent[] = []
  readonly coinArcs: CoinArc[] = []
  readonly bubbles: StreetBubble[] = []
  readonly footprints: Footprint[] = []
  readonly scraps: RummageScrap[] = []

  snowDepth = 0
  private lastPlayerFootX = NaN
  private carSplashCooldown = 0
  private coldBubbleTimer = 9
  private thiefWarned = false
  private carPassedSet = new WeakSet<Vehicle>()

  constructor() {
    this.reset(0)
  }

  reset(initialSnow = 0) {
    this.snowDepth = Math.max(0, Math.min(1, initialSnow))
    this.splashes.length = 0
    this.coinArcs.length = 0
    this.bubbles.length = 0
    this.footprints.length = 0
    this.scraps.length = 0
    this.lastPlayerFootX = NaN
    this.carSplashCooldown = 0
    this.coldBubbleTimer = 9
    this.thiefWarned = false
    this.barrelFuel.clear()
    this.barrelCoal.clear()
    for (let i = 0; i < BLOCK_COUNT; i += 3) {
      this.barrelFuel.set(i, 72 + ((i * 7) % 22))
      this.barrelCoal.set(i, 0)
    }
    this.officers[0].x = 22
    this.officers[0].state = 'patrol'
    this.officers[0].cooldown = 0
    this.officers[1].x = 144
    this.officers[1].state = 'patrol'
    this.officers[1].cooldown = 0
    this.officers[2].x = 264
    this.officers[2].state = 'patrol'
    this.officers[2].cooldown = 0
    this.thief.active = false
    this.thief.alert = 0
    this.thief.cooldown = 26
  }

  getFuel(zone: number) {
    if (zone % 3 !== 0) return 0
    return this.barrelFuel.get(zone) ?? 0
  }

  stokeBarrel(zone: number, amount: number, coal = false) {
    if (zone % 3 !== 0) return 0
    const next = Math.max(0, Math.min(100, this.getFuel(zone) + amount))
    this.barrelFuel.set(zone, next)
    if (coal) this.barrelCoal.set(zone, Math.min(100, (this.barrelCoal.get(zone) ?? 0) + 100))
    return next
  }

  hasCoal(zone: number) {
    return (this.barrelCoal.get(zone) ?? 0) > 0
  }

  spawnCoinArc(fromX: number, toX: number, amount: number) {
    this.coinArcs.push({ fromX, toX, age: 0, duration: 0.58, amount })
    const line = KIND_LINES[Math.floor(Math.abs(fromX * 13 + amount)) % KIND_LINES.length]
    this.pushBubble(fromX, line, 'warm', 2.2)
  }

  pushBubble(x: number, text: string, tone: StreetBubble['tone'] = 'neutral', maxAge = 2.4) {
    if (this.bubbles.length >= 6) this.bubbles.shift()
    this.bubbles.push({ x, text, age: 0, maxAge, tone })
  }

  spawnRummageScraps(x: number) {
    const colors = ['#b5875c', '#d8e3ec', '#8aa38c', '#e6a856', '#7a5248']
    for (let i = 0; i < 8; i++) {
      const f = ((i * 37) % 11) / 10 - 0.5
      this.scraps.push({
        x: x + f * 0.4,
        vx: f * 2.8,
        vy: 1.9 + ((i * 19) % 10) * 0.22,
        age: 0,
        color: colors[i % colors.length]
      })
    }
  }

  update(input: ActorInput, cb: ActorCallbacks) {
    const {
      dt, playerX, playerSpeed, playerCash, hasDog, begging, sleeping,
      sheltered, isLitSpot, zabitaHeat, minutes, weather, temp, wetness, winter, cars, walkers
    } = input

    // 1. Dinamik kar birikimi (yağışta tutar, yağmurda/güneşte erir)
    if (weather >= 2) {
      const rate = weather === 3 ? 0.022 : 0.011
      this.snowDepth = Math.min(1, this.snowDepth + dt * rate)
    } else if (weather === 1) {
      this.snowDepth = Math.max(0, this.snowDepth - dt * 0.022)
    } else if (temp > 1) {
      this.snowDepth = Math.max(0, this.snowDepth - dt * 0.006)
    } else if (winter >= 3 && this.snowDepth < 0.18) {
      this.snowDepth = Math.min(0.18, this.snowDepth + dt * 0.004)
    }

    // 2. Karda gerçek piksel ayak izleri (oyuncu + yürüyen yayalar)
    if (this.snowDepth >= 0.14) {
      if (!Number.isFinite(this.lastPlayerFootX)) this.lastPlayerFootX = playerX
      if (Math.abs(playerX - this.lastPlayerFootX) >= 0.55) {
        this.lastPlayerFootX = playerX
        this.footprints.push({ x: playerX, yOff: 9 + (this.footprints.length % 2) * 2, age: 0, maxAge: weather >= 2 ? 14 : 26 })
        if (this.footprints.length > 72) this.footprints.shift()
      }
      if (Math.floor(minutes * 60) % 24 === 0) {
        for (const w of walkers) {
          if (w.moving && !w.crossing && Math.abs(w.x - playerX) < 16) {
            this.footprints.push({ x: w.x, yOff: 4 + w.lane * 4, age: 0, maxAge: weather >= 2 ? 12 : 20 })
            if (this.footprints.length > 72) this.footprints.shift()
            break
          }
        }
      }
    }
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].age += dt
      if (this.footprints[i].age >= this.footprints[i].maxAge || this.snowDepth < 0.08) {
        this.footprints.splice(i, 1)
      }
    }

    // 3. Varil ateşi yakıt tüketimi (kömür koru varsa %58 daha yavaş yanar!)
    const baseBurn = weather >= 2 ? 0.42 : weather === 1 ? 0.34 : 0.22
    for (const [zone, fuel] of this.barrelFuel) {
      const coal = this.barrelCoal.get(zone) ?? 0
      const burnRate = coal > 0 ? baseBurn * 0.42 : baseBurn
      if (coal > 0) this.barrelCoal.set(zone, Math.max(0, coal - dt * 0.38))
      if (fuel > 0) this.barrelFuel.set(zone, Math.max(0, fuel - dt * burnRate))
    }

    // 4. Araç su sıçratması (yağmur birikintisi + hızlı geçen araç)
    this.carSplashCooldown = Math.max(0, this.carSplashCooldown - dt)
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      this.splashes[i].age += dt
      if (this.splashes[i].age >= this.splashes[i].maxAge) this.splashes.splice(i, 1)
    }
    if (wetness > 0.35 && weather <= 1) {
      for (const car of cars) {
        if (!car.active || car.velocity < 5.5) {
          this.carPassedSet.delete(car)
          continue
        }
        const dist = Math.abs(car.x - playerX)
        if (dist < 1.35 && !this.carPassedSet.has(car)) {
          this.carPassedSet.add(car)
          this.splashes.push({
            x: car.x,
            dir: car.direction,
            age: 0,
            maxAge: 0.72,
            intensity: Math.min(1, car.velocity / 11)
          })
          // Oyuncu saçak/kapı altında değilse ve bekleme süresi dolduysa araç su sıçratır!
          if (!sheltered && this.carSplashCooldown <= 0) {
            this.carSplashCooldown = 26
            cb.onCarSplash(car.x)
          }
        } else if (dist > 4.5) {
          this.carPassedSet.delete(car)
        }
      }
    }

    // 5. Zabıta / Gece Bekçisi devriyeleri (ışıklı alan = geniş görüş, karanlık köşe = gizlenme avantajı!)
    const night = minutes >= 1065 || minutes < 390
    const detectRange = isLitSpot ? 15.5 : 5.8
    for (const off of this.officers) {
      off.flashlight = night
      off.cooldown = Math.max(0, off.cooldown - dt)
      const dist = playerX - off.x
      const absDist = Math.abs(dist)
      const suspicious = (begging && zabitaHeat >= 45) || (sleeping && isLitSpot)

      if (off.state === 'patrol') {
        if (suspicious && absDist < detectRange && off.cooldown <= 0) {
          off.state = 'inspect'
          off.timer = 9
          off.dir = dist >= 0 ? 1 : -1
          this.pushBubble(off.x, sleeping ? 'Kim yatıyor orada?' : 'Hey, bekle bakalım!', 'warn', 2.4)
          cb.onOfficerApproach?.(off.x, sleeping)
        } else {
          off.x += off.dir * 1.45 * dt
          off.phase += dt * 4.8
          if (off.x >= off.zoneMax) off.dir = -1
          else if (off.x <= off.zoneMin) off.dir = 1
        }
      } else if (off.state === 'inspect') {
        off.timer -= dt
        // Oyuncu zamanında kalkıp / bırakıp uzaklaşırsa ceza yemeden sıyrılır!
        if (!suspicious || off.timer <= 0 || absDist > 18) {
          off.state = 'patrol'
        } else if (absDist <= 1.75) {
          off.state = 'warn'
          off.timer = 2.6
          off.cooldown = 36
          off.dir = dist >= 0 ? 1 : -1
          this.pushBubble(off.x, sleeping ? 'Burada yatmak yasak!' : 'Dağılın, burada beklenmez!', 'warn', 2.8)
          cb.onOfficerWarn(off.x, sleeping)
        } else {
          off.dir = dist >= 0 ? 1 : -1
          off.x += off.dir * 2.15 * dt
          off.phase += dt * 6.5
        }
      } else if (off.state === 'warn') {
        off.timer -= dt
        if (off.timer <= 0) {
          off.state = 'leave'
          off.timer = 6
          off.dir = off.dir > 0 ? -1 : 1
        }
      } else if (off.state === 'leave') {
        off.timer -= dt
        off.x += off.dir * 1.8 * dt
        off.phase += dt * 5.6
        if (off.timer <= 0) off.state = 'patrol'
      }
    }

    // 6. Yankesici / Hırsız yapay zekâsı (karanlık köşe tehlikeli, ışık & zabıta caydırıcı, aktif uyanma karşı hamlesi!)
    const th = this.thief
    th.cooldown = Math.max(0, th.cooldown - dt)
    const officerNear = this.officers.some(off => Math.abs(off.x - playerX) < 14)
    const vulnerable = (night || sleeping) && (playerCash >= 15 || sleeping) && !officerNear
    if (!th.active) {
      this.thiefWarned = false
      const spawnReady = !isLitSpot ? th.cooldown <= 8 : th.cooldown <= 0
      if (vulnerable && spawnReady && Math.abs(playerSpeed) < 0.8) {
        const side = Math.sin(minutes + playerX) >= 0 ? 1 : -1
        const spawnX = Math.max(-3, Math.min((BLOCK_COUNT - 1) * 12 + 3, playerX + side * 13.5))
        if (Math.abs(spawnX - playerX) > 8) {
          th.active = true
          th.x = spawnX
          th.dir = spawnX < playerX ? 1 : -1
          th.state = 'lurk'
          th.timer = isLitSpot ? 2.8 : 1.7
          th.alert = 0.25
        }
      }
    } else {
      const dist = playerX - th.x
      const absDist = Math.abs(dist)
      if (th.state === 'lurk') {
        th.timer -= dt
        th.dir = dist >= 0 ? 1 : -1
        th.alert = Math.min(0.6, th.alert + dt * 0.2)
        if ((hasDog && absDist < 9) || officerNear) {
          th.state = 'flee'
          th.dir = dist >= 0 ? -1 : 1
          this.pushBubble(th.x, officerNear ? 'Zabıta geliyor!' : 'Köpek var!', 'warn', 2.0)
          cb.onThiefScared(th.x, hasDog && !officerNear)
        } else if (th.timer <= 0) {
          th.state = 'stalk'
        }
      } else if (th.state === 'stalk') {
        th.dir = dist >= 0 ? 1 : -1
        const sneakSpeed = isLitSpot ? (sleeping ? 1.35 : 1.15) : (sleeping ? 1.95 : 1.6)
        th.x += th.dir * sneakSpeed * dt
        th.phase += dt * 5.2
        th.alert = Math.max(0.35, Math.min(1, 1 - absDist / 12))
        if (!this.thiefWarned && absDist < 6.2) {
          this.thiefWarned = true
          cb.onThiefNear?.(th.x)
        }
        if ((hasDog && absDist < 7) || officerNear) {
          th.state = 'flee'
          th.dir = dist >= 0 ? -1 : 1
          this.pushBubble(th.x, officerNear ? 'Bekçi gördü!' : 'Hav! Kaç!', 'warn', 2.0)
          cb.onThiefScared(th.x, hasDog && !officerNear)
        } else if (!sleeping && (Math.abs(playerSpeed) > 1.4 || (isLitSpot && absDist < 4.5 && Math.abs(playerSpeed) > 0.3))) {
          th.state = 'flee'
          th.dir = dist >= 0 ? -1 : 1
          this.pushBubble(th.x, 'Fark etti!', 'warn', 2.0)
          cb.onThiefScared(th.x, false)
        } else if (absDist <= 1.25) {
          th.state = 'flee'
          th.dir = dist >= 0 ? -1 : 1
          th.alert = 0
          this.pushBubble(th.x, 'Cebini aldım!', 'warn', 2.2)
          cb.onThiefSteal(th.x)
        }
      } else {
        // flee
        th.x += th.dir * 5.6 * dt
        th.phase += dt * 13
        th.alert = Math.max(0, th.alert - dt * 1.4)
        if (absDist > 22 || th.x <= -5 || th.x >= (BLOCK_COUNT - 1) * 12 + 5) {
          th.active = false
          th.cooldown = 48
        }
      }
    }

    // 7. Parçacık, para arkı ve sokak konuşma balonları yaşlandırma
    for (let i = this.coinArcs.length - 1; i >= 0; i--) {
      this.coinArcs[i].age += dt
      if (this.coinArcs[i].age >= this.coinArcs[i].duration) this.coinArcs.splice(i, 1)
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].age += dt
      if (this.bubbles[i].age >= this.bubbles[i].maxAge) this.bubbles.splice(i, 1)
    }
    for (let i = this.scraps.length - 1; i >= 0; i--) {
      const s = this.scraps[i]
      s.age += dt
      s.x += s.vx * dt
      s.vy -= 9.5 * dt
      if (s.age > 0.75) this.scraps.splice(i, 1)
    }

    // 8. Saate, yağışa, İETT otobüsüne ve kış gecelerine duyarlı canlı İstanbul sokak sesleri
    this.coldBubbleTimer -= dt
    if (this.coldBubbleTimer <= 0) {
      this.coldBubbleTimer = 17
      const serviceBus = cars[cars.length - 1]
      const busCommuter = serviceBus?.active && serviceBus.door
        ? walkers.find(w => !w.crossing && Math.abs(w.x - serviceBus.x) < 7 && Math.abs(w.x - playerX) < 12)
        : undefined
      if (busCommuter) {
        this.pushBubble(busCommuter.x, busCommuter.id % 2 ? 'Otobüs geldi!' : 'Kaptan bekle!', 'neutral', 2.0)
      } else {
        const nearWalker = walkers.find(w => !w.crossing && Math.abs(w.x - playerX) < 10.5 && Math.abs(w.x - playerX) > 2.2)
        if (nearWalker) {
          if (temp <= 2 || weather >= 2) {
            const useBoza = night && winter >= 2 && nearWalker.id % 3 === 0
            const line = useBoza
              ? NIGHT_VENDOR_LINES[nearWalker.id % NIGHT_VENDOR_LINES.length]
              : COLD_LINES[nearWalker.id % COLD_LINES.length]
            this.pushBubble(nearWalker.x, line, useBoza ? 'warm' : 'cold', 2.2)
          } else if (weather === 1 && nearWalker.id % 3 === 0) {
            this.pushBubble(nearWalker.x, RAIN_LINES[nearWalker.id % RAIN_LINES.length], 'cold', 2.1)
          } else if (minutes >= 370 && minutes <= 495 && nearWalker.id % 4 === 0) {
            this.pushBubble(nearWalker.x, MORNING_LINES[nearWalker.id % MORNING_LINES.length], 'warm', 2.2)
          }
        }
      }
    }
  }
}
