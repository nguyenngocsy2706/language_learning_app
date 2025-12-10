// routes/quiz.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, generateQuizValidation, submitQuizValidation } = require('../middleware/validator');
const {
  generateQuiz,
  submitQuiz
} = require('../api/controllers/quiz.controller');

router.use(protect);

router.post('/generate', generateQuizValidation, validate, generateQuiz);
router.post('/submit', submitQuizValidation, validate, submitQuiz);

module.exports = router;