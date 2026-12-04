const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

async function emailExists(email) {
  const user = await User.findOne({ email });
  return Boolean(user);
}

async function createUser(name, email, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  return User.create({ name, email, passwordHash, loginEnabled: true });
}

async function login(email, password) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.loginEnabled || !user.passwordHash) return null;

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) return null;

  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

module.exports = { emailExists, createUser, login };