// SF Christmas Day Planner (Dec 2026): the pure logic, no React.
// A stop is a Holiday Events row in San Francisco. Which tile it sits under
// comes from its tags, and its planner numbers come from the `planner` jsonb
// column, so adding or fixing a stop is a Supabase edit, never a code change:
//
//   planner = { "a": 22, "k": 22,          price per adult / per kid, USD.
//                                          0 = free, missing = "check the site"
//               "open": 600, "close": 1260, minutes after midnight, optional
//               "mins": 90,                 typical time there
//               "days": [4,5,6,0],          weekdays it runs (0 = Sunday), optional
//               "dates": ["2026-12-18"] }   exact dates it runs, optional
//
// A row with no planner value still works: free rows cost $0, others say
// "check the site", and the time there falls back to the tile's default.

export const TYPES = [
  { key: 'market',  tag: 'christmas-market',   label: 'Christmas markets',          one: 'Christmas market',  color: '#1A6B4A', mins: 45 },
  { key: 'ice',     tag: 'ice-skating',        label: 'Ice skating',                one: 'Ice skating',       color: '#2F6FA8', mins: 90 },
  { key: 'lights',  tag: 'holiday-lights',     label: 'Holiday lights',             one: 'Holiday lights',    color: '#3B2A6B', mins: 60 },
  { key: 'classic', tag: 'sf-holiday-classic', label: 'SF Holiday Classics',        one: 'SF Holiday Classic', color: '#8A5A2B', mins: 30 },
]
const TYPE_BY_TAG = Object.fromEntries(TYPES.map((t) => [t.tag, t]))
export const typeOf = (key) => TYPES.find((t) => t.key === key)

// Supabase row -> planner stop. Null when the row belongs to no tile or has
// no coordinates (a stop with no pin cannot be routed).
export function toStop(row) {
  const names = (row.event_tags || []).map((x) => x && x.tags && x.tags.name).filter(Boolean)
  // Classics win over the other tiles so the Fairmont gingerbread house is not
  // also a "market"; then the tile order above.
  const type = names.includes('sf-holiday-classic') ? TYPE_BY_TAG['sf-holiday-classic']
    : TYPES.find((t) => names.includes(t.tag))
  const lat = Number(row.latitude), lng = Number(row.longitude)
  if (!type || !Number.isFinite(lat) || !Number.isFinite(lng) || !row.latitude) return null
  const p = row.planner && typeof row.planner === 'object' ? row.planner : {}
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const free = row.is_free === true
  return {
    id: row.id, type: type.key, title: row.title || '', address: row.address || '', lat, lng,
    start: row.start_date || null, end: row.end_date || null,
    hours: row.time_label || '', priceLabel: row.price_label || '', url: row.official_url || '', image: row.image_url || '',
    adult: num(p.a) ?? (free ? 0 : null), kid: num(p.k) ?? num(p.a) ?? (free ? 0 : null),
    open: num(p.open), close: num(p.close), mins: num(p.mins) ?? type.mins,
    days: Array.isArray(p.days) ? p.days : null, dates: Array.isArray(p.dates) ? p.dates : null,
  }
}

// Does this stop run on the picked date ("YYYY-MM-DD")?
export function runsOn(stop, date) {
  if (stop.start && date < stop.start) return false
  if (stop.end && date > stop.end) return false
  if (stop.dates) return stop.dates.includes(date)
  if (stop.days) { const [y, m, d] = date.split('-').map(Number); return stop.days.includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay()) }
  return true
}

export function fmtTime(m) {
  m = Math.round(m); const h = Math.floor(m / 60) % 24, mm = m % 60
  return `${h % 12 === 0 ? 12 : h % 12}:${mm < 10 ? '0' : ''}${mm} ${h >= 12 ? 'PM' : 'AM'}`
}

// Street miles, roughly: straight line x 1.3.
export function miles(a, b) {
  const R = 3958.8, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x)) * 1.3
}
export const walkMins = (a, b) => Math.max(1, Math.round(miles(a, b) * 20))
export const driveMins = (a, b) => Math.round(miles(a, b) * 6) + 8 // + parking

