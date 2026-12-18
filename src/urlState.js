// Two-way sync between filter state and the URL query string,
// so any filtered view is a shareable link.
// Exported because share.js builds `view=` into shared links and has to use
// the exact same spelling readFilters matches on.
export const slug = (s) => s.toLowerCase().replace(/\s+/g, '-')

// pill null means the HOME page. There is no 'All' any more: a bare URL is
// home, and any URL carrying a view is the list.
export const DEFAULTS = {
  pill: null, region: null, free: false, weekend: false, month: true, amenities: [], q: '', event: null,
}

// The short links for the holiday lights map (Dec 18, 2026):
//   nexplore.us/christmas-lights             the whole map
//   nexplore.us/christmas-lights/san-jose    the map pointed at that city
// Nothing in netlify.toml: the /* rule already serves the app on any path, and
// the app reads the path here. The city is whatever a house tour row carries
// in map_city, so a new city is a row in Supabase and its link just works.
// writeFilters puts the address back on "/" with the same view spelled out.
//   nexplore.us/christmas-walk/union-square  a walk tour, same mechanism
export const LIGHTS_PATH = /^\/christmas-(lights|walk)(?:\/([a-z0-9-]{1,40}))?\/?$/i
const HOLIDAY_PILL = 'Holiday Events'
// The two chips the lights chip replaced. An old link or bookmark carrying
// one would otherwise filter the page by a chip that is no longer drawn.
const OLD_LIGHT_CHIPS = ['drive-through', 'home-display']

export function readFilters(search, pillLabels, regions) {
  const p = new URLSearchParams(search)
  const findBySlug = (list, v) => list.find((x) => slug(x) === v) || null
  const path = typeof window !== 'undefined' ? window.location.pathname.match(LIGHTS_PATH) : null
  if (path && pillLabels.includes(HOLIDAY_PILL)) {
    const walk = path[1].toLowerCase() === 'walk'
    const city = path[2] ? path[2].toLowerCase() : null
    return {
      pill: HOLIDAY_PILL, region: null, free: false, weekend: false, month: true,
      // A walk link turns on its own chip once its tour card has loaded.
      amenities: walk ? [] : ['lights'], q: '', event: null, map: true, section: null, city: null,
      // Words, not the slug: if no tour card answers to it, the bar looks
      // it up as a city name, and "san jose" is one where "san-jose" is not.
      near: city ? city.replace(/-/g, ' ') : null, mi: 10,
      lightsLink: `${walk ? 'holiday-walk' : 'holiday-lights'}-map-${city || 'all'}`,
    }
  }
  const pillFromUrl = findBySlug(pillLabels, p.get('view') || '') || null
  const chipsFromUrl = (p.get('amenities') || '').split(',').map((s) => s.trim()).filter(Boolean)
  return {
    pill: pillFromUrl,
    region: findBySlug(regions, p.get('region') || ''),
    free: p.get('free') === '1',
    weekend: p.get('weekend') === '1',
    month: p.get('month') !== '0', // June default on unless explicitly off
    amenities: pillFromUrl === HOLIDAY_PILL
      ? [...new Set(chipsFromUrl.map((a) => (OLD_LIGHT_CHIPS.includes(a) ? 'lights' : a)))]
      : chipsFromUrl,
    q: p.get('q') || '',
    // Set by a shared link. App.jsx opens the event sheet over the list when
    // this matches a loaded row, and clears it when the sheet is closed.
    event: p.get('event') || null,
    // A shared map link. Opens on the map rather than the list, the same way
    // a shared category link opens on that category.
    map: p.get('map') === '1',
    // Deep link into a section of the home page. A query param rather than a
    // #hash on purpose: a hash is never sent to the server, so a #fall link
    // would preview as the generic home card. This one the edge function can
    // see, and give its own preview.
    section: p.get('section') || null,
    // Redesign: the Near [city] picker. Stored as the city name itself.
    city: p.get('city') || null,
    // The Near bar (Nov 16 2026): a zip or a city, with its miles. App.jsx
    // looks the place up again on load. "Use my location" is never written
    // here, so a shared link cannot carry anyone's position.
    near: (p.get('near') || '').trim().slice(0, 40) || null,
    mi: [5, 10, 15, 25].includes(Number(p.get('mi'))) ? Number(p.get('mi')) : 10,
  }
}

export function writeFilters(f) {
  const p = new URLSearchParams()
  if (f.pill) p.set('view', slug(f.pill))
  if (f.region) p.set('region', slug(f.region))
  if (f.free) p.set('free', '1')
  if (f.weekend) p.set('weekend', '1')
  if (!f.month) p.set('month', '0')
  if (f.amenities.length) p.set('amenities', f.amenities.join(','))
  if (f.q) p.set('q', f.q)
  // Kept in the URL while the sheet is open so a refresh, or a bookmark taken
  // mid-read, lands back on the same place.
  if (f.event) p.set('event', f.event)
  // So the address bar always describes what is on screen, which is also what
  // makes the map shareable without any extra plumbing.
  if (f.map) p.set('map', '1')
  // Kept, otherwise writeFilters strips it on mount and the scroll effect,
  // which reads the URL on every render, finds nothing on its second pass and
  // silently never scrolls.
  if (f.section) p.set('section', f.section)
  if (f.city) p.set('city', f.city)
  if (f.near) { p.set('near', f.near); if (f.mi && f.mi !== 10) p.set('mi', String(f.mi)) }
  const qs = p.toString()
  // A /christmas-lights short link has been read by now; the address goes
  // back to "/" with the view it stood for written out.
  const path = LIGHTS_PATH.test(location.pathname) ? '/' : location.pathname
  const url = qs ? `${path}?${qs}` : path
  window.history.replaceState(null, '', url)
}
