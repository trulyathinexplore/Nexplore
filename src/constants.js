
// Pill config — each pill declares HOW it filters.
// type: 'all' | 'eventType' | 'category' | 'tagGroup'
// fixedAmenities (optional): a curated, always-shown sub-pill list. If absent,
// sub-pills are computed dynamically from whatever tags exist on matching events (unchanged default behavior).
// 'All' was removed deliberately. A bare nexplore.us now means the HOME page,
// not "show me everything", so All had nothing left to do. Home is also what
// gives search its reach across every category: no pill active means search
// is unscoped, which is the one job All was still quietly doing.
export const PILLS = [
  { label: 'Playground',    type: 'category',  value: 'Playground',
    fixedAmenities: ['free', 'restrooms', 'parking-onsite', 'splash-pad', 'toddler-area', 'inclusive-playground', 'reservable-picnic', 'bbq-grills', 'dog-friendly', 'bike-track'] },
  // Indoor Play (Oct 2026). Chips are KINDS of place; features such as Toddler
  // zone, Drop-in and Socks required are badges on the card, not filters.
  // Matched by category NAME so no id has to be hardcoded.
  { label: 'Indoor Play', type: 'category', value: 'Indoor Play', expandable: true,
    fixedAmenities: ['indoor-playground', 'free-space', 'arcade', 'mini-golf', 'trampoline-park', 'indoor-activity', 'bowling'] },
  // expandable: Learn more opens the card in place instead of linking out.
  // Only for pills whose rows are event-shaped, meaning they have a date, a
  // ticket and a description worth reading before deciding. A playground has
  // none of those, so it keeps the link out.
  { label: 'Events',        type: 'eventType', value: 'event', expandable: true },
  // hidden: the pill stays in this list so every link ever shared with
  // ?view=Water%20Play still resolves and still filters correctly. It is only
  // dropped from the pill ROW in App.jsx. Water play season is over; delete
  // the flag to bring it back in May, no other change needed.
  { label: 'Water Play',    type: 'tagGroup',  value: 'water-feature', hidden: true,
    fixedAmenities: ['free', 'waterparks', 'splash-pad', 'swim-lakes', 'fountain'] },
  {
    label: 'Pumpkin Patches',
    type: 'category',
    value: 14,
    hidden: true, // season over (RAG, 2026-11-03). Delete to bring back in September.
    // 'free-admission' rather than 'free', and only on this pill. A patch can be
    // free to walk into while its hayrides, corn maze and rides all cost money,
    // so 'free' overpromises here. 'free' stays the special case in App.jsx that
    // reads the is_free column; 'free-admission' is an ordinary tag, so it needs
    // no code change. Every other pill keeps 'free' and is untouched.
    expandable: true,
    fixedAmenities: ['dog-friendly', 'wheelchair-accessible', 'free-admission', 'rides-games']
  },
  {
    label: 'Halloween',
    type: 'seasonalType',
    value: 'halloween',
    hidden: true, // season over (RAG, 2026-11-03). Delete to bring back in September.
    expandable: true,
    // A chosen set, replacing the scraped one that produced "Light
    // installations" and "Night event". The order is deliberate: the first two
    // are the questions a parent asks before any other, will it frighten my
    // kid and does it cost anything.
    //
    // `home-display` is the SAME tag the Holiday pill uses, on purpose. A
    // decorated private house is a decorated private house whether the lights
    // are orange or green, and several of these addresses are literally the
    // same house in both seasons: 697 Sonoma Ave in Livermore is Christmas on
    // Sonoma in December and Frightmare in October. One tag means tagging a
    // house once, and it means the label map only has to carry one word for it.
    // 'train-ride' is the Holiday Events tag, reused. Here it reads
    // "Halloween train rides" (see PAGE_AMENITY_LABELS below).
    // 'trick-or-treat-street' (Oct 27, 2026) is the ONE new chip for the
    // Halloween map. It is a map_kind, not a tag: App.jsx matches it against
    // ev.mapKind === 'street' so a street row needs no tag to show up here.
    fixedAmenities: ['no-spooks', 'free', 'family-friendly', 'haunted-maze', 'home-display', 'train-ride', 'trick-or-treat-street'],
  },
  { label: 'Fruit Picking',  type: 'category', value: 17,
    hidden: true, // season over (RAG, 2026-11-03). Delete to bring back in late summer.
    fixedAmenities: ['apple-picking'] },
  { label: 'Holiday Events', type: 'category', value: 16, expandable: true,
    // Trains is `train-ride` and Ice rink is `ice-skating`; drive-through and
    // santa-photos already exist from the holiday import. Only
    // christmas-village was new.
    //
    // Seven is on the long side for a row that scrolls sideways on a phone.
    // The first three fit without scrolling, so Free, Home display and Drive
    // through lead deliberately: they are the ones that narrow the list most.
    // 'holiday-show' added 2026-11-03 for Nutcracker, puppet shows, holiday
    // concerts and the like; tag rows with it in event_tags.
    // Order set by RAG 2026-11-03: Free, Ice rink, Christmas village, Santa
    // photos, Trains, Drive through, Yard displays, Holiday shows.
    // 2026-12-10 (RAG): the Christmas village chip is now Christmas market.
    // It reads the `christmas-market` tag: holiday markets, craft fairs,
    // boutiques, night markets, and the villages that have shops. A village
    // with no shops keeps `christmas-village` (card badge and map pin only,
    // no chip).
    // 2026-12-18 (RAG): Drive through and Yard displays are ONE chip now,
    // "Holiday lights". Its key is `lights`, which is not a tag: it matches
    // any row tagged with one of HOLIDAY_LIGHT_TAGS (see App.jsx,
    // matchesAmenity), so nothing was retagged and a row joins the chip by
    // getting `drive-through`, `home-display` or `christmas-street`. It is
    // deliberately NOT the `holiday-lights` tag: that one belongs to the SF
    // day planner (ZooLights, Lightscape, Let's Glow).
    fixedAmenities: ['free', 'ice-skating', 'christmas-market', 'santa-photos',
                     'train-ride', 'lights', 'holiday-show'] },
  { label: 'County Fairs',  type: 'tagGroup',  value: 'county-fair', hidden: true },
  // Train Rides and Amusement Parks, Nov 5 2026. Matched by category NAME, so
  // no id is hardcoded here and the SQL can create the category however it
  // likes. Holiday trains are NOT in this pill: a railway's December product
  // has its own dates, hours, price and ticket page, so it lives as a separate
  // row under Holiday Events and ages out on its end_date. See the backlog.
  { label: 'Train Rides',   type: 'category',  value: 'Train Ride',
    fixedAmenities: ['free', 'steam-train', 'miniature-train', 'open-year-round', 'wheelchair-accessible'] },
  { label: 'Amusement Parks', type: 'category', value: 'Amusement Park',
    fixedAmenities: ['toddler-rides', 'water-rides', 'open-year-round', 'free-parking'] },
  { label: 'Zoo & Aquarium', type: 'category', value: ['Zoo', 'Aquarium']},
  { label: 'Museum',        type: 'category',  value: 'Museum' },
  { label: 'Beaches',       type: 'category',  value: 'Beach',
    fixedAmenities: ['tidepool', 'parking-onsite', 'restrooms', 'wheelchair-accessible', 'free'] },
  {
    label: 'Boat Rides',
    type: 'category',
    value: 18,
    // No price anywhere on these cards. See HIDE_PRICE_PILLS below — the units
    // are not comparable, so a number on the card misleads rather than informs.
    fixedAmenities: ['dog-friendly', 'wheelchair-accessible', 'open-year-round', 'kayaks', 'ferry'],
  },
]

