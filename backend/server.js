// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { authLimiter, aiLimiter, apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Connect Database
connectDB();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth.routes'));
app.use('/api/users', apiLimiter, require('./routes/user.routes'));
app.use('/api/languages', apiLimiter, require('./routes/language.routes'));
app.use('/api/vocabulary', apiLimiter, require('./routes/vocabulary.routes'));
app.use('/api/ai', aiLimiter, require('./routes/ai.routes'));
app.use('/api/progress', apiLimiter, require('./routes/progress.routes'));
app.use('/api/quiz', apiLimiter, require('./routes/quiz.routes'));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Error Handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const logger = require('./utils/logger');

app.listen(PORT, () => {
  logger.info('Server running on port %d', PORT);
});

module.exports = app;