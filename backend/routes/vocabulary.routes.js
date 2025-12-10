// routes/vocabulary.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, addVocabularyValidation, updateVocabularyValidation } = require('../middleware/validator');
const {
  addVocabulary,
  getVocabulary,
  updateVocabulary,
  deleteVocabulary,
  reviewVocabulary
} = require('../api/controllers/vocabulary.controller');

router.use(protect);

router.post('/', addVocabularyValidation, validate, addVocabulary);
router.get('/', getVocabulary);
router.put('/:id', updateVocabularyValidation, validate, updateVocabulary);
router.delete('/:id', deleteVocabulary);
router.post('/:id/review', reviewVocabulary);

module.exports = router;