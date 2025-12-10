// middleware/validator.js
const { body, validationResult } = require('express-validator');

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

exports.registerValidation = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').notEmpty().withMessage('Name is required')
];

exports.loginValidation = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// Vocabulary validations
exports.addVocabularyValidation = [
  body('language').notEmpty().withMessage('Language is required'),
  body('word').notEmpty().withMessage('Word is required')
];

exports.updateVocabularyValidation = [
  body('word').optional().notEmpty().withMessage('Word cannot be empty'),
];

// Language selection validations
exports.setLearningLanguageValidation = [
  body('languageCode').notEmpty().withMessage('languageCode is required')
];

// Progress validations
exports.updateProgressValidation = [
  body('language').notEmpty().withMessage('Language is required'),
  body('wordsLearned').optional().isInt({ min: 0 }).withMessage('wordsLearned must be a non-negative integer'),
  body('quizzesTaken').optional().isInt({ min: 0 }).withMessage('quizzesTaken must be a non-negative integer'),
  body('studyTime').optional().isNumeric().withMessage('studyTime must be a number')
];

// Quiz validations
exports.generateQuizValidation = [
  body('language').notEmpty().withMessage('Language is required')
];

exports.submitQuizValidation = [
  body('language').notEmpty().withMessage('Language is required'),
  body('answers').isArray({ min: 1 }).withMessage('Answers must be a non-empty array')
];

// AI validations
exports.aiAnalyzeValidation = [
  body('imageBase64').notEmpty().withMessage('imageBase64 is required'),
  body('language').notEmpty().withMessage('language is required')
];

exports.aiDefinitionValidation = [
  body('word').notEmpty().withMessage('word is required'),
  body('language').notEmpty().withMessage('language is required')
];

exports.aiExamplesValidation = [
  body('word').notEmpty().withMessage('word is required'),
  body('language').notEmpty().withMessage('language is required')
];

exports.aiChatValidation = [
  body('message').notEmpty().withMessage('message is required'),
  body('language').notEmpty().withMessage('language is required')
];

// Auth: forgot/reset password
exports.forgotPasswordValidation = [
  body('email').isEmail().withMessage('Please provide a valid email')
];

exports.resetPasswordValidation = [
  body('token').notEmpty().withMessage('token is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

exports.refreshTokenValidation = [
  body('refreshToken').notEmpty().withMessage('refreshToken is required')
];