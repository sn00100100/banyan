const { getForecast } = require('../services/weatherService');

exports.getWeather = async (req, res) => {
  const city = (req.query.city || '').trim();
  if (!city) {
    return res.status(400).json({ message: 'city is required, e.g. ?city=Chicago' });
  }
  try {
    const result = await getForecast(city);
    res.json(result);
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ message: err.message });
    }
    res.status(502).json({ message: 'Weather service unavailable', error: err.message });
  }
};