export function stopCost(stop, adults, kids) {
  if (stop.adult == null) return null
  return stop.adult * adults + (stop.kid ?? stop.adult) * kids
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
export const familyText = (adults, kids) => plural(adults, 'adult') + (kids ? `, ${plural(kids, 'kid')}` : '')
export function costLine(stop, adults, kids) {
  if (stop.adult == null) return stop.priceLabel && !/see (the )?(event )?site/i.test(stop.priceLabel) ? `${stop.priceLabel} · check the event site` : 'Price on the event site'
  const total = stopCost(stop, adults, kids)
  if (total === 0) return 'Free for everyone'
  const kidPart = kids ? ` + ${plural(kids, 'kid')} × ${stop.kid === 0 ? 'free' : '$' + stop.kid}` : ''
  return `${plural(adults, 'adult')} × $${stop.adult}${kidPart} = $${total}`
}

// The timed day. `ids` is the order the family picked.
export function buildDay(ids, byId, { start = 600, mode = 'walk', adults = 2, kids = 2, dur = {} } = {}) {
  let t = start, total = 0, unknown = 0, prev = null
  const items = []
  ids.forEach((id, i) => {
    const s = byId[id]; if (!s) return
    let leg = null
    if (prev) {
      const mi = miles(prev, s), mins = mode === 'walk' ? walkMins(prev, s) : driveMins(prev, s)
      t += mins
      leg = { mins, miles: mi, long: mode === 'walk' && mins > 30 }
    }
    const notes = []
    if (s.open != null && t < s.open) { notes.push(`Opens at ${fmtTime(s.open)}, so you start then.`); t = s.open }
    const d = dur[id] ?? s.mins, arrive = t, leave = t + d
    if (s.close != null && leave > s.close) notes.push(`Ends at ${fmtTime(s.close)}. Move it earlier or shorten the stop.`)
    t = leave; prev = s
    const cost = stopCost(s, adults, kids)
    if (cost == null) unknown++; else total += cost
    items.push({ n: i + 1, stop: s, arrive, leave, mins: d, leg, notes, cost })
  })
  return { items, total, unknown, end: items.length ? items[items.length - 1].leave : start }
}

// Things within `within` walking minutes of any picked stop, nearest first.
export function closeBy(stops, ids, byId, within, limit = 4) {
  const picked = ids.map((id) => byId[id]).filter(Boolean)
  if (!picked.length) return []
  return stops.filter((s) => !ids.includes(s.id)).map((s) => {
    let best = null, from = null
    picked.forEach((p) => { const m = walkMins(p, s); if (best == null || m < best) { best = m; from = p } })
    return { stop: s, mins: best, from }
  }).filter((x) => x.mins <= within).sort((a, b) => a.mins - b.mins).slice(0, limit)
}

export function routeUrl(ids, byId, mode) {
  const pts = ids.map((id) => byId[id]).filter(Boolean).map((s) => `${s.lat},${s.lng}`)
  let u = `https://www.google.com/maps/dir/?api=1&travelmode=${mode === 'walk' ? 'walking' : 'driving'}`
  if (pts.length) { u += `&destination=${pts[pts.length - 1]}`; if (pts.length > 1) u += `&origin=${pts[0]}`; if (pts.length > 2) u += `&waypoints=${pts.slice(1, -1).join('%7C')}` }
  return u
}

// The plan as a link, and back. Small on purpose: ids, order and settings only.
export function planToQuery(p) {
  const q = new URLSearchParams()
  if (p.date) q.set('d', p.date)
  if (p.ids.length) q.set('plan', p.ids.join('.'))
  q.set('start', String(p.start)); q.set('a', String(p.adults)); q.set('k', String(p.kids)); q.set('m', p.mode === 'drive' ? 'd' : 'w')
  return q.toString()
}
export function queryToPlan(search) {
  const q = new URLSearchParams(search)
  if (!q.has('plan') && !q.has('d')) return null
  const int = (k, lo, hi, def) => { const v = parseInt(q.get(k), 10); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def }
  return {
    date: /^\d{4}-\d{2}-\d{2}$/.test(q.get('d') || '') ? q.get('d') : null,
    ids: (q.get('plan') || '').split('.').map((x) => parseInt(x, 10)).filter(Number.isFinite).slice(0, 12),
    start: int('start', 360, 1320, 600), adults: int('a', 1, 8, 2), kids: int('k', 0, 8, 2), mode: q.get('m') === 'd' ? 'drive' : 'walk',
  }
}
