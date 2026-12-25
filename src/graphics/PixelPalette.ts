import { districts } from '../data/StreetLayout.js'
import type { Vehicle } from './Traffic.js'

// Zengin, hue-shifted gece/akşam İstanbul piksel art paleti
export const ink = '#121324'
export const deep = '#1b1d33'
export const slate = '#333650'
export const cream = '#ffebc0'
export const warm = '#ffd080'
export const gold = '#f5a94c'
export const copper = '#b86843'

export const complexions = [
  ['#b76d4f', '#e1986e', '#f6bf92', '#89493c'],
  ['#995937', '#be7951', '#e6a675', '#673736'],
  ['#c88167', '#eba783', '#ffcfab', '#955043'],
  ['#825043', '#a86649', '#c68d62', '#5c3431']
]

// 7 bina türü için sıcak, uyumlu cephe vurgu paletleri [ana, gölge, parlama]
export const shopTrim: [string, string, string][] = [
  ['#2d6266', '#1e4249', '#569391'], // 0 Barınak
  ['#3c4e6e', '#28344e', '#657fa3'], // 1 Kütüphane
  ['#9e4233', '#6b2924', '#cc6b4d'], // 2 Fırın
  ['#375953', '#233b3b', '#5d8478'], // 3 Geri Dönüşüm Deposu
  ['#2c6c75', '#1d4954', '#5ba2a6'], // 4 Halk Kliniği
  ['#5f3b52', '#3f243a', '#8c5d78'], // 5 İş & Banka Ofisi
  ['#754b34', '#4e3024', '#a87450']  // 6 Emlak & Yatırım
]

// 6 semt için üst kat duvar paletleri [ana, gölge, taş vurgusu]
export const facades: [string, string, string][][] = [
  [['#36495f', '#263547', '#4e677e'], ['#3f576c', '#2c3e50', '#5b778d'], ['#2f4959', '#213542', '#476878']], // İskele
  [['#764546', '#542e34', '#986058'], ['#84553d', '#5c392a', '#a87556'], ['#6c3d49', '#4a2835', '#8c5762']], // Çarşı
  [['#664c56', '#47333e', '#866970'], ['#825e4d', '#5a3f36', '#a47d66'], ['#68534e', '#483838', '#897068']], // Hanlar
  [['#3b4652', '#28313c', '#536270'], ['#445056', '#2e383e', '#5e6e74'], ['#465063', '#303848', '#616e82']], // Atölyeler
  [['#52566d', '#383b50', '#70758f'], ['#5b455d', '#3e2d43', '#7b607b'], ['#385f5a', '#254241', '#538279']], // Yokuş
  [['#394261', '#272e47', '#535e82'], ['#3d4e6b', '#29364e', '#596e8f'], ['#52486c', '#38304d', '#70648d']]  // Son Durak
]

export const streetNames = districts.map(name => name.toLocaleUpperCase('tr-TR'))
export const districtTrim = ['#7adbd1', '#f6ba6f', '#e8b689', '#df9652', '#92c78a', '#a59ad9']
export const hash = (n: number) => Math.abs(Math.sin(n * 315.79) * 1738.31) % 1
export const round = Math.round
export const vehicleRoof: Record<Vehicle['type'], number> = { car: 31, taxi: 31, van: 39, minibus: 43, bus: 50 }

// 4x4 Bayer dithering eşiği (pürüzsüz gökyüzü ve ışık geçişleri için)
export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
]
