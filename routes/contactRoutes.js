const express = require('express');
const { Contact } = require('../models');
const requireOwnership = require('../middleware/requireOwnership');
const {
  createContact,
  listContacts,
  listDueFollowUps,
  getContact,
  updateContact,
  deleteContact
} = require('../controllers/contactController');

const { getBond } = require('../controllers/bondController');

const router = express.Router();

router.get('/:id/bond', requireOwnership(Contact), getBond);

router.post('/', createContact);
router.get('/', listContacts);
router.get('/follow-ups', listDueFollowUps);
router.get('/:id', requireOwnership(Contact), getContact);
router.patch('/:id', requireOwnership(Contact), updateContact);
router.delete('/:id', requireOwnership(Contact), deleteContact);

module.exports = router;