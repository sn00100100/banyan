const { getEvents } = require('../services/eventService');

exports.getLocalEvents = async (req, res) => {
  const city = (req.query.city || '').trim();
  if (!city) {
    return res.status(400).json({ message: 'city is required, e.g. ?city=Chicago' });
  }

  //optional filters " ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&category=music "
  const { startDate, endDate } = req.query;
  const category = (req.query.category || '').trim();

  // Dates need to be in this format: 2026-01-12
  const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
  if (startDate && !DATE_FORMAT.test(startDate)) {
    return res.status(400).json({ message: 'startDate must be YYYY-MM-DD' });
  }

  if (endDate && !DATE_FORMAT.test(endDate)) {
    return res.status(400).json({ message: 'endDate must be YYYY-MM-DD' });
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