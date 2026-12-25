// يولّد مواقع الخريطة النموذجية من حساب فلكي حقيقي للحظة ثابتة (لا تخص أي شخص).
// Usage: node scripts/sample-chart.mjs
import * as A from 'astronomy-engine'
const date = new Date('1996-05-14T04:20:00Z') // 07:20 Cairo summer time
const lat = 30.04, lng = 31.24
const lonOfDate = (body, d) => {
  if (body === 'Moon') return A.EclipticGeoMoon(d).lon
  if (body === 'Sun') return A.SunPosition(d).elon
  return A.SphereFromVector(A.RotateVector(A.Rotation_EQJ_ECT(d), A.GeoVector(body, d, true))).lon
}
const out = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'].map(b => {
  const a = lonOfDate(b, date), c = lonOfDate(b, new Date(+date + 36e5))
  return { id: b.toLowerCase(), longitude: +a.toFixed(2), retrograde: ((c - a + 540) % 360) - 180 < 0 }
})
const r = Math.PI / 180, lst = ((A.SiderealTime(date) * 15 + lng) % 360) * r, e = A.e_tilt(A.MakeTime(date)).tobl * r
const asc = (Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(e) + Math.tan(lat * r) * Math.sin(e))) / r + 360) % 360
console.log({ asc: +asc.toFixed(2) }, out)
