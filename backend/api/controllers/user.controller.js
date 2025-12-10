// api/controllers/user.controller.js
const User = require('../../models/User');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, nativeLanguage } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    if (name) user.name = name;
    if (avatar) user.avatar = avatar;
    if (nativeLanguage) user.nativeLanguage = nativeLanguage;

    await user.save();

    res.json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        nativeLanguage: user.nativeLanguage,
        learningLanguages: user.learningLanguages
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update learning languages
// @route   PUT /api/users/languages
// @access  Private
exports.updateLanguages = async (req, res, next) => {
  try {
    const { language, level, action } = req.body;
    // action: 'add' | 'remove' | 'update'

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (action === 'add') {
      // Check if language already exists
      const exists = user.learningLanguages.find(
        (lang) => lang.language === language
      );

      if (exists) {
        return res.status(400).json({
          success: false,
          message: 'Language already added'
        });
      }

      user.learningLanguages.push({
        language,
        level: level || 'beginner',
        startedAt: new Date()
      });
    } else if (action === 'remove') {
      user.learningLanguages = user.learningLanguages.filter(
        (lang) => lang.language !== language
      );
    } else if (action === 'update') {
      const langIndex = user.learningLanguages.findIndex(
        (lang) => lang.language === language
      );

      if (langIndex === -1) {
        return res.status(404).json({
          success: false,
          message: 'Language not found'
        });
      }

      if (level) {
        user.learningLanguages[langIndex].level = level;
      }
    }

    await user.save();

    res.json({
      success: true,
      data: user.learningLanguages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user preferences
// @route   PUT /api/users/preferences
// @access  Private
exports.updatePreferences = async (req, res, next) => {
  try {
    const { theme, notifications } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (theme) {
      if (!['light', 'dark', 'auto'].includes(theme)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid theme value'
        });
      }
      user.preferences.theme = theme;
    }

    if (typeof notifications === 'boolean') {
      user.preferences.notifications = notifications;
    }

    await user.save();

    res.json({
      success: true,
      data: user.preferences
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
exports.deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Delete all user's vocabulary
    await require('../../models/Vocabulary').deleteMany({ user: user._id });

    // Delete all user's progress
    await require('../../models/Progress').deleteMany({ user: user._id });

    // Delete user
    await user.deleteOne();

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
