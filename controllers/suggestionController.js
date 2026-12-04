const { getSuggestions } = require('../services/suggestionService');
const mongoose = require('mongoose');

exports.listSuggestions = async (req, res) => {
  const country = (req.query.country || 'US').toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    return res.status(400).json({ message: 'country must be a 2-letter code, e.g. US' });
  }

  // optional: ?contactId=<id>
  const { contactId } = req.query;
  if (contactId && !mongoose.isValidObjectId(contactId)) {
    return res.status(400).json({ message: 'contactId is not a valid id' });
  }

  try {
    const suggestions = await getSuggestions(req.user.id, country, contactId);
    if (suggestions === null) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    res.json({ country, count: suggestions.length, suggestions });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};