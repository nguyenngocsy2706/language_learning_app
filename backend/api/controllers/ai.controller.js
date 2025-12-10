// // api/controllers/ai.controller.js
// const { getGeminiModel } = require('../../config/gemini');
// const Vocabulary = require('../../models/Vocabulary');

// // @desc    Analyze image and extract vocabulary
// // @route   POST /api/ai/analyze-image
// exports.analyzeImage = async (req, res, next) => {
//   try {
//     const { imageBase64, language } = req.body;

//     if (!imageBase64 || !language) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Image and language are required' 
//       });
//     }

//     const model = getGeminiModel();

//     const prompt = `You are a language learning assistant. Analyze this image and identify ALL visible objects, items, or things in the picture.

// For EACH object you identify, provide:
// 1. The word in ${language}
// 2. Vietnamese translation
// 3. A simple, practical example sentence using that word in ${language}
// 4. Vietnamese translation of the example sentence
// 5. Word category (noun/verb/adjective/phrase)

// IMPORTANT RULES:
// - Identify EVERY object you can see (at least 5-10 objects)
// - Focus on common, everyday objects that language learners would find useful
// - Make example sentences natural and practical for daily conversation
// - If you see multiple objects of the same type, only list it once

// Format the response as a valid JSON array:
// [
//   {
//     "word": "word in ${language}",
//     "translation": "Vietnamese translation",
//     "definition": "brief definition",
//     "example": "example sentence in ${language}",
//     "exampleTranslation": "Vietnamese translation of example",
//     "category": "noun|verb|adjective|phrase",
//     "pronunciation": "IPA pronunciation (optional)"
//   }
// ]

// Example for English:
// If image shows: a red apple on a wooden table
// Response should include:
// - apple (quả táo) - "I eat an apple every day" / "Tôi ăn một quả táo mỗi ngày"
// - table (cái bàn) - "The book is on the table" / "Quyển sách ở trên bàn"
// - red (màu đỏ) - "This is a red apple" / "Đây là một quả táo đỏ"`;

//     const result = await model.generateContent([
//       prompt,
//       {
//         inlineData: {
//           mimeType: 'image/jpeg',
//           data: imageBase64.replace(/^data:image\/\w+;base64,/, '')
//         }
//       }
//     ]);

//     const response = await result.response;
//     const text = response.text();

//     console.log('AI Response:', text); // Debug log

//     // Parse JSON from response
//     const jsonMatch = text.match(/\[[\s\S]*\]/);
//     if (!jsonMatch) {
//       return res.status(500).json({ 
//         success: false, 
//         message: 'Could not extract vocabulary from image. Please try another image.' 
//       });
//     }

//     const words = JSON.parse(jsonMatch[0]);

//     // Ensure we have at least some results
//     if (!words || words.length === 0) {
//       return res.status(404).json({
//         success: false,
//         message: 'No objects found in the image. Please try another image with clear objects.'
//       });
//     }

//     res.json({
//       success: true,
//       data: { words }
//     });
//   } catch (error) {
//     console.error('AI Analysis Error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to analyze image. Please try again.',
//       error: error.message
//     });
//   }
// };

// // @desc    Get word definition and examples
// // @route   POST /api/ai/definition
// exports.getDefinition = async (req, res, next) => {
//   try {
//     const { word, language } = req.body;

//     if (!word || !language) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Word and language are required' 
//       });
//     }

//     const model = getGeminiModel();

//     const prompt = `Provide detailed information about the word "${word}" in ${language}:
//     1. Definition (in Vietnamese)
//     2. Pronunciation (IPA if possible)
//     3. Part of speech
//     4. 3 example sentences with Vietnamese translation
//     5. Common collocations or phrases
//     6. Difficulty level (easy/medium/hard)

//     Format as JSON:
//     {
//       "word": "${word}",
//       "definition": "string",
//       "pronunciation": "string",
//       "category": "string",
//       "examples": ["sentence 1", "sentence 2", "sentence 3"],
//       "translations": ["translation 1", "translation 2", "translation 3"],
//       "collocations": ["phrase 1", "phrase 2"],
//       "difficulty": "easy|medium|hard"
//     }`;

//     const result = await model.generateContent(prompt);
//     const response = await result.response;
//     const text = response.text();

//     const jsonMatch = text.match(/\{[\s\S]*\}/);
//     if (!jsonMatch) {
//       return res.status(500).json({ 
//         success: false, 
//         message: 'Failed to parse AI response' 
//       });
//     }

//     const data = JSON.parse(jsonMatch[0]);

//     res.json({
//       success: true,
//       data
//     });
//   } catch (error) {
//     console.error('Definition Error:', error);
//     next(error);
//   }
// };

// // @desc    Get example sentences
// // @route   POST /api/ai/examples
// exports.getExamples = async (req, res, next) => {
//   try {
//     const { word, language, count = 5 } = req.body;

