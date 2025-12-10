// models/Progress.js
const mongoose = require('mongoose');

const ProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  language: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  wordsLearned: {
    type: Number,
    default: 0
  },
  quizzesTaken: {
    type: Number,
    default: 0
  },
  quizScore: {
    type: Number,
    default: 0
  },
  studyTime: {
    type: Number,
    default: 0
  },
  streak: {
    type: Number,
    default: 0
  }
});

ProgressSchema.index({ user: 1, language: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Progress', ProgressSchema);