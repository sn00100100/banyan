const { getEvents } = require('../services/eventService');

// true only for real calendar dates in YYYY-MM-DD form, so 2026-13-45 and
// 2026-02-30 are rejected (JS would quietly roll 02-30 over to 03-02)
function isValidDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === str;
}

exports.getLocalEvents = async (req, res) => {
  const city = (req.query.city || '').trim();
  if (!city) {
    return res.status(400).json({ message: 'city is required, e.g. ?city=Chicago' });
  }

  //optional filters " ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&category=music "
  const { startDate, endDate } = req.query;
  const category = (req.query.category || '').trim();

  // dates need to be real dates in this format: 2026-01-12
  if (startDate && !isValidDate(startDate)) {
    return res.status(400).json({ message: 'startDate must be a real date in YYYY-MM-DD format' });
  }

  if (endDate && !isValidDate(endDate)) {
    return res.status(400).json({ message: 'endDate must be a real date in YYYY-MM-DD format' });
  }

  if (startDate && endDate && startDate > endDate) {
    return res.status(400).json({ message: 'startDate must be on or before endDate' });
  }

  try {
    const events = await getEvents(city, { startDate, endDate, category });
    res.json({ city, count: events.length, events });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ message: 'Too many event requests, try again shortly' });
    }
    res.status(502).json({ message: 'Event service unavailable', error: err.message });
  }
};