// api/controllers/language.controller.js
const User = require('../../models/User');

// Available languages in the app with 12 popular languages
const AVAILABLE_LANGUAGES = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    description: 'Global language, widely spoken'
  },
  {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文',
    flag: '🇨🇳',
    description: 'Most spoken language in the world'
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    description: 'Language of romance and diplomacy'
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    description: 'Language of engineering and science'
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    description: 'Second most spoken native language'
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    description: 'Language of art and culture'
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    flag: '🇷🇺',
    description: 'Most widely spoken Slavic language'
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    flag: '🇯🇵',
    description: 'Language of technology and anime'
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    flag: '🇰🇷',
    description: 'Language of K-pop and K-drama'
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    flag: '🇵🇹',
    description: 'Language of Brazil and Portugal'
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    flag: '🇸🇦',
    description: 'Language of the Middle East'
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    flag: '🇮🇳',
    description: 'Official language of India'
  }
];

// @desc    Get all available languages
// @route   GET /api/languages/available
// @access  Private
exports.getAvailableLanguages = async (req, res, next) => {
  try {
    const { search } = req.query;

    let languages = AVAILABLE_LANGUAGES;

    // Filter by search term if provided
    if (search) {
      const searchLower = search.toLowerCase();
      languages = languages.filter(
        (lang) =>
          lang.name.toLowerCase().includes(searchLower) ||
          lang.nativeName.toLowerCase().includes(searchLower) ||
          lang.description.toLowerCase().includes(searchLower)
      );
    }

    res.json({
      success: true,
      count: languages.length,
      data: languages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's learning languages with enriched details
// @route   GET /api/languages/learning
// @access  Private
exports.getLearningLanguages = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Enrich with language details from available languages
    const learningLanguages = user.learningLanguages.map((userLang) => {
      const langDetails = AVAILABLE_LANGUAGES.find(
        (lang) => lang.name === userLang.language
      );

      return {
        ...userLang.toObject(),
        code: langDetails?.code || '',
        nativeName: langDetails?.nativeName || userLang.language,
        flag: langDetails?.flag || '🌐',
        description: langDetails?.description || ''
      };
    });

    res.json({
      success: true,
      count: learningLanguages.length,
      data: learningLanguages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set/Add learning language
// @route   POST /api/languages/set
// @access  Private
exports.setLearningLanguage = async (req, res, next) => {
  try {
    const { languageCode, level } = req.body;

    if (!languageCode) {
      return res.status(400).json({
        success: false,
        message: 'Language code is required'
      });
    }

    // Validate level
    const validLevels = ['beginner', 'intermediate', 'advanced'];
    const selectedLevel = level && validLevels.includes(level) ? level : 'beginner';

    // Check if language code exists in available languages
    const language = AVAILABLE_LANGUAGES.find(
      (lang) => lang.code === languageCode
    );

    if (!language) {
      return res.status(400).json({
        success: false,
        message: 'Invalid language code. Please choose from available languages.'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already learning this language
    const existingLang = user.learningLanguages.find(
      (lang) => lang.language === language.name
    );

    if (existingLang) {
      return res.status(400).json({
        success: false,
        message: 'You are already learning this language'
      });
    }

    // Add language to user's learning list
    user.learningLanguages.push({
      language: language.name,
      level: selectedLevel,
      startedAt: new Date()
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Language added successfully',
      data: {
        language: language.name,
        code: language.code,
        level: selectedLevel,
        flag: language.flag,
        nativeName: language.nativeName
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update learning language level
// @route   PUT /api/languages/:languageCode
// @access  Private
exports.updateLanguageLevel = async (req, res, next) => {
  try {
    const { languageCode } = req.params;
    const { level } = req.body;

    if (!level || !['beginner', 'intermediate', 'advanced'].includes(level)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid level. Must be: beginner, intermediate, or advanced'
      });
    }

    const language = AVAILABLE_LANGUAGES.find(
      (lang) => lang.code === languageCode
    );

    if (!language) {
      return res.status(400).json({
        success: false,
        message: 'Invalid language code'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const langIndex = user.learningLanguages.findIndex(
      (lang) => lang.language === language.name
    );

    if (langIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'You are not learning this language'
      });
    }

    user.learningLanguages[langIndex].level = level;
    await user.save();

    res.json({
      success: true,
      message: 'Language level updated',
      data: {
        language: language.name,
        level: level
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove learning language
// @route   DELETE /api/languages/:languageCode
// @access  Private
exports.removeLearningLanguage = async (req, res, next) => {
  try {
    const { languageCode } = req.params;

    const language = AVAILABLE_LANGUAGES.find(
      (lang) => lang.code === languageCode
    );

    if (!language) {
      return res.status(400).json({
        success: false,
        message: 'Invalid language code'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const initialLength = user.learningLanguages.length;
    user.learningLanguages = user.learningLanguages.filter(
      (lang) => lang.language !== language.name
    );

    if (user.learningLanguages.length === initialLength) {
      return res.status(404).json({
        success: false,
        message: 'You are not learning this language'
      });
    }

    await user.save();

    res.json({
      success: true,
      message: 'Language removed successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get language statistics for user
// @route   GET /api/languages/:languageCode/stats
// @access  Private
exports.getLanguageStats = async (req, res, next) => {
  try {
    const { languageCode } = req.params;

    const language = AVAILABLE_LANGUAGES.find(
      (lang) => lang.code === languageCode
    );

    if (!language) {
      return res.status(400).json({
        success: false,
        message: 'Invalid language code'
      });
    }

    const Vocabulary = require('../../models/Vocabulary');
    const Progress = require('../../models/Progress');

    // Get vocabulary count
    const vocabCount = await Vocabulary.countDocuments({
      user: req.user._id,
      language: language.name
    });

    // Get mastered words count
    const masteredCount = await Vocabulary.countDocuments({
      user: req.user._id,
      language: language.name,
      mastery: { $gte: 90 }
    });

    // Get total study time
    const progressData = await Progress.find({
      user: req.user._id,
      language: language.name
    });

    const totalStudyTime = progressData.reduce(
      (sum, p) => sum + (p.studyTime || 0),
      0
    );

    const totalQuizzes = progressData.reduce(
      (sum, p) => sum + (p.quizzesTaken || 0),
      0
    );

    res.json({
      success: true,
      data: {
        language: language.name,
        code: language.code,
        vocabularyCount: vocabCount,
        masteredWords: masteredCount,
        totalStudyTime: totalStudyTime,
        totalQuizzes: totalQuizzes,
        daysLearning: progressData.length
      }
    });
  } catch (error) {
    next(error);
  }
};