// The count line above a list: "37 pumpkin patches to visit" rather than
// "37 things to do". Generic wording tells a parent nothing; the category's
// own noun tells them exactly what they are looking at.
//
// A noun alone is not enough, because the verb does not carry: "16 boat rides
// to visit" is wrong. So both live here, per pill, in one place to edit.
//
// The nouns deliberately match the `noun` field in the edge function's VIEWS
// map (netlify/edge-functions/og-preview.js), so a card and the link preview
// of that same category agree with each other. Change one, change the other.
//
// `one` is the singular. "1 pumpkin patches to visit" is exactly the kind of
// thing that ships and then irritates you for a month.
const COUNT_WORDS = {
  'Playground':      { one: 'playground',      many: 'playgrounds',      verb: 'to explore' },
  'Events':          { one: 'event',           many: 'events',           verb: 'to check out' },
  'Water Play':      { one: 'water play spot', many: 'water play spots', verb: 'to splash at' },
  'Pumpkin Patches': { one: 'pumpkin patch',   many: 'pumpkin patches',  verb: 'to visit' },
  'Halloween':       { one: 'Halloween event', many: 'Halloween events', verb: 'to check out' },
  'Fruit Picking':   { one: 'farm',            many: 'farms',            verb: 'to visit' },
  'Holiday Events':  { one: 'holiday event',   many: 'holiday events',   verb: 'to check out' },
  'County Fairs':    { one: 'county fair',     many: 'county fairs',     verb: 'to visit' },
  'Zoo & Aquarium':  { one: 'zoo & aquarium',  many: 'zoos & aquariums', verb: 'to explore' },
  'Museum':          { one: 'museum',          many: 'museums',          verb: 'to explore' },
  'Beaches':         { one: 'beach',           many: 'beaches',          verb: 'to visit' },
  'Boat Rides':      { one: 'boat ride',       many: 'boat rides',       verb: 'to take' },
  'Indoor Play':     { one: 'indoor spot',     many: 'indoor spots',     verb: 'to play' },
  'Train Rides':     { one: 'train ride',      many: 'train rides',      verb: 'to take' },
  'Amusement Parks': { one: 'amusement park',  many: 'amusement parks',  verb: 'to visit' },
}

// Falls back to the old wording when a pill has no entry, so adding a pill
// without touching this map degrades to "N things to do" rather than breaking.
export function countLabel(pillLabel, n) {
  const w = COUNT_WORDS[pillLabel]
  if (!w) return `${n} thing${n !== 1 ? 's' : ''} to do`
  return `${n} ${n === 1 ? w.one : w.many} ${w.verb}`
}

