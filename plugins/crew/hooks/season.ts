/** From the first of December to Epiphany, by the clock on the wall. */
export function isChristmas (now: number) {
  const date = new Date(now)
  const [month, day] = [date.getMonth(), date.getDate()]
  return month === 11 || (month === 0 && day <= 6)
}
