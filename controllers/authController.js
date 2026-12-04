const authService = require('../services/authService');

// Function to check if email is valid
function isValidEmail(email) {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check name
    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }

    // Check email; Return invalid message for invalid email
    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Invalid email'
      });
    }

    // Check password length and return message if for incorrect length
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if email exists
    if (await authService.emailExists(email)) {
      return res.status(400).json({
        message: 'Email already registered'
      });
    }
    
    const newUser = await authService.createUser(name, email, password);
    res.status(201).json({ id: newUser._id, email: newUser.email, role: newUser.role});
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.login = async (req, res) => {
  try {

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const token = await authService.login(email, password);
    if (!token) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({ token });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};