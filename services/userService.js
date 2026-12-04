const bcrypt = require('bcrypt');
const { User, Contact, Favor } = require('../models');

async function getUserById(id) {
  return User.findById(id);
}

async function updateUser(id, name, password) {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (password !== undefined) updates.passwordHash = await bcrypt.hash(password, 10);

  return User.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  );
}

async function deleteUserAndData(userId) {
  await Favor.deleteMany({ owner: userId });
  await Contact.deleteMany({ owner: userId });
  await User.findByIdAndDelete(userId);
}

module.exports = { getUserById, updateUser, deleteUserAndData };