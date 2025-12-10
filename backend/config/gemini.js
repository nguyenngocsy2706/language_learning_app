// config/gemini.js

const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

// Cấu hình Retry
const MAX_RETRIES = 3;
const DELAY_MS = 1000; // Độ trễ ban đầu 1 giây

// Validate API key exists
if (!process.env.GEMINI_API_KEY) {
  logger.warn('⚠️  GEMINI_API_KEY is not defined in .env file');
  logger.warn('Please add GEMINI_API_KEY=your_api_key to your .env file');
  logger.warn('Get your API key at: https://makersuite.google.com/app/apikey');
}

// Initialize Gemini AI client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Hàm Retry chung cho các lời gọi API bị lỗi Quota (429) hoặc Quá tải (503).
 */
async function retryRequest(requestFunction, args, modelName) {
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      return await requestFunction(...args);
    } catch (error) {
      // Chỉ thử lại với lỗi 429 (Quota) hoặc 503 (Overloaded)
      if (error.status === 429 || error.status === 503) {
        logger.warn(`[Retry Attempt ${i + 1}/${MAX_RETRIES}] API failed with status ${error.status} for model: ${modelName}.`);

        if (i < MAX_RETRIES - 1) {
          // Sử dụng Exponential Backoff
          const delay = DELAY_MS * Math.pow(2, i);
          logger.warn(`Retrying in ${delay / 1000}s...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          // Lần thử cuối cùng thất bại, throw lỗi ra ngoài
          throw error;
        }
      } else {
        // Lỗi khác (ví dụ: 400, 500 khác), throw ngay
        throw error;
      }
    }
  }
}


/**
 * Get Gemini AI model instance (Đã đổi tên nội bộ để tránh nhầm lẫn)
 */
const getGenerativeModelInstance = (modelName = 'gemini-2.5-flash') => {
  try {
    return genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      ],
    });
  } catch (error) {
    logger.error('Error initializing Gemini model: %o', error);
    throw new Error('Failed to initialize Gemini AI model');
  }
};


const getGeminiModel = getGenerativeModelInstance; // Hàm được controller sử dụng


/**
 * Logic nội bộ để generate Text
 */
const _generateTextLogic = async (prompt, modelName) => {
  const model = getGenerativeModelInstance(modelName);
  const result = await model.generateContent(prompt);
  const response = await result.response;
  return await response.text();
};


/**
 * Generate content with text prompt (có Retry)
 */
const generateText = async (prompt, modelName = 'gemini-2.5-flash') => {
  try {
    return await retryRequest(_generateTextLogic, [prompt, modelName], modelName);
  } catch (error) {
    logger.error('Error generating text after retries: %o', error);
    throw new Error('Failed to generate text from Gemini AI');
  }
};


/**
 * Logic nội bộ để generate Content With Image
 */
const _generateContentWithImageLogic = async (prompt, imageBase64, mimeType, modelName) => {
  const model = getGenerativeModelInstance(modelName);
  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        mimeType: mimeType,
        data: base64Data
      }
    }
  ]);
  const response = await result.response;
  return await response.text();
};


/**
 * Generate content with image and text (có Retry)
 */
const generateContentWithImage = async (
  prompt,
  imageBase64,
  mimeType = 'image/jpeg',
  modelName = 'gemini-2.5-flash'
) => {
  try {
    return await retryRequest(_generateContentWithImageLogic, [prompt, imageBase64, mimeType, modelName], modelName);
  } catch (error) {
    logger.error('Error generating content with image after retries: %o', error);
    throw new Error('Failed to analyze image with Gemini AI');
  }
};


/**
 * Generate content with streaming (không cần retry phức tạp)
 */
const generateTextStream = async function* (prompt, modelName = 'gemini-2.5-flash') {
  try {
    const model = getGenerativeModelInstance(modelName);
    const result = await model.generateContentStream(prompt);

    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      yield chunkText;
    }
  } catch (error) {
    logger.error('Error generating streaming text: %o', error);
    throw new Error('Failed to generate streaming text from Gemini AI');
  }
};


/**
 * Count tokens in a text
 */
const countTokens = async (text, modelName = 'gemini-2.5-flash') => {
  try {
    const model = getGenerativeModelInstance(modelName);
    const result = await model.countTokens(text);
    return result.totalTokens;
  } catch (error) {
    logger.error('Error counting tokens: %o', error);
    throw new Error('Failed to count tokens');
  }
};


/**
 * Parse JSON from AI response (ĐÃ CẬP NHẬT để sửa lỗi cắt cụt)
 */
const parseJSONFromResponse = (text) => {
  try {
    let jsonString = text.trim();

    // 1. Ưu tiên tìm JSON trong khối code Markdown (```json...```)
    const jsonMatchMarkdown = text.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatchMarkdown) {
      jsonString = jsonMatchMarkdown[1].trim();
      // Nếu tìm thấy, parse nội dung bên trong khối markdown và trả về
      try {
        return JSON.parse(jsonString);
      } catch (e) {
        logger.warn('JSON inside Markdown block failed to parse, trying repair logic...');
        // Tiếp tục xuống logic sửa lỗi cắt cụt (Bước 2)
        jsonString = jsonString.trim(); // Dùng nội dung đã trích xuất từ Markdown
      }
    }

    // --- BỔ SUNG: Loại bỏ đầu chuỗi Markdown nếu Bước 1 thất bại ---
    if (jsonString.startsWith('```json')) {
      // Loại bỏ '```json' và các ký tự xuống dòng/khoảng trắng
      jsonString = jsonString.substring(jsonString.indexOf('[')).trim();
      if (jsonString.startsWith('```')) {
        jsonString = jsonString.substring(3).trim();
      }
    }
    // --- KẾT THÚC BỔ SUNG ---


    // 2. Tinh chỉnh để tìm Object/Array thuần túy (Logic Sửa lỗi cắt cụt)

    if (jsonString.startsWith('{') || jsonString.startsWith('[')) {

      // Loại bỏ mọi ký tự lạ ở cuối chuỗi (ví dụ: chuỗi log {"service":...})
      const logStart = jsonString.indexOf('{"service":');
      if (logStart > -1) {
        jsonString = jsonString.substring(0, logStart).trim();
      }

      // LOGIC SỬA LỖI JSON ARRAY BỊ CẮT CỤT
      if (jsonString.startsWith('[') && !jsonString.endsWith(']')) {

        // Tạm thời loại bỏ dấu phẩy cuối cùng (nếu có)
        if (jsonString.endsWith(',')) {
          jsonString = jsonString.substring(0, jsonString.length - 1).trim();
        }

        // Nếu chuỗi kết thúc bằng dấu đóng Object, đóng Array
        if (jsonString.endsWith('}')) {
          jsonString += ']';
          logger.warn('JSON Array cut short. Successfully repaired by adding "]"');
        } else if (!jsonString.endsWith(']')) {
          // Thử đóng object và đóng array
          jsonString += '}]';
          logger.warn('JSON Array cut short. Attempting repair by adding "}]"');
        }
      }

      // LOGIC SỬA LỖI JSON OBJECT BỊ CẮT CỤT (cho getDefinition)
      if (jsonString.startsWith('{') && !jsonString.endsWith('}')) {
        jsonString += '}';
        logger.warn('JSON Object cut short. Attempting repair by adding "}"');
      }

      try {
        return JSON.parse(jsonString);
      } catch (e) {
        logger.error('JSON repair failed for modified string: %s', jsonString);
        throw e;
      }
    }

    // 3. Lần thử cuối cùng: Cố gắng parse toàn bộ chuỗi (chỉ hoạt động nếu là JSON thuần túy)
    return JSON.parse(jsonString);

  } catch (error) {
    logger.error('Error parsing JSON from response (Final attempt failure): %o', error);
    // Vẫn throw lỗi, cho phép controller handle lỗi này
    throw new Error('Failed to parse JSON from AI response');
  }
};


/**
 * Check if Gemini API is configured and working
 */
const testGeminiConnection = async () => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error('❌ GEMINI_API_KEY not found');
      return false;
    }

    const response = await generateText('Say "OK" if you can hear me.', 'gemini-2.5-flash');
    console.log('✅ Gemini AI connection successful');
    console.log('Response:', response.substring(0, 50) + '...');
    return true;
  } catch (error) {
    logger.error('❌ Gemini AI connection failed: %o', error.message);
    return false;
  }
};


module.exports = {
  genAI,
  getGeminiModel,
  generateText,
  generateContentWithImage,
  generateTextStream,
  countTokens,
  parseJSONFromResponse, // Rất quan trọng
  testGeminiConnection
};