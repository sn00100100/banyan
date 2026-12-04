const { getSuggestions } = require('../services/suggestionService');

exports.listSuggestions = async (req, res) => {
  const country = (req.query.country || 'US').toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    return res.status(400).json({ message: 'country must be a 2-letter code, e.g. US' });
  }
  try {
    const suggestions = await getSuggestions(req.user.id, country);
    res.json({ country, count: suggestions.length, suggestions });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};