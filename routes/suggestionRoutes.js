const express = require('express');
const { listSuggestions } = require('../controllers/suggestionController');

const router = express.Router();

router.get('/', listSuggestions);

module.exports = router;