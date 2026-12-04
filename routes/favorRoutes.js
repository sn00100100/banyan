const express = require('express');
const { Favor } = require('../models');
const requireOwnership = require('../middleware/requireOwnership');

const {
  createFavor,
  listFavors,
  getFavor,
  updateFavor,
  deleteFavor
} = require('../controllers/favorController');

const router = express.Router();

router.post('/', createFavor);
router.get('/', listFavors);
router.get('/:id', requireOwnership(Favor), getFavor);
router.patch('/:id', requireOwnership(Favor), updateFavor);
router.delete('/:id', requireOwnership(Favor), deleteFavor);

module.exports = router;