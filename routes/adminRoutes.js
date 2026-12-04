const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const requireRole = require('../middleware/requireRole');
const { getAllUsers, updateUserRole, deleteUser, getScoringWeights, updateScoringWeights } = require('../controllers/adminController');

router.use(verifyToken, requireRole('admin'));
router.get('/users', getAllUsers);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);
router.get('/scoring-weights', getScoringWeights);
router.put('/scoring-weights', updateScoringWeights);

module.exports = router;
