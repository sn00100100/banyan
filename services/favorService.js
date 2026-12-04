const { Favor, Contact } = require('../models');

const EDITABLE_FIELDS = ['direction', 'size', 'note', 'occurredAt'];

function pickEditable(data) {
  const result = {};
  for (const field of EDITABLE_FIELDS) {
    if (data[field] !== undefined) result[field] = data[field];
  }
  return result;
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function createFavor(ownerId, data) {
  if (!data.contact) throw httpError(400, 'contact is required');

  const contact = await Contact.findOne({ _id: data.contact, owner: ownerId });
  if (!contact) throw httpError(404, 'Contact not found');

  const favor = await Favor.create({ ...pickEditable(data), contact: contact._id, owner: ownerId });

  if (!contact.lastInteractionAt || favor.occurredAt > contact.lastInteractionAt) {
    contact.lastInteractionAt = favor.occurredAt;
    await contact.save();
  }
  return favor;
}

async function listFavors(ownerId, contactId) {
  const filter = { owner: ownerId };
  if (contactId) filter.contact = contactId;
  return Favor.find(filter).sort({ occurredAt: -1 });
}

async function updateFavor(favor, data) {
  Object.assign(favor, pickEditable(data));
  return favor.save();
}

async function deleteFavor(favor) {
  await favor.deleteOne();
}

module.exports = { createFavor, listFavors, updateFavor, deleteFavor };