// Pills where a price on the card would mislead rather than inform.
//
// Boat Rides is the case that forced this. Its prices are not merely different
// numbers, they are different UNITS: the Oakland ferry is $5.10 per person,
// Edgewater's Whaly is $99 an hour for up to five people, and Boat Sausalito is
// $399 for two hours for twelve. Rendering "$5" and "$99" side by side invites
// a comparison that is simply false.
//
// It also keeps the site off stale fares. Ferry prices changed in July 2026 and
// the Angel Island schedule changed in September; linking out to the operator
// means Nexplore is never the thing quoting a wrong number.
//
// Pumpkin patch admission genuinely IS comparable, so it keeps its prices.
//
// Train Rides and Amusement Parks join it for the same reason (Nov 5 2026).
// A train is priced per ride ($4 at Tilden) and a theme park per day with
// variable pricing that moves week to week ($50 to $90 at Great America), so
// one number on a card is either stale or compares two different things. The
// card links out; the operator quotes the price.
export const HIDE_PRICE_PILLS = ['Boat Rides', 'Train Rides', 'Amusement Parks']
export const hidesPrice = (pillLabel) => HIDE_PRICE_PILLS.includes(pillLabel)

// The same question answered from an EVENT rather than the active pill.
//
// Needed because price suppression cannot be a property of the current view: a
// search, or a shared ?event= link, renders a mixed list with no pill active at
// all, and a Boat Rides card has to stay priceless wherever it appears.
//
// Derived from PILLS rather than hand-listed, so adding a pill to
// HIDE_PRICE_PILLS is the only edit needed.
const HIDE_PRICE_CATEGORY_VALUES = PILLS
  .filter((p) => HIDE_PRICE_PILLS.includes(p.label) && p.type === 'category')
  .flatMap((p) => (Array.isArray(p.value) ? p.value : [p.value]))

export const hidesPriceForEvent = (ev) =>
  !!ev && HIDE_PRICE_CATEGORY_VALUES.some((v) => v === ev.categoryId || v === ev.category)
 
export const REGIONS = ['San Francisco', 'East Bay', 'South Bay', 'Peninsula', 'North Bay', 'Tri-Valley']
 
// A city missing from this map is not merely unsorted: it is INVISIBLE to
// region filtering, silently. Twenty-six cities had venues and no region,
// including Tracy with 69 and Brentwood with 34, so a parent in Tracy filtering
// to their own area got nothing and had no way to tell why.
//
// Anything added here must also exist in the region chips, or it sorts into a
// region nobody can select.
//
// Judgment calls worth knowing about, since none of these have one right answer:
//   Tracy and Mountain House are San Joaquin County, not the Bay Area at all.
//   They are in Tri-Valley because that is the region a Tracy family drives
//   into, and 75 venues is too many to leave unreachable.
//   Capitola sits with Santa Cruz and Aptos in South Bay, which is
//   geographically generous but matches how people search.
//   Vallejo is North Bay; it is Solano County and reads that way to locals.
//   Brentwood, Antioch, Byron and Clayton are far East Bay, kept in East Bay
//   rather than given a region of their own until the counts justify one.
export const REGION_CITIES = {
  'San Francisco': ['San Francisco'],
  'East Bay':      ['Oakland', 'Berkeley', 'Hayward', 'San Leandro', 'Fremont', 'Alameda', 'Richmond',
                    'Union City', 'Newark', 'Castro Valley', 'San Lorenzo', 'San Pablo', 'Concord',
                    'Pleasant Hill', 'Moraga', 'Brentwood', 'Antioch', 'Byron', 'Clayton'],
  'South Bay':     ['San Jose', 'Santa Clara', 'Sunnyvale', 'Mountain View', 'Palo Alto', 'Cupertino',
                    'Milpitas', 'Aptos', 'Santa Cruz', 'Los Gatos', 'Saratoga', 'Campbell',
                    'Los Altos', 'Morgan Hill', 'Gilroy', 'Capitola'],
  'Peninsula':     ['San Mateo', 'Redwood City', 'Burlingame', 'South San Francisco', 'Daly City',
                    'Millbrae', 'Half Moon Bay', 'Moss Beach', 'San Gregorio', 'Pescadero',
                    'San Carlos', 'Woodside'],
  'North Bay':     ['Mill Valley', 'San Rafael', 'Novato', 'Sausalito', 'Tiburon', 'Pacific Grove',
                    'Vallejo'],
  'Tri-Valley':    ['Dublin', 'Pleasanton', 'Livermore', 'San Ramon', 'Danville', 'Walnut Creek',
                    'Sunol', 'Tracy', 'Mountain House'],
}
 
// All cities across all regions (for location search matching)
export const ALL_CITIES = Object.values(REGION_CITIES).flat()
 
