const favorService = require('../services/favorService');

function handleError(res, err) {
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid favor data', error: err.message });
  }
  res.status(500).json({ message: 'Server error', error: err.message });
}

exports.createFavor = async (req, res) => {
  try {
    const favor = await favorService.createFavor(req.user.id, req.body);
    res.status(201).json(favor);
  } catch (err) {
    handleError(res, err);
  }
};

exports.listFavors = async (req, res) => {
  try {
    const favors = await favorService.listFavors(req.user.id, req.query.contact);
    res.json(favors);
  } catch (err) {
    handleError(res, err);
  }
};

exports.getFavor = (req, res) => {
  res.json(req.resource);
};

exports.updateFavor = async (req, res) => {
  try {
    const favor = await favorService.updateFavor(req.resource, req.body);
    res.json(favor);
  } catch (err) {
    handleError(res, err);
  }
};

exports.deleteFavor = async (req, res) => {
  try {
    await favorService.deleteFavor(req.resource);
    res.json({ message: 'Favor deleted' });
  } catch (err) {
    handleError(res, err);
  }
};