// api/controllers/progress.controller.js
const Progress = require('../../models/Progress');

exports.getProgress = async (req, res, next) => {
  try {
    const { language, startDate, endDate } = req.query;

    const query = { user: req.user._id };
    if (language) query.language = language;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const progress = await Progress.find(query).sort({ date: -1 });

    res.json({
      success: true,
      count: progress.length,
      data: progress
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProgress = async (req, res, next) => {
  try {
    const { language, wordsLearned, quizzesTaken, studyTime } = req.body;
    const { quizScore } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const updateFields = {
      $inc: {
        // Chỉ tăng những giá trị được gửi lên
        wordsLearned: wordsLearned || 0,
        quizzesTaken: quizzesTaken || 0,
        studyTime: studyTime || 0,
      }
    };

    if (quizScore !== undefined) {
      updateFields.$set = { quizScore: quizScore };
    }

    const updatedProgress = await Progress.findOneAndUpdate(
      {
        user: req.user._id,
        language,
        date: today
      },
      updateFields,
      { new: true, upsert: true }
    );

    res.json({ success: true, data: updatedProgress });
  } catch (error) {
    next(error);
  }
};

exports.getStreak = async (req, res, next) => {
  try {
    const { language } = req.query;

    const progress = await Progress.find({
      user: req.user._id,
      language
    }).sort({ date: -1 }).limit(30);

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < progress.length; i++) {
      const expectedDate = new Date(today);
      expectedDate.setDate(expectedDate.getDate() - i);

      const progressDate = new Date(progress[i].date);
      progressDate.setHours(0, 0, 0, 0);

      if (progressDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else {
        break;
      }
    }

    res.json({
      success: true,
      data: { streak }
    });
  } catch (error) {
    next(error);
  }
};