// Keyword → pill label mapping for search intent detection
export const KEYWORD_PILL_MAP = {
  'Water Play': [
    'splash pad', 'splashpad', 'water play', 'water park', 'water feature',
    'water fountain', 'water fountains', 'fountain', 'water fun',
    'playgrounds with water', 'water play area', 'water play areas',
    'water station', 'spray park', 'spray pad', 'spray ground',
    'kids water', 'water kids', 'wet play', 'water sprinkler',
    'interactive fountain', 'water jets', 'splash zone',
  ],
  'County Fairs': [
    'county fair', 'county fairs', 'fair', 'fairs',
    'summer fair', 'carnival', 'carnival rides',
  ],
  'Pumpkin Patches': [
    'pumpkin', 'pumpkins', 'pumpkin patch', 'pumpkin patches',
    'pumpkin picking', 'corn maze', 'hay ride', 'hayride',
    'fall harvest', 'harvest festival',
  ],
  'Beaches': [
    'tidepool', 'tide pool', 'tide pools', 'tidepooling', 'tide pooling',
    'starfish', 'beach', 'beaches', 'marine life', 'sea creatures',
    'intertidal', 'rocky shore', 'coastal exploration',
  ],
}
 
// Given a search string, return the pill label it maps to (or null)
export function detectPillFromSearch(searchStr) {
  if (!searchStr) return null
  const s = searchStr.toLowerCase().trim()
  for (const [pillLabel, keywords] of Object.entries(KEYWORD_PILL_MAP)) {
    if (keywords.some((kw) => s.includes(kw))) return pillLabel
  }
  return null
}
 
// Given a search string, extract a city name if present
export function detectCityFromSearch(searchStr) {
  if (!searchStr) return null
  const s = searchStr.toLowerCase().trim()
  return ALL_CITIES.find((city) => s.includes(city.toLowerCase())) || null
}
 
export const CARD_BG = ['#E8F5EE', '#F5F0E8', '#E8F0F5', '#F5E8F0', '#F0F5E8', '#F0E8F5']
export const cardBg = (id) => CARD_BG[Math.abs(Number(id) || 0) % CARD_BG.length]
 
// Does an event satisfy the active pill?
export function matchesPill(ev, pill) {
  if (!pill || pill.type === 'all') return true
  if (pill.type === 'eventType') return ev.eventType === pill.value
  if (pill.type === 'category') {
    const vals = Array.isArray(pill.value) ? pill.value : [pill.value]
    return vals.includes(ev.categoryId) || vals.includes(ev.category)
  }
  if (pill.type === 'tagGroup') return ev.tags.some((t) => t.tag_group === pill.value)
  if (pill.type === 'seasonalType') return ev.seasonalType === pill.value
  return true
}
 
// Sub-filter tags to always exclude from amenity pills
export const EXCLUDED_AMENITY_TAGS = ['family-friendly', 'family friendly']
 
// Amenity emoji and label mapping for pumpkin patches
export const AMENITY_LABELS = {
  'free': '💚 Free',
  // Not a tag: any listing with a coupon or a live giveaway (Nov 16 2026).
  // App.jsx adds it to a page's chip row only when that page has one.
  'deals': '🏷️ Deals',
  'restrooms': '🚻 Restrooms',
  'parking-onsite': '🅿️ Parking lot',
  'splash-pad': '💦 Splash pad',
  'toddler-area': '🧸 Toddler area',
  'inclusive-playground': '♿ Inclusive',
  'reservable-picnic': '🎉 Reservable picnic',
  'bbq-grills': '🔥 BBQ grills',
  'dog-friendly': '🐕 Dog friendly',
  'picnic-area': '🧺 Picnic area',
  'wheelchair-accessible': '♿ Accessible',
  'rides-games': '🎡 Rides & Games',
  // Halloween and Holiday sub-pills. The label is what people read; the key is
  // the tag in the database, and several keys deliberately predate the label so
  // existing tagging keeps working.
  'no-spooks': '🧸 No spooks',
  'family-friendly': '👪 Family friendly',
  'haunted-maze': '🕸 Haunted maze',
  'home-display': '🏠 Yard displays',
  'drive-through': '🚙 Drive through',
  // The Holiday Events chip that replaced the two above (Dec 18 2026), and
  // the badge for a whole street or neighborhood that decorates.
  'lights': '✨ Holiday lights',
  'christmas-street': '✨ Christmas street',
  // Label widened 2026-12-10 (RAG): photos, breakfast, brunch and tea with
  // Santa, Santa visits. The tag stays `santa-photos` so nothing is retagged.
  'santa-photos': '🎅 Santa meetups',
  'train-ride': '🚂 Trains',
  'ice-skating': '⛸ Ice rink',
  'holiday-show': '🎭 Holiday shows',
  'christmas-market': '🛍 Christmas market',
  'christmas-village': '🎄 Christmas village',
  'free-admission': 'Free admission',
  // Indoor Play kinds (chips)
  'indoor-playground': '🛝 Indoor playgrounds',
  'free-space': '🆓 Free spaces',
  'arcade': '🕹️ Arcades',
  'mini-golf': '⛳ Mini golf',
  'trampoline-park': '🤸 Trampoline parks',
  'indoor-activity': '🧩 Indoor activities',
  'bowling': '🎳 Bowling',
  'bike-track': '🚲 Bike tracks',
  // Train Rides and Amusement Parks chips (Nov 5 2026)
  'steam-train': '🚂 Steam trains',
  'miniature-train': '🚃 Miniature trains',
  'toddler-rides': '🧸 Rides for toddlers',
  'water-rides': '💦 Water rides',
  'free-parking': '🅿️ Free parking',
  // Badges only (cards and the detail sheet)
  'toddler-area': '🧸 Toddler zone',
  'big-kids': '🧗 Big kids',
  'drop-in': '🚪 Drop-in',
  'cafe': '☕ Café',
  'birthday-parties': '🎂 Birthday parties',
  'socks-required': '🧦 Socks required',
  'waiver-required': '📝 Waiver',
  'indoor-outdoor': '🌤️ Indoor + outdoor',
  'bumpers': '🎳 Bumpers',
  'bowling-ramps': '🛝 Ramps for little kids',
  'kids-bowl-free': '🆓 Kids Bowl Free',
  'helmet-required': '⛑️ Helmet required',
  'beginner-friendly': '🌱 Beginner friendly',
  'balance-bikes': '🚲 Balance bikes OK',
  'free-parking': '🅿️ Free parking',
}

// ---------------------------------------------------------------------------
// Card badges (Oct 2026). White outlined badges on the card, in this order.
// Default for a category: its own filter chips minus the price ones (Free,
// Free admission live on the photo instead). A category listed here overrides
// that. 'free-parking' is virtual: parking_info starting with "Free".
// Playground keeps its own info line and is not covered by this.
// ---------------------------------------------------------------------------
const CARD_BADGES = {
  // Holiday Events: the page's own chips, plus Open year round for the rinks
  // that never close (RAG, Nov 16 2026). It is a label on the card and the
  // detail sheet only. It is NOT in the pill's fixedAmenities, so it does not
  // become a filter chip.
  'Holiday Events': ['ice-skating', 'open-year-round', 'christmas-market', 'christmas-village', 'santa-photos',
                     'train-ride', 'drive-through', 'christmas-street', 'home-display', 'holiday-show'],
  'Pumpkin Patches': ['dog-friendly', 'wheelchair-accessible', 'free-parking', 'rides-games'],
  'Halloween': ['family-friendly', 'no-spooks', 'home-display', 'haunted-maze', 'train-ride'],
  'Indoor Play': ['indoor-outdoor', 'toddler-area', 'big-kids', 'drop-in', 'cafe', 'birthday-parties',
                  'socks-required', 'waiver-required', 'bumpers', 'bowling-ramps', 'kids-bowl-free'],
}
const PRICE_CHIPS = ['free', 'free-admission']

// Which pill a listing belongs to, for badges and the sheet's Back link, even
// when it is shown with no pill active (search, a shared ?event= link).
export function pillForEvent(ev, activeLabel) {
  if (activeLabel && activeLabel !== 'Events') return activeLabel
  const p = PILLS.find((x) => x.type !== 'eventType' && matchesPill(ev, x))
  return p ? p.label : activeLabel || null
}

export function hasFreeParking(ev) {
  return /^\s*free\b/i.test(ev?.parkingInfo || '')
}

// Badge ids for a card, in display order. Empty for Playground.
export function badgesFor(ev, pillLabel) {
  const label = pillForEvent(ev, pillLabel)
  if (!label || label === 'Playground') return []
  const pill = PILLS.find((x) => x.label === label)
  const list = CARD_BADGES[label] || (pill?.fixedAmenities || []).filter((a) => !PRICE_CHIPS.includes(a))
  const names = new Set((ev.tags || []).map((t) => t && t.name))
  return list.filter((id) => (id === 'free-parking' ? hasFreeParking(ev) : names.has(id)))
}

export function badgeLabel(id, pillLabel) {
  return PAGE_AMENITY_LABELS[pillLabel]?.[id] || AMENITY_LABELS[id] || id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

// ---- Coupons and giveaways (Nov 16 2026) ----------------------------------
// Colors come from the approved prototype: gold for a coupon, purple for a
// giveaway. Both pass contrast with their text color.
// "Concord, CA" for the place line on a card (RAG, Nov 16 2026: the bare city
// read as an afterthought, and without a state it did not read as a place).
// A listing with no city falls back to its area ("Bay Area"), which is a
// region, so it gets no state.
export function placeLabel(ev) {
  const city = (ev?.city || '').trim()
  if (!city) return (ev?.area || '').trim()
  if (/,\s*[A-Za-z]{2}$/.test(city)) return city
  return `${city}, ${ev.state || 'CA'}`
}

export const DEAL_COLORS = {
  couponBg: '#F2B632', couponFg: '#3A2A00',
  giveawayBg: '#6B3FA0', giveawayFg: '#FFFFFF',
}

// The gold badge on a card. "10% off with code" when there is a code to copy,
// just "10% off" when the deal is a link, and a plain fallback when the
// discount text was left empty.
export function couponBadgeText(ev) {
  const d = (ev?.couponDiscount || '').trim()
  if (d) return ev.couponCode ? `${d} with code` : d
  return ev?.couponCode ? 'Coupon code' : 'Deal'
}

// "Dec 20" for the giveaway box. Empty when no end date is set.
export function giveawayEndLabel(ev) {
  if (!ev?.giveawayEnd) return ''
  const d = new Date(ev.giveawayEnd + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// "Back to all pumpkin patches" on the detail sheet.
export function backLabel(pillLabel) {
  const w = COUNT_WORDS[pillLabel]
  return w ? `Back to all ${w.many}` : 'Back to the list'
}
 
// The same tag can read differently on one page. Checked before AMENITY_LABELS.
export const PAGE_AMENITY_LABELS = {
  'Halloween': { 'train-ride': '🚂 Halloween train rides', 'trick-or-treat-street': '🍬 Trick or treat streets', 'self-guided-tour': '🗺 Self-guided tour' },
}

// Extract amenities from description field (for pumpkin patches with emoji badges)
export function extractAmenitiesFromDescription(description) {
  if (!description) return []
  const amenities = []
  if (description.includes('🐕') || description.includes('Dog Friendly')) {
    amenities.push('dog-friendly')
  }
  if (description.includes('♿') || description.includes('Accessible')) {
    amenities.push('wheelchair-accessible')
  }
  if (description.includes('💚') || description.includes('Free Admission')) {
    amenities.push('free')
  }
  if (description.includes('🎡') || description.includes('Rides & Games')) {
    amenities.push('rides-games')
  }
  return amenities
}

// ---------------------------------------------------------------------------
// Per-pill theming.
//
// Only Pumpkin Patches deviates. Every other pill resolves to DEFAULT, whose
// values are copied verbatim from what the components hardcoded before, so
// nothing outside that one pill changes appearance.
//
// The split in the pumpkin theme is deliberate: BLACK carries every action
// (Directions, Learn more) so it stays legible against the orange pumpkin
// photography, and ORANGE carries identity (card outline, active pill, active
// amenity chip). The FREE badge is the one element that sits on top of a photo,
// which is why it inverts to a white pill rather than a coloured one.
// ---------------------------------------------------------------------------
const DEFAULT_THEME = {
  cardBorder: '0.5px solid #E2DDD6',
  freeBadgeBg: '#1A6B4A',
  freeBadgeFg: 'white',
  dateFg: '#C94F2C',
  dirBg: 'white',
  dirBorder: '0.5px solid #1A6B4A',
  dirFg: '#1A6B4A',
  learnBg: '#F7F4EF',
  learnBorder: '0.5px solid #E2DDD6',
  learnFg: '#1A6B4A',
  pillActiveBg: '#2D2D2D',
  pillActiveBorder: '#2D2D2D',
  chipOnBg: '#1A6B4A',
  chipOnBorder: '#1A6B4A',
  chipOnFg: 'white',
  accent: '#1A6B4A',
  accentSoft: '#E8F5EE',
}

const PUMPKIN_THEME = {
  ...DEFAULT_THEME,
  cardBorder: '1px solid #EFCFB6',
  freeBadgeBg: 'white',
  freeBadgeFg: '#2D2D2D',
  // CTAs stay GREEN on every pill. Orange is the pumpkin pill's accent, not a
  // button colour, and black buttons were the other half of the same problem.
  // The pill chip, the date line and the amenity chips still carry the season.
  dirBg: 'white',
  dirBorder: '0.5px solid #1A6B4A',
  dirFg: '#1A6B4A',
  learnBg: '#1A6B4A',
  learnBorder: '0.5px solid #1A6B4A',
  learnFg: 'white',
  pillActiveBg: '#C94F2C',
  pillActiveBorder: '#C94F2C',
  chipOnBg: '#C94F2C',
  chipOnBorder: '#C94F2C',
  chipOnFg: 'white',
  accent: '#C94F2C',
  accentSoft: '#FEF0E6',
}

const PILL_THEMES = { 'Pumpkin Patches': PUMPKIN_THEME }

export function themeFor(pillLabel) {
  return PILL_THEMES[pillLabel] || DEFAULT_THEME
}

// ---------------------------------------------------------------------------
// Map pin per category. Defined for every pill so maps stay consistent as more
// categories get one, but only the pills in MAP_ENABLED_PILLS (App.jsx) show a
// map today. Fruit Picking is deliberately left on the default until decided.
// ---------------------------------------------------------------------------
const DEFAULT_PIN = { color: '#1A6B4A', selected: '#124D35', icon: '📍' }
const PIN_STYLES = {
  'Playground':      { color: '#7A4BB5', selected: '#553286', icon: '🛝' },
  'Pumpkin Patches': { color: '#C94F2C', selected: '#963A20', icon: '🎃' },
  'Halloween':       { color: '#2D2D2D', selected: '#000000', icon: '👻' },
  'Water Play':      { color: '#2A7BC0', selected: '#1B5A8F', icon: '💦' },
  'Beaches':         { color: '#1E9A9A', selected: '#136F6F', icon: '🏖' },
  'Boat Rides':      { color: '#1F3A6B', selected: '#12254A', icon: '⛵' },
  'Zoo & Aquarium':  { color: '#8A5A2B', selected: '#633F1C', icon: '🦁' },
  'Museum':          { color: '#6B6B6B', selected: '#4A4A4A', icon: '🏛' },
  'County Fairs':    { color: '#D0487A', selected: '#A03259', icon: '🎡' },
  'Events':          { color: '#1A6B4A', selected: '#124D35', icon: '📅' },
  'Indoor Play':     { color: '#D9822B', selected: '#A65F1A', icon: '🛝' },
  'Holiday Events':  { color: '#B9382F', selected: '#7A2320', icon: '🎄' },
}

export function pinStyleFor(pillLabel) {
  return PIN_STYLES[pillLabel] || DEFAULT_PIN
}

// ---------------------------------------------------------------------------
// Halloween map (Oct 27, 2026). Pins are keyed by the row's `map_kind` column
// rather than by pill, so the three kinds share one map and a row's kind is a
// Supabase edit, never a code change:
//
//   yard    🎃  a decorated private house (free, map only unless it also has
//               a real listing)
//   maze    😱  a haunted maze / walk-through, free or paid, always a listing
//   street  🍬  a trick-or-treat street, drawn as a line from `map_path`
//   rollup      the "Trick or Treat in <city>" card on the list; never a pin
//
// Colours are the brand palette: pumpkin, the maze purple, and amber.
// ---------------------------------------------------------------------------
export const MAP_KINDS = {
  yard:   { color: '#C94F2C', selected: '#963A20', icon: '🎃', label: 'Yard Display' },
  maze:   { color: '#5A2E8C', selected: '#3B1F5E', icon: '😱', label: 'Haunted Maze' },
  street: { color: '#F0A03C', selected: '#B8761F', icon: '🍬', label: 'Trick or Treat' },
}

// Pin for one row: its map_kind when it has one, else the pill's pin.
export function pinStyleForEvent(ev, pillLabel) {
  return (ev && MAP_KINDS[ev.mapKind]) || pinStyleFor(pillLabel)
}

// "Haunted Maze / Free", "Yard Display", "Trick or Treat". Null when the row
// has no map_kind, so ordinary cards show nothing new.
export function mapKindLabel(ev) {
  const k = ev && MAP_KINDS[ev.mapKind]
  if (!k) return null
  if (ev.mapKind === 'maze') return `${k.label} / ${ev.free ? 'Free' : 'Paid'}`
  return k.label
}

// ---------------------------------------------------------------------------
// Holiday Events map (Nov 3, 2026). Same map as Halloween, but a row's pin
// comes from its chip tag rather than a map_kind column, so nothing in
// Supabase changes: the first tag in this order wins, and a row with none of
// them gets the plain Holiday Events pin. Order matters where a row carries
// two (an ice rink inside a Christmas village pins as the rink).
// ---------------------------------------------------------------------------
export const HOLIDAY_PIN_KINDS = [
  ['ice-skating',       { color: '#2F6FA8', selected: '#1F4C74', icon: '⛸', label: 'Ice rink' }],
  ['santa-photos',      { color: '#C94F2C', selected: '#963A20', icon: '🎅', label: 'Santa meetups' }],
  ['christmas-market',  { color: '#B9382F', selected: '#7A2320', icon: '🛍', label: 'Christmas market' }],
  ['christmas-village', { color: '#1A6B4A', selected: '#124D35', icon: '🎄', label: 'Christmas village' }],
  ['train-ride',        { color: '#5A2E8C', selected: '#3B1F5E', icon: '🚂', label: 'Trains' }],
  ['drive-through',     { color: '#D9822B', selected: '#A65F1A', icon: '🚙', label: 'Drive through' }],
  // Above home-display on purpose: a decorated street carries both tags and
  // should pin as the street.
  ['christmas-street',  { color: '#B9382F', selected: '#7A2320', icon: '✨', label: 'Christmas street' }],
  ['home-display',      { color: '#F0A03C', selected: '#B8761F', icon: '🏠', label: 'Yard displays' }],
  ['holiday-show',      { color: '#D0487A', selected: '#A03259', icon: '🎭', label: 'Holiday shows' }],
  // Last on purpose: a classic that is also a rink or a market pins as that.
  ['sf-holiday-classic', { color: '#C9972C', selected: '#8F6A1A', icon: '⭐', label: 'SF holiday classic' }],
]

// A parking garage on a walk tour (Dec 18 2026). Its own tag, `tour-parking`,
// not the `parking` amenity tag that playgrounds carry. Checked before the
// kinds above, and never drawn unless a walk tour that lists it is open.
export const TOUR_PARKING_TAG = 'tour-parking'
const TOUR_PARKING_PIN = { color: '#2A5DB0', selected: '#1B3F7A', icon: '🅿️', label: 'Parking' }
export const isTourParking = (ev) => (ev?.tags || []).some((t) => t.name === TOUR_PARKING_TAG)

export function pinStyleForHoliday(ev) {
  if (isTourParking(ev)) return TOUR_PARKING_PIN
  const names = new Set((ev?.tags || []).map((t) => t.name))
  const hit = HOLIDAY_PIN_KINDS.find(([tag]) => names.has(tag))
  return hit ? hit[1] : pinStyleFor('Holiday Events')
}

export const HOLIDAY_MAP_LEGEND = HOLIDAY_PIN_KINDS.map(([, k]) => ({ icon: k.icon, label: k.label }))

// The legend for the pins actually on the map, in pin-kind order (Dec 18
// 2026). With nine kinds the full list covered a third of a phone map; with a
// chip on, most of it described pins that were not there.
export function holidayLegendFor(list) {
  const seen = new Map()
  let plain = false
  for (const ev of list || []) {
    const k = pinStyleForHoliday(ev)
    if (k.label) seen.set(k.label, k)
    else plain = true
  }
  const order = [...HOLIDAY_PIN_KINDS.map(([, k]) => k.label), TOUR_PARKING_PIN.label]
  const out = order.filter((l) => seen.has(l)).map((l) => ({ icon: seen.get(l).icon, label: l }))
  if (plain) out.push({ icon: pinStyleFor('Holiday Events').icon, label: 'Holiday event' })
  return out
}

// ---------------------------------------------------------------------------
// Holiday lights (Dec 18, 2026). One chip for drive-through light shows, yard
// displays and Christmas streets, and city "house tour" cards that open the
// one shared map pointed at their city.
//
//   LIGHTS_CHIP          the chip's key in fixedAmenities and in the URL
//   HOLIDAY_LIGHT_TAGS   the tags that put a row under it
//   holidayKindFor(ev)   the row's pin kind ({ icon, label, ... }) or null
//   tourCityLabel(ev)    "San Jose" from a roll-up's map_city 'san-jose'
//
// A house tour card is a row with map_kind 'rollup' in Holiday Events. Its
// own latitude / longitude are where the map points, map_radius is the size
// of the circle in miles (5, 10, 15 or 25; 10 when empty) and map_city is the
// slug in nexplore.us/christmas-lights/<slug>. Adding a city is one row in
// Supabase, never a deploy.
// ---------------------------------------------------------------------------
export const LIGHTS_CHIP = 'lights'
export const HOLIDAY_LIGHT_TAGS = ['drive-through', 'home-display', 'christmas-street']
export const isHolidayLight = (ev) => (ev?.tags || []).some((t) => HOLIDAY_LIGHT_TAGS.includes(t.name))

export function holidayKindFor(ev) {
  if (isTourParking(ev)) return TOUR_PARKING_PIN
  const names = new Set((ev?.tags || []).map((t) => t.name))
  const hit = HOLIDAY_PIN_KINDS.find(([tag]) => names.has(tag))
  return hit ? hit[1] : null
}

// Walk tours (Dec 18 2026). A tour card whose map_stops lists event ids, in
// walking order, is a walk: opening it shows exactly those stops, adds them
// to the tour in order and makes the route a walking one. While one is open
// the page carries the chip `tour:<map_city>`, which is how it is filtered,
// shared and restored on reload.
//   nexplore.us/christmas-walk/<map_city>
export const WALK_CHIP = 'tour:'
export const isWalkChip = (a) => typeof a === 'string' && a.startsWith(WALK_CHIP)
export const isWalkTour = (ev) => !!ev && ev.mapKind === 'rollup' && Array.isArray(ev.mapStops) && ev.mapStops.length > 0
// "Union Square" from "SF Holiday Walk Tour: Union Square".
export function walkTourName(ev) {
  const t = (ev && ev.title) || ''
  const i = t.indexOf(': ')
  return i >= 0 ? t.slice(i + 2) : (tourCityLabel(ev) || t)
}

export function tourCityLabel(ev) {
  const slug = (ev && ev.mapCity) || ''
  if (!slug) return (ev && ev.city) || ''
  return slug.split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

// The nine city maps. Slug is what /halloween/<slug> links carry; `cities`
// are the events.city values that belong on that map, so Tri-Valley can pool
// three towns. Used only to turn a slug into a Near city, and back.
export const HALLOWEEN_MAP_CITIES = [
  { slug: 'san-jose',               name: 'San Jose',                 cities: ['San Jose'] },
  { slug: 'sunnyvale',              name: 'Sunnyvale',                cities: ['Sunnyvale', 'Santa Clara'] },
  { slug: 'redwood-city',           name: 'Redwood City',             cities: ['Redwood City'] },
  { slug: 'san-francisco',          name: 'San Francisco',            cities: ['San Francisco'] },
  { slug: 'tri-valley',             name: 'Tri-Valley',               cities: ['Livermore', 'Pleasanton', 'San Ramon', 'Dublin'] },
  { slug: 'hayward',                name: 'Hayward',                  cities: ['Hayward', 'Fremont'] },
  { slug: 'palo-alto',              name: 'Palo Alto',                cities: ['Palo Alto'] },
  { slug: 'martinez-pleasant-hill', name: 'Martinez & Pleasant Hill', cities: ['Martinez', 'Pleasant Hill'] },
  { slug: 'concord',                name: 'Concord',                  cities: ['Concord'] },
]