//     const model = getGeminiModel();

//     const prompt = `Generate ${count} diverse example sentences using the word "${word}" in ${language}.
//     Each sentence should:
//     - Be practical and natural
//     - Show different contexts
//     - Include Vietnamese translation

//     Format as JSON array:
//     [
//       {
//         "sentence": "example sentence",
//         "translation": "Vietnamese translation"
//       }
//     ]`;

//     const result = await model.generateContent(prompt);
//     const response = await result.response;
//     const text = response.text();

//     const jsonMatch = text.match(/\[[\s\S]*\]/);
//     const examples = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

//     res.json({
//       success: true,
//       data: { examples }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // @desc    Chat with AI assistant
// // @route   POST /api/ai/chat
// exports.chatWithAI = async (req, res, next) => {
//   try {
//     const { message, language, context = [] } = req.body;

//     const model = getGeminiModel();

//     const systemPrompt = `You are a helpful language learning assistant. 
//     You help users learn ${language}. 
//     Provide clear, encouraging explanations. 
//     Use Vietnamese to explain concepts.
//     Be concise but thorough.`;

//     const conversationHistory = context.map(msg => 
//       `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
//     ).join('\n');

//     const fullPrompt = `${systemPrompt}\n\n${conversationHistory}\nUser: ${message}\nAssistant:`;

//     const result = await model.generateContent(fullPrompt);
//     const response = await result.response;
//     const reply = response.text();

//     res.json({
//       success: true,
//       data: { 
//         message: reply,
//         timestamp: new Date()
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };


// api/controllers/ai.controller.js
const { getGeminiModel } = require('../../config/gemini');
const Vocabulary = require('../../models/Vocabulary');

// Helper function to parse JSON from AI response
const parseJSONFromResponse = (text) => {
  // Clean up the response - remove markdown code blocks
  let cleanText = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  // Strategy 1: Direct JSON parse
  try {
    return JSON.parse(cleanText);
  } catch (e) {
    // Strategy 2: Extract JSON array with regex
    const arrayMatch = cleanText.match(/\[\s*\{[\s\S]*?\}\s*\]/);
    if (arrayMatch) {
      try {
        return JSON.parse(arrayMatch[0]);
      } catch (e2) {
        // Strategy 3: Find first [ and last ]
        const firstBracket = cleanText.indexOf('[');
        const lastBracket = cleanText.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
          const jsonStr = cleanText.substring(firstBracket, lastBracket + 1);
          return JSON.parse(jsonStr);
        }
      }
    }
  }

  throw new Error('Could not parse JSON from response');
};

