const { getGeminiModel } = require('../../config/gemini');
const Vocabulary = require('../../models/Vocabulary');
const Progress = require('../../models/Progress');

// Hàm Utility: Xáo trộn mảng
const shuffleArray = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

exports.generateQuiz = async (req, res, next) => {
  try {
    const { language, count = 10, difficulty = 'medium' } = req.body;

    // 1. Lấy TẤT CẢ từ vựng phù hợp (cùng ngôn ngữ, cùng cấp độ)
    const allVocabulary = await Vocabulary.find({
      user: req.user._id,
      language,
      // Lấy từ vựng ở cấp độ yêu cầu hoặc các cấp độ lân cận
      // Giúp đảm bảo có đủ distractors.
      difficulty: difficulty
    }).select('word translation');

    if (allVocabulary.length < 4) { // Cần ít nhất 4 từ để tạo 1 câu hỏi 4 lựa chọn
      return res.status(400).json({
        success: false,
        message: 'Not enough vocabulary (minimum 4 unique words required) for quiz'
      });
    }

    // 2. Chọn ngẫu nhiên N câu hỏi từ tập hợp từ vựng
    let selectedVocabulary = shuffleArray([...allVocabulary]).slice(0, count);

    // 3. Chuẩn bị Distractors (Tùy chọn sai)
    const questions = selectedVocabulary.map(v => {
      // Đáp án đúng cho câu hỏi hiện tại
      const correctAnswer = v.translation;

      // Tập hợp các từ vựng khác (potential distractors)
      const potentialDistractors = allVocabulary.filter(
        item => item.translation !== correctAnswer // Loại bỏ đáp án đúng
      );

      // Chọn 3 distractors ngẫu nhiên
      let distractors = shuffleArray(potentialDistractors)
        .slice(0, 3)
        .map(item => item.translation);

      // Nếu không đủ 3 distractors (trường hợp cực hiếm), dùng tạm từ nào đó
      while (distractors.length < 3) {
        distractors.push('Không rõ (Placeholder)');
      }


      // Tạo mảng Options: [Đúng + 3 Sai]
      let options = [correctAnswer, ...distractors];

      // Xáo trộn mảng options để đáp án đúng không luôn nằm ở vị trí đầu tiên
      options = shuffleArray(options);

      return {
        id: v._id,
        // Quyết định loại câu hỏi (dịch từ V -> E, hay định nghĩa E -> V)
        type: Math.random() > 0.5 ? 'translation' : 'definition',
        word: v.word, // Từ vựng (ví dụ: 'dog')
        correctAnswer: correctAnswer, // Đáp án đúng (ví dụ: 'chó')
        options: options // [chó, mèo, nhà, cây] (đã xáo trộn)
      };
    });

    // Nếu bạn muốn đảm bảo độ khó cao hơn:
    // Bạn có thể lọc distractors để chỉ chọn những từ có cùng Part of Speech (noun, verb,...)
    // hoặc những từ có ý nghĩa gần giống để tăng độ thử thách.

    res.json({
      success: true,
      data: { questions }
    });
  } catch (error) {
    next(error);
  }
};

exports.submitQuiz = async (req, res, next) => {
  try {
    const { language, answers } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'Answers are required' });
    }

    let correct = 0;
    const total = answers.length;

    // 1. Cập nhật Mastery của từng từ vựng
    for (const answer of answers) {
      // Đảm bảo từ vựng thuộc về người dùng xác thực
      const vocabulary = await Vocabulary.findOne({ _id: answer.vocabularyId, user: req.user._id });
      if (vocabulary) {
        vocabulary.reviewCount = (vocabulary.reviewCount || 0) + 1;
        if (answer.answer === vocabulary.translation) {
          correct++;
          // Tăng mức độ thành thạo, giới hạn 100
          vocabulary.mastery = Math.min(100, (vocabulary.mastery || 0) + 5);
        } else {
          // Giảm mức độ thành thạo, giới hạn 0
          vocabulary.mastery = Math.max(0, (vocabulary.mastery || 0) - 2);
        }
        await vocabulary.save();
      }
    }

    const score = Math.round((correct / total) * 100);

    // 2. Cập nhật hoặc tạo Progress của ngày hôm nay
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Sử dụng findOneAndUpdate để vừa cập nhật vừa lấy lại document mới
    const updatedProgress = await Progress.findOneAndUpdate(
      {
        user: req.user._id,
        language,
        date: today
      },
      {
        // Tăng số lần làm quiz lên 1
        $inc: { quizzesTaken: 1 },
        // Đặt điểm số quiz cuối cùng của ngày
        $set: { quizScore: score }
      },
      { new: true, upsert: true } // new: true trả về document sau khi cập nhật; upsert: true tạo mới nếu không tìm thấy
    );

    // 3. Trả về kết quả quiz và đối tượng Progress đã cập nhật
    res.json({
      success: true,
      data: {
        correct,
        total,
        score,
        // <<< PHẦN QUAN TRỌNG ĐỂ CẬP NHẬT TIẾN ĐỘ TRÊN FRONTEND
        todayProgress: updatedProgress
      }
    });
  } catch (error) {
    next(error);
  }
};