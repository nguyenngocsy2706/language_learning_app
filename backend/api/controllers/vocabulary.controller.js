
// api/controllers/vocabulary.controller.js
const Vocabulary = require('../../models/Vocabulary');

exports.addVocabulary = async (req, res, next) => {
  try {
    const { language, word, translation, definition, example, category, imageUrl } = req.body;

    const vocabulary = await Vocabulary.create({
      user: req.user._id,
      language,
      word,
      translation,
      definition,
      example,
      category,
      imageUrl
    });

    res.status(201).json({
      success: true,
      data: vocabulary
    });
  } catch (error) {
    next(error);
  }
};

exports.getVocabulary = async (req, res, next) => {
  try {
    const { language, category, search } = req.query;

    const query = { user: req.user._id };
    if (language) query.language = language;
    if (category) query.category = category;
    if (search) query.word = { $regex: search, $options: 'i' };

    const vocabulary = await Vocabulary.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: vocabulary.length,
      data: vocabulary
    });
  } catch (error) {
    next(error);
  }
};

exports.updateVocabulary = async (req, res, next) => {
  try {
    const vocabulary = await Vocabulary.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!vocabulary) {
      return res.status(404).json({ success: false, message: 'Vocabulary not found' });
    }

    res.json({ success: true, data: vocabulary });
  } catch (error) {
    next(error);
  }
};

exports.deleteVocabulary = async (req, res, next) => {
  try {
    const vocabulary = await Vocabulary.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!vocabulary) {
      return res.status(404).json({ success: false, message: 'Vocabulary not found' });
    }

    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

exports.reviewVocabulary = async (req, res, next) => {
  try {
    const { correct } = req.body;
    
    const vocabulary = await Vocabulary.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!vocabulary) {
      return res.status(404).json({ success: false, message: 'Vocabulary not found' });
    }

    vocabulary.reviewCount += 1;
    vocabulary.lastReviewed = new Date();
    
    if (correct) {
      vocabulary.mastery = Math.min(100, vocabulary.mastery + 10);
    } else {
      vocabulary.mastery = Math.max(0, vocabulary.mastery - 5);
    }

    // Spaced repetition algorithm
    const daysToNextReview = vocabulary.mastery < 30 ? 1 : 
                             vocabulary.mastery < 60 ? 3 : 
                             vocabulary.mastery < 90 ? 7 : 14;
    
    vocabulary.nextReview = new Date(Date.now() + daysToNextReview * 24 * 60 * 60 * 1000);

    await vocabulary.save();

    res.json({ success: true, data: vocabulary });
  } catch (error) {
    next(error);
  }
};
