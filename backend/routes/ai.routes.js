// routes/ai.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, aiAnalyzeValidation, aiDefinitionValidation, aiExamplesValidation, aiChatValidation } = require('../middleware/validator');
const {
  analyzeImage,
  getDefinition,
  getExamples,
  chatWithAI
} = require('../api/controllers/ai.controller');

router.use(protect);

router.post('/analyze-image', aiAnalyzeValidation, validate, analyzeImage);
router.post('/definition', aiDefinitionValidation, validate, getDefinition);
router.post('/examples', aiExamplesValidation, validate, getExamples);
router.post('/chat', aiChatValidation, validate, chatWithAI);

module.exports = router;