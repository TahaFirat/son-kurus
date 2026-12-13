/** Bir oyun yılı 112 gün. İskele'de ilk gün kış gündönümüne yakın başlar. */
export function daylight(day:number, minutes:number) {
  const season = (day - 1) * Math.PI / 56
  const summer = .5 - .5 * Math.cos(season)
  const rise = 7.35 - summer * 2.25
  const set = 17.15 + summer * 3
  const hour = minutes / 60
  const arc = (hour - rise) / (set - rise)
  const elevation = Math.sin(Math.PI * arc) * (.54 + .65 * summer)
  const light = Math.max(0, Math.min(1, .5 + elevation * 2.3))
  const dusk = Math.max(0, 1 - Math.abs(elevation) * 3.2)
  return { summer, light, dusk, elevation, arc }
}
