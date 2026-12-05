const { Contact, Favor } = require('../models');

const EDITABLE_FIELDS = ['name', 'relationship', 'city', 'birthday', 'followUpAt'];

function pickEditable(data) {
  const result = {};
  for (const field of EDITABLE_FIELDS) {
    if (data[field] !== undefined) result[field] = data[field];
  }
  return result;
}

async function createContact(ownerId, data) {
  return Contact.create({ ...pickEditable(data), owner: ownerId });
}

async function listContacts(ownerId, searchTerm = '') {
  const query = searchTerm.trim();
  const filter = { owner: ownerId };

  if (query) {
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = new RegExp(escapedQuery, 'i');
  }

  return Contact.find(filter).sort({ name: 1 });
}

async function listDueFollowUps(ownerId) {
  const tomorrowUTC = new Date();
  tomorrowUTC.setUTCHours(24, 0, 0, 0);

  return Contact.find({ owner: ownerId, followUpAt: { $lt: tomorrowUTC } })
    .sort({ followUpAt: 1, name: 1, _id: 1 });
}

async function updateContact(contact, data) {
  Object.assign(contact, pickEditable(data));
  return contact.save();
}

async function deleteContact(contact) {
  await Favor.deleteMany({ owner: contact.owner, contact: contact._id });
  await contact.deleteOne();
}

module.exports = { createContact, listContacts, listDueFollowUps, updateContact, deleteContact };