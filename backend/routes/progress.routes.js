// routes/progress.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, updateProgressValidation } = require('../middleware/validator');
const {
  getProgress,
  updateProgress,
  getStreak
} = require('../api/controllers/progress.controller');

router.use(protect);

router.get('/', getProgress);
router.post('/', updateProgressValidation, validate, updateProgress);
router.get('/streak', getStreak);

module.exports = router;