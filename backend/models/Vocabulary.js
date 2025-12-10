// models/Vocabulary.js
const mongoose = require('mongoose');

const VocabularySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  language: {
    type: String,
    required: true
  },
  word: {
    type: String,
    required: true
  },
  translation: String,
  definition: String,
  example: String,
  pronunciation: String,
  imageUrl: String,
  category: {
    type: String,
    enum: ['noun', 'verb', 'adjective', 'adverb', 'phrase', 'other'],
    default: 'other'
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  mastery: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  lastReviewed: Date,
  nextReview: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },

  // 🛑 ĐÃ THÊM TRƯỜNG CACHING
  imageHash: {
    type: String,
    index: true, // Đánh index để tìm kiếm nhanh 
    sparse: true // Cho phép nhiều document không có trường này (nếu không phải từ vựng từ ảnh)
  },
  analysisCache: {
    type: Object, // Lưu trữ kết quả phân tích thô từ AI (JSON)
  }
});

// Giữ lại index ban đầu
VocabularySchema.index({ user: 1, language: 1, word: 1 }, { unique: true });

module.exports = mongoose.model('Vocabulary', VocabularySchema);