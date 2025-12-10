// routes/language.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, setLearningLanguageValidation } = require('../middleware/validator');
const {
  getAvailableLanguages,
  setLearningLanguage,
  getLearningLanguages,
  updateLanguageLevel,
  removeLearningLanguage,
  getLanguageStats
} = require('../api/controllers/language.controller');

router.use(protect);

router.get('/available', getAvailableLanguages);

router.get('/learning', getLearningLanguages);

router.post('/set', setLearningLanguageValidation, validate, setLearningLanguage);

router.put('/:languageCode', updateLanguageLevel);

router.delete('/:languageCode', removeLearningLanguage);

router.get('/:languageCode/stats', getLanguageStats);

module.exports = router;