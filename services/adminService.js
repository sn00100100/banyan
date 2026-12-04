const { User, Contact, Favor } = require('../models');

async function listUsers() {
  return User.find();
}

async function getUserById(id) {
  return User.findById(id);
}

async function updateUserRole(id, role) {
  return User.findByIdAndUpdate(
    id,
    { role },
    { new: true, runValidators: true }
  );
}

async function deleteUserAndData(userId) {
  const contacts = await Contact.find({ owner: userId });
  const contactIds = contacts.map(c => c._id);

  await Favor.deleteMany({ contact: { $in: contactIds } });
  await Contact.deleteMany({ owner: userId });
  await User.findByIdAndDelete(userId);
}

module.exports = { listUsers, getUserById, updateUserRole, deleteUserAndData };