const userService = require('../services/userService');

exports.getMe = async (req, res) => {
  try {
    const user = await userService.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateMe = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }

    if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (name === undefined && password === undefined) {
      return res.status(400).json({ message: 'Provide name or password to update' });
    }

    const user = await userService.updateUser(req.user.id, name, password);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteMe = async (req, res) => {
  try {
    const user = await userService.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admins cannot delete their own account' });
    }

    await userService.deleteUserAndData(user._id);

    res.json({ message: 'Your account and related data were deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};