// config/database.js
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    const logger = require('../utils/logger');
    logger.info('MongoDB Connected: %s', conn.connection.host);
    logger.info('Database: %s', conn.connection.name);

    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error: %o', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.error('Tip: Make sure MongoDB is running and MONGODB_URI is correct');
    process.exit(1);
  }
};

module.exports = connectDB;