// @desc    Analyze image and extract vocabulary
// @route   POST /api/ai/analyze-image
exports.analyzeImage = async (req, res, next) => {
  try {
    const { imageBase64, language } = req.body;

    if (!imageBase64 || !language) {
      return res.status(400).json({
        success: false,
        message: 'Image and language are required'
      });
    }

    const model = getGeminiModel();

    const prompt = `You are a language learning assistant. Analyze this image carefully and identify ALL visible objects, items, or things.

IMPORTANT INSTRUCTIONS:
- Look at the ENTIRE image, not just text
- Identify common everyday objects (furniture, electronics, kitchen items, etc.)
- For complex objects (like dishwasher, water filter, headphones), use simple common names
- Provide at least 3-5 objects, even if the image is simple
- If you see brand names or text, also identify the objects themselves

For EACH object you identify, provide:
1. word: The object name in ${language} (use simple, common words)
2. translation: Vietnamese translation
3. definition: Brief, simple definition
4. example: Natural example sentence in ${language}
5. exampleTranslation: Vietnamese translation of the example
6. category: Choose from: noun, verb, adjective, phrase

EXAMPLES:
- Dishwasher → "dishwasher" (máy rửa chén)
- Water filter → "water filter" (máy lọc nước)  
- Headphones → "headphones" (tai nghe)
- Kitchen → "kitchen" (nhà bếp)
- Counter → "counter" (quầy bếp)

You MUST respond with ONLY a valid JSON array, no other text:
[
  {
    "word": "object name in ${language}",
    "translation": "Vietnamese translation",
    "definition": "simple definition",
    "example": "example sentence in ${language}",
    "exampleTranslation": "Vietnamese translation",
    "category": "noun"
  }
]

DO NOT include markdown code blocks (json), just return the raw JSON array.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64.replace(/^data:image\/\w+;base64,/, '')
        }
      }
    ]);

    const response = await result.response;
    let text = response.text();

    console.log('Raw AI Response:', text.substring(0, 500)); // First 500 chars for debugging

    // Clean up the response - remove markdown code blocks if present
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    // Try multiple strategies to extract JSON
    let words = null;

    // Strategy 1: Direct JSON parse
    try {
      words = JSON.parse(text);
      console.log('✅ Strategy 1 (Direct parse) successful');
    } catch (e) {
      console.log('❌ Strategy 1 failed, trying Strategy 2...');

      // Strategy 2: Extract JSON array with regex
      const arrayMatch = text.match(/\[\s*\{[\s\S]*?\}\s*\]/);
      if (arrayMatch) {
        try {
          words = JSON.parse(arrayMatch[0]);
          console.log('✅ Strategy 2 (Regex array) successful');
        } catch (e2) {
          console.log('❌ Strategy 2 failed, trying Strategy 3...');

          // Strategy 3: Find first [ and last ]
          const firstBracket = text.indexOf('[');
          const lastBracket = text.lastIndexOf(']');
          if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
            try {
              const jsonStr = text.substring(firstBracket, lastBracket + 1);
              words = JSON.parse(jsonStr);
              console.log('✅ Strategy 3 (Bracket extraction) successful');
            } catch (e3) {
              console.log('❌ All strategies failed');
              console.log('Full response:', text);
            }
          }
        }
      }
    }

    // Validate results
    if (!words || !Array.isArray(words) || words.length === 0) {
      console.error('❌ Failed to extract valid vocabulary array');
      return res.status(500).json({
        success: false,
        message: 'Could not identify objects in this image. Please try:\n• A clearer photo\n• Better lighting\n• Common household items'
      });
    }

    // Validate each word object has required fields
    const validWords = words.filter(w =>
      w.word &&
      w.translation &&
      w.example &&
      w.exampleTranslation
    );

    if (validWords.length === 0) {
      console.error('❌ No valid vocabulary items found');
      return res.status(500).json({
        success: false,
        message: 'Could not extract proper vocabulary. Please try another image with clear objects.'
      });
    }

    console.log(`✅ Successfully extracted ${validWords.length} vocabulary items`);

    res.json({
      success: true,
      data: { words: validWords }
    });

  } catch (error) {
    console.error('❌ AI Analysis Error:', error);
    console.error('Error details:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to analyze image. The image might be too complex or unclear. Please try:\n• A simpler photo\n• Better lighting\n• Common objects'
    });
  }
};

// @desc    Get word definition and examples
// @route   POST /api/ai/definition
exports.getDefinition = async (req, res, next) => {
  try {
    const { word, language } = req.body;

    if (!word || !language) {
      return res.status(400).json({
        success: false,
        message: 'Word and language are required'
      });
    }

    const model = getGeminiModel();

    const prompt = `Provide detailed information about the word "${word}" in ${language}:
    1. Definition (in Vietnamese)
    2. Pronunciation (IPA if possible)
    3. Part of speech
    4. 3 example sentences with Vietnamese translation
    5. Common collocations or phrases
    6. Difficulty level (easy/medium/hard)
    
    Format as JSON:
    {
      "word": "${word}",
      "definition": "string",
      "pronunciation": "string",
      "category": "string",
      "examples": ["sentence 1", "sentence 2", "sentence 3"],
      "translations": ["translation 1", "translation 2", "translation 3"],
      "collocations": ["phrase 1", "phrase 2"],
      "difficulty": "easy|medium|hard"
    }`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(500).json({
        success: false,
        message: 'Failed to parse AI response'
      });
    }

    const data = JSON.parse(jsonMatch[0]);

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Definition Error:', error);
    next(error);
  }
};

// @desc    Get example sentences
// @route   POST /api/ai/examples
exports.getExamples = async (req, res, next) => {
  try {
    const { word, language, count = 5 } = req.body;

    const model = getGeminiModel();

    const prompt = `Generate ${count} diverse example sentences using the word "${word}" in ${language}.
    Each sentence should:
    - Be practical and natural
    - Show different contexts
    - Include Vietnamese translation
    
    Format as JSON array:
    [
      {
        "sentence": "example sentence",
        "translation": "Vietnamese translation"
      }
    ]`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const examples = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    res.json({
      success: true,
      data: { examples }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Chat with AI assistant
// @route   POST /api/ai/chat
exports.chatWithAI = async (req, res, next) => {
  try {
    const { message, language, context = [] } = req.body;

    const model = getGeminiModel();

    const systemPrompt = `You are a helpful language learning assistant. 
    You help users learn ${language}. 
    Provide clear, encouraging explanations. 
    Use Vietnamese to explain concepts.
    Be concise but thorough.`;

    const conversationHistory = context.map(msg =>
      `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
    ).join('\n');

    const fullPrompt = `${systemPrompt}\n\n${conversationHistory}\nUser: ${message}\nAssistant:`;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    const reply = response.text();

    res.json({
      success: true,
      data: {
        message: reply,
        timestamp: new Date()
      }
    });
  } catch (error) {
    next(error);
  }
};