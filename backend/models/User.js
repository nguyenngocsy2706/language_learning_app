// models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: function () {
      return this.authProvider === 'email';
    }
  },
  name: {
    type: String,
    required: true
  },
  authProvider: {
    type: String,
    enum: ['email', 'google', 'apple'],
    default: 'email'
  },
  providerId: String,
  avatar: String,
  nativeLanguage: {
    type: String,
    default: 'vi'
  },
  learningLanguages: [{
    language: String,
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner'
    },
    startedAt: {
      type: Date,
      default: Date.now
    }
  }],
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    },
    notifications: {
      type: Boolean,
      default: true
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Fields for password reset
UserSchema.add({
  resetPasswordToken: String,
  resetPasswordExpires: Date
});

// Refresh tokens storage (hashed)
UserSchema.add({
  refreshTokens: [
    {
      token: String,
      createdAt: Date,
      expiresAt: Date
    }
  ]
});

// Hash password before saving
// IMPORTANT: Mongoose 6+ async middleware không cần next parameter
UserSchema.pre('save', async function () {
  // Only hash if password is modified
  if (!this.isModified('password')) return;

  // Only hash if password exists (OAuth users don't have password)
  if (this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) {
    return false; // OAuth users don't have password
  }
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get public profile
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', UserSchema);



