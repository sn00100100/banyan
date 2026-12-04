const BASE_URL = 'https://app.ticketmaster.com/discovery/v2';

const MIN_GAP_MS = 200; // TICKETMASTER allows ~5 requests per second
const MAX_RESULTS = 10;
let lastCallAt = 0;
let queue = Promise.resolve();

function throttle() {
  const turn = queue.then(async () => {
    const wait = lastCallAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    lastCallAt = Date.now();
  });
  queue = turn;
  return turn;
}

// moves the date forward or back by some days, e.g. ('2026-12-10', -1) --> '2026-12-09'
function shiftDate (dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// gets upcoming events in a city. Optional filters: startDate and endDate
// (YYYY-MM-DD) and category (e.g. 'music', 'sports')
// startDateTime uses shiftDate to prevent time zone cutting off events; extra ones are filtered out
async function getEvents(city, { startDate, endDate, category } = {}) {
  const params = new URLSearchParams({
    apikey: process.env.TICKETMASTER_API_KEY,
    city,
    // with dates, ask for extra since the day before gets filtered out
    size: startDate || endDate ? '100' : String(MAX_RESULTS),
    startDateTime: startDate ? shiftDate(startDate, -1) + 'T00:00:00Z' : new Date().toISOString().slice(0, 19) + 'Z',
    sort: 'date,asc'
  });

  // only sent if the optional filters are given
  if (endDate) params.set('endDateTime', shiftDate(endDate, 1) + 'T23:59:59Z');
  if (category) params.set('classificationName', category);

  await throttle();
  const response = await fetch(`${BASE_URL}/events.json?${params}`);
  if (!response.ok) {
    const err = new Error(`Ticketmaster request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const events = (data._embedded && data._embedded.events) || [];

  const mapped = events.map(e => {
    const venue = e._embedded && e._embedded.venues && e._embedded.venues[0];
    const price = e.priceRanges && e.priceRanges[0];
    const classification = e.classifications && e.classifications[0];
    return {
      id: e.id,
      name: e.name,
      date: e.dates.start.localDate,
      time: e.dates.start.localTime || null,
      venue: venue ? venue.name : null,
      city: venue && venue.city ? venue.city.name : city,
      url: e.url,
      priceMin: price ? price.min : null,
      priceMax: price ? price.max : null,
      currency: price ? price.currency : null,
      category: classification && classification.segment ? classification.segment.name : null
    };
  });
  
  return mapped.filter(e => 
    (!startDate || e.date >= startDate) &&
    (!endDate || e.date <= endDate)
  ).slice(0, MAX_RESULTS);
}

module.exports = { getEvents };