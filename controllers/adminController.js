const { User, Contact, Favor } = require('../models');
const scoringWeightsService = require('../services/scoringWeightsService');

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be user or admin' });
    }

    if (req.params.id === req.user.id) {
      return res.status(400).json({ 
        message: 'You cannot change your own role' 
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {

    if (req.params.id === req.user.id) {
      return res.status(400).json({
        message: 'You cannot delete your own account'
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const contacts = await Contact.find({ owner: req.params.id });
    const contactIds = contacts.map(c => c._id);

    await Favor.deleteMany({ contact: { $in: contactIds } });
    await Contact.deleteMany({ owner: req.params.id });
    await User.findByIdAndDelete(req.params.id);

    res.json({ message: 'User and related data deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getScoringWeights = async (req, res) => {
  try {
    const weights = await scoringWeightsService.getWeights();
    res.json(weights);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateScoringWeights = async (req, res) => {
  try {
    const weights = await scoringWeightsService.updateWeights(req.body);
    res.json(weights);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: 'Weights must be numbers 0 or greater', error: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};