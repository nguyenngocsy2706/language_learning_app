// routes/user.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { 
  getProfile, 
  updateProfile, 
  updateLanguages,
  updatePreferences,
  deleteAccount
} = require('../api/controllers/user.controller');

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/languages', updateLanguages);
router.put('/preferences', updatePreferences);
router.delete('/account', deleteAccount);

module.